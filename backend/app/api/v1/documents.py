from typing import List, Optional
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database.session import get_db
from app.api.deps import get_current_user
from app.models.document import Document

router = APIRouter()

@router.get("")
def list_documents(
    category: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    query = db.query(Document).order_by(desc(Document.created_at))
    if category and category != "All":
        query = query.filter(Document.category == category)
    return query.all()
