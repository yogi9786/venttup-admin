from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime

class VendorBase(BaseModel):
    salutation: Optional[str] = None
    first_name: str
    last_name: Optional[str] = None
    company_name: str
    display_name: str
    email: str
    work_phone: Optional[str] = None
    mobile: Optional[str] = None
    website: Optional[str] = None
    gst_treatment: str = "Registered Business - Regular"
    gstin: Optional[str] = None
    pan: Optional[str] = None
    source_of_supply: str = "Maharashtra (27)"
    currency: str = "INR"
    payment_terms: str = "Net 30"
    bank_name: Optional[str] = None
    bank_account_number: Optional[str] = None
    bank_ifsc: Optional[str] = None
    bank_branch: Optional[str] = None
    status: str = "Active"
    notes: Optional[str] = None

class VendorCreate(VendorBase):
    pass

class VendorUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    company_name: Optional[str] = None
    display_name: Optional[str] = None
    email: Optional[str] = None
    work_phone: Optional[str] = None
    mobile: Optional[str] = None
    gstin: Optional[str] = None
    pan: Optional[str] = None
    status: Optional[str] = None
    bank_name: Optional[str] = None
    bank_account_number: Optional[str] = None
    bank_ifsc: Optional[str] = None
    notes: Optional[str] = None

class VendorOut(VendorBase):
    id: int
    vendor_code: str
    outstanding_payable: float
    unused_credits: float
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
