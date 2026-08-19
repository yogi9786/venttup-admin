from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.purchase import PurchaseOrder, PurchaseOrderItem, Bill, BillItem
from app.models.vendor import Vendor
from app.models.product import Product
from app.schemas.purchase import PurchaseOrderCreate, PurchaseOrderOut, BillCreate, BillOut
from app.services.numbering_service import get_next_sequence_number
from app.services.inventory_service import InventoryService

router = APIRouter()

@router.get("", response_model=List[PurchaseOrderOut])
def list_purchase_orders(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.PURCHASE_ORDERS_MANAGE.value))
):
    query = db.query(PurchaseOrder).order_by(desc(PurchaseOrder.order_date))
    if search:
        s = f"%{search}%"
        query = query.join(Vendor).filter(
            or_(
                PurchaseOrder.po_number.ilike(s),
                Vendor.company_name.ilike(s),
                PurchaseOrder.reference_number.ilike(s)
            )
        )
    return query.offset(skip).limit(limit).all()

@router.post("", response_model=PurchaseOrderOut, status_code=status.HTTP_201_CREATED)
def create_purchase_order(
    payload: PurchaseOrderCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.PURCHASE_ORDERS_MANAGE.value))
):
    vendor = db.query(Vendor).filter(Vendor.id == payload.vendor_id).first()
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")

    po_number = get_next_sequence_number(db, "PO")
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

        items_to_add.append(PurchaseOrderItem(
            product_id=it.product_id,
            product_name=p_name,
            hsn_code=hsn,
            quantity=it.quantity,
            quantity_received=0.0,
            unit=it.unit,
            unit_price=it.unit_price,
            discount_amount=it.discount_amount or 0.0,
            gst_rate=it.gst_rate or 18.0,
            tax_amount=line_tax,
            total=line_tot
        ))

    total_amount = subtotal + tax_total

    po = PurchaseOrder(
        po_number=po_number,
        vendor_id=vendor.id,
        order_date=payload.order_date or datetime.now(timezone.utc),
        delivery_date=payload.delivery_date,
        reference_number=payload.reference_number,
        payment_terms=payload.payment_terms or vendor.payment_terms,
        source_of_supply=payload.source_of_supply or vendor.source_of_supply,
        subtotal=subtotal,
        discount_amount=0.0,
        tax_total=tax_total,
        total_amount=total_amount,
        billed_amount=0.0,
        status="Issued",
        approval_status="Approved",
        notes=payload.notes,
        terms_conditions=payload.terms_conditions
    )
    po.items = items_to_add
    db.add(po)
    db.commit()
    db.refresh(po)
    return po

@router.get("/{po_id}", response_model=PurchaseOrderOut)
def get_purchase_order(po_id: int, db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.PURCHASE_ORDERS_MANAGE.value))):
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase Order not found")
    return po

@router.post("/{po_id}/convert-to-bill")
def convert_po_to_bill(
    po_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.BILLS_MANAGE.value))
):
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase Order not found")

    from datetime import timedelta
    bill_number = get_next_sequence_number(db, "BILL")
    bill = Bill(
        bill_number=bill_number,
        purchase_order_id=po.id,
        vendor_id=po.vendor_id,
        bill_date=datetime.now(timezone.utc),
        due_date=datetime.now(timezone.utc) + timedelta(days=30),
        payment_terms=po.payment_terms,
        subtotal=po.subtotal,
        discount_amount=po.discount_amount,
        cgst_amount=po.tax_total / 2.0,
        sgst_amount=po.tax_total / 2.0,
        igst_amount=0.0,
        tax_total=po.tax_total,
        total_amount=po.total_amount,
        amount_paid=0.0,
        balance_due=po.total_amount,
        status="Approved",
        approval_status="Approved",
        notes=po.notes
    )

    for it in po.items:
        bill.items.append(BillItem(
            product_id=it.product_id,
            product_name=it.product_name,
            hsn_code=it.hsn_code,
            quantity=it.quantity,
            unit=it.unit,
            unit_price=it.unit_price,
            discount_amount=it.discount_amount,
            gst_rate=it.gst_rate,
            tax_amount=it.tax_amount,
            total=it.total
        ))
        it.quantity_received = it.quantity

        # Increase inventory for received materials
        InventoryService.record_stock_movement(
            db=db,
            product_id=it.product_id,
            movement_type="IN",
            quantity=float(it.quantity),
            unit_cost=float(it.unit_price),
            reference_type="Vendor Bill",
            reference_id=bill_number,
            notes=f"Received on Bill #{bill_number} from {po.vendor.company_name}",
            created_by=current_user.full_name
        )

    po.status = "Received"
    po.billed_amount = po.total_amount

    # Update vendor payable
    po.vendor.outstanding_payable = float(po.vendor.outstanding_payable or 0) + float(bill.total_amount)

    db.add(bill)
    db.commit()
    db.refresh(bill)
    return {"message": f"Successfully created Bill #{bill.bill_number}", "bill_id": bill.id}
