from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text
from app.database.base import Base

class EmailTemplate(Base):
    __tablename__ = "email_templates"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, index=True, nullable=False) # e.g. QUOTE_CREATED, SO_APPROVED, INV_SENT
    name = Column(String(150), nullable=False)
    subject = Column(String(255), nullable=False)
    body_html = Column(Text, nullable=False)
    is_system = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class EmailLog(Base):
    __tablename__ = "email_logs"

    id = Column(Integer, primary_key=True, index=True)
    recipient_email = Column(String(255), index=True, nullable=False)
    recipient_name = Column(String(150), nullable=True)
    subject = Column(String(255), nullable=False)
    template_code = Column(String(50), nullable=True)
    module = Column(String(50), nullable=True) # Quotes, Sales Orders, Invoices, Delivery Challans, Payments
    record_number = Column(String(100), nullable=True) # e.g. SO-1001, INV-1001
    status = Column(String(50), default="Sent") # Sent, Delivered, Opened, Failed, Queued
    brevo_message_id = Column(String(100), nullable=True)
    error_message = Column(Text, nullable=True)
    sent_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
