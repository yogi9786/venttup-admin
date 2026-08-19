from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Numeric
from sqlalchemy.orm import relationship
from app.database.base import Base

class PurchaseOrder(Base):
    __tablename__ = "purchase_orders"

    id = Column(Integer, primary_key=True, index=True)
    po_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. PO-1001
    vendor_id = Column(Integer, ForeignKey("vendors.id", ondelete="CASCADE"), nullable=False)
    order_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    delivery_date = Column(DateTime, nullable=True)
    reference_number = Column(String(100), nullable=True) # e.g. Vendor Quote #
    payment_terms = Column(String(50), default="Net 30")
    source_of_supply = Column(String(100), default="Maharashtra (27)")

    # Financials
    subtotal = Column(Numeric(14, 2), default=0.00)
    discount_amount = Column(Numeric(14, 2), default=0.00)
    tax_total = Column(Numeric(14, 2), default=0.00)
    total_amount = Column(Numeric(14, 2), default=0.00)
    billed_amount = Column(Numeric(14, 2), default=0.00)

    # Status
    status = Column(String(50), default="Draft") # Draft, Issued, Confirmed, Received, Cancelled
    approval_status = Column(String(50), default="Approved")
    notes = Column(Text, nullable=True)
    terms_conditions = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    vendor = relationship("Vendor", back_populates="purchase_orders")
    items = relationship("PurchaseOrderItem", back_populates="purchase_order", cascade="all, delete-orphan")
    bills = relationship("Bill", back_populates="purchase_order")

class PurchaseOrderItem(Base):
    __tablename__ = "purchase_order_items"

    id = Column(Integer, primary_key=True, index=True)
    purchase_order_id = Column(Integer, ForeignKey("purchase_orders.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(200), nullable=False)
    hsn_code = Column(String(20), nullable=True)
    quantity = Column(Numeric(14, 2), default=1.00, nullable=False)
    quantity_received = Column(Numeric(14, 2), default=0.00)
    unit = Column(String(30), default="PCS")
    unit_price = Column(Numeric(14, 2), default=0.00, nullable=False)
    discount_amount = Column(Numeric(14, 2), default=0.00)
    gst_rate = Column(Numeric(5, 2), default=18.00)
    tax_amount = Column(Numeric(14, 2), default=0.00)
    total = Column(Numeric(14, 2), default=0.00)

    purchase_order = relationship("PurchaseOrder", back_populates="items")
    product = relationship("Product")

class Bill(Base):
    __tablename__ = "bills"

    id = Column(Integer, primary_key=True, index=True)
    bill_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. BILL-1001
    vendor_bill_number = Column(String(100), nullable=True) # Vendor's invoice number
    purchase_order_id = Column(Integer, ForeignKey("purchase_orders.id"), nullable=True)
    vendor_id = Column(Integer, ForeignKey("vendors.id", ondelete="CASCADE"), nullable=False)
    bill_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    due_date = Column(DateTime, nullable=False)
    payment_terms = Column(String(50), default="Net 30")

    # Financials
    subtotal = Column(Numeric(14, 2), default=0.00)
    discount_amount = Column(Numeric(14, 2), default=0.00)
    cgst_amount = Column(Numeric(14, 2), default=0.00)
    sgst_amount = Column(Numeric(14, 2), default=0.00)
    igst_amount = Column(Numeric(14, 2), default=0.00)
    tax_total = Column(Numeric(14, 2), default=0.00)
    adjustment = Column(Numeric(14, 2), default=0.00)
    total_amount = Column(Numeric(14, 2), default=0.00)
    amount_paid = Column(Numeric(14, 2), default=0.00)
    balance_due = Column(Numeric(14, 2), default=0.00)

    # Status
    status = Column(String(50), default="Draft") # Draft, Submitted, Approved, Paid, Partially Paid, Overdue, Void
    approval_status = Column(String(50), default="Approved")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    vendor = relationship("Vendor", back_populates="bills")
    purchase_order = relationship("PurchaseOrder", back_populates="bills")
    items = relationship("BillItem", back_populates="bill", cascade="all, delete-orphan")
    debit_notes = relationship("DebitNote", back_populates="bill")

class BillItem(Base):
    __tablename__ = "bill_items"

    id = Column(Integer, primary_key=True, index=True)
    bill_id = Column(Integer, ForeignKey("bills.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(200), nullable=False)
    hsn_code = Column(String(20), nullable=True)
    quantity = Column(Numeric(14, 2), default=1.00, nullable=False)
    unit = Column(String(30), default="PCS")
    unit_price = Column(Numeric(14, 2), default=0.00, nullable=False)
    discount_amount = Column(Numeric(14, 2), default=0.00)
    gst_rate = Column(Numeric(5, 2), default=18.00)
    tax_amount = Column(Numeric(14, 2), default=0.00)
    total = Column(Numeric(14, 2), default=0.00)

    bill = relationship("Bill", back_populates="items")
    product = relationship("Product")

class PaymentMade(Base):
    __tablename__ = "payments_made"

    id = Column(Integer, primary_key=True, index=True)
    payment_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. PM-1001
    vendor_id = Column(Integer, ForeignKey("vendors.id", ondelete="CASCADE"), nullable=False)
    bill_id = Column(Integer, ForeignKey("bills.id"), nullable=True)
    payment_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    amount = Column(Numeric(14, 2), default=0.00, nullable=False)
    payment_mode = Column(String(50), default="Bank Transfer") # Bank Transfer, UPI, Cheque, Cash
    reference_number = Column(String(100), nullable=True) # e.g. UTR / Cheque #
    paid_from = Column(String(100), default="HDFC Current Account")
    notes = Column(Text, nullable=True)
    status = Column(String(50), default="Paid") # Paid, Pending
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    vendor = relationship("Vendor", back_populates="payments_made")
    bill = relationship("Bill")

class DebitNote(Base):
    __tablename__ = "debit_notes"

    id = Column(Integer, primary_key=True, index=True)
    debit_note_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. DN-1001
    vendor_id = Column(Integer, ForeignKey("vendors.id", ondelete="CASCADE"), nullable=False)
    bill_id = Column(Integer, ForeignKey("bills.id"), nullable=True)
    debit_note_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    reason = Column(String(200), default="Goods Return / Rejection")
    total_amount = Column(Numeric(14, 2), default=0.00)
    status = Column(String(50), default="Approved")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    vendor = relationship("Vendor", back_populates="debit_notes")
    bill = relationship("Bill", back_populates="debit_notes")
