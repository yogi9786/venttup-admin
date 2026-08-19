from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text
from app.database.base import Base

class CompanySetting(Base):
    __tablename__ = "company_settings"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(200), nullable=False)
    legal_name = Column(String(200), nullable=True)
    gstin = Column(String(20), nullable=False)
    pan = Column(String(20), nullable=True)
    cin = Column(String(30), nullable=True)
    email = Column(String(255), nullable=False)
    phone = Column(String(50), nullable=False)
    website = Column(String(255), nullable=True)
    street_address = Column(Text, nullable=False)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    state_code = Column(String(10), default="27")
    pincode = Column(String(20), nullable=False)
    country = Column(String(100), default="India")
    currency = Column(String(10), default="INR")
    currency_symbol = Column(String(10), default="₹")
    logo_url = Column(String(255), nullable=True)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

class NumberingSequence(Base):
    __tablename__ = "numbering_sequences"

    id = Column(Integer, primary_key=True, index=True)
    module = Column(String(50), unique=True, index=True, nullable=False) # CUSTOMER, VENDOR, QUOTE, SALES_ORDER, INVOICE, PAYMENT, CHALLAN, PO, BILL, BOM, WORK_ORDER, QC
    prefix = Column(String(20), nullable=False) # e.g. CUST-, QT-, SO-, INV-, PAY-, DC-, PO-, BILL-, BOM-, WO-, QC-
    next_number = Column(Integer, default=1001)
    suffix = Column(String(20), nullable=True)
    zero_pad = Column(Integer, default=4)
