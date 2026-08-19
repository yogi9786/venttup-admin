from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime
from app.schemas.customer import CustomerOut
from app.schemas.product import ProductOut

# Quote Schemas
class QuoteItemSchema(BaseModel):
    id: Optional[int] = None
    product_id: int
    product_name: str
    hsn_code: Optional[str] = "8479"
    quantity: float = 1.00
    unit: str = "PCS"
    unit_price: float
    discount_percentage: Optional[float] = 0.0
    discount_amount: Optional[float] = 0.0
    gst_rate: Optional[float] = 18.00
    tax_amount: Optional[float] = 0.0
    total: float

    class Config:
        from_attributes = True

class QuoteCreate(BaseModel):
    customer_id: int
    quote_date: Optional[datetime] = None
    expiry_date: Optional[datetime] = None
    reference_number: Optional[str] = None
    salesperson_name: Optional[str] = "Sales Admin"
    place_of_supply: Optional[str] = "Maharashtra (27)"
    customer_notes: Optional[str] = None
    terms_conditions: Optional[str] = None
    items: List[QuoteItemSchema]

class QuoteOut(BaseModel):
    id: int
    quote_number: str
    customer_id: int
    quote_date: datetime
    expiry_date: Optional[datetime] = None
    reference_number: Optional[str] = None
    salesperson_name: str
    place_of_supply: str
    subtotal: float
    discount_amount: float
    cgst_amount: float
    sgst_amount: float
    igst_amount: float
    tax_total: float
    adjustment: float
    total_amount: float
    status: str
    approval_status: str
    customer_notes: Optional[str] = None
    terms_conditions: Optional[str] = None
    created_at: datetime
    customer: Optional[CustomerOut] = None
    items: List[QuoteItemSchema] = []

    class Config:
        from_attributes = True

# Sales Order Schemas
class SalesOrderItemSchema(BaseModel):
    id: Optional[int] = None
    product_id: int
    product_name: str
    hsn_code: Optional[str] = "8479"
    quantity: float = 1.00
    quantity_delivered: Optional[float] = 0.00
    quantity_invoiced: Optional[float] = 0.00
    unit: str = "PCS"
    unit_price: float
    discount_percentage: Optional[float] = 0.0
    discount_amount: Optional[float] = 0.0
    gst_rate: Optional[float] = 18.00
    tax_amount: Optional[float] = 0.0
    total: float

    class Config:
        from_attributes = True

class SalesOrderCreate(BaseModel):
    customer_id: int
    quote_id: Optional[int] = None
    order_date: Optional[datetime] = None
    expected_delivery_date: Optional[datetime] = None
    reference_number: Optional[str] = None
    salesperson_name: Optional[str] = "Sales Admin"
    delivery_method: Optional[str] = "Standard Road Freight"
    payment_terms: Optional[str] = "Net 30"
    place_of_supply: Optional[str] = "Maharashtra (27)"
    customer_notes: Optional[str] = None
    terms_conditions: Optional[str] = None
    items: List[SalesOrderItemSchema]

class SalesOrderOut(BaseModel):
    id: int
    order_number: str
    quote_id: Optional[int] = None
    customer_id: int
    order_date: datetime
    expected_delivery_date: Optional[datetime] = None
    reference_number: Optional[str] = None
    salesperson_name: str
    delivery_method: str
    payment_terms: str
    place_of_supply: str
    subtotal: float
    discount_amount: float
    cgst_amount: float
    sgst_amount: float
    igst_amount: float
    tax_total: float
    adjustment: float
    total_amount: float
    invoiced_amount: float
    status: str
    approval_status: str
    invoicing_status: str
    fulfillment_status: str
    customer_notes: Optional[str] = None
    terms_conditions: Optional[str] = None
    created_at: datetime
    customer: Optional[CustomerOut] = None
    items: List[SalesOrderItemSchema] = []

    class Config:
        from_attributes = True

# Invoice Schemas
class InvoiceItemSchema(BaseModel):
    id: Optional[int] = None
    product_id: int
    product_name: str
    hsn_code: Optional[str] = "8479"
    quantity: float = 1.00
    unit: str = "PCS"
    unit_price: float
    discount_percentage: Optional[float] = 0.0
    discount_amount: Optional[float] = 0.0
    gst_rate: Optional[float] = 18.00
    cgst_amount: Optional[float] = 0.0
    sgst_amount: Optional[float] = 0.0
    igst_amount: Optional[float] = 0.0
    tax_amount: Optional[float] = 0.0
    total: float

    class Config:
        from_attributes = True

class InvoiceCreate(BaseModel):
    customer_id: int
    sales_order_id: Optional[int] = None
    invoice_date: Optional[datetime] = None
    due_date: datetime
    reference_number: Optional[str] = None
    salesperson_name: Optional[str] = "Sales Admin"
    place_of_supply: Optional[str] = "Maharashtra (27)"
    payment_terms: Optional[str] = "Net 30"
    customer_notes: Optional[str] = None
    terms_conditions: Optional[str] = None
    items: List[InvoiceItemSchema]

class InvoiceOut(BaseModel):
    id: int
    invoice_number: str
    sales_order_id: Optional[int] = None
    customer_id: int
    invoice_date: datetime
    due_date: datetime
    reference_number: Optional[str] = None
    salesperson_name: str
    place_of_supply: str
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
    email_sent: bool
    email_sent_at: Optional[datetime] = None
    customer_notes: Optional[str] = None
    terms_conditions: Optional[str] = None
    created_at: datetime
    customer: Optional[CustomerOut] = None
    items: List[InvoiceItemSchema] = []

    class Config:
        from_attributes = True

# Payment Schemas
class PaymentAllocationSchema(BaseModel):
    invoice_id: int
    allocated_amount: float

class PaymentCreate(BaseModel):
    customer_id: int
    payment_date: Optional[datetime] = None
    amount: float
    payment_mode: str = "Bank Transfer"
    reference_number: Optional[str] = None
    deposit_to: Optional[str] = "HDFC Current Account"
    notes: Optional[str] = None
    allocations: Optional[List[PaymentAllocationSchema]] = []

class PaymentOut(BaseModel):
    id: int
    payment_number: str
    customer_id: int
    payment_date: datetime
    amount: float
    unused_amount: float
    payment_mode: str
    reference_number: Optional[str] = None
    deposit_to: str
    notes: Optional[str] = None
    status: str
    approval_status: str
    created_at: datetime
    customer: Optional[CustomerOut] = None

    class Config:
        from_attributes = True

# Delivery Challan Schemas
class DeliveryChallanItemSchema(BaseModel):
    id: Optional[int] = None
    product_id: int
    product_name: str
    hsn_code: Optional[str] = "8479"
    quantity: float = 1.00
    unit: str = "PCS"
    notes: Optional[str] = None

    class Config:
        from_attributes = True

class DeliveryChallanCreate(BaseModel):
    customer_id: int
    sales_order_id: Optional[int] = None
    challan_date: Optional[datetime] = None
    challan_type: Optional[str] = "Supply on Sale"
    dispatch_mode: Optional[str] = "Road"
    vehicle_number: Optional[str] = None
    transporter_name: Optional[str] = None
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    delivery_address: str
    notes: Optional[str] = None
    items: List[DeliveryChallanItemSchema]

class DeliveryChallanOut(BaseModel):
    id: int
    challan_number: str
    sales_order_id: Optional[int] = None
    customer_id: int
    challan_date: datetime
    challan_type: str
    dispatch_mode: str
    vehicle_number: Optional[str] = None
    transporter_name: Optional[str] = None
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    delivery_address: str
    status: str
    notes: Optional[str] = None
    created_at: datetime
    customer: Optional[CustomerOut] = None
    items: List[DeliveryChallanItemSchema] = []

    class Config:
        from_attributes = True

# Credit Note Schemas
class CreditNoteItemSchema(BaseModel):
    id: Optional[int] = None
    product_id: int
    product_name: str
    quantity: float = 1.00
    unit_price: float
    gst_rate: Optional[float] = 18.00
    tax_amount: Optional[float] = 0.0
    total: float

    class Config:
        from_attributes = True

class CreditNoteCreate(BaseModel):
    customer_id: int
    invoice_id: Optional[int] = None
    credit_note_date: Optional[datetime] = None
    reason: Optional[str] = "Goods Return"
    notes: Optional[str] = None
    items: List[CreditNoteItemSchema]

class CreditNoteOut(BaseModel):
    id: int
    credit_note_number: str
    customer_id: int
    invoice_id: Optional[int] = None
    credit_note_date: datetime
    reason: str
    subtotal: float
    tax_total: float
    total_amount: float
    remaining_balance: float
    status: str
    approval_status: str
    notes: Optional[str] = None
    created_at: datetime
    customer: Optional[CustomerOut] = None
    items: List[CreditNoteItemSchema] = []

    class Config:
        from_attributes = True

# e-Way Bill Schemas
class EwayBillCreate(BaseModel):
    invoice_id: Optional[int] = None
    from_gstin: str
    to_gstin: str
    transporter_id: Optional[str] = None
    transporter_name: Optional[str] = None
    vehicle_number: str
    approx_distance_km: Optional[int] = 150

class EwayBillOut(BaseModel):
    id: int
    eway_bill_number: str
    invoice_id: Optional[int] = None
    generated_date: datetime
    valid_until: Optional[datetime] = None
    from_gstin: str
    to_gstin: str
    transporter_id: Optional[str] = None
    transporter_name: Optional[str] = None
    vehicle_number: str
    approx_distance_km: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
