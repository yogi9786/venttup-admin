from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.product import StockMovement, Product
from app.schemas.product import StockMovementCreate, StockMovementOut
from app.services.inventory_service import InventoryService

router = APIRouter()

@router.get("/movements", response_model=List[StockMovementOut])
def list_stock_movements(
    skip: int = 0,
    limit: int = 50,
    product_id: Optional[int] = None,
    movement_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.INVENTORY_MANAGE.value))
):
    query = db.query(StockMovement).order_by(desc(StockMovement.created_at))
    if product_id:
        query = query.filter(StockMovement.product_id == product_id)
    if movement_type and movement_type != "All":
        query = query.filter(StockMovement.movement_type == movement_type)

    return query.offset(skip).limit(limit).all()

@router.post("/adjustments", response_model=StockMovementOut, status_code=status.HTTP_201_CREATED)
def create_stock_adjustment(
    payload: StockMovementCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.INVENTORY_MANAGE.value))
):
    """Adjust product stock quantity and log reason."""
    movement = InventoryService.record_stock_movement(
        db=db,
        product_id=payload.product_id,
        movement_type=payload.movement_type, # IN, OUT, ADJUSTMENT
        quantity=payload.quantity,
        unit_cost=payload.unit_cost or 0.0,
        from_warehouse_id=payload.from_warehouse_id,
        to_warehouse_id=payload.to_warehouse_id,
        reference_type=payload.reference_type or "Manual Physical Count",
        reference_id=payload.reference_id or "ADJ-COUNT",
        notes=payload.notes,
        created_by=current_user.full_name
    )
    return movement
