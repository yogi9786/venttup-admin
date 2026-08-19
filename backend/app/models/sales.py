from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Numeric
from sqlalchemy.orm import relationship
from app.database.base import Base

class Quote(Base):
    __tablename__ = "quotes"

    id = Column(Integer, primary_key=True, index=True)
    quote_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. QT-1001
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    quote_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    expiry_date = Column(DateTime, nullable=True)
    reference_number = Column(String(100), nullable=True)
    salesperson_name = Column(String(100), default="Sales Admin")
    place_of_supply = Column(String(100), default="Maharashtra (27)")

    # Financials
    subtotal = Column(Numeric(14, 2), default=0.00)
    discount_amount = Column(Numeric(14, 2), default=0.00)
    cgst_amount = Column(Numeric(14, 2), default=0.00)
    sgst_amount = Column(Numeric(14, 2), default=0.00)
    igst_amount = Column(Numeric(14, 2), default=0.00)
    tax_total = Column(Numeric(14, 2), default=0.00)
    adjustment = Column(Numeric(14, 2), default=0.00)
    total_amount = Column(Numeric(14, 2), default=0.00)

    # Status & Workflow
    status = Column(String(50), default="Draft") # Draft, Submitted, Approved, Sent, Accepted, Declined, Expired, Converted
    approval_status = Column(String(50), default="Approved") # Pending, Approved, Rejected
    customer_notes = Column(Text, nullable=True)
    terms_conditions = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    customer = relationship("Customer", back_populates="quotes")
    items = relationship("QuoteItem", back_populates="quote", cascade="all, delete-orphan")
    sales_orders = relationship("SalesOrder", back_populates="quote")

class QuoteItem(Base):
    __tablename__ = "quote_items"

    id = Column(Integer, primary_key=True, index=True)
    quote_id = Column(Integer, ForeignKey("quotes.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(200), nullable=False)
    hsn_code = Column(String(20), nullable=True)
    quantity = Column(Numeric(14, 2), default=1.00, nullable=False)
    unit = Column(String(30), default="PCS")
    unit_price = Column(Numeric(14, 2), default=0.00, nullable=False)
    discount_percentage = Column(Numeric(5, 2), default=0.00)
    discount_amount = Column(Numeric(14, 2), default=0.00)
    gst_rate = Column(Numeric(5, 2), default=18.00)
    tax_amount = Column(Numeric(14, 2), default=0.00)
    total = Column(Numeric(14, 2), default=0.00)

    quote = relationship("Quote", back_populates="items")
    product = relationship("Product")

class SalesOrder(Base):
    __tablename__ = "sales_orders"

    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. SO-1001
    quote_id = Column(Integer, ForeignKey("quotes.id"), nullable=True)
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    order_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    expected_delivery_date = Column(DateTime, nullable=True)
    reference_number = Column(String(100), nullable=True) # e.g. Customer PO #
    salesperson_name = Column(String(100), default="Sales Admin")
    delivery_method = Column(String(100), default="Standard Road Freight")
    payment_terms = Column(String(50), default="Net 30")
    place_of_supply = Column(String(100), default="Maharashtra (27)")

    # Financials
    subtotal = Column(Numeric(14, 2), default=0.00)
    discount_amount = Column(Numeric(14, 2), default=0.00)
    cgst_amount = Column(Numeric(14, 2), default=0.00)
    sgst_amount = Column(Numeric(14, 2), default=0.00)
    igst_amount = Column(Numeric(14, 2), default=0.00)
    tax_total = Column(Numeric(14, 2), default=0.00)
    adjustment = Column(Numeric(14, 2), default=0.00)
    total_amount = Column(Numeric(14, 2), default=0.00)
    invoiced_amount = Column(Numeric(14, 2), default=0.00)

    # Status
    status = Column(String(50), default="Draft") # Draft, Submitted, Confirmed, Processing, Partially Delivered, Delivered, Closed, Cancelled
    approval_status = Column(String(50), default="Approved") # Pending, Approved, Rejected
    invoicing_status = Column(String(50), default="Not Invoiced") # Not Invoiced, Partially Invoiced, Invoiced
    fulfillment_status = Column(String(50), default="Unfulfilled") # Unfulfilled, Partially Fulfilled, Fulfilled
    customer_notes = Column(Text, nullable=True)
    terms_conditions = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    customer = relationship("Customer", back_populates="sales_orders")
    quote = relationship("Quote", back_populates="sales_orders")
    items = relationship("SalesOrderItem", back_populates="sales_order", cascade="all, delete-orphan")
    invoices = relationship("Invoice", back_populates="sales_order")
    delivery_challans = relationship("DeliveryChallan", back_populates="sales_order")

class SalesOrderItem(Base):
    __tablename__ = "sales_order_items"

    id = Column(Integer, primary_key=True, index=True)
    sales_order_id = Column(Integer, ForeignKey("sales_orders.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(200), nullable=False)
    hsn_code = Column(String(20), nullable=True)
    quantity = Column(Numeric(14, 2), default=1.00, nullable=False)
    quantity_delivered = Column(Numeric(14, 2), default=0.00)
    quantity_invoiced = Column(Numeric(14, 2), default=0.00)
    unit = Column(String(30), default="PCS")
    unit_price = Column(Numeric(14, 2), default=0.00, nullable=False)
    discount_percentage = Column(Numeric(5, 2), default=0.00)
    discount_amount = Column(Numeric(14, 2), default=0.00)
    gst_rate = Column(Numeric(5, 2), default=18.00)
    tax_amount = Column(Numeric(14, 2), default=0.00)
    total = Column(Numeric(14, 2), default=0.00)

    sales_order = relationship("SalesOrder", back_populates="items")
    product = relationship("Product")

class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. INV-1001
    sales_order_id = Column(Integer, ForeignKey("sales_orders.id"), nullable=True)
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    invoice_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    due_date = Column(DateTime, nullable=False)
    reference_number = Column(String(100), nullable=True)
    salesperson_name = Column(String(100), default="Sales Admin")
    place_of_supply = Column(String(100), default="Maharashtra (27)")
    payment_terms = Column(String(50), default="Net 30")

    # Financials & GST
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
    status = Column(String(50), default="Draft") # Draft, Submitted, Approved, Sent, Partially Paid, Paid, Overdue, Void
    approval_status = Column(String(50), default="Approved") # Pending, Approved, Rejected
    email_sent = Column(Boolean, default=False)
    email_sent_at = Column(DateTime, nullable=True)
    customer_notes = Column(Text, nullable=True)
    terms_conditions = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    customer = relationship("Customer", back_populates="invoices")
    sales_order = relationship("SalesOrder", back_populates="invoices")
    items = relationship("InvoiceItem", back_populates="invoice", cascade="all, delete-orphan")
    allocations = relationship("PaymentAllocation", back_populates="invoice")
    credit_notes = relationship("CreditNote", back_populates="invoice")
    eway_bills = relationship("EwayBill", back_populates="invoice")

class InvoiceItem(Base):
    __tablename__ = "invoice_items"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(200), nullable=False)
    hsn_code = Column(String(20), nullable=True)
    quantity = Column(Numeric(14, 2), default=1.00, nullable=False)
    unit = Column(String(30), default="PCS")
    unit_price = Column(Numeric(14, 2), default=0.00, nullable=False)
    discount_percentage = Column(Numeric(5, 2), default=0.00)
    discount_amount = Column(Numeric(14, 2), default=0.00)
    gst_rate = Column(Numeric(5, 2), default=18.00)
    cgst_rate = Column(Numeric(5, 2), default=9.00)
    sgst_rate = Column(Numeric(5, 2), default=9.00)
    igst_rate = Column(Numeric(5, 2), default=0.00)
    cgst_amount = Column(Numeric(14, 2), default=0.00)
    sgst_amount = Column(Numeric(14, 2), default=0.00)
    igst_amount = Column(Numeric(14, 2), default=0.00)
    tax_amount = Column(Numeric(14, 2), default=0.00)
    total = Column(Numeric(14, 2), default=0.00)

    invoice = relationship("Invoice", back_populates="items")
    product = relationship("Product")

class RecurringInvoice(Base):
    __tablename__ = "recurring_invoices"

    id = Column(Integer, primary_key=True, index=True)
    profile_name = Column(String(150), nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    frequency = Column(String(50), default="Monthly") # Weekly, Monthly, Quarterly, Yearly
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=True)
    last_generated_date = Column(DateTime, nullable=True)
    next_invoice_date = Column(DateTime, nullable=False)
    never_expires = Column(Boolean, default=True)
    total_cycles = Column(Integer, default=12)
    completed_cycles = Column(Integer, default=0)
    total_amount = Column(Numeric(14, 2), default=0.00)
    status = Column(String(50), default="Active") # Active, Paused, Stopped
    auto_send_email = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    customer = relationship("Customer")

class DeliveryChallan(Base):
    __tablename__ = "delivery_challans"

    id = Column(Integer, primary_key=True, index=True)
    challan_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. DC-1001
    sales_order_id = Column(Integer, ForeignKey("sales_orders.id"), nullable=True)
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    challan_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    challan_type = Column(String(50), default="Supply on Sale") # Supply on Sale, Job Work, For Approval, Others
    dispatch_mode = Column(String(100), default="Road")
    vehicle_number = Column(String(50), nullable=True)
    transporter_name = Column(String(100), nullable=True)
    driver_name = Column(String(100), nullable=True)
    driver_phone = Column(String(50), nullable=True)
    delivery_address = Column(Text, nullable=False)
    status = Column(String(50), default="Draft") # Draft, Prepared, Dispatched, Delivered, Cancelled
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    customer = relationship("Customer", back_populates="delivery_challans")
    sales_order = relationship("SalesOrder", back_populates="delivery_challans")
    items = relationship("DeliveryChallanItem", back_populates="challan", cascade="all, delete-orphan")

class DeliveryChallanItem(Base):
    __tablename__ = "delivery_challan_items"

    id = Column(Integer, primary_key=True, index=True)
    challan_id = Column(Integer, ForeignKey("delivery_challans.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(200), nullable=False)
    hsn_code = Column(String(20), nullable=True)
    quantity = Column(Numeric(14, 2), default=1.00, nullable=False)
    unit = Column(String(30), default="PCS")
    notes = Column(String(255), nullable=True)

    challan = relationship("DeliveryChallan", back_populates="items")
    product = relationship("Product")

class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    payment_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. PAY-1001
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    payment_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    amount = Column(Numeric(14, 2), default=0.00, nullable=False)
    unused_amount = Column(Numeric(14, 2), default=0.00)
    payment_mode = Column(String(50), default="Bank Transfer") # Bank Transfer, UPI, Cheque, Cash, Credit Card
    reference_number = Column(String(100), nullable=True) # e.g. UTR / NEFT reference
    deposit_to = Column(String(100), default="HDFC Current Account")
    notes = Column(Text, nullable=True)
    status = Column(String(50), default="Received") # Received, Pending Clearance, Bounced, Refunded
    approval_status = Column(String(50), default="Approved")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    customer = relationship("Customer", back_populates="payments")
    allocations = relationship("PaymentAllocation", back_populates="payment", cascade="all, delete-orphan")

class PaymentAllocation(Base):
    __tablename__ = "payment_allocations"

    id = Column(Integer, primary_key=True, index=True)
    payment_id = Column(Integer, ForeignKey("payments.id", ondelete="CASCADE"), nullable=False)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False)
    allocated_amount = Column(Numeric(14, 2), default=0.00, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    payment = relationship("Payment", back_populates="allocations")
    invoice = relationship("Invoice", back_populates="allocations")

class CreditNote(Base):
    __tablename__ = "credit_notes"

    id = Column(Integer, primary_key=True, index=True)
    credit_note_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. CN-1001
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=True)
    credit_note_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    reason = Column(String(200), default="Goods Return") # Goods Return, Rate Difference, Defective Product, Rebate
    subtotal = Column(Numeric(14, 2), default=0.00)
    tax_total = Column(Numeric(14, 2), default=0.00)
    total_amount = Column(Numeric(14, 2), default=0.00)
    remaining_balance = Column(Numeric(14, 2), default=0.00)
    status = Column(String(50), default="Draft") # Draft, Submitted, Approved, Closed, Void
    approval_status = Column(String(50), default="Approved")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    customer = relationship("Customer", back_populates="credit_notes")
    invoice = relationship("Invoice", back_populates="credit_notes")
    items = relationship("CreditNoteItem", back_populates="credit_note", cascade="all, delete-orphan")

class CreditNoteItem(Base):
    __tablename__ = "credit_note_items"

    id = Column(Integer, primary_key=True, index=True)
    credit_note_id = Column(Integer, ForeignKey("credit_notes.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(200), nullable=False)
    quantity = Column(Numeric(14, 2), default=1.00, nullable=False)
    unit_price = Column(Numeric(14, 2), default=0.00, nullable=False)
    gst_rate = Column(Numeric(5, 2), default=18.00)
    tax_amount = Column(Numeric(14, 2), default=0.00)
    total = Column(Numeric(14, 2), default=0.00)

    credit_note = relationship("CreditNote", back_populates="items")
    product = relationship("Product")

class EwayBill(Base):
    __tablename__ = "eway_bills"

    id = Column(Integer, primary_key=True, index=True)
    eway_bill_number = Column(String(50), unique=True, index=True, nullable=False)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=True)
    generated_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    valid_until = Column(DateTime, nullable=True)
    from_gstin = Column(String(20), nullable=False)
    to_gstin = Column(String(20), nullable=False)
    transporter_id = Column(String(50), nullable=True)
    transporter_name = Column(String(100), nullable=True)
    vehicle_number = Column(String(50), nullable=False)
    approx_distance_km = Column(Integer, default=150)
    status = Column(String(50), default="Active") # Active, Cancelled, Expired
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    invoice = relationship("Invoice", back_populates="eway_bills")
