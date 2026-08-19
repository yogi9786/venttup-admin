from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime

class AccountSchema(BaseModel):
    id: Optional[int] = None
    code: str
    name: str
    account_type: str # Asset, Liability, Equity, Income, Expense
    sub_category: Optional[str] = None
    currency: Optional[str] = "INR"
    current_balance: Optional[float] = 0.00
    bank_account_number: Optional[str] = None
    ifsc_code: Optional[str] = None
    is_active: bool = True
    description: Optional[str] = None

    class Config:
        from_attributes = True

class JournalEntryLineSchema(BaseModel):
    id: Optional[int] = None
    account_id: int
    description: Optional[str] = None
    debit_amount: float = 0.00
    credit_amount: float = 0.00
    account: Optional[AccountSchema] = None

    class Config:
        from_attributes = True

class JournalEntryCreate(BaseModel):
    entry_date: Optional[datetime] = None
    reference: Optional[str] = None
    notes: Optional[str] = None
    lines: List[JournalEntryLineSchema]

class JournalEntryOut(BaseModel):
    id: int
    entry_number: str
    entry_date: datetime
    reference: Optional[str] = None
    notes: Optional[str] = None
    total_debit: float
    total_credit: float
    status: str
    created_by: str
    created_at: datetime
    lines: List[JournalEntryLineSchema] = []

    class Config:
        from_attributes = True

class ExpenseCreate(BaseModel):
    expense_date: Optional[datetime] = None
    category: str
    amount: float
    paid_through: Optional[str] = "HDFC Current Account"
    vendor_name: Optional[str] = None
    gst_treatment: Optional[str] = "Registered Business - Regular"
    gstin: Optional[str] = None
    gst_rate: Optional[float] = 18.00
    is_billable: Optional[bool] = False
    notes: Optional[str] = None

class ExpenseOut(ExpenseCreate):
    id: int
    expense_number: str
    tax_amount: float
    receipt_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
