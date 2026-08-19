from typing import List, Dict, Any
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.database.session import get_db
from app.api.deps import get_current_user
from app.models.customer import Customer
from app.models.product import Product
from app.models.sales import Quote, SalesOrder, Invoice, Payment
from app.models.vendor import Vendor

router = APIRouter()

@router.get("")
def global_search(
    q: str = Query(..., min_length=2),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
) -> Dict[str, Any]:
    """Perform cross-entity global search across ERP modules."""
    s = f"%{q}%"
    
    # 1. Customers
    customers = db.query(Customer).filter(
        or_(
            Customer.company_name.ilike(s),
            Customer.display_name.ilike(s),
            Customer.customer_code.ilike(s),
            Customer.email.ilike(s),
            Customer.gstin.ilike(s)
        )
    ).limit(5).all()

    # 2. Products
    products = db.query(Product).filter(
        or_(
            Product.name.ilike(s),
            Product.sku.ilike(s),
            Product.hsn_code.ilike(s),
            Product.description.ilike(s)
        )
    ).limit(5).all()

    # 3. Quotes
    quotes = db.query(Quote).filter(
        or_(
            Quote.quote_number.ilike(s),
            Quote.reference_number.ilike(s)
        )
    ).limit(5).all()

    # 4. Sales Orders
    orders = db.query(SalesOrder).filter(
        or_(
            SalesOrder.order_number.ilike(s),
            SalesOrder.reference_number.ilike(s)
        )
    ).limit(5).all()

    # 5. Invoices
    invoices = db.query(Invoice).filter(
        or_(
            Invoice.invoice_number.ilike(s),
            Invoice.reference_number.ilike(s)
        )
    ).limit(5).all()

    # 6. Vendors
    vendors = db.query(Vendor).filter(
        or_(
            Vendor.company_name.ilike(s),
            Vendor.vendor_code.ilike(s),
            Vendor.email.ilike(s),
            Vendor.gstin.ilike(s)
        )
    ).limit(5).all()

    return {
        "query": q,
        "results": {
            "customers": [
                {
                    "id": c.id,
                    "title": c.company_name,
                    "subtitle": f"{c.customer_code} • {c.email}",
                    "badge": c.status,
                    "link": f"/sales/customers/{c.id}"
                }
                for c in customers
            ],
            "products": [
                {
                    "id": p.id,
                    "title": p.name,
                    "subtitle": f"SKU: {p.sku} • Stock: {p.current_stock} {p.unit} • ₹{p.selling_price:,.2f}",
                    "badge": p.item_type,
                    "link": f"/inventory/products"
                }
                for p in products
            ],
            "sales_orders": [
                {
                    "id": o.id,
                    "title": f"Sales Order #{o.order_number}",
                    "subtitle": f"{o.customer.company_name if o.customer else ''} • ₹{o.total_amount:,.2f}",
                    "badge": o.status,
                    "link": f"/sales/orders"
                }
                for o in orders
            ],
            "invoices": [
                {
                    "id": inv.id,
                    "title": f"Invoice #{inv.invoice_number}",
                    "subtitle": f"{inv.customer.company_name if inv.customer else ''} • Due: ₹{inv.balance_due:,.2f}",
                    "badge": inv.status,
                    "link": f"/sales/invoices"
                }
                for inv in invoices
            ],
            "quotes": [
                {
                    "id": q.id,
                    "title": f"Quote #{q.quote_number}",
                    "subtitle": f"{q.customer.company_name if q.customer else ''} • ₹{q.total_amount:,.2f}",
                    "badge": q.status,
                    "link": f"/sales/quotes"
                }
                for q in quotes
            ],
            "vendors": [
                {
                    "id": v.id,
                    "title": v.company_name,
                    "subtitle": f"{v.vendor_code} • {v.email}",
                    "badge": v.status,
                    "link": f"/purchases/vendors"
                }
                for v in vendors
            ]
        }
    }
