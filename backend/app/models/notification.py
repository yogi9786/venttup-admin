from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database.base import Base

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50), default="Info") # Order, Payment, Approval, LowStock, System, Invoice
    link_url = Column(String(255), nullable=True)
    is_read = Column(Boolean, default=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True) # Null for all admins
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_name = Column(String(100), default="System Admin")
    action = Column(String(100), nullable=False) # Created, Updated, Deleted, Approved, Rejected, Sent Email, Received Payment
    module = Column(String(50), nullable=False) # Customers, Quotes, Sales Orders, Invoices, Manufacturing, Approvals
    record_id = Column(String(100), nullable=True)
    record_number = Column(String(100), nullable=True)
    description = Column(Text, nullable=False)
    ip_address = Column(String(50), default="127.0.0.1")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="activity_logs")
