from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.vendor import Vendor
from app.schemas.vendor import VendorCreate, VendorUpdate, VendorOut
from app.services.numbering_service import get_next_sequence_number

router = APIRouter()

@router.get("", response_model=List[VendorOut])
def list_vendors(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.VENDORS_MANAGE.value))
):
    query = db.query(Vendor).order_by(Vendor.company_name.asc())
    if search:
        s = f"%{search}%"
        query = query.filter(
            or_(
                Vendor.company_name.ilike(s),
                Vendor.display_name.ilike(s),
                Vendor.vendor_code.ilike(s),
                Vendor.email.ilike(s),
                Vendor.gstin.ilike(s)
            )
        )
    return query.offset(skip).limit(limit).all()

@router.post("", response_model=VendorOut, status_code=status.HTTP_201_CREATED)
def create_vendor(
    payload: VendorCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.VENDORS_MANAGE.value))
):
    code = get_next_sequence_number(db, "VENDOR")
    vendor = Vendor(
        vendor_code=code,
        salutation=payload.salutation,
        first_name=payload.first_name,
        last_name=payload.last_name,
        company_name=payload.company_name,
        display_name=payload.display_name,
        email=payload.email.lower().strip(),
        work_phone=payload.work_phone,
        mobile=payload.mobile,
        website=payload.website,
        gst_treatment=payload.gst_treatment,
        gstin=payload.gstin.upper().strip() if payload.gstin else None,
        pan=payload.pan.upper().strip() if payload.pan else None,
        source_of_supply=payload.source_of_supply,
        currency=payload.currency,
        payment_terms=payload.payment_terms,
        bank_name=payload.bank_name,
        bank_account_number=payload.bank_account_number,
        bank_ifsc=payload.bank_ifsc,
        bank_branch=payload.bank_branch,
        status=payload.status,
        notes=payload.notes,
        outstanding_payable=0.00,
        unused_credits=0.00
    )
    db.add(vendor)
    db.commit()
    db.refresh(vendor)
    return vendor

@router.get("/{vendor_id}", response_model=VendorOut)
def get_vendor(vendor_id: int, db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.VENDORS_MANAGE.value))):
    vendor = db.query(Vendor).filter(Vendor.id == vendor_id).first()
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return vendor
