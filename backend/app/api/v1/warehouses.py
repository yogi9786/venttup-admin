from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.product import Warehouse
from app.schemas.product import WarehouseSchema

router = APIRouter()

@router.get("", response_model=List[WarehouseSchema])
def list_warehouses(db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.WAREHOUSES_MANAGE.value))):
    return db.query(Warehouse).filter(Warehouse.is_active == True).all()

@router.post("", response_model=WarehouseSchema, status_code=status.HTTP_201_CREATED)
def create_warehouse(
    payload: WarehouseSchema,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.WAREHOUSES_MANAGE.value))
):
    wh = Warehouse(
        code=payload.code,
        name=payload.name,
        address=payload.address,
        city=payload.city,
        state=payload.state,
        manager_name=payload.manager_name,
        manager_phone=payload.manager_phone,
        is_primary=payload.is_primary,
        is_active=payload.is_active
    )
    db.add(wh)
    db.commit()
    db.refresh(wh)
    return wh
