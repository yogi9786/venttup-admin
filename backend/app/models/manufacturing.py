from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Numeric
from sqlalchemy.orm import relationship
from app.database.base import Base

class BillOfMaterials(Base):
    __tablename__ = "bill_of_materials"

    id = Column(Integer, primary_key=True, index=True)
    bom_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. BOM-001
    name = Column(String(200), nullable=False)
    finished_product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    output_quantity = Column(Numeric(14, 2), default=1.00, nullable=False)
    unit = Column(String(30), default="PCS")
    version = Column(String(20), default="v1.0")
    total_raw_material_cost = Column(Numeric(14, 2), default=0.00)
    labor_cost = Column(Numeric(14, 2), default=0.00)
    overhead_cost = Column(Numeric(14, 2), default=0.00)
    total_cost = Column(Numeric(14, 2), default=0.00)
    is_active = Column(Boolean, default=True)
    is_default = Column(Boolean, default=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    finished_product = relationship("Product", back_populates="boms")
    items = relationship("BOMItem", back_populates="bom", cascade="all, delete-orphan")
    work_orders = relationship("WorkOrder", back_populates="bom")

class BOMItem(Base):
    __tablename__ = "bom_items"

    id = Column(Integer, primary_key=True, index=True)
    bom_id = Column(Integer, ForeignKey("bill_of_materials.id", ondelete="CASCADE"), nullable=False)
    raw_material_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity_required = Column(Numeric(14, 4), nullable=False)
    unit = Column(String(30), default="PCS")
    scrap_percentage = Column(Numeric(5, 2), default=0.00)
    unit_cost = Column(Numeric(14, 2), default=0.00)
    total_cost = Column(Numeric(14, 2), default=0.00)
    notes = Column(String(255), nullable=True)

    bom = relationship("BillOfMaterials", back_populates="items")
    raw_material = relationship("Product")

class ProductionOrder(Base):
    __tablename__ = "production_orders"

    id = Column(Integer, primary_key=True, index=True)
    production_order_number = Column(String(50), unique=True, index=True, nullable=False)
    title = Column(String(200), nullable=False)
    planned_start_date = Column(DateTime, nullable=True)
    planned_end_date = Column(DateTime, nullable=True)
    actual_start_date = Column(DateTime, nullable=True)
    actual_end_date = Column(DateTime, nullable=True)
    status = Column(String(50), default="Draft") # Draft, Confirmed, In Progress, Completed, Cancelled
    priority = Column(String(30), default="Medium") # Low, Medium, High, Urgent
    reference_sales_order_id = Column(Integer, nullable=True)
    notes = Column(Text, nullable=True)
    created_by = Column(String(100), default="Admin")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    work_orders = relationship("WorkOrder", back_populates="production_order")

class WorkOrder(Base):
    __tablename__ = "work_orders"

    id = Column(Integer, primary_key=True, index=True)
    work_order_number = Column(String(50), unique=True, index=True, nullable=False)
    production_order_id = Column(Integer, ForeignKey("production_orders.id", ondelete="CASCADE"), nullable=True)
    bom_id = Column(Integer, ForeignKey("bill_of_materials.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    target_warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True)
    quantity_to_produce = Column(Numeric(14, 2), nullable=False)
    quantity_produced = Column(Numeric(14, 2), default=0.00)
    quantity_rejected = Column(Numeric(14, 2), default=0.00)
    status = Column(String(50), default="Planned") # Planned, In Progress, Quality Check, Completed, Cancelled
    batch_number = Column(String(100), nullable=True)
    assigned_supervisor = Column(String(100), nullable=True)
    machine_center = Column(String(100), nullable=True) # e.g. CNC Milling Machine #3
    start_time = Column(DateTime, nullable=True)
    completion_time = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    production_order = relationship("ProductionOrder", back_populates="work_orders")
    bom = relationship("BillOfMaterials", back_populates="work_orders")
    product = relationship("Product")
    consumptions = relationship("MaterialConsumption", back_populates="work_order", cascade="all, delete-orphan")
    qc_records = relationship("QualityControl", back_populates="work_order", cascade="all, delete-orphan")

class MaterialConsumption(Base):
    __tablename__ = "material_consumptions"

    id = Column(Integer, primary_key=True, index=True)
    work_order_id = Column(Integer, ForeignKey("work_orders.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True)
    quantity_planned = Column(Numeric(14, 4), nullable=False)
    quantity_consumed = Column(Numeric(14, 4), default=0.00)
    unit = Column(String(30), default="PCS")
    consumed_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    work_order = relationship("WorkOrder", back_populates="consumptions")
    product = relationship("Product")

class QualityControl(Base):
    __tablename__ = "quality_control"

    id = Column(Integer, primary_key=True, index=True)
    qc_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. QC-001
    work_order_id = Column(Integer, ForeignKey("work_orders.id", ondelete="CASCADE"), nullable=False)
    inspector_name = Column(String(100), nullable=False)
    inspection_date = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    total_inspected = Column(Numeric(14, 2), nullable=False)
    quantity_passed = Column(Numeric(14, 2), default=0.00)
    quantity_failed = Column(Numeric(14, 2), default=0.00)
    status = Column(String(50), default="Passed") # Passed, Rejected, Conditional Pass
    defects_found = Column(Text, nullable=True) # e.g. Surface scratch, Tolerance mismatch > 0.05mm
    test_parameters = Column(Text, nullable=True) # e.g. Hardness: 45 HRC, Tensile: 650 MPa
    remarks = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    work_order = relationship("WorkOrder", back_populates="qc_records")
