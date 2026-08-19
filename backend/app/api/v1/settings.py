from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.setting import CompanySetting, NumberingSequence
from app.models.accounting import TaxRate
from app.core.config import settings

router = APIRouter()

@router.get("/company")
def get_company_settings(db: Session = Depends(get_db)):
    comp = db.query(CompanySetting).first()
    if not comp:
        return {
            "company_name": settings.COMPANY_NAME,
            "gstin": settings.COMPANY_GSTIN,
            "pan": settings.COMPANY_PAN,
            "state": settings.COMPANY_STATE,
            "state_code": settings.COMPANY_STATE_CODE,
            "email": settings.COMPANY_EMAIL,
            "phone": settings.COMPANY_PHONE,
            "street_address": settings.COMPANY_ADDRESS,
            "currency": settings.COMPANY_CURRENCY,
            "currency_symbol": settings.COMPANY_CURRENCY_SYMBOL
        }
    return comp

@router.get("/taxes")
def list_tax_rates(db: Session = Depends(get_db)):
    return db.query(TaxRate).filter(TaxRate.is_active == True).all()

@router.get("/numbering-sequences")
def list_numbering_sequences(db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.SETTINGS_MANAGE.value))):
    return db.query(NumberingSequence).all()
