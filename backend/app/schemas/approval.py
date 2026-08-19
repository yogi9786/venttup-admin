from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime

class ApprovalActionSchema(BaseModel):
    id: Optional[int] = None
    action: str
    actor_name: str
    comments: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ApprovalDecisionRequest(BaseModel):
    decision: str # "Approved" or "Rejected"
    decision_notes: Optional[str] = ""

class ApprovalOut(BaseModel):
    id: int
    approval_code: str
    module: str
    record_id: int
    record_number: str
    requested_by: str
    requested_at: datetime
    status: str
    amount: float
    customer_vendor_name: Optional[str] = None
    reason: Optional[str] = None
    approver_name: Optional[str] = None
    approved_at: Optional[datetime] = None
    decision_notes: Optional[str] = None
    actions: List[ApprovalActionSchema] = []

    class Config:
        from_attributes = True
