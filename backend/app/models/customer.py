from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Numeric
from sqlalchemy.orm import relationship
from app.database.base import Base

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    customer_code = Column(String(50), unique=True, index=True, nullable=False)
    customer_type = Column(String(50), default="Business")  # Business, Individual
    salutation = Column(String(20), nullable=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=True)
    company_name = Column(String(200), index=True, nullable=False)
    display_name = Column(String(200), index=True, nullable=False)
    email = Column(String(255), index=True, nullable=False)
    work_phone = Column(String(50), nullable=True)
    mobile = Column(String(50), nullable=True)
    website = Column(String(255), nullable=True)

    # Indian GST & Financial Info
    gst_treatment = Column(String(100), default="Registered Business - Regular") # Registered Regular, Composition, Unregistered, Overseas, SEZ
    gstin = Column(String(20), index=True, nullable=True)
    pan = Column(String(20), nullable=True)
    place_of_supply = Column(String(100), default="Maharashtra (27)")
    currency = Column(String(10), default="INR")
    payment_terms = Column(String(50), default="Net 30")  # Due on Receipt, Net 15, Net 30, Net 60
    credit_limit = Column(Numeric(14, 2), default=500000.00)
    outstanding_receivable = Column(Numeric(14, 2), default=0.00)
    unused_credits = Column(Numeric(14, 2), default=0.00)

    # Status & Notes
    status = Column(String(50), default="Active")  # Active, Inactive
    portal_access = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    addresses = relationship("CustomerAddress", back_populates="customer", cascade="all, delete-orphan")
    contacts = relationship("CustomerContact", back_populates="customer", cascade="all, delete-orphan")
    quotes = relationship("Quote", back_populates="customer")
    sales_orders = relationship("SalesOrder", back_populates="customer")
    invoices = relationship("Invoice", back_populates="customer")
    payments = relationship("Payment", back_populates="customer")
    credit_notes = relationship("CreditNote", back_populates="customer")
    delivery_challans = relationship("DeliveryChallan", back_populates="customer")

class CustomerAddress(Base):
    __tablename__ = "customer_addresses"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    address_type = Column(String(20), default="Billing")  # Billing, Shipping
    attention = Column(String(100), nullable=True)
    street1 = Column(String(255), nullable=False)
    street2 = Column(String(255), nullable=True)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    state_code = Column(String(10), nullable=True)
    zip_code = Column(String(20), nullable=False)
    country = Column(String(100), default="India")
    phone = Column(String(50), nullable=True)
    is_default = Column(Boolean, default=True)

    customer = relationship("Customer", back_populates="addresses")

class CustomerContact(Base):
    __tablename__ = "customer_contacts"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    salutation = Column(String(20), nullable=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=True)
    email = Column(String(255), nullable=False)
    work_phone = Column(String(50), nullable=True)
    mobile = Column(String(50), nullable=True)
    department = Column(String(100), nullable=True)
    designation = Column(String(100), nullable=True)
    is_primary = Column(Boolean, default=False)

    customer = relationship("Customer", back_populates="contacts")
