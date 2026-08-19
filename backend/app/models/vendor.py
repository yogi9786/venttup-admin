from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Numeric
from sqlalchemy.orm import relationship
from app.database.base import Base

class Vendor(Base):
    __tablename__ = "vendors"

    id = Column(Integer, primary_key=True, index=True)
    vendor_code = Column(String(50), unique=True, index=True, nullable=False)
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
    gst_treatment = Column(String(100), default="Registered Business - Regular")
    gstin = Column(String(20), index=True, nullable=True)
    pan = Column(String(20), nullable=True)
    source_of_supply = Column(String(100), default="Maharashtra (27)")
    currency = Column(String(10), default="INR")
    payment_terms = Column(String(50), default="Net 30")
    outstanding_payable = Column(Numeric(14, 2), default=0.00)
    unused_credits = Column(Numeric(14, 2), default=0.00)

    # Bank Details for Payments Made
    bank_name = Column(String(100), nullable=True)
    bank_account_number = Column(String(50), nullable=True)
    bank_ifsc = Column(String(20), nullable=True)
    bank_branch = Column(String(100), nullable=True)

    status = Column(String(50), default="Active")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    purchase_orders = relationship("PurchaseOrder", back_populates="vendor")
    bills = relationship("Bill", back_populates="vendor")
    payments_made = relationship("PaymentMade", back_populates="vendor")
    debit_notes = relationship("DebitNote", back_populates="vendor")
