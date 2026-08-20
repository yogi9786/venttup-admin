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
    "Sub Admin": [p for p in ALL_PERMISSIONS if p != Permission.ROLES_MANAGE.value],
    "IT Department": [p for p in ALL_PERMISSIONS if p != Permission.ROLES_MANAGE.value],
    "Sales": [
        Permission.CUSTOMERS_VIEW.value,
        Permission.CUSTOMERS_CREATE.value,
        Permission.CUSTOMERS_EDIT.value,
        Permission.CUSTOMERS_DELETE.value,
    ],
}

MODULE_GROUPS: Dict[str, List[Dict[str, str]]] = {
    "Dashboard": [
        {"id": Permission.DASHBOARD_VIEW.value, "label": "View Dashboard Analytics", "module": "Dashboard"}
    ],
    "Customers": [
        {"id": Permission.CUSTOMERS_VIEW.value, "label": "View Customers List & Profiles", "module": "Customers"},
        {"id": Permission.CUSTOMERS_CREATE.value, "label": "Create New Customer", "module": "Customers"},
        {"id": Permission.CUSTOMERS_EDIT.value, "label": "Edit Customer Details", "module": "Customers"},
        {"id": Permission.CUSTOMERS_DELETE.value, "label": "Delete Customer Records", "module": "Customers"}
    ],
    "Sales & Commercial": [
        {"id": Permission.QUOTES_VIEW.value, "label": "View Quotations", "module": "Sales"},
        {"id": Permission.QUOTES_CREATE.value, "label": "Create Quotations", "module": "Sales"},
        {"id": Permission.QUOTES_EDIT.value, "label": "Edit Quotations", "module": "Sales"},
        {"id": Permission.QUOTES_DELETE.value, "label": "Delete Quotations", "module": "Sales"},
        {"id": Permission.QUOTES_APPROVE.value, "label": "Approve Quotations", "module": "Sales"},
        {"id": Permission.ORDERS_VIEW.value, "label": "View Sales Orders", "module": "Sales"},
        {"id": Permission.ORDERS_CREATE.value, "label": "Create Sales Orders", "module": "Sales"},
        {"id": Permission.ORDERS_EDIT.value, "label": "Edit Sales Orders", "module": "Sales"},
        {"id": Permission.ORDERS_DELETE.value, "label": "Delete Sales Orders", "module": "Sales"},
        {"id": Permission.ORDERS_APPROVE.value, "label": "Approve Sales Orders", "module": "Sales"},
        {"id": Permission.INVOICES_VIEW.value, "label": "View Invoices", "module": "Sales"},
        {"id": Permission.INVOICES_CREATE.value, "label": "Generate Invoices", "module": "Sales"},
        {"id": Permission.INVOICES_EDIT.value, "label": "Edit Invoices", "module": "Sales"},
        {"id": Permission.INVOICES_DELETE.value, "label": "Delete Invoices", "module": "Sales"},
        {"id": Permission.INVOICES_APPROVE.value, "label": "Approve Invoices", "module": "Sales"},
        {"id": Permission.PAYMENTS_VIEW.value, "label": "View Payments Received", "module": "Sales"},
        {"id": Permission.PAYMENTS_CREATE.value, "label": "Record Payments Received", "module": "Sales"},
        {"id": Permission.PAYMENTS_EDIT.value, "label": "Edit Payment Records", "module": "Sales"},
        {"id": Permission.PAYMENTS_DELETE.value, "label": "Delete Payment Records", "module": "Sales"},
        {"id": Permission.PAYMENTS_APPROVE.value, "label": "Approve Payment Credits", "module": "Sales"},
        {"id": Permission.CREDIT_NOTES_MANAGE.value, "label": "Manage Credit Notes", "module": "Sales"},
        {"id": Permission.CHALLANS_MANAGE.value, "label": "Manage Delivery Challans", "module": "Sales"},
        {"id": Permission.EWAY_BILLS_MANAGE.value, "label": "Manage e-Way Bills", "module": "Sales"}
    ],
    "Purchases & Supply Chain": [
        {"id": Permission.VENDORS_MANAGE.value, "label": "Manage Vendors & Suppliers", "module": "Purchases"},
        {"id": Permission.PURCHASE_ORDERS_MANAGE.value, "label": "Manage Purchase Orders (PO)", "module": "Purchases"},
        {"id": Permission.BILLS_MANAGE.value, "label": "Manage Purchase Bills & Payments Made", "module": "Purchases"}
    ],
    "Products & Inventory": [
        {"id": Permission.PRODUCTS_VIEW.value, "label": "View Products & Catalog", "module": "Inventory"},
        {"id": Permission.PRODUCTS_MANAGE.value, "label": "Manage Products, SKUs & Pricing", "module": "Inventory"},
        {"id": Permission.INVENTORY_MANAGE.value, "label": "Manage Stock Adjustments & Movements", "module": "Inventory"},
        {"id": Permission.WAREHOUSES_MANAGE.value, "label": "Manage Warehouses & Storage Plants", "module": "Inventory"}
    ],
    "Manufacturing Operations": [
        {"id": Permission.MANUFACTURING_VIEW.value, "label": "View Manufacturing Dashboard", "module": "Manufacturing"},
        {"id": Permission.MANUFACTURING_MANAGE.value, "label": "Manage Plant Operations", "module": "Manufacturing"},
        {"id": Permission.BOM_MANAGE.value, "label": "Manage Bill of Materials (BOM)", "module": "Manufacturing"},
        {"id": Permission.WORK_ORDERS_MANAGE.value, "label": "Manage Shopfloor Work Orders", "module": "Manufacturing"},
        {"id": Permission.QC_MANAGE.value, "label": "Conduct Quality Control (QC) Inspections", "module": "Manufacturing"}
    ],
    "Accounting & GST": [
        {"id": Permission.ACCOUNTING_VIEW.value, "label": "View Chart of Accounts & General Ledger", "module": "Accounting"},
        {"id": Permission.ACCOUNTING_MANAGE.value, "label": "Manage Journal Entries & Expenses", "module": "Accounting"},
        {"id": Permission.GST_MANAGE.value, "label": "Manage GST Compliance & Filing", "module": "Accounting"}
    ],
    "Approvals & Reports": [
        {"id": Permission.APPROVALS_VIEW.value, "label": "View Pending Approvals Hub", "module": "Approvals"},
        {"id": Permission.APPROVALS_EXECUTE.value, "label": "Execute Approvals/Rejections", "module": "Approvals"},
        {"id": Permission.AUDIT_VIEW.value, "label": "View Activity & Security Audit Logs", "module": "Approvals"},
        {"id": Permission.REPORTS_VIEW.value, "label": "View Financial & Sales Reports", "module": "Reports"},
        {"id": Permission.REPORTS_EXPORT.value, "label": "Export CSV / PDF Reports", "module": "Reports"}
    ],
    "Communications & Documents": [
        {"id": Permission.EMAILS_VIEW.value, "label": "View Brevo Transactional Email Logs", "module": "Communications"},
        {"id": Permission.EMAILS_SEND.value, "label": "Dispatch Direct Emails & Notifications", "module": "Communications"}
    ],
    "Administration & Security": [
        {"id": Permission.USERS_MANAGE.value, "label": "Manage Staff Users & Account Creation", "module": "Administration"},
        {"id": Permission.ROLES_MANAGE.value, "label": "Manage RBAC System Roles & Permissions (Super Admin Only)", "module": "Administration"},
        {"id": Permission.SETTINGS_MANAGE.value, "label": "Manage Company Settings & GST Configuration", "module": "Administration"}
    ]
}

