from enum import Enum
from typing import List, Dict

class Permission(str, Enum):
    # Dashboard
    DASHBOARD_VIEW = "dashboard.view"

    # Customers
    CUSTOMERS_VIEW = "customers.view"
    CUSTOMERS_CREATE = "customers.create"
    CUSTOMERS_EDIT = "customers.edit"
    CUSTOMERS_DELETE = "customers.delete"

    # Quotes
    QUOTES_VIEW = "quotes.view"
    QUOTES_CREATE = "quotes.create"
    QUOTES_EDIT = "quotes.edit"
    QUOTES_DELETE = "quotes.delete"
    QUOTES_APPROVE = "quotes.approve"

    # Sales Orders
    ORDERS_VIEW = "orders.view"
    ORDERS_CREATE = "orders.create"
    ORDERS_EDIT = "orders.edit"
    ORDERS_DELETE = "orders.delete"
    ORDERS_APPROVE = "orders.approve"

    # Invoices
    INVOICES_VIEW = "invoices.view"
    INVOICES_CREATE = "invoices.create"
    INVOICES_EDIT = "invoices.edit"
    INVOICES_DELETE = "invoices.delete"
    INVOICES_APPROVE = "invoices.approve"

    # Payments Received
    PAYMENTS_VIEW = "payments.view"
    PAYMENTS_CREATE = "payments.create"
    PAYMENTS_EDIT = "payments.edit"
    PAYMENTS_DELETE = "payments.delete"
    PAYMENTS_APPROVE = "payments.approve"

    # Credit Notes & Challans
    CREDIT_NOTES_MANAGE = "credit_notes.manage"
    CHALLANS_MANAGE = "challans.manage"
    EWAY_BILLS_MANAGE = "eway_bills.manage"

    # Purchases & Vendors
    VENDORS_MANAGE = "vendors.manage"
    PURCHASE_ORDERS_MANAGE = "purchase_orders.manage"
    BILLS_MANAGE = "bills.manage"

    # Products & Inventory
    PRODUCTS_VIEW = "products.view"
    PRODUCTS_MANAGE = "products.manage"
    INVENTORY_MANAGE = "inventory.manage"
    WAREHOUSES_MANAGE = "warehouses.manage"

    # Manufacturing
    MANUFACTURING_VIEW = "manufacturing.view"
    MANUFACTURING_MANAGE = "manufacturing.manage"
    BOM_MANAGE = "bom.manage"
    WORK_ORDERS_MANAGE = "work_orders.manage"
    QC_MANAGE = "qc.manage"

    # Accounting & GST
    ACCOUNTING_VIEW = "accounting.view"
    ACCOUNTING_MANAGE = "accounting.manage"
    GST_MANAGE = "gst.manage"

    # Approvals & Audit
    APPROVALS_VIEW = "approvals.view"
    APPROVALS_EXECUTE = "approvals.execute"
    AUDIT_VIEW = "audit.view"

    # Reports
    REPORTS_VIEW = "reports.view"
    REPORTS_EXPORT = "reports.export"

    # Emails & Communication
    EMAILS_VIEW = "emails.view"
    EMAILS_SEND = "emails.send"

    # Users & Settings
    USERS_MANAGE = "users.manage"
    ROLES_MANAGE = "roles.manage"
    SETTINGS_MANAGE = "settings.manage"


ALL_PERMISSIONS = [p.value for p in Permission]

ROLE_PERMISSIONS_MAP: Dict[str, List[str]] = {
    "Super Admin": ALL_PERMISSIONS,
    "Admin": [p for p in ALL_PERMISSIONS if p not in [Permission.ROLES_MANAGE.value]],
    "Sales Manager": [
        Permission.DASHBOARD_VIEW.value,
        Permission.CUSTOMERS_VIEW.value, Permission.CUSTOMERS_CREATE.value, Permission.CUSTOMERS_EDIT.value,
        Permission.QUOTES_VIEW.value, Permission.QUOTES_CREATE.value, Permission.QUOTES_EDIT.value, Permission.QUOTES_APPROVE.value,
        Permission.ORDERS_VIEW.value, Permission.ORDERS_CREATE.value, Permission.ORDERS_EDIT.value, Permission.ORDERS_APPROVE.value,
        Permission.INVOICES_VIEW.value, Permission.INVOICES_CREATE.value, Permission.INVOICES_EDIT.value, Permission.INVOICES_APPROVE.value,
        Permission.PAYMENTS_VIEW.value, Permission.PAYMENTS_CREATE.value, Permission.PAYMENTS_APPROVE.value,
        Permission.CREDIT_NOTES_MANAGE.value, Permission.CHALLANS_MANAGE.value, Permission.EWAY_BILLS_MANAGE.value,
        Permission.PRODUCTS_VIEW.value, Permission.APPROVALS_VIEW.value, Permission.APPROVALS_EXECUTE.value,
        Permission.REPORTS_VIEW.value, Permission.REPORTS_EXPORT.value, Permission.EMAILS_VIEW.value, Permission.EMAILS_SEND.value
    ],
    "Sales Executive": [
        Permission.DASHBOARD_VIEW.value,
        Permission.CUSTOMERS_VIEW.value, Permission.CUSTOMERS_CREATE.value, Permission.CUSTOMERS_EDIT.value,
        Permission.QUOTES_VIEW.value, Permission.QUOTES_CREATE.value, Permission.QUOTES_EDIT.value,
        Permission.ORDERS_VIEW.value, Permission.ORDERS_CREATE.value,
        Permission.INVOICES_VIEW.value, Permission.CHALLANS_MANAGE.value,
        Permission.PRODUCTS_VIEW.value, Permission.EMAILS_VIEW.value
    ],
    "Accountant": [
        Permission.DASHBOARD_VIEW.value,
        Permission.CUSTOMERS_VIEW.value,
        Permission.INVOICES_VIEW.value, Permission.INVOICES_CREATE.value, Permission.INVOICES_EDIT.value,
        Permission.PAYMENTS_VIEW.value, Permission.PAYMENTS_CREATE.value, Permission.PAYMENTS_EDIT.value, Permission.PAYMENTS_APPROVE.value,
        Permission.CREDIT_NOTES_MANAGE.value,
        Permission.VENDORS_MANAGE.value, Permission.BILLS_MANAGE.value,
        Permission.ACCOUNTING_VIEW.value, Permission.ACCOUNTING_MANAGE.value, Permission.GST_MANAGE.value,
        Permission.REPORTS_VIEW.value, Permission.REPORTS_EXPORT.value
    ],
    "Inventory Manager": [
        Permission.DASHBOARD_VIEW.value,
        Permission.PRODUCTS_VIEW.value, Permission.PRODUCTS_MANAGE.value,
        Permission.INVENTORY_MANAGE.value, Permission.WAREHOUSES_MANAGE.value,
        Permission.MANUFACTURING_VIEW.value, Permission.MANUFACTURING_MANAGE.value,
        Permission.BOM_MANAGE.value, Permission.WORK_ORDERS_MANAGE.value, Permission.QC_MANAGE.value,
        Permission.CHALLANS_MANAGE.value, Permission.PURCHASE_ORDERS_MANAGE.value,
        Permission.REPORTS_VIEW.value
    ],
    "Viewer": [
        Permission.DASHBOARD_VIEW.value,
        Permission.CUSTOMERS_VIEW.value,
        Permission.QUOTES_VIEW.value,
        Permission.ORDERS_VIEW.value,
        Permission.INVOICES_VIEW.value,
        Permission.PRODUCTS_VIEW.value,
        Permission.REPORTS_VIEW.value
    ]
}
