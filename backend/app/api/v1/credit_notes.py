from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.sales import CreditNote, CreditNoteItem, Invoice
from app.models.customer import Customer
from app.models.product import Product
from app.models.notification import ActivityLog
from app.schemas.sales import CreditNoteCreate, CreditNoteOut
from app.services.numbering_service import get_next_sequence_number
from app.services.inventory_service import InventoryService
from app.services.email_service import BrevoEmailService

router = APIRouter()

@router.get("", response_model=List[CreditNoteOut])
def list_credit_notes(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CREDIT_NOTES_MANAGE.value))
):
    return db.query(CreditNote).order_by(desc(CreditNote.credit_note_date)).offset(skip).limit(limit).all()

@router.post("", response_model=CreditNoteOut, status_code=status.HTTP_201_CREATED)
async def create_credit_note(
    payload: CreditNoteCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CREDIT_NOTES_MANAGE.value))
):
    customer = db.query(Customer).filter(Customer.id == payload.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    cn_number = get_next_sequence_number(db, "CREDIT_NOTE")
    subtotal = 0.0
    tax_total = 0.0

    items_to_add = []
    for it in payload.items:
        prod = db.query(Product).filter(Product.id == it.product_id).first()
        p_name = prod.name if prod else it.product_name
        
        line_sub = float(it.quantity) * float(it.unit_price)
        line_tax = line_sub * (float(it.gst_rate or 18.0) / 100.0)
        line_tot = line_sub + line_tax

        subtotal += line_sub
        tax_total += line_tax

        items_to_add.append(CreditNoteItem(
            product_id=it.product_id,
            product_name=p_name,
            quantity=it.quantity,
            unit_price=it.unit_price,
            gst_rate=it.gst_rate,
            tax_amount=line_tax,
            total=line_tot
        ))

        # Restock returned goods
        InventoryService.record_stock_movement(
            db=db,
            product_id=it.product_id,
            movement_type="IN",
            quantity=float(it.quantity),
            reference_type="Credit Note",
            reference_id=cn_number,
            notes=f"Returned under Credit Note #{cn_number}",
            created_by=current_user.full_name
        )

    total_amount = subtotal + tax_total

    cn = CreditNote(
        credit_note_number=cn_number,
        customer_id=customer.id,
        invoice_id=payload.invoice_id,
        credit_note_date=payload.credit_note_date or datetime.now(timezone.utc),
        reason=payload.reason or "Goods Return",
        subtotal=subtotal,
        tax_total=tax_total,
        total_amount=total_amount,
        remaining_balance=total_amount,
        status="Approved",
        approval_status="Approved",
        notes=payload.notes
    )
    cn.items = items_to_add

    # Update customer balances
    customer.unused_credits = float(customer.unused_credits or 0) + total_amount

    db.add(cn)
    db.commit()
    db.refresh(cn)

    # Trigger customer notification email
    if customer.email:
        try:
            await BrevoEmailService.send_credit_note_email(
                db=db,
                customer_email=customer.email,
                customer_name=customer.display_name or customer.company_name,
                credit_note_number=cn.credit_note_number,
                credit_date=cn.credit_note_date.strftime("%d %b %Y") if hasattr(cn.credit_note_date, 'strftime') else str(cn.credit_note_date),
                credit_amount=f"₹{cn.total_amount:,.2f}",
                reason=cn.reason
            )
        except Exception as e:
            pass

    return cn
