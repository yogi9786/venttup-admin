from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.sales import EwayBill, Invoice
from app.schemas.sales import EwayBillCreate, EwayBillOut

router = APIRouter()

@router.get("", response_model=List[EwayBillOut])
def list_eway_bills(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.EWAY_BILLS_MANAGE.value))
):
    return db.query(EwayBill).order_by(desc(EwayBill.generated_date)).offset(skip).limit(limit).all()

@router.post("", response_model=EwayBillOut, status_code=status.HTTP_201_CREATED)
def create_eway_bill(
    payload: EwayBillCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.EWAY_BILLS_MANAGE.value))
):
    # Format e-Way Bill number: 12-digit format
    import random
    eway_number = f"3312{random.randint(10000000, 99999999)}"
    valid_until = datetime.now(timezone.utc) + timedelta(days=2)

    bill = EwayBill(
        eway_bill_number=eway_number,
        invoice_id=payload.invoice_id,
        generated_date=datetime.now(timezone.utc),
        valid_until=valid_until,
        from_gstin=payload.from_gstin,
        to_gstin=payload.to_gstin,
        transporter_id=payload.transporter_id,
        transporter_name=payload.transporter_name,
        vehicle_number=payload.vehicle_number,
        approx_distance_km=payload.approx_distance_km or 150,
        status="Active"
    )
    db.add(bill)
    db.commit()
    db.refresh(bill)
    return bill
