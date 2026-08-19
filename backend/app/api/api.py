from fastapi import APIRouter
from app.api.v1 import (
    auth, dashboard, customers, quotes, sales_orders, invoices, payments,
    delivery_challans, credit_notes, eway_bills, vendors, purchase_orders,
    bills, payments_made, products, inventory, warehouses, manufacturing,
    accounting, approvals, reports, emails, documents, search, notifications,
    users, settings, zoho
)

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(customers.router, prefix="/customers", tags=["Customers"])
api_router.include_router(quotes.router, prefix="/quotes", tags=["Quotes"])
api_router.include_router(sales_orders.router, prefix="/sales-orders", tags=["Sales Orders"])
api_router.include_router(invoices.router, prefix="/invoices", tags=["Invoices"])
api_router.include_router(payments.router, prefix="/payments", tags=["Payments Received"])
api_router.include_router(delivery_challans.router, prefix="/delivery-challans", tags=["Delivery Challans"])
api_router.include_router(credit_notes.router, prefix="/credit-notes", tags=["Credit Notes"])
api_router.include_router(eway_bills.router, prefix="/eway-bills", tags=["e-Way Bills"])
api_router.include_router(vendors.router, prefix="/vendors", tags=["Vendors"])
api_router.include_router(purchase_orders.router, prefix="/purchase-orders", tags=["Purchase Orders"])
api_router.include_router(bills.router, prefix="/bills", tags=["Bills"])
api_router.include_router(payments_made.router, prefix="/payments-made", tags=["Payments Made"])
api_router.include_router(products.router, prefix="/products", tags=["Products"])
api_router.include_router(inventory.router, prefix="/inventory", tags=["Inventory"])
api_router.include_router(warehouses.router, prefix="/warehouses", tags=["Warehouses"])
api_router.include_router(manufacturing.router, prefix="/manufacturing", tags=["Manufacturing"])
api_router.include_router(accounting.router, prefix="/accounting", tags=["Accounting & Time Tracking"])
api_router.include_router(approvals.router, prefix="/approvals", tags=["Approvals Workflow"])
api_router.include_router(reports.router, prefix="/reports", tags=["Reports"])
api_router.include_router(emails.router, prefix="/emails", tags=["Emails"])
api_router.include_router(documents.router, prefix="/documents", tags=["Documents"])
api_router.include_router(search.router, prefix="/search", tags=["Global Search"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["Notifications & Audit"])
api_router.include_router(users.router, prefix="/users", tags=["Users & Roles"])
api_router.include_router(settings.router, prefix="/settings", tags=["Settings"])
api_router.include_router(zoho.router, prefix="/zoho", tags=["Zoho Books & CRM Integration"])

