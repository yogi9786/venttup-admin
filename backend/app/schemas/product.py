from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime

class CategorySchema(BaseModel):
    id: Optional[int] = None
    name: str
    code: Optional[str] = None
    description: Optional[str] = None
    is_active: bool = True

    class Config:
        from_attributes = True

class WarehouseSchema(BaseModel):
    id: Optional[int] = None
    code: str
    name: str
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = "Maharashtra"
    manager_name: Optional[str] = None
    manager_phone: Optional[str] = None
    is_primary: bool = False
    is_active: bool = True

    class Config:
        from_attributes = True

class ProductBase(BaseModel):
    name: str
    sku: str
    product_code: Optional[str] = None
    item_type: str = "Finished Goods" # Finished Goods, Raw Material, Semi-Finished / WIP, Service
    category_id: Optional[int] = None
    description: Optional[str] = None
    unit: str = "PCS"
    image_url: Optional[str] = None
    hsn_code: str = "8479"
    gst_rate: float = 18.00
    is_tax_inclusive: bool = False
    selling_price: float = 0.00
    purchase_price: float = 0.00
    mrp: Optional[float] = 0.00
    current_stock: float = 0.00
    reorder_point: float = 10.00
    min_stock: float = 5.00
    max_stock: float = 500.00
    lead_time_days: int = 7
    dimensions: Optional[str] = None
    weight_kg: Optional[float] = 0.0
    material_grade: Optional[str] = None
    status: str = "Active"

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    category_id: Optional[int] = None
    description: Optional[str] = None
    unit: Optional[str] = None
    hsn_code: Optional[str] = None
    gst_rate: Optional[float] = None
    selling_price: Optional[float] = None
    purchase_price: Optional[float] = None
    current_stock: Optional[float] = None
    reorder_point: Optional[float] = None
    status: Optional[str] = None

class ProductOut(ProductBase):
    id: int
    created_at: datetime
    updated_at: datetime
    category: Optional[CategorySchema] = None

    class Config:
        from_attributes = True

class StockMovementCreate(BaseModel):
    product_id: int
    movement_type: str # IN, OUT, ADJUSTMENT, TRANSFER
    quantity: float
    unit_cost: Optional[float] = 0.0
    from_warehouse_id: Optional[int] = None
    to_warehouse_id: Optional[int] = None
    reference_type: Optional[str] = "Manual Adjustment"
    reference_id: Optional[str] = None
    notes: Optional[str] = None

class StockMovementOut(BaseModel):
    id: int
    movement_number: str
    product_id: int
    movement_type: str
    quantity: float
    unit_cost: float
    from_warehouse_id: Optional[int] = None
    to_warehouse_id: Optional[int] = None
    reference_type: Optional[str] = None
    reference_id: Optional[str] = None
    notes: Optional[str] = None
    created_by: str
    created_at: datetime
    product: Optional[ProductOut] = None

    class Config:
        from_attributes = True
