from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from app.database.session import get_db
from app.api.deps import get_current_user, require_permission
from app.core.permissions import Permission
from app.models.sales import Invoice, InvoiceItem, Payment, PaymentAllocation
from app.models.customer import Customer
from app.models.product import Product
from app.models.notification import ActivityLog
from app.schemas.sales import InvoiceCreate, InvoiceOut, PaymentCreate
from app.services.numbering_service import get_next_sequence_number
from app.services.email_service import BrevoEmailService
from app.services.accounting_service import AccountingService

router = APIRouter()

@router.get("", response_model=List[InvoiceOut])
def list_invoices(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    customer_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.INVOICES_VIEW.value))
):
    """List invoices with filtering by status and customer."""
    query = db.query(Invoice).order_by(desc(Invoice.invoice_date))
    if customer_id:
        query = query.filter(Invoice.customer_id == customer_id)
    if search:
        s = f"%{search}%"
        query = query.join(Customer).filter(
            or_(
                Invoice.invoice_number.ilike(s),
                Customer.company_name.ilike(s),
                Invoice.reference_number.ilike(s)
            )
        )
    if status_filter and status_filter != "All":
        query = query.filter(Invoice.status == status_filter)

    return query.offset(skip).limit(limit).all()

@router.post("", response_model=InvoiceOut, status_code=status.HTTP_201_CREATED)
async def create_invoice(
    payload: InvoiceCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.INVOICES_CREATE.value))
):
    """Create a new Tax Invoice, update customer receivables, post double entry journal, and dispatch invoice email."""
    customer = db.query(Customer).filter(Customer.id == payload.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    invoice_number = get_next_sequence_number(db, "INVOICE")
    
    subtotal = 0.0
    discount_total = 0.0
    tax_total = 0.0

    items_to_add = []
    for it in payload.items:
        prod = db.query(Product).filter(Product.id == it.product_id).first()
        p_name = prod.name if prod else it.product_name
        hsn = prod.hsn_code if prod else it.hsn_code
        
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

        items_to_add.append(InvoiceItem(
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

    total_amount = (subtotal - discount_total) + tax_total

    invoice = Invoice(
        invoice_number=invoice_number,
        sales_order_id=payload.sales_order_id,
        customer_id=customer.id,
        invoice_date=payload.invoice_date or datetime.now(timezone.utc),
        due_date=payload.due_date,
        reference_number=payload.reference_number,
        salesperson_name=payload.salesperson_name or current_user.full_name,
        place_of_supply=payload.place_of_supply or customer.place_of_supply,
        payment_terms=payload.payment_terms or customer.payment_terms,
        subtotal=subtotal,
        discount_amount=discount_total,
        cgst_amount=cgst,
        sgst_amount=sgst,
        igst_amount=igst,
        tax_total=tax_total,
        total_amount=total_amount,
        amount_paid=0.00,
        balance_due=total_amount,
        status="Sent",
        approval_status="Approved",
        customer_notes=payload.customer_notes,
        terms_conditions=payload.terms_conditions
    )
    invoice.items = items_to_add
    db.add(invoice)

    # Update customer outstanding receivables
    customer.outstanding_receivable = float(customer.outstanding_receivable or 0) + total_amount

    # Post accounting journal
    AccountingService.record_invoice_journal(db, invoice)

    db.add(ActivityLog(
        user_name=current_user.full_name,
        action="Created",
        module="Invoices",
        record_id=str(invoice.id),
        record_number=invoice.invoice_number,
        description=f"Created Tax Invoice #{invoice.invoice_number} for '{customer.company_name}' amounting to ₹{total_amount:,.2f}"
    ))

    # Auto-dispatch invoice email to customer
    if customer.email:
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
        except Exception as e:
            pass

    db.commit()
    db.refresh(invoice)
    return invoice

@router.get("/{invoice_id}", response_model=InvoiceOut)
def get_invoice(invoice_id: int, db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.INVOICES_VIEW.value))):
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice

@router.post("/{invoice_id}/send-email")
async def send_invoice_email(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.EMAILS_SEND.value))
):
    """Trigger Brevo transactional email with invoice breakdown to customer."""
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    customer = invoice.customer
    if not customer or not customer.email:
        raise HTTPException(status_code=400, detail="Customer email address is not available")

    success = await BrevoEmailService.send_invoice_email(
        db=db,
        customer_email=customer.email,
        customer_name=customer.display_name or customer.company_name,
        invoice_number=invoice.invoice_number,
        invoice_date=invoice.invoice_date.strftime("%d %b %Y") if hasattr(invoice.invoice_date, 'strftime') else str(invoice.invoice_date),
        due_date=invoice.due_date.strftime("%d %b %Y") if hasattr(invoice.due_date, 'strftime') else str(invoice.due_date),
        total_amount=f"₹{invoice.total_amount:,.2f}",
        balance_due=f"₹{invoice.balance_due:,.2f}"
    )

    if not success:
        # Check if error message is recorded in EmailLog
        from app.models.email import EmailLog
        last_log = db.query(EmailLog).filter(
            EmailLog.recipient_email == customer.email,
            EmailLog.record_number == invoice.invoice_number
        ).order_by(EmailLog.id.desc()).first()

        error_detail = last_log.error_message if last_log and last_log.error_message else "Brevo rejected the email request or the sender/recipient email is unverified."
        raise HTTPException(
            status_code=400,
            detail=f"Could not dispatch email to '{customer.email}': {error_detail}"
        )

    invoice.email_sent = True
    invoice.email_sent_at = datetime.now(timezone.utc)
    db.commit()

    return {"message": f"Invoice #{invoice.invoice_number} email successfully sent to {customer.email}", "success": True}
