from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.email import EmailLog, EmailTemplate

router = APIRouter()

@router.get("/logs")
def list_email_logs(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.EMAILS_VIEW.value))
):
    """View all dispatched transactional email logs with Brevo status."""
    logs = db.query(EmailLog).order_by(desc(EmailLog.sent_at)).offset(skip).limit(limit).all()
    return [
        {
            "id": l.id,
            "recipient_email": l.recipient_email,
            "recipient_name": l.recipient_name,
            "subject": l.subject,
            "template_code": l.template_code,
            "module": l.module,
            "record_number": l.record_number,
            "status": l.status,
            "brevo_message_id": l.brevo_message_id,
            "error_message": l.error_message,
            "sent_at": l.sent_at
        }
        for l in logs
    ]

@router.get("/templates")
def list_email_templates(
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.EMAILS_VIEW.value))
):
    """List available automated notification email templates."""
    return db.query(EmailTemplate).filter(EmailTemplate.is_active == True).all()
