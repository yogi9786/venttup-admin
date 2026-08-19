from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime
from app.schemas.product import ProductOut

class BOMItemSchema(BaseModel):
    id: Optional[int] = None
    raw_material_id: int
    quantity_required: float
    unit: str = "PCS"
    scrap_percentage: Optional[float] = 0.0
    unit_cost: Optional[float] = 0.0
    total_cost: Optional[float] = 0.0
    notes: Optional[str] = None
    raw_material: Optional[ProductOut] = None

    class Config:
        from_attributes = True

class BOMCreate(BaseModel):
    name: str
    finished_product_id: int
    output_quantity: float = 1.00
    unit: str = "PCS"
    version: Optional[str] = "v1.0"
    labor_cost: Optional[float] = 0.0
    overhead_cost: Optional[float] = 0.0
    notes: Optional[str] = None
    items: List[BOMItemSchema] = []

class BOMOut(BaseModel):
    id: int
    bom_number: str
    name: str
    finished_product_id: int
    output_quantity: float
    unit: str
    version: str
    total_raw_material_cost: float
    labor_cost: float
    overhead_cost: float
    total_cost: float
    is_active: bool
    is_default: bool
    notes: Optional[str] = None
    created_at: datetime
    finished_product: Optional[ProductOut] = None
    items: List[BOMItemSchema] = []

    class Config:
        from_attributes = True

class WorkOrderCreate(BaseModel):
    bom_id: int
    product_id: int
    quantity_to_produce: float
    target_warehouse_id: Optional[int] = None
    assigned_supervisor: Optional[str] = None
    machine_center: Optional[str] = None
    batch_number: Optional[str] = None

class WorkOrderOut(BaseModel):
    id: int
    work_order_number: str
    production_order_id: Optional[int] = None
    bom_id: int
    product_id: int
    target_warehouse_id: Optional[int] = None
    quantity_to_produce: float
    quantity_produced: float
    quantity_rejected: float
    status: str
    batch_number: Optional[str] = None
    assigned_supervisor: Optional[str] = None
    machine_center: Optional[str] = None
    start_time: Optional[datetime] = None
    completion_time: Optional[datetime] = None
    created_at: datetime
    product: Optional[ProductOut] = None
    bom: Optional[BOMOut] = None

    class Config:
        from_attributes = True

class QualityControlCreate(BaseModel):
    work_order_id: int
    inspector_name: str
    total_inspected: float
    quantity_passed: float
    quantity_failed: float
    status: str = "Passed" # Passed, Rejected, Conditional Pass
    defects_found: Optional[str] = None
    test_parameters: Optional[str] = None
    remarks: Optional[str] = None

class QualityControlOut(QualityControlCreate):
    id: int
    qc_number: str
    inspection_date: datetime
    created_at: datetime

    class Config:
        from_attributes = True
