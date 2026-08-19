from fastapi import APIRouter, Depends, HTTPException, Query, status, Body
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional
from app.database.session import get_db
from app.api.deps import get_current_user, require_permission
from app.core.permissions import Permission
from app.core.config import settings
from app.services.zoho_service import ZohoBooksService

router = APIRouter()

@router.get("/status")
def get_zoho_status(
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CUSTOMERS_VIEW.value))
):
    """Check Zoho Books connection credentials and configuration status."""
    is_configured = bool(settings.ZOHO_CLIENT_ID and settings.ZOHO_CLIENT_SECRET and settings.ZOHO_REFRESH_TOKEN and settings.ZOHO_ORGANIZATION_ID)
    
    return {
        "is_configured": is_configured,
        "organization_id": settings.ZOHO_ORGANIZATION_ID or "Not set",
        "domain": settings.ZOHO_DOMAIN or "zoho.in",
        "client_id_configured": bool(settings.ZOHO_CLIENT_ID),
        "client_secret_configured": bool(settings.ZOHO_CLIENT_SECRET),
        "refresh_token_configured": bool(settings.ZOHO_REFRESH_TOKEN),
        "instructions": "Set ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_REFRESH_TOKEN, and ZOHO_ORGANIZATION_ID in backend/.env to enable live 1-click sync."
    }

@router.post("/sync/customers")
async def sync_zoho_customers(
    trigger_email: bool = Query(False, description="Send welcome onboarding emails to newly imported customers"),
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CUSTOMERS_CREATE.value))
):
    """Trigger 1-Click live sync of all customers, addresses, and contacts from Zoho Books API."""
    res = await ZohoBooksService.sync_customers(
        db=db,
        trigger_welcome_email=trigger_email,
        performed_by=current_user.full_name
    )

    if not res.get("success"):
        raise HTTPException(
            status_code=400,
            detail=f"Zoho Sync Failed: {res.get('error', 'Unknown error')}"
        )

    return res

@router.post("/webhook")
async def zoho_webhook(
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db)
):
    """Webhook endpoint for real-time customer/lead sync from Zoho Books or Zoho CRM."""
    return await ZohoBooksService.process_webhook(db=db, payload=payload)
