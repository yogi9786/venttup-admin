from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.approval import Approval
from app.schemas.approval import ApprovalOut, ApprovalDecisionRequest
from app.services.approval_service import ApprovalService

router = APIRouter()

@router.get("", response_model=List[ApprovalOut])
def list_approvals(
    status_filter: Optional[str] = None,
    module_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.APPROVALS_VIEW.value))
):
    query = db.query(Approval).order_by(desc(Approval.requested_at))
    if status_filter and status_filter != "All":
        query = query.filter(Approval.status == status_filter)
    if module_filter and module_filter != "All":
        query = query.filter(Approval.module == module_filter)
    return query.all()

@router.post("/{approval_id}/decision", response_model=ApprovalOut)
async def process_approval_decision(
    approval_id: int,
    payload: ApprovalDecisionRequest,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.APPROVALS_EXECUTE.value))
):
    """Approve or reject pending action and dispatch Brevo transactional email."""
    if payload.decision not in ["Approved", "Rejected"]:
        raise HTTPException(status_code=400, detail="Decision must be 'Approved' or 'Rejected'")

    try:
        approval = await ApprovalService.process_approval(
            db=db,
            approval_id=approval_id,
            decision=payload.decision,
            approver_name=current_user.full_name,
            decision_notes=payload.decision_notes or ""
        )
        return approval
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
