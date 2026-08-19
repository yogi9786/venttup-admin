from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Numeric
from sqlalchemy.orm import relationship
from app.database.base import Base

class Approval(Base):
    __tablename__ = "approvals"

    id = Column(Integer, primary_key=True, index=True)
    approval_code = Column(String(50), unique=True, index=True, nullable=False) # e.g. APR-1001
    module = Column(String(50), nullable=False) # Quote, Sales Order, Invoice, Credit Note, Work Order, Delivery Challan
    record_id = Column(Integer, nullable=False)
    record_number = Column(String(100), nullable=False) # e.g. SO-1001
    requested_by = Column(String(100), default="Sales Executive")
    requested_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    status = Column(String(50), default="Pending") # Pending, Approved, Rejected, Cancelled
    amount = Column(Numeric(14, 2), default=0.00)
    customer_vendor_name = Column(String(200), nullable=True)
    reason = Column(Text, nullable=True)
    approver_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    approver_name = Column(String(100), nullable=True)
    approved_at = Column(DateTime, nullable=True)
    decision_notes = Column(Text, nullable=True)
    auto_trigger_email = Column(Boolean, default=True)

    actions = relationship("ApprovalAction", back_populates="approval", cascade="all, delete-orphan")

class ApprovalAction(Base):
    __tablename__ = "approval_actions"

    id = Column(Integer, primary_key=True, index=True)
    approval_id = Column(Integer, ForeignKey("approvals.id", ondelete="CASCADE"), nullable=False)
    action = Column(String(50), nullable=False) # Submitted, Approved, Rejected, Commented
    actor_name = Column(String(100), nullable=False)
    comments = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    approval = relationship("Approval", back_populates="actions")
