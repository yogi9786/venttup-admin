from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from app.database.session import get_db
from app.api.deps import get_current_user, require_permission
from app.core.permissions import Permission
from app.models.sales import Quote, QuoteItem, SalesOrder, SalesOrderItem
from app.models.customer import Customer
from app.models.product import Product
from app.models.notification import ActivityLog
from app.schemas.sales import QuoteCreate, QuoteOut
from app.services.numbering_service import get_next_sequence_number
from app.services.approval_service import ApprovalService
from app.services.email_service import BrevoEmailService

router = APIRouter()

@router.get("", response_model=List[QuoteOut])
def list_quotes(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.QUOTES_VIEW.value))
):
    """List quotes with optional search and status filter."""
    query = db.query(Quote).order_by(desc(Quote.quote_date))
    if search:
        s = f"%{search}%"
        query = query.join(Customer).filter(
            or_(
                Quote.quote_number.ilike(s),
                Customer.company_name.ilike(s),
                Quote.reference_number.ilike(s)
            )
        )
    if status_filter and status_filter != "All":
        query = query.filter(Quote.status == status_filter)

    return query.offset(skip).limit(limit).all()

@router.post("", response_model=QuoteOut, status_code=status.HTTP_201_CREATED)
async def create_quote(
    payload: QuoteCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.QUOTES_CREATE.value))
):
    """Create a new industrial sales quote with items & tax calculation, and trigger quote email."""
    customer = db.query(Customer).filter(Customer.id == payload.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    quote_number = get_next_sequence_number(db, "QUOTE")
    
    subtotal = 0.0
    discount_total = 0.0
    tax_total = 0.0

    items_to_add = []
    item_names = []
    for it in payload.items:
        prod = db.query(Product).filter(Product.id == it.product_id).first()
        p_name = prod.name if prod else it.product_name
        hsn = prod.hsn_code if prod else it.hsn_code
        item_names.append(p_name)
        
        line_sub = float(it.quantity) * float(it.unit_price)
        line_disc = float(it.discount_amount or 0.0)
        if it.discount_percentage and it.discount_percentage > 0:
            line_disc = line_sub * (float(it.discount_percentage) / 100.0)
        
        taxable = max(0.0, line_sub - line_disc)
        rate = float(it.gst_rate or 18.0)
        line_tax = taxable * (rate / 100.0)
        line_tot = taxable + line_tax

        subtotal += line_sub
        discount_total += line_disc
        tax_total += line_tax

        items_to_add.append(QuoteItem(
            product_id=it.product_id,
            product_name=p_name,
            hsn_code=hsn,
            quantity=it.quantity,
            unit=it.unit,
            unit_price=it.unit_price,
            discount_percentage=it.discount_percentage,
            discount_amount=line_disc,
            gst_rate=rate,
            tax_amount=line_tax,
            total=line_tot
        ))

    # Calculate GST split
    is_interstate = "27" not in str(payload.place_of_supply) and "Maharashtra" not in str(payload.place_of_supply)
    if is_interstate:
        igst = tax_total
        cgst = 0.0
        sgst = 0.0
    else:
        igst = 0.0
        cgst = tax_total / 2.0
        sgst = tax_total / 2.0

    total_amount = subtotal - discount_total + tax_total

    quote = Quote(
        quote_number=quote_number,
        customer_id=payload.customer_id,
        quote_date=payload.quote_date or datetime.now(timezone.utc),
        expiry_date=payload.expiry_date or datetime.now(timezone.utc),
        reference_number=payload.reference_number,
        salesperson_name=payload.salesperson_name or current_user.full_name,
        place_of_supply=payload.place_of_supply or customer.place_of_supply,
        subtotal=subtotal,
        discount_amount=discount_total,
        cgst_amount=cgst,
        sgst_amount=sgst,
        igst_amount=igst,
        tax_total=tax_total,
        total_amount=total_amount,
        status="Draft",
        approval_status="Approved",
        customer_notes=payload.customer_notes,
        terms_conditions=payload.terms_conditions
    )
    quote.items = items_to_add
    db.add(quote)

    db.add(ActivityLog(
        user_name=current_user.full_name,
        action="Created",
        module="Quotes",
        record_id=str(quote_number),
        record_number=quote_number,
        description=f"Created Quote #{quote_number} for '{customer.company_name}' amounting to ₹{total_amount:,.2f}"
    ))

    db.commit()
    db.refresh(quote)

    # Trigger customer notification email
    if customer.email:
        try:
            await BrevoEmailService.send_quote_email(
                db=db,
                customer_email=customer.email,
                customer_name=customer.display_name or customer.company_name,
                quote_number=quote.quote_number,
                quote_date=quote.quote_date.strftime("%d %b %Y") if hasattr(quote.quote_date, 'strftime') else str(quote.quote_date),
                expiry_date=quote.expiry_date.strftime("%d %b %Y") if hasattr(quote.expiry_date, 'strftime') else str(quote.expiry_date),
                total_amount=f"₹{quote.total_amount:,.2f}",
                items_summary=", ".join(item_names[:4])
            )
        except Exception as e:
            pass

    return quote

@router.get("/{quote_id}", response_model=QuoteOut)
def get_quote(quote_id: int, db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.QUOTES_VIEW.value))):
    quote = db.query(Quote).filter(Quote.id == quote_id).first()
    if not quote:
        raise HTTPException(status_code=404, detail="Quote not found")
    return quote

@router.post("/{quote_id}/convert-to-order")
async def convert_quote_to_sales_order(
    quote_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.ORDERS_CREATE.value))
):
    """Convert an accepted Quote directly into a Sales Order and trigger customer email."""
    quote = db.query(Quote).filter(Quote.id == quote_id).first()
    if not quote:
        raise HTTPException(status_code=404, detail="Quote not found")

    so_number = get_next_sequence_number(db, "SALES_ORDER")
    order = SalesOrder(
        order_number=so_number,
        quote_id=quote.id,
        customer_id=quote.customer_id,
        order_date=datetime.now(timezone.utc),
        reference_number=f"From Quote #{quote.quote_number}",
        salesperson_name=quote.salesperson_name,
        place_of_supply=quote.place_of_supply,
        subtotal=quote.subtotal,
        discount_amount=quote.discount_amount,
        cgst_amount=quote.cgst_amount,
        sgst_amount=quote.sgst_amount,
        igst_amount=quote.igst_amount,
        tax_total=quote.tax_total,
        total_amount=quote.total_amount,
        status="Draft",
        approval_status="Pending",
        customer_notes=quote.customer_notes,
        terms_conditions=quote.terms_conditions
    )

    for it in quote.items:
        order.items.append(SalesOrderItem(
            product_id=it.product_id,
            product_name=it.product_name,
            hsn_code=it.hsn_code,
            quantity=it.quantity,
            unit=it.unit,
            unit_price=it.unit_price,
            discount_percentage=it.discount_percentage,
            discount_amount=it.discount_amount,
            gst_rate=it.gst_rate,
            tax_amount=it.tax_amount,
            total=it.total
        ))

    quote.status = "Converted"
    db.add(order)
    db.flush()

    # Automatically create an approval request for the new Sales Order
    ApprovalService.create_approval_request(
        db=db,
        module="Sales Order",
        record_id=order.id,
        record_number=order.order_number,
        amount=float(order.total_amount),
        customer_vendor_name=quote.customer.company_name,
        requested_by=current_user.full_name,
        reason="Sales order converted from quotation requires verification"
    )

    db.add(ActivityLog(
        user_name=current_user.full_name,
        action="Converted",
        module="Quotes",
        record_id=str(quote.id),
        record_number=quote.quote_number,
        description=f"Converted Quote #{quote.quote_number} to Sales Order #{order.order_number} for '{quote.customer.company_name}'"
    ))

    db.commit()
    db.refresh(order)

    # Trigger customer notification email
    if quote.customer and quote.customer.email:
        try:
            await BrevoEmailService.send_quote_converted_email(
                db=db,
                customer_email=quote.customer.email,
                customer_name=quote.customer.display_name or quote.customer.company_name,
                quote_number=quote.quote_number,
                order_number=order.order_number,
                total_amount=f"₹{order.total_amount:,.2f}"
            )
        except Exception as e:
            pass

    return {
        "message": f"Successfully converted Quote #{quote.quote_number} to Sales Order #{order.order_number}",
        "sales_order_id": order.id
    }
