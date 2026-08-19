from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from app.database.session import get_db
from app.api.deps import get_current_user, require_permission
from app.core.permissions import Permission
from app.models.sales import Payment, PaymentAllocation, Invoice
from app.models.customer import Customer
from app.models.notification import ActivityLog
from app.schemas.sales import PaymentCreate, PaymentOut
from app.services.numbering_service import get_next_sequence_number
from app.services.email_service import BrevoEmailService

router = APIRouter()

@router.get("", response_model=List[PaymentOut])
def list_payments(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    customer_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.PAYMENTS_VIEW.value))
):
    """List received payments."""
    query = db.query(Payment).order_by(desc(Payment.payment_date))
    if customer_id:
        query = query.filter(Payment.customer_id == customer_id)
    if search:
        s = f"%{search}%"
        query = query.join(Customer).filter(
            or_(
                Payment.payment_number.ilike(s),
                Customer.company_name.ilike(s),
                Payment.reference_number.ilike(s)
            )
        )
    return query.offset(skip).limit(limit).all()

@router.post("", response_model=PaymentOut, status_code=status.HTTP_201_CREATED)
async def record_payment(
    payload: PaymentCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.PAYMENTS_CREATE.value))
):
    """Record customer payment received, apply to unpaid invoices, and trigger receipt email."""
    customer = db.query(Customer).filter(Customer.id == payload.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    payment_number = get_next_sequence_number(db, "PAYMENT")
    total_paid = float(payload.amount)
    unallocated = total_paid

    payment = Payment(
        payment_number=payment_number,
        customer_id=customer.id,
        payment_date=payload.payment_date or datetime.now(timezone.utc),
        amount=total_paid,
        unused_amount=0.0,
        payment_mode=payload.payment_mode,
        reference_number=payload.reference_number,
        deposit_to=payload.deposit_to or "HDFC Current Account",
        notes=payload.notes,
        status="Received",
        approval_status="Approved"
    )
    db.add(payment)
    db.flush()

    # If specific allocations provided
    if payload.allocations:
        for alloc in payload.allocations:
            inv = db.query(Invoice).filter(Invoice.id == alloc.invoice_id).first()
            if inv:
                alloc_amt = min(float(alloc.allocated_amount), unallocated, float(inv.balance_due))
                if alloc_amt > 0:
                    db.add(PaymentAllocation(
                        payment_id=payment.id,
                        invoice_id=inv.id,
                        allocated_amount=alloc_amt
                    ))
                    inv.amount_paid = float(inv.amount_paid or 0) + alloc_amt
                    inv.balance_due = max(0.0, float(inv.total_amount) - float(inv.amount_paid))
                    if inv.balance_due <= 0.01:
                        inv.status = "Paid"
                    else:
                        inv.status = "Partially Paid"
                    unallocated -= alloc_amt
    else:
        # Auto-allocate to oldest unpaid invoices (FIFO)
        unpaid_invoices = db.query(Invoice).filter(
            Invoice.customer_id == customer.id,
            Invoice.status.in_(["Sent", "Partially Paid", "Overdue"])
        ).order_by(Invoice.invoice_date.asc()).all()

        for inv in unpaid_invoices:
            if unallocated <= 0:
                break
            alloc_amt = min(unallocated, float(inv.balance_due))
            if alloc_amt > 0:
                db.add(PaymentAllocation(
                    payment_id=payment.id,
                    invoice_id=inv.id,
                    allocated_amount=alloc_amt
                ))
                inv.amount_paid = float(inv.amount_paid or 0) + alloc_amt
                inv.balance_due = max(0.0, float(inv.total_amount) - float(inv.amount_paid))
                if inv.balance_due <= 0.01:
                    inv.status = "Paid"
                else:
                    inv.status = "Partially Paid"
                unallocated -= alloc_amt

    payment.unused_amount = max(0.0, unallocated)
    
    # Update customer outstanding receivables
    customer.outstanding_receivable = max(0.0, float(customer.outstanding_receivable or 0) - (total_paid - unallocated))
    if unallocated > 0:
        customer.unused_credits = float(customer.unused_credits or 0) + unallocated

    # Activity log
    db.add(ActivityLog(
        user_name=current_user.full_name,
        action="Received Payment",
        module="Payments",
        record_id=str(payment.id),
        record_number=payment.payment_number,
        description=f"Received payment #{payment.payment_number} of ₹{total_paid:,.2f} via {payment.payment_mode} from '{customer.company_name}'"
    ))

    # Send Brevo receipt email
    try:
        if customer.email:
            await BrevoEmailService.send_payment_receipt_email(
                db=db,
                customer_email=customer.email,
                customer_name=customer.display_name or customer.company_name,
                payment_number=payment.payment_number,
                payment_date=payment.payment_date.strftime("%d %b %Y"),
                amount_paid=f"₹{total_paid:,.2f}",
                payment_mode=payment.payment_mode,
                reference_number=payment.reference_number
            )
    except Exception as e:
        pass

    db.commit()
    db.refresh(payment)
    return payment
