from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime

class CustomerAddressSchema(BaseModel):
    id: Optional[int] = None
    address_type: str = "Billing" # Billing, Shipping
    attention: Optional[str] = None
    street1: str
    street2: Optional[str] = None
    city: str
    state: str
    state_code: Optional[str] = "27"
    zip_code: str
    country: str = "India"
    phone: Optional[str] = None
    is_default: bool = True

    class Config:
        from_attributes = True

class CustomerContactSchema(BaseModel):
    id: Optional[int] = None
    salutation: Optional[str] = None
    first_name: str
    last_name: Optional[str] = None
    email: str
    work_phone: Optional[str] = None
    mobile: Optional[str] = None
    department: Optional[str] = None
    designation: Optional[str] = None
    is_primary: bool = False

    class Config:
        from_attributes = True

class CustomerBase(BaseModel):
    customer_type: str = "Business"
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
    place_of_supply: str = "Maharashtra (27)"
    currency: str = "INR"
    payment_terms: str = "Net 30"
    credit_limit: float = 500000.00
    status: str = "Active"
    portal_access: bool = False
    notes: Optional[str] = None

class CustomerCreate(CustomerBase):
    addresses: Optional[List[CustomerAddressSchema]] = []
    contacts: Optional[List[CustomerContactSchema]] = []

class CustomerUpdate(BaseModel):
    customer_type: Optional[str] = None
    salutation: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    company_name: Optional[str] = None
    display_name: Optional[str] = None
    email: Optional[str] = None
    work_phone: Optional[str] = None
    mobile: Optional[str] = None
    website: Optional[str] = None
    gst_treatment: Optional[str] = None
    gstin: Optional[str] = None
    pan: Optional[str] = None
    place_of_supply: Optional[str] = None
    payment_terms: Optional[str] = None
    credit_limit: Optional[float] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class CustomerOut(CustomerBase):
    id: int
    customer_code: str
    outstanding_receivable: float
    unused_credits: float
    created_at: datetime
    updated_at: datetime
    addresses: List[CustomerAddressSchema] = []
    contacts: List[CustomerContactSchema] = []

    class Config:
        from_attributes = True

class CustomerImportResponse(BaseModel):
    imported_count: int
    failed_count: int
    errors: List[str] = []
    customers: List[CustomerOut] = []

