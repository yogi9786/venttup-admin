from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.purchase import PaymentMade, Bill
from app.models.vendor import Vendor
from app.schemas.purchase import PaymentMadeCreate, PaymentMadeOut
from app.services.numbering_service import get_next_sequence_number

router = APIRouter()

@router.get("", response_model=List[PaymentMadeOut])
def list_payments_made(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.BILLS_MANAGE.value))
):
    return db.query(PaymentMade).order_by(desc(PaymentMade.payment_date)).offset(skip).limit(limit).all()

@router.post("", response_model=PaymentMadeOut, status_code=status.HTTP_201_CREATED)
def record_payment_made(
    payload: PaymentMadeCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.BILLS_MANAGE.value))
):
    vendor = db.query(Vendor).filter(Vendor.id == payload.vendor_id).first()
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")

    pm_number = get_next_sequence_number(db, "PAYMENT_MADE")
    payment = PaymentMade(
        payment_number=pm_number,
        vendor_id=vendor.id,
        bill_id=payload.bill_id,
        payment_date=payload.payment_date or datetime.now(timezone.utc),
        amount=payload.amount,
        payment_mode=payload.payment_mode,
        reference_number=payload.reference_number,
        paid_from=payload.paid_from,
        notes=payload.notes,
        status="Paid"
    )
    db.add(payment)

    # If linked to bill, update balance
    if payload.bill_id:
        bill = db.query(Bill).filter(Bill.id == payload.bill_id).first()
        if bill:
            bill.amount_paid = float(bill.amount_paid or 0) + float(payload.amount)
            bill.balance_due = max(0.0, float(bill.total_amount) - float(bill.amount_paid))
            if bill.balance_due <= 0.01:
                bill.status = "Paid"
            else:
                bill.status = "Partially Paid"

    # Update vendor payable
    vendor.outstanding_payable = max(0.0, float(vendor.outstanding_payable or 0) - float(payload.amount))

    db.commit()
    db.refresh(payment)
    return payment
