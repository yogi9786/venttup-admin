from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from app.database.session import get_db
from app.api.deps import get_current_user, require_permission
from app.core.permissions import Permission
from app.models.sales import DeliveryChallan, DeliveryChallanItem, SalesOrder
from app.models.customer import Customer
from app.models.product import Product
from app.models.notification import ActivityLog
from app.schemas.sales import DeliveryChallanCreate, DeliveryChallanOut
from app.services.numbering_service import get_next_sequence_number
from app.services.inventory_service import InventoryService
from app.services.email_service import BrevoEmailService

router = APIRouter()

@router.get("", response_model=List[DeliveryChallanOut])
def list_delivery_challans(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CHALLANS_MANAGE.value))
):
    query = db.query(DeliveryChallan).order_by(desc(DeliveryChallan.challan_date))
    if search:
        s = f"%{search}%"
        query = query.join(Customer).filter(
            or_(
                DeliveryChallan.challan_number.ilike(s),
                Customer.company_name.ilike(s),
                DeliveryChallan.vehicle_number.ilike(s)
            )
        )
    return query.offset(skip).limit(limit).all()

@router.post("", response_model=DeliveryChallanOut, status_code=status.HTTP_201_CREATED)
async def create_delivery_challan(
    payload: DeliveryChallanCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CHALLANS_MANAGE.value))
):
    customer = db.query(Customer).filter(Customer.id == payload.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    challan_number = get_next_sequence_number(db, "CHALLAN")
    challan = DeliveryChallan(
        challan_number=challan_number,
        sales_order_id=payload.sales_order_id,
        customer_id=customer.id,
        challan_date=payload.challan_date or datetime.now(timezone.utc),
        challan_type=payload.challan_type,
        dispatch_mode=payload.dispatch_mode,
        vehicle_number=payload.vehicle_number,
        transporter_name=payload.transporter_name,
        driver_name=payload.driver_name,
        driver_phone=payload.driver_phone,
        delivery_address=payload.delivery_address,
        status="Dispatched",
        notes=payload.notes
    )

    for it in payload.items:
        prod = db.query(Product).filter(Product.id == it.product_id).first()
        p_name = prod.name if prod else it.product_name
        hsn = prod.hsn_code if prod else it.hsn_code

        challan.items.append(DeliveryChallanItem(
            product_id=it.product_id,
            product_name=p_name,
            hsn_code=hsn,
            quantity=it.quantity,
            unit=it.unit,
            notes=it.notes
        ))

        # Deduct inventory for dispatch
        InventoryService.record_stock_movement(
            db=db,
            product_id=it.product_id,
            movement_type="OUT",
            quantity=float(it.quantity),
            reference_type="Delivery Challan",
            reference_id=challan_number,
            notes=f"Dispatched on Challan #{challan_number} to {customer.company_name}",
            created_by=current_user.full_name
        )

    db.add(challan)

    # If linked to Sales Order, update fulfillment
    if payload.sales_order_id:
        so = db.query(SalesOrder).filter(SalesOrder.id == payload.sales_order_id).first()
        if so:
            so.fulfillment_status = "Fulfilled"
            so.status = "Delivered"

    db.add(ActivityLog(
        user_name=current_user.full_name,
        action="Created & Dispatched",
        module="Delivery Challans",
        record_id=str(challan_number),
        record_number=challan_number,
        description=f"Generated Delivery Challan #{challan_number} for '{customer.company_name}', Vehicle: {payload.vehicle_number or 'N/A'}"
    ))

    db.commit()
    db.refresh(challan)

    # Trigger customer notification email
    if customer.email:
        try:
            await BrevoEmailService.send_delivery_challan_email(
                db=db,
                customer_email=customer.email,
                customer_name=customer.display_name or customer.company_name,
                challan_number=challan.challan_number,
                challan_date=challan.challan_date.strftime("%d %b %Y") if hasattr(challan.challan_date, 'strftime') else str(challan.challan_date),
                vehicle_number=challan.vehicle_number,
                driver_name=challan.driver_name
            )
        except Exception as e:
            pass

    return challan
