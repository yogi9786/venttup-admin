from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from app.database.session import get_db
from app.api.deps import get_current_user, require_permission
from app.core.permissions import Permission
from app.models.sales import SalesOrder, SalesOrderItem, Invoice, InvoiceItem, DeliveryChallan, DeliveryChallanItem
from app.models.customer import Customer
from app.models.product import Product
from app.models.notification import ActivityLog
from app.schemas.sales import SalesOrderCreate, SalesOrderOut
from app.services.numbering_service import get_next_sequence_number
from app.services.approval_service import ApprovalService
from app.services.email_service import BrevoEmailService

router = APIRouter()

@router.get("", response_model=List[SalesOrderOut])
def list_sales_orders(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.ORDERS_VIEW.value))
):
    """List sales orders with customer information."""
    query = db.query(SalesOrder).order_by(desc(SalesOrder.order_date))
    if search:
        s = f"%{search}%"
        query = query.join(Customer).filter(
            or_(
                SalesOrder.order_number.ilike(s),
                Customer.company_name.ilike(s),
                SalesOrder.reference_number.ilike(s)
            )
        )
    if status_filter and status_filter != "All":
        query = query.filter(SalesOrder.status == status_filter)

    return query.offset(skip).limit(limit).all()

@router.post("", response_model=SalesOrderOut, status_code=status.HTTP_201_CREATED)
async def create_sales_order(
    payload: SalesOrderCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.ORDERS_CREATE.value))
):
    """Create a new industrial Sales Order and trigger customer confirmation email."""
    customer = db.query(Customer).filter(Customer.id == payload.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    order_number = get_next_sequence_number(db, "SALES_ORDER")
    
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

        items_to_add.append(SalesOrderItem(
            product_id=it.product_id,
            product_name=p_name,
            hsn_code=hsn,
            quantity=it.quantity,
            quantity_delivered=0.0,
            quantity_invoiced=0.0,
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

    total_amount = (subtotal - discount_total) + tax_total

    order = SalesOrder(
        order_number=order_number,
        quote_id=payload.quote_id,
        customer_id=customer.id,
        order_date=payload.order_date or datetime.now(timezone.utc),
        expected_delivery_date=payload.expected_delivery_date,
        reference_number=payload.reference_number,
        salesperson_name=payload.salesperson_name or current_user.full_name,
        delivery_method=payload.delivery_method or "Standard Road Freight",
        payment_terms=payload.payment_terms or customer.payment_terms,
        place_of_supply=payload.place_of_supply or customer.place_of_supply,
        subtotal=subtotal,
        discount_amount=discount_total,
        cgst_amount=cgst,
        sgst_amount=sgst,
        igst_amount=igst,
        tax_total=tax_total,
        total_amount=total_amount,
        status="Draft",
        approval_status="Pending",
        customer_notes=payload.customer_notes,
        terms_conditions=payload.terms_conditions
    )
    order.items = items_to_add
    db.add(order)
    db.flush()

    # Automatically submit for approval
    ApprovalService.create_approval_request(
        db=db,
        module="Sales Order",
        record_id=order.id,
        record_number=order.order_number,
        amount=total_amount,
        customer_vendor_name=customer.company_name,
        requested_by=current_user.full_name,
        reason="Standard Sales Order Approval"
    )

    db.add(ActivityLog(
        user_name=current_user.full_name,
        action="Created",
        module="Sales Orders",
        record_id=str(order.id),
        record_number=order.order_number,
        description=f"Created Sales Order #{order.order_number} for '{customer.company_name}' amounting to ₹{total_amount:,.2f}"
    ))

    db.commit()
    db.refresh(order)

    # Trigger customer order creation email
    if customer.email:
        try:
            await BrevoEmailService.send_sales_order_created_email(
                db=db,
                customer_email=customer.email,
                customer_name=customer.display_name or customer.company_name,
                order_number=order.order_number,
                order_date=order.order_date.strftime("%d %b %Y") if hasattr(order.order_date, 'strftime') else str(order.order_date),
                total_amount=f"₹{order.total_amount:,.2f}",
                items_summary=", ".join(item_names[:4])
            )
        except Exception as e:
            pass

    return order

@router.get("/{order_id}", response_model=SalesOrderOut)
def get_sales_order(order_id: int, db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.ORDERS_VIEW.value))):
    order = db.query(SalesOrder).filter(SalesOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Sales Order not found")
    return order

@router.put("/{order_id}/status")
async def update_sales_order_status(
    order_id: int,
    status_val: str = Query(..., description="New status (e.g. Confirmed, In Production, Ready for Dispatch, Delivered, Cancelled)"),
    notes: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.ORDERS_EDIT.value))
):
    """Update order processing status and trigger customer update email."""
    order = db.query(SalesOrder).filter(SalesOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Sales Order not found")

    old_status = order.status
    order.status = status_val

    db.add(ActivityLog(
        user_name=current_user.full_name,
        action="Status Changed",
        module="Sales Orders",
        record_id=str(order.id),
        record_number=order.order_number,
        description=f"Updated Sales Order #{order.order_number} status from '{old_status}' to '{status_val}'"
    ))

    db.commit()
    db.refresh(order)

    # Trigger status change email
    if order.customer and order.customer.email:
        try:
            await BrevoEmailService.send_sales_order_status_email(
                db=db,
                customer_email=order.customer.email,
                customer_name=order.customer.display_name or order.customer.company_name,
                order_number=order.order_number,
                new_status=status_val,
                notes=notes
            )
        except Exception as e:
            pass

    return {"message": f"Sales Order #{order.order_number} status updated to {status_val}", "status": order.status}

@router.post("/{order_id}/create-invoice")
async def create_invoice_from_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.INVOICES_CREATE.value))
):
    """Generate a Tax Invoice directly from a confirmed Sales Order and dispatch email."""
    order = db.query(SalesOrder).filter(SalesOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Sales Order not found")

    invoice_number = get_next_sequence_number(db, "INVOICE")
    from datetime import timedelta
    due_date = datetime.now(timezone.utc) + timedelta(days=30)

    invoice = Invoice(
        invoice_number=invoice_number,
        sales_order_id=order.id,
        customer_id=order.customer_id,
        invoice_date=datetime.now(timezone.utc),
        due_date=due_date,
        reference_number=f"SO #{order.order_number}",
        salesperson_name=order.salesperson_name,
        place_of_supply=order.place_of_supply,
        payment_terms=order.payment_terms,
        subtotal=order.subtotal,
        discount_amount=order.discount_amount,
        cgst_amount=order.cgst_amount,
        sgst_amount=order.sgst_amount,
        igst_amount=order.igst_amount,
        tax_total=order.tax_total,
        total_amount=order.total_amount,
        amount_paid=0.00,
        balance_due=order.total_amount,
        status="Sent",
        approval_status="Approved",
        customer_notes=order.customer_notes,
        terms_conditions=order.terms_conditions
    )

    for it in order.items:
        invoice.items.append(InvoiceItem(
            product_id=it.product_id,
            product_name=it.product_name,
            hsn_code=it.hsn_code,
            quantity=it.quantity,
            unit=it.unit,
            unit_price=it.unit_price,
            discount_percentage=it.discount_percentage,
            discount_amount=it.discount_amount,
            gst_rate=it.gst_rate,
            cgst_amount=float(it.tax_amount) / 2.0 if order.cgst_amount > 0 else 0.0,
            sgst_amount=float(it.tax_amount) / 2.0 if order.sgst_amount > 0 else 0.0,
            igst_amount=float(it.tax_amount) if order.igst_amount > 0 else 0.0,
            tax_amount=it.tax_amount,
            total=it.total
        ))
        it.quantity_invoiced = it.quantity

    order.invoicing_status = "Invoiced"
    order.invoiced_amount = order.total_amount

    # Update customer outstanding receivables
    customer = order.customer
    customer.outstanding_receivable = float(customer.outstanding_receivable or 0) + float(invoice.total_amount)

    db.add(invoice)
    db.commit()
    db.refresh(invoice)

    # Trigger customer invoice email
    if customer and customer.email:
        try:
            sent_ok = await BrevoEmailService.send_invoice_email(
                db=db,
                customer_email=customer.email,
                customer_name=customer.display_name or customer.company_name,
                invoice_number=invoice.invoice_number,
                invoice_date=invoice.invoice_date.strftime("%d %b %Y") if hasattr(invoice.invoice_date, 'strftime') else str(invoice.invoice_date),
                due_date=invoice.due_date.strftime("%d %b %Y") if hasattr(invoice.due_date, 'strftime') else str(invoice.due_date),
                total_amount=f"₹{invoice.total_amount:,.2f}",
                balance_due=f"₹{invoice.balance_due:,.2f}"
            )
            if sent_ok:
                invoice.email_sent = True
                invoice.email_sent_at = datetime.now(timezone.utc)
                db.commit()
        except Exception as e:
            pass

    return {"message": f"Successfully created Invoice #{invoice.invoice_number}", "invoice_id": invoice.id}
