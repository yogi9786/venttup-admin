from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Numeric
from sqlalchemy.orm import relationship
from app.database.base import Base

class ProductCategory(Base):
    __tablename__ = "product_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    code = Column(String(50), unique=True, nullable=True)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    products = relationship("Product", back_populates="category")

class Warehouse(Base):
    __tablename__ = "warehouses"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(150), index=True, nullable=False)
    address = Column(String(255), nullable=True)
    city = Column(String(100), nullable=True)
    state = Column(String(100), default="Maharashtra")
    country = Column(String(100), default="India")
    manager_name = Column(String(100), nullable=True)
    manager_phone = Column(String(50), nullable=True)
    is_primary = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    batches = relationship("InventoryBatch", back_populates="warehouse")

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), index=True, nullable=False)
    sku = Column(String(100), unique=True, index=True, nullable=False)
    product_code = Column(String(100), unique=True, index=True, nullable=True)
    item_type = Column(String(50), default="Finished Goods")  # Finished Goods, Raw Material, Semi-Finished / WIP, Service
    category_id = Column(Integer, ForeignKey("product_categories.id"), nullable=True)
    description = Column(Text, nullable=True)
    unit = Column(String(30), default="PCS")  # PCS, KGS, MTRS, SETS, BOX, LTRS
    image_url = Column(String(255), nullable=True)

    # Indian GST & Tax
    hsn_code = Column(String(20), index=True, default="8479") # Harmonized System of Nomenclature
    gst_rate = Column(Numeric(5, 2), default=18.00) # 0%, 5%, 12%, 18%, 28%
    is_tax_inclusive = Column(Boolean, default=False)

    # Pricing & Valuation
    selling_price = Column(Numeric(14, 2), default=0.00, nullable=False)
    purchase_price = Column(Numeric(14, 2), default=0.00, nullable=False)
    mrp = Column(Numeric(14, 2), default=0.00)

    # Stock Levels
    current_stock = Column(Numeric(14, 2), default=0.00)
    reorder_point = Column(Numeric(14, 2), default=10.00)
    min_stock = Column(Numeric(14, 2), default=5.00)
    max_stock = Column(Numeric(14, 2), default=500.00)
    lead_time_days = Column(Integer, default=7)

    # Manufacturing Specifications
    dimensions = Column(String(100), nullable=True) # e.g. 120 x 80 x 45 mm
    weight_kg = Column(Numeric(8, 3), default=0.000)
    material_grade = Column(String(100), nullable=True) # e.g. SS-316, Aluminium 6061

    status = Column(String(50), default="Active") # Active, Discontinued
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    category = relationship("ProductCategory", back_populates="products")
    batches = relationship("InventoryBatch", back_populates="product")
    movements = relationship("StockMovement", back_populates="product")
    boms = relationship("BillOfMaterials", back_populates="finished_product")

class InventoryBatch(Base):
    __tablename__ = "inventory_batches"

    id = Column(Integer, primary_key=True, index=True)
    batch_number = Column(String(100), index=True, nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id", ondelete="CASCADE"), nullable=False)
    quantity = Column(Numeric(14, 2), default=0.00, nullable=False)
    cost_per_unit = Column(Numeric(14, 2), default=0.00)
    manufacturing_date = Column(DateTime, nullable=True)
    expiry_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    product = relationship("Product", back_populates="batches")
    warehouse = relationship("Warehouse", back_populates="batches")

class StockMovement(Base):
    __tablename__ = "stock_movements"

    id = Column(Integer, primary_key=True, index=True)
    movement_number = Column(String(50), unique=True, index=True, nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    movement_type = Column(String(50), nullable=False)  # IN, OUT, ADJUSTMENT, TRANSFER, PRODUCTION_CONSUMPTION, PRODUCTION_OUTPUT
    quantity = Column(Numeric(14, 2), nullable=False)
    unit_cost = Column(Numeric(14, 2), default=0.00)
    from_warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True)
    to_warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True)
    reference_type = Column(String(50), nullable=True)  # Sales Order, Purchase Bill, Work Order, Adjustment
    reference_id = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    created_by = Column(String(100), default="System")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    product = relationship("Product", back_populates="movements")
