from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime, Text, Numeric
from app.database.base import Base

class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size_kb = Column(Numeric(10, 2), default=0.0)
    file_type = Column(String(100), default="application/pdf")
    category = Column(String(100), default="Invoice") # Invoice, PO, Contract, Compliance, Drawing, Test Report
    related_module = Column(String(50), nullable=True) # Customers, Sales Orders, Invoices, Manufacturing
    related_id = Column(Integer, nullable=True)
    uploaded_by = Column(String(100), default="Admin")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
