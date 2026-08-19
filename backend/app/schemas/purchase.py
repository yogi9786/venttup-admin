from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime
from app.schemas.vendor import VendorOut

class PurchaseOrderItemSchema(BaseModel):
    id: Optional[int] = None
    product_id: int
    product_name: str
    hsn_code: Optional[str] = "8479"
    quantity: float = 1.00
    quantity_received: Optional[float] = 0.00
    unit: str = "PCS"
    unit_price: float
    discount_amount: Optional[float] = 0.0
    gst_rate: Optional[float] = 18.00
    tax_amount: Optional[float] = 0.0
    total: float

    class Config:
        from_attributes = True

class PurchaseOrderCreate(BaseModel):
    vendor_id: int
    order_date: Optional[datetime] = None
    delivery_date: Optional[datetime] = None
    reference_number: Optional[str] = None
    payment_terms: Optional[str] = "Net 30"
    source_of_supply: Optional[str] = "Maharashtra (27)"
    notes: Optional[str] = None
    terms_conditions: Optional[str] = None
    items: List[PurchaseOrderItemSchema]

class PurchaseOrderOut(BaseModel):
    id: int
    po_number: str
    vendor_id: int
    order_date: datetime
    delivery_date: Optional[datetime] = None
    reference_number: Optional[str] = None
    payment_terms: str
    source_of_supply: str
    subtotal: float
    discount_amount: float
    tax_total: float
    total_amount: float
    billed_amount: float
    status: str
    approval_status: str
    notes: Optional[str] = None
    created_at: datetime
    vendor: Optional[VendorOut] = None
    items: List[PurchaseOrderItemSchema] = []

    class Config:
        from_attributes = True

class BillItemSchema(BaseModel):
    id: Optional[int] = None
    product_id: int
    product_name: str
    hsn_code: Optional[str] = "8479"
    quantity: float = 1.00
    unit: str = "PCS"
    unit_price: float
    discount_amount: Optional[float] = 0.0
    gst_rate: Optional[float] = 18.00
    tax_amount: Optional[float] = 0.0
    total: float

    class Config:
        from_attributes = True

class BillCreate(BaseModel):
    vendor_id: int
    purchase_order_id: Optional[int] = None
    vendor_bill_number: Optional[str] = None
    bill_date: Optional[datetime] = None
    due_date: datetime
    payment_terms: Optional[str] = "Net 30"
    notes: Optional[str] = None
    items: List[BillItemSchema]

class BillOut(BaseModel):
    id: int
    bill_number: str
    vendor_bill_number: Optional[str] = None
    purchase_order_id: Optional[int] = None
    vendor_id: int
    bill_date: datetime
    due_date: datetime
    payment_terms: str
    subtotal: float
    discount_amount: float
    cgst_amount: float
    sgst_amount: float
    igst_amount: float
    tax_total: float
    adjustment: float
    total_amount: float
    amount_paid: float
    balance_due: float
    status: str
    approval_status: str
    notes: Optional[str] = None
    created_at: datetime
    vendor: Optional[VendorOut] = None
    items: List[BillItemSchema] = []

    class Config:
        from_attributes = True

class PaymentMadeCreate(BaseModel):
    vendor_id: int
    bill_id: Optional[int] = None
    payment_date: Optional[datetime] = None
    amount: float
    payment_mode: str = "Bank Transfer"
    reference_number: Optional[str] = None
    paid_from: Optional[str] = "HDFC Current Account"
    notes: Optional[str] = None

class PaymentMadeOut(BaseModel):
    id: int
    payment_number: str
    vendor_id: int
    bill_id: Optional[int] = None
    payment_date: datetime
    amount: float
    payment_mode: str
    reference_number: Optional[str] = None
    paid_from: str
    notes: Optional[str] = None
    status: str
    created_at: datetime
    vendor: Optional[VendorOut] = None

    class Config:
        from_attributes = True
