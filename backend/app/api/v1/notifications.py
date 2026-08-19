from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database.session import get_db
from app.api.deps import get_current_user
from app.models.notification import Notification, ActivityLog

router = APIRouter()

@router.get("")
def list_notifications(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """List recent notifications."""
    notifs = db.query(Notification).order_by(desc(Notification.created_at)).limit(30).all()
    unread_count = db.query(Notification).filter(Notification.is_read == False).count()
    return {
        "unread_count": unread_count,
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "type": n.notification_type,
                "link_url": n.link_url,
                "is_read": n.is_read,
                "created_at": n.created_at
            }
            for n in notifs
        ]
    }

@router.post("/{notification_id}/read")
def mark_notification_as_read(notification_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    n = db.query(Notification).filter(Notification.id == notification_id).first()
    if n:
        n.is_read = True
        db.commit()
    return {"message": "Marked as read"}

@router.post("/read-all")
def mark_all_notifications_as_read(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    db.query(Notification).update({Notification.is_read: True})
    db.commit()
    return {"message": "All notifications marked as read"}

@router.get("/activity-logs")
def list_activity_logs(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """List system audit trail / activity logs."""
    logs = db.query(ActivityLog).order_by(desc(ActivityLog.created_at)).limit(100).all()
    return [
        {
            "id": l.id,
            "user_name": l.user_name,
            "action": l.action,
            "module": l.module,
            "record_number": l.record_number,
            "description": l.description,
            "ip_address": l.ip_address,
            "created_at": l.created_at
        }
        for l in logs
    ]
