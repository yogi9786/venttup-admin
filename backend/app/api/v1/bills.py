from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.purchase import Bill, BillItem, PaymentMade
from app.models.vendor import Vendor
from app.models.product import Product
from app.schemas.purchase import BillCreate, BillOut, PaymentMadeCreate, PaymentMadeOut
from app.services.numbering_service import get_next_sequence_number
from app.services.inventory_service import InventoryService

router = APIRouter()

@router.get("", response_model=List[BillOut])
def list_bills(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    vendor_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.BILLS_MANAGE.value))
):
    query = db.query(Bill).order_by(desc(Bill.bill_date))
    if vendor_id:
        query = query.filter(Bill.vendor_id == vendor_id)
    if search:
        s = f"%{search}%"
        query = query.join(Vendor).filter(
            or_(
                Bill.bill_number.ilike(s),
                Vendor.company_name.ilike(s),
                Bill.vendor_bill_number.ilike(s)
            )
        )
    return query.offset(skip).limit(limit).all()

@router.post("", response_model=BillOut, status_code=status.HTTP_201_CREATED)
def create_bill(
    payload: BillCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.BILLS_MANAGE.value))
):
    vendor = db.query(Vendor).filter(Vendor.id == payload.vendor_id).first()
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")

    bill_number = get_next_sequence_number(db, "BILL")
    subtotal = 0.0
    tax_total = 0.0

    items_to_add = []
    for it in payload.items:
        prod = db.query(Product).filter(Product.id == it.product_id).first()
        p_name = prod.name if prod else it.product_name
        hsn = prod.hsn_code if prod else it.hsn_code

        line_sub = float(it.quantity) * float(it.unit_price)
        line_tax = line_sub * (float(it.gst_rate or 18.0) / 100.0)
        line_tot = line_sub + line_tax

        subtotal += line_sub
        tax_total += line_tax

        items_to_add.append(BillItem(
            product_id=it.product_id,
            product_name=p_name,
            hsn_code=hsn,
            quantity=it.quantity,
            unit=it.unit,
            unit_price=it.unit_price,
            discount_amount=it.discount_amount or 0.0,
            gst_rate=it.gst_rate or 18.0,
            tax_amount=line_tax,
            total=line_tot
        ))

        # Restock items
        InventoryService.record_stock_movement(
            db=db,
            product_id=it.product_id,
            movement_type="IN",
            quantity=float(it.quantity),
            unit_cost=float(it.unit_price),
            reference_type="Direct Bill",
            reference_id=bill_number,
            notes=f"Procured from {vendor.company_name}",
            created_by=current_user.full_name
        )

    total_amount = subtotal + tax_total

    bill = Bill(
        bill_number=bill_number,
        vendor_bill_number=payload.vendor_bill_number,
        purchase_order_id=payload.purchase_order_id,
        vendor_id=vendor.id,
        bill_date=payload.bill_date or datetime.now(timezone.utc),
        due_date=payload.due_date,
        payment_terms=payload.payment_terms or vendor.payment_terms,
        subtotal=subtotal,
        discount_amount=0.0,
        cgst_amount=tax_total / 2.0,
        sgst_amount=tax_total / 2.0,
        igst_amount=0.0,
        tax_total=tax_total,
        total_amount=total_amount,
        amount_paid=0.0,
        balance_due=total_amount,
        status="Approved",
        approval_status="Approved",
        notes=payload.notes
    )
    bill.items = items_to_add

    # Update vendor payables
    vendor.outstanding_payable = float(vendor.outstanding_payable or 0) + total_amount

    db.add(bill)
    db.commit()
    db.refresh(bill)
    return bill

@router.get("/{bill_id}", response_model=BillOut)
def get_bill(bill_id: int, db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.BILLS_MANAGE.value))):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    return bill
