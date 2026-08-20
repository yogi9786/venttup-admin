import logging
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.security import get_password_hash
from app.core.permissions import ALL_PERMISSIONS, ROLE_PERMISSIONS_MAP
from app.models.user import User, Role, PermissionModel
from app.models.setting import CompanySetting, NumberingSequence
from app.models.accounting import Account, TaxRate, Expense, Employee, Project, Timesheet
from app.models.product import ProductCategory, Warehouse, Product, StockMovement
from app.models.manufacturing import BillOfMaterials, BOMItem, WorkOrder, MaterialConsumption, QualityControl
from app.models.customer import Customer, CustomerAddress, CustomerContact
from app.models.vendor import Vendor
from app.models.sales import (
    Quote, QuoteItem, SalesOrder, SalesOrderItem, Invoice, InvoiceItem,
    DeliveryChallan, DeliveryChallanItem, Payment, PaymentAllocation, CreditNote, CreditNoteItem, EwayBill
)
from app.models.purchase import PurchaseOrder, PurchaseOrderItem, Bill, BillItem, PaymentMade
from app.models.approval import Approval, ApprovalAction
from app.models.notification import Notification, ActivityLog
from app.models.email import EmailTemplate, EmailLog

logger = logging.getLogger(__name__)

def sync_roles_and_permissions(db: Session):
    """Synchronize the 4 core system roles and permissions dynamically."""
    # Ensure all permissions exist
    perm_dict = {}
    for p_name in ALL_PERMISSIONS:
        perm = db.query(PermissionModel).filter(PermissionModel.name == p_name).first()
        if not perm:
            perm = PermissionModel(
                name=p_name,
                description=f"Permission for {p_name}",
                module=p_name.split(".")[0].capitalize()
            )
            db.add(perm)
            db.flush()
        perm_dict[p_name] = perm

    # Ensure the 4 primary roles exist and have correct permissions
    role_dict = {}
    for r_name, p_list in ROLE_PERMISSIONS_MAP.items():
        role = db.query(Role).filter(Role.name == r_name).first()
        if not role:
            role = Role(
                name=r_name,
                description=f"{r_name} system role",
                is_system=True
            )
            db.add(role)
            db.flush()
        role.permissions = [perm_dict[p] for p in p_list if p in perm_dict]
        role.is_system = True
        role_dict[r_name] = role

    db.commit()
    return role_dict

def seed_database(db: Session):
    """Seed comprehensive initial data for VentUp B2B Manufacturing ERP."""
    logger.info("Checking database state and seeding/syncing initial data...")

    # 1. Sync Roles & Permissions
    role_dict = sync_roles_and_permissions(db)

    # 2. Check & Seed / Update Demo Users for the 4 Core Roles
    # Super Admin User
    admin_user = db.query(User).filter(User.email == settings.ADMIN_EMAIL.lower()).first()
    if not admin_user:
        admin_user = User(
            email=settings.ADMIN_EMAIL.lower(),
            hashed_password=get_password_hash(settings.ADMIN_PASSWORD),
            full_name=settings.ADMIN_NAME,
            phone="+91 98765 00001",
            department="Executive Leadership",
            designation="Managing Director & Super Admin",
            avatar_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
            is_active=True,
            is_superuser=True
        )
        db.add(admin_user)
        db.flush()
    admin_user.roles = [role_dict["Super Admin"]]
    admin_user.is_superuser = True

    # Sub Admin User
    subadmin_user = db.query(User).filter(User.email == "subadmin@venttup.com").first()
    if not subadmin_user:
        subadmin_user = User(
            email="subadmin@venttup.com",
            hashed_password=get_password_hash("SubAdmin@123456"),
            full_name="Aakash Mehra",
            phone="+91 98765 00005",
            department="Operations Management",
            designation="General Operations Admin",
            avatar_url="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
            is_active=True,
            is_superuser=False
        )
        db.add(subadmin_user)
        db.flush()
    subadmin_user.roles = [role_dict["Sub Admin"]]

    # Sales User (Only Customers & Profile access)
    sales_user = db.query(User).filter(User.email == "sales@venttup.com").first()
    if not sales_user:
        sales_user = User(
            email="sales@venttup.com",
            hashed_password=get_password_hash("Sales@123456"),
            full_name="Rajesh Sharma",
            phone="+91 98765 00002",
            department="Sales & Commercial",
            designation="Senior Sales Manager",
            avatar_url="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
            is_active=True,
            is_superuser=False
        )
        db.add(sales_user)
        db.flush()
    sales_user.roles = [role_dict["Sales"]]

    # IT Department User (All access except roles.manage)
    it_user = db.query(User).filter(User.email == "it@venttup.com").first()
    if not it_user:
        it_user = User(
            email="it@venttup.com",
            hashed_password=get_password_hash("ITDept@123456"),
            full_name="Karan Verma",
            phone="+91 98765 00006",
            department="IT & Infrastructure",
            designation="Lead IT Systems Engineer",
            avatar_url="https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80",
            is_active=True,
            is_superuser=False
        )
        db.add(it_user)
        db.flush()
    it_user.roles = [role_dict["IT Department"]]

    db.commit()

    # Check if business sample records already seeded
    existing_company = db.query(CompanySetting).first()
    if existing_company:
        logger.info("Business data already seeded.")
        return


    # 5. Company Settings
    company = CompanySetting(
        company_name=settings.COMPANY_NAME,
        legal_name=settings.COMPANY_NAME,
        gstin=settings.COMPANY_GSTIN,
        pan=settings.COMPANY_PAN,
        cin="U29299PN2021PTC199882",
        email=settings.COMPANY_EMAIL,
        phone=settings.COMPANY_PHONE,
        website="https://venttup-manufacturing.com",
        street_address="Plot 42, Industrial Model Township, Phase II",
        city="Chakan, Pune",
        state=settings.COMPANY_STATE,
        state_code=settings.COMPANY_STATE_CODE,
        pincode="410501",
        country="India",
        currency="INR",
        currency_symbol="₹"
    )
    db.add(company)

    # 6. Numbering Sequences
    seqs = [
        ("CUSTOMER", "CUST-", 1006),
        ("VENDOR", "VEND-", 1004),
        ("QUOTE", "QT-", 1004),
        ("SALES_ORDER", "SO-", 1004),
        ("INVOICE", "INV-", 1005),
        ("CHALLAN", "DC-", 1003),
        ("PAYMENT", "PAY-", 1004),
        ("CREDIT_NOTE", "CN-", 1002),
        ("PO", "PO-", 1004),
        ("BILL", "BILL-", 1004),
        ("PAYMENT_MADE", "PM-", 1003),
        ("BOM", "BOM-", 1003),
        ("WORK_ORDER", "WO-", 1004),
        ("QC", "QC-", 1003),
        ("EXPENSE", "EXP-", 1005),
        ("JOURNAL", "JN-", 1005),
        ("MOVEMENT", "STK-", 1020),
        ("APPROVAL", "APR-", 1005)
    ]
    for m, p, n in seqs:
        db.add(NumberingSequence(module=m, prefix=p, next_number=n, zero_pad=4))

    # 7. Tax Rates
    taxes = [
        ("GST 18% (CGST 9% + SGST 9%)", 18.0, "GST"),
        ("IGST 18% (Integrated Tax)", 18.0, "IGST"),
        ("GST 12% (CGST 6% + SGST 6%)", 12.0, "GST"),
        ("GST 28% (CGST 14% + SGST 14%)", 28.0, "GST"),
        ("GST 5% (CGST 2.5% + SGST 2.5%)", 5.0, "GST"),
        ("GST 0% (Exempt/Nil Rated)", 0.0, "GST")
    ]
    for t_name, rate, t_type in taxes:
        db.add(TaxRate(name=t_name, rate_percentage=rate, tax_type=t_type, is_active=True))

    # 8. Chart of Accounts
    accounts = [
        ("1001", "HDFC Bank Current Account", "Asset", "Bank", 4250000.00, "50200045892114", "HDFC0001234"),
        ("1002", "ICICI Escrow Account", "Asset", "Bank", 1820000.00, "001205009844", "ICIC0000012"),
        ("1003", "Cash in Hand", "Asset", "Cash", 85000.00, None, None),
        ("1100", "Accounts Receivable", "Asset", "Receivable", 3850000.00, None, None),
        ("1200", "Inventory Finished Goods", "Asset", "Inventory", 5400000.00, None, None),
        ("1210", "Inventory Raw Materials", "Asset", "Inventory", 2950000.00, None, None),
        ("2000", "Accounts Payable", "Liability", "Payable", 2150000.00, None, None),
        ("2100", "Output GST Payable (18%)", "Liability", "Taxes", 684000.00, None, None),
        ("2110", "Input Tax Credit - CGST/SGST", "Asset", "Taxes", 342000.00, None, None),
        ("4000", "Sales Revenue - Manufacturing", "Income", "Sales", 18450000.00, None, None),
        ("5000", "Raw Material Purchases", "Expense", "COGS", 7600000.00, None, None),
        ("5100", "Factory Power & Electricity", "Expense", "Direct Expenses", 340000.00, None, None),
        ("5200", "CNC Tooling & Consumables", "Expense", "Direct Expenses", 185000.00, None, None),
        ("5300", "Logistics & Freight Outward", "Expense", "Direct Expenses", 220000.00, None, None)
    ]
    for c, n, t, sub, bal, acct_no, ifsc in accounts:
        db.add(Account(
            code=c, name=n, account_type=t, sub_category=sub,
            current_balance=bal, bank_account_number=acct_no, ifsc_code=ifsc
        ))

    # 9. Warehouses
    wh1 = Warehouse(code="WH-P1", name="Plant 1 - Chakan Main Works", address="Plot 42, IMT Chakan", city="Pune", state="Maharashtra", manager_name="Vikram Patil", manager_phone="+91 98765 11111", is_primary=True)
    wh2 = Warehouse(code="WH-FG", name="Finished Goods Depot Bhosari", address="Sector 7, MIDC Bhosari", city="Pune", state="Maharashtra", manager_name="Anil Deshmukh", manager_phone="+91 98765 22222", is_primary=False)
    wh3 = Warehouse(code="WH-RAW", name="Raw Material Yard Talegaon", address="MIDC Talegaon Dabhade", city="Pune", state="Maharashtra", manager_name="Suresh Kadam", manager_phone="+91 98765 33333", is_primary=False)
    db.add_all([wh1, wh2, wh3])
    db.flush()

    # 10. Product Categories
    cat1 = ProductCategory(name="Precision Machined Parts", code="MACH-PART", description="High tolerance CNC milled and turned components")
    cat2 = ProductCategory(name="Hydraulic Systems", code="HYDR-SYS", description="Valves, manifolds, power units and cylinders")
    cat3 = ProductCategory(name="Sheet Metal Enclosures", code="SHT-MET", description="Laser cut, bent, and powder-coated industrial enclosures")
    cat4 = ProductCategory(name="Raw Materials & Metals", code="RAW-MET", description="SS316 rods, Aluminium bars, Alloy steel sheets")
    db.add_all([cat1, cat2, cat3, cat4])
    db.flush()

    # 11. Products
    p1 = Product(
        name="SS-316 High Pressure Valve Body (DN50)",
        sku="VP-VLV-SS316-050",
        product_code="VP-VLV-050",
        item_type="Finished Goods",
        category_id=cat2.id,
        description="Forged Stainless Steel 316 2-inch ANSI Class 600 flanged valve body for petrochemical and gas pipelines.",
        unit="PCS",
        hsn_code="8481",
        gst_rate=18.00,
        selling_price=14500.00,
        purchase_price=8200.00,
        current_stock=85.00,
        reorder_point=20.00,
        min_stock=10.00,
        max_stock=300.00,
        dimensions="180 x 140 x 110 mm",
        weight_kg=6.450,
        material_grade="SS-316L ASTM A182",
        status="Active"
    )
    p2 = Product(
        name="CNC Milled Aluminium Heat Sink Enclosure 4U",
        sku="VP-HS-AL6061-4U",
        product_code="VP-HS-4U",
        item_type="Finished Goods",
        category_id=cat1.id,
        description="Precision anodized aluminium alloy 6061-T6 thermal housing with 32 fin array for industrial power inverters.",
        unit="PCS",
        hsn_code="8479",
        gst_rate=18.00,
        selling_price=8250.00,
        purchase_price=4100.00,
        current_stock=140.00,
        reorder_point=30.00,
        min_stock=15.00,
        max_stock=500.00,
        dimensions="440 x 280 x 88 mm",
        weight_kg=3.850,
        material_grade="Aluminium 6061-T6",
        status="Active"
    )
    p3 = Product(
        name="Heavy Duty Hydraulic Cylinder 50-Ton (Stroke 400mm)",
        sku="VP-CYL-HYD-50T",
        product_code="VP-CYL-50T",
        item_type="Finished Goods",
        category_id=cat2.id,
        description="Double-acting industrial hydraulic ram with hard chrome plated rod, honed steel tube and polyurethane seals.",
        unit="PCS",
        hsn_code="8412",
        gst_rate=18.00,
        selling_price=38500.00,
        purchase_price=22000.00,
        current_stock=24.00,
        reorder_point=8.00,
        min_stock=5.00,
        max_stock=60.00,
        dimensions="750 x 160 x 160 mm",
        weight_kg=34.200,
        material_grade="EN-8 / EN-19 Forged Steel",
        status="Active"
    )
    p4 = Product(
        name="IP66 Industrial Control Panel Cabinet (1200x800x400)",
        sku="VP-ENC-IP66-1200",
        product_code="VP-ENC-1200",
        item_type="Finished Goods",
        category_id=cat3.id,
        description="2.0mm CRCA steel powder-coated RAL7035 outdoor weatherproof switchgear enclosure with polyurethane gasket.",
        unit="PCS",
        hsn_code="8538",
        gst_rate=18.00,
        selling_price=19800.00,
        purchase_price=11500.00,
        current_stock=38.00,
        reorder_point=12.00,
        min_stock=8.00,
        max_stock=100.00,
        dimensions="1200 x 800 x 400 mm",
        weight_kg=42.500,
        material_grade="CRCA Steel IS-513",
        status="Active"
    )
    p5 = Product(
        name="SS-316 Round Bar Dia 65mm (Raw Stock)",
        sku="RAW-SS316-BAR-65",
        product_code="RAW-SS316-65",
        item_type="Raw Material",
        category_id=cat4.id,
        description="Mill certified ASTM A276 Grade 316 bright round bar for CNC machining.",
        unit="KGS",
        hsn_code="7222",
        gst_rate=18.00,
        selling_price=480.00,
        purchase_price=390.00,
        current_stock=3450.00,
        reorder_point=800.00,
        min_stock=500.00,
        max_stock=10000.00,
        dimensions="Length 3000 mm x Dia 65 mm",
        weight_kg=1.000,
        material_grade="SS-316",
        status="Active"
    )
    p6 = Product(
        name="Aluminium 6061-T6 Extruded Billet (Raw Stock)",
        sku="RAW-AL6061-BILLET",
        product_code="RAW-AL-6061",
        item_type="Raw Material",
        category_id=cat4.id,
        description="High grade aluminium alloy extruded profile billet for milling and CNC shaping.",
        unit="KGS",
        hsn_code="7604",
        gst_rate=18.00,
        selling_price=340.00,
        purchase_price=275.00,
        current_stock=2200.00,
        reorder_point=600.00,
        min_stock=400.00,
        max_stock=8000.00,
        weight_kg=1.000,
        material_grade="AL-6061",
        status="Active"
    )
    db.add_all([p1, p2, p3, p4, p5, p6])
    db.flush()

    # 12. Bill of Materials (BOM) for SS-316 Valve Body
    bom1 = BillOfMaterials(
        bom_number="BOM-1001",
        name="Standard Production BOM - SS316 Valve Body DN50",
        finished_product_id=p1.id,
        output_quantity=1.0,
        unit="PCS",
        version="v1.2",
        total_raw_material_cost=3120.00,
        labor_cost=1800.00,
        overhead_cost=950.00,
        total_cost=5870.00,
        is_active=True,
        is_default=True,
        notes="Includes 4-axis CNC turning, milling, hydrostatic test and passivating."
    )
    bom1.items.append(BOMItem(
        raw_material_id=p5.id,
        quantity_required=8.0000, # 8 kg SS316 bar
        unit="KGS",
        scrap_percentage=15.0,
        unit_cost=390.00,
        total_cost=3120.00,
        notes="Cut to 220mm length billets on auto bandsaw"
    ))
    db.add(bom1)
    db.flush()

    # 13. Customers (Indian B2B Enterprises)
    c1 = Customer(
        customer_code="CUST-1001",
        customer_type="Business",
        salutation="Mr.",
        first_name="Sunil",
        last_name="Kulkarni",
        company_name="Tata Motors Heavy Commercial Vehicles Ltd",
        display_name="Tata Motors Commercial",
        email="s.kulkarni@tatamotors.com",
        work_phone="020-66131000",
        mobile="+91 98220 12345",
        website="https://tatamotors.com",
        gst_treatment="Registered Business - Regular",
        gstin="27AAACT2727Q1ZW",
        pan="AAACT2727Q",
        place_of_supply="Maharashtra (27)",
        credit_limit=2500000.00,
        outstanding_receivable=785000.00,
        payment_terms="Net 45",
        status="Active"
    )
    c1.addresses.append(CustomerAddress(
        customer_id=1, address_type="Billing", attention="Accounts Payable",
        street1="Pimpri Works, Mumbai-Pune Highway", city="Pune", state="Maharashtra", state_code="27", zip_code="411018"
    ))
    c1.contacts.append(CustomerContact(
        customer_id=1, salutation="Mr.", first_name="Sunil", last_name="Kulkarni",
        email="s.kulkarni@tatamotors.com", work_phone="020-66131000", department="Procurement", designation="DGM - Sourcing", is_primary=True
    ))

    c2 = Customer(
        customer_code="CUST-1002",
        customer_type="Business",
        salutation="Ms.",
        first_name="Ananya",
        last_name="Roy",
        company_name="Bharat Heavy Electricals Limited (BHEL)",
        display_name="BHEL Power Equipment",
        email="ananya.roy@bhel.in",
        work_phone="011-66337000",
        mobile="+91 98110 54321",
        website="https://bhel.in",
        gst_treatment="Registered Business - Regular",
        gstin="07AAACB0379C1ZA",
        pan="AAACB0379C",
        place_of_supply="Delhi (07)",
        credit_limit=5000000.00,
        outstanding_receivable=1450000.00,
        payment_terms="Net 30",
        status="Active"
    )
    c2.addresses.append(CustomerAddress(
        customer_id=2, address_type="Billing", attention="Finance Dept",
        street1="BHEL House, Siri Fort", city="New Delhi", state="Delhi", state_code="07", zip_code="110049"
    ))

    c3 = Customer(
        customer_code="CUST-1003",
        customer_type="Business",
        salutation="Mr.",
        first_name="Ramesh",
        last_name="Patel",
        company_name="Larsen & Toubro Heavy Engineering Division",
        display_name="L&T Heavy Engineering",
        email="ramesh.patel@lntecc.com",
        work_phone="022-67525656",
        mobile="+91 98200 98765",
        website="https://larsentoubro.com",
        gst_treatment="Registered Business - Regular",
        gstin="27AAACL0149Q1ZH",
        pan="AAACL0149Q",
        place_of_supply="Maharashtra (27)",
        credit_limit=4000000.00,
        outstanding_receivable=920000.00,
        payment_terms="Net 30",
        status="Active"
    )
    c3.addresses.append(CustomerAddress(
        customer_id=3, address_type="Billing", attention="Central Purchase",
        street1="L&T House, Ballard Estate", city="Mumbai", state="Maharashtra", state_code="27", zip_code="400001"
    ))

    c4 = Customer(
        customer_code="CUST-1004",
        customer_type="Business",
        salutation="Mr.",
        first_name="Farhan",
        last_name="Merchant",
        company_name="Thermax Process Cooling & Energy Systems",
        display_name="Thermax Systems",
        email="farhan.m@thermaxglobal.com",
        work_phone="020-66051200",
        mobile="+91 98900 11223",
        website="https://thermaxglobal.com",
        gst_treatment="Registered Business - Regular",
        gstin="27AAACT1892R1ZG",
        pan="AAACT1892R",
        place_of_supply="Maharashtra (27)",
        credit_limit=1500000.00,
        outstanding_receivable=0.00,
        payment_terms="Net 15",
        status="Active"
    )
    c4.addresses.append(CustomerAddress(
        customer_id=4, address_type="Billing", attention="Supply Chain Desk",
        street1="Thermax House, 14 Mumbai-Pune Road", city="Pune", state="Maharashtra", state_code="27", zip_code="411003"
    ))

    c5 = Customer(
        customer_code="CUST-1005",
        customer_type="Business",
        salutation="Mr.",
        first_name="Deepak",
        last_name="Verma",
        company_name="Mahindra Defense & Security Solutions",
        display_name="Mahindra Defense",
        email="verma.deepak@mahindra.com",
        work_phone="022-24901441",
        mobile="+91 97690 33445",
        website="https://mahindra.com",
        gst_treatment="Registered Business - Regular",
        gstin="27AAACM1234D1ZF",
        pan="AAACM1234D",
        place_of_supply="Maharashtra (27)",
        credit_limit=3000000.00,
        outstanding_receivable=465000.00,
        payment_terms="Net 30",
        status="Active"
    )
    c5.addresses.append(CustomerAddress(
        customer_id=5, address_type="Billing", attention="Defence Sourcing Desk",
        street1="Mahindra Towers, Worli", city="Mumbai", state="Maharashtra", state_code="27", zip_code="400018"
    ))

    db.add_all([c1, c2, c3, c4, c5])
    db.flush()

    # 14. Vendors (Suppliers)
    v1 = Vendor(
        vendor_code="VEND-1001",
        salutation="Mr.",
        first_name="Amit",
        last_name="Jindal",
        company_name="Jindal Stainless Steel Specialty Plates Ltd",
        display_name="Jindal Stainless",
        email="sales@jindalstainless.com",
        work_phone="011-26188345",
        gst_treatment="Registered Business - Regular",
        gstin="06AAACJ0123F1ZV",
        source_of_supply="Haryana (06)",
        outstanding_payable=840000.00,
        bank_name="State Bank of India",
        bank_account_number="38992100451",
        bank_ifsc="SBIN0001420",
        status="Active"
    )
    v2 = Vendor(
        vendor_code="VEND-1002",
        salutation="Mr.",
        first_name="Sanjay",
        last_name="Birla",
        company_name="Hindalco Industries Ltd - Extruded Metals",
        display_name="Hindalco Metals",
        email="sanjay.b@adityabirla.com",
        work_phone="022-66626666",
        gst_treatment="Registered Business - Regular",
        gstin="27AAACH0124K1Z1",
        source_of_supply="Maharashtra (27)",
        outstanding_payable=620000.00,
        bank_name="Axis Bank",
        bank_account_number="91802004589211",
        bank_ifsc="UTIB0000045",
        status="Active"
    )
    v3 = Vendor(
        vendor_code="VEND-1003",
        salutation="Mr.",
        first_name="Karthik",
        last_name="Rao",
        company_name="SKF Precision Bearings & Seals India",
        display_name="SKF Bearings",
        email="karthik.rao@skf.com",
        work_phone="020-66112500",
        gst_treatment="Registered Business - Regular",
        gstin="27AAACS0129L1ZW",
        source_of_supply="Maharashtra (27)",
        outstanding_payable=185000.00,
        bank_name="Citibank NA",
        bank_account_number="0034589201",
        bank_ifsc="CITI0000002",
        status="Active"
    )
    db.add_all([v1, v2, v3])
    db.flush()

    # 15. Quotes
    q1 = Quote(
        quote_number="QT-1001",
        customer_id=c1.id,
        quote_date=datetime.now(timezone.utc) - timedelta(days=18),
        expiry_date=datetime.now(timezone.utc) + timedelta(days=12),
        reference_number="RFQ-TM-2026-88",
        salesperson_name="Rajesh Sharma",
        place_of_supply="Maharashtra (27)",
        subtotal=290000.00,
        discount_amount=10000.00,
        cgst_amount=25200.00,
        sgst_amount=25200.00,
        igst_amount=0.00,
        tax_total=50400.00,
        total_amount=330400.00,
        status="Converted",
        approval_status="Approved"
    )
    q1.items.append(QuoteItem(
        product_id=p1.id,
        product_name=p1.name,
        hsn_code=p1.hsn_code,
        quantity=20.00,
        unit="PCS",
        unit_price=14500.00,
        discount_amount=10000.00,
        gst_rate=18.00,
        tax_amount=50400.00,
        total=330400.00
    ))

    q2 = Quote(
        quote_number="QT-1002",
        customer_id=c2.id,
        quote_date=datetime.now(timezone.utc) - timedelta(days=5),
        expiry_date=datetime.now(timezone.utc) + timedelta(days=25),
        reference_number="BHEL-DEL-TEN-09",
        salesperson_name="Rajesh Sharma",
        place_of_supply="Delhi (07)",
        subtotal=412500.00,
        discount_amount=0.00,
        cgst_amount=0.00,
        sgst_amount=0.00,
        igst_amount=74250.00,
        tax_total=74250.00,
        total_amount=486750.00,
        status="Sent",
        approval_status="Approved"
    )
    q2.items.append(QuoteItem(
        product_id=p2.id,
        product_name=p2.name,
        hsn_code=p2.hsn_code,
        quantity=50.00,
        unit="PCS",
        unit_price=8250.00,
        gst_rate=18.00,
        tax_amount=74250.00,
        total=486750.00
    ))

    q3 = Quote(
        quote_number="QT-1003",
        customer_id=c5.id,
        quote_date=datetime.now(timezone.utc) - timedelta(days=2),
        expiry_date=datetime.now(timezone.utc) + timedelta(days=28),
        reference_number="MDSS-HYD-50T-01",
        salesperson_name="Rajesh Sharma",
        place_of_supply="Maharashtra (27)",
        subtotal=385000.00,
        discount_amount=15000.00,
        cgst_amount=33300.00,
        sgst_amount=33300.00,
        igst_amount=0.00,
        tax_total=66600.00,
        total_amount=436600.00,
        status="Draft",
        approval_status="Pending"
    )
    q3.items.append(QuoteItem(
        product_id=p3.id,
        product_name=p3.name,
        hsn_code=p3.hsn_code,
        quantity=10.00,
        unit="PCS",
        unit_price=38500.00,
        discount_amount=15000.00,
        gst_rate=18.00,
        tax_amount=66600.00,
        total=436600.00
    ))
    db.add_all([q1, q2, q3])
    db.flush()

    # 16. Sales Orders
    so1 = SalesOrder(
        order_number="SO-1001",
        quote_id=q1.id,
        customer_id=c1.id,
        order_date=datetime.now(timezone.utc) - timedelta(days=15),
        expected_delivery_date=datetime.now(timezone.utc) + timedelta(days=5),
        reference_number="PO-TM-99882",
        salesperson_name="Rajesh Sharma",
        place_of_supply="Maharashtra (27)",
        subtotal=290000.00,
        discount_amount=10000.00,
        cgst_amount=25200.00,
        sgst_amount=25200.00,
        igst_amount=0.00,
        tax_total=50400.00,
        total_amount=330400.00,
        invoiced_amount=330400.00,
        status="Confirmed",
        approval_status="Approved",
        invoicing_status="Invoiced",
        fulfillment_status="Fulfilled"
    )
    so1.items.append(SalesOrderItem(
        product_id=p1.id,
        product_name=p1.name,
        hsn_code=p1.hsn_code,
        quantity=20.00,
        quantity_delivered=20.00,
        quantity_invoiced=20.00,
        unit="PCS",
        unit_price=14500.00,
        discount_amount=10000.00,
        gst_rate=18.00,
        tax_amount=50400.00,
        total=330400.00
    ))

    so2 = SalesOrder(
        order_number="SO-1002",
        customer_id=c3.id,
        order_date=datetime.now(timezone.utc) - timedelta(days=8),
        expected_delivery_date=datetime.now(timezone.utc) + timedelta(days=12),
        reference_number="LT-HE-PUNE-441",
        salesperson_name="Rajesh Sharma",
        place_of_supply="Maharashtra (27)",
        subtotal=770000.00,
        discount_amount=20000.00,
        cgst_amount=67500.00,
        sgst_amount=67500.00,
        igst_amount=0.00,
        tax_total=135000.00,
        total_amount=885000.00,
        invoiced_amount=885000.00,
        status="Processing",
        approval_status="Approved",
        invoicing_status="Invoiced",
        fulfillment_status="Unfulfilled"
    )
    so2.items.append(SalesOrderItem(
        product_id=p3.id,
        product_name=p3.name,
        hsn_code=p3.hsn_code,
        quantity=20.00,
        quantity_delivered=0.00,
        quantity_invoiced=20.00,
        unit="PCS",
        unit_price=38500.00,
        discount_amount=20000.00,
        gst_rate=18.00,
        tax_amount=135000.00,
        total=885000.00
    ))

    so3 = SalesOrder(
        order_number="SO-1003",
        customer_id=c5.id,
        order_date=datetime.now(timezone.utc) - timedelta(days=1),
        expected_delivery_date=datetime.now(timezone.utc) + timedelta(days=14),
        reference_number="MDSS-PO-5510",
        salesperson_name="Rajesh Sharma",
        place_of_supply="Maharashtra (27)",
        subtotal=465000.00,
        discount_amount=0.00,
        cgst_amount=41850.00,
        sgst_amount=41850.00,
        igst_amount=0.00,
        tax_total=83700.00,
        total_amount=548700.00,
        invoiced_amount=0.00,
        status="Draft",
        approval_status="Pending",
        invoicing_status="Not Invoiced",
        fulfillment_status="Unfulfilled"
    )
    so3.items.append(SalesOrderItem(
        product_id=p4.id,
        product_name=p4.name,
        hsn_code=p4.hsn_code,
        quantity=25.00,
        quantity_delivered=0.00,
        quantity_invoiced=0.00,
        unit="PCS",
        unit_price=18600.00,
        discount_amount=0.00,
        gst_rate=18.00,
        tax_amount=83700.00,
        total=548700.00
    ))
    db.add_all([so1, so2, so3])
    db.flush()

    # 17. Invoices
    inv1 = Invoice(
        invoice_number="INV-1001",
        sales_order_id=so1.id,
        customer_id=c1.id,
        invoice_date=datetime.now(timezone.utc) - timedelta(days=14),
        due_date=datetime.now(timezone.utc) + timedelta(days=16),
        reference_number="PO-TM-99882",
        salesperson_name="Rajesh Sharma",
        place_of_supply="Maharashtra (27)",
        subtotal=290000.00,
        discount_amount=10000.00,
        cgst_amount=25200.00,
        sgst_amount=25200.00,
        igst_amount=0.00,
        tax_total=50400.00,
        total_amount=330400.00,
        amount_paid=330400.00,
        balance_due=0.00,
        status="Paid",
        approval_status="Approved",
        email_sent=True,
        email_sent_at=datetime.now(timezone.utc) - timedelta(days=14)
    )
    inv1.items.append(InvoiceItem(
        product_id=p1.id,
        product_name=p1.name,
        hsn_code=p1.hsn_code,
        quantity=20.00,
        unit="PCS",
        unit_price=14500.00,
        discount_amount=10000.00,
        gst_rate=18.00,
        cgst_amount=25200.00,
        sgst_amount=25200.00,
        igst_amount=0.00,
        tax_amount=50400.00,
        total=330400.00
    ))

    inv2 = Invoice(
        invoice_number="INV-1002",
        sales_order_id=so2.id,
        customer_id=c3.id,
        invoice_date=datetime.now(timezone.utc) - timedelta(days=7),
        due_date=datetime.now(timezone.utc) + timedelta(days=23),
        reference_number="LT-HE-PUNE-441",
        salesperson_name="Rajesh Sharma",
        place_of_supply="Maharashtra (27)",
        subtotal=770000.00,
        discount_amount=20000.00,
        cgst_amount=67500.00,
        sgst_amount=67500.00,
        igst_amount=0.00,
        tax_total=135000.00,
        total_amount=885000.00,
        amount_paid=0.00,
        balance_due=885000.00,
        status="Sent",
        approval_status="Approved",
        email_sent=True,
        email_sent_at=datetime.now(timezone.utc) - timedelta(days=7)
    )
    inv2.items.append(InvoiceItem(
        product_id=p3.id,
        product_name=p3.name,
        hsn_code=p3.hsn_code,
        quantity=20.00,
        unit="PCS",
        unit_price=38500.00,
        discount_amount=20000.00,
        gst_rate=18.00,
        cgst_amount=67500.00,
        sgst_amount=67500.00,
        igst_amount=0.00,
        tax_amount=135000.00,
        total=885000.00
    ))

    inv3 = Invoice(
        invoice_number="INV-1003",
        customer_id=c2.id,
        invoice_date=datetime.now(timezone.utc) - timedelta(days=35),
        due_date=datetime.now(timezone.utc) - timedelta(days=5),
        reference_number="BHEL-P-8890",
        salesperson_name="Rajesh Sharma",
        place_of_supply="Delhi (07)",
        subtotal=1250000.00,
        discount_amount=0.00,
        cgst_amount=0.00,
        sgst_amount=0.00,
        igst_amount=225000.00,
        tax_total=225000.00,
        total_amount=1475000.00,
        amount_paid=0.00,
        balance_due=1475000.00,
        status="Overdue",
        approval_status="Approved",
        email_sent=True,
        email_sent_at=datetime.now(timezone.utc) - timedelta(days=35)
    )
    inv3.items.append(InvoiceItem(
        product_id=p2.id,
        product_name=p2.name,
        hsn_code=p2.hsn_code,
        quantity=150.00,
        unit="PCS",
        unit_price=8333.33,
        discount_amount=0.00,
        gst_rate=18.00,
        cgst_amount=0.00,
        sgst_amount=0.00,
        igst_amount=225000.00,
        tax_amount=225000.00,
        total=1475000.00
    ))
    db.add_all([inv1, inv2, inv3])
    db.flush()

    # 18. Payments Received
    pay1 = Payment(
        payment_number="PAY-1001",
        customer_id=c1.id,
        payment_date=datetime.now(timezone.utc) - timedelta(days=10),
        amount=330400.00,
        unused_amount=0.00,
        payment_mode="Bank Transfer",
        reference_number="HDFC-NEFT-9912048591",
        deposit_to="HDFC Bank Current Account",
        notes="Received full settlement for INV-1001",
        status="Received",
        approval_status="Approved"
    )
    pay1.allocations.append(PaymentAllocation(
        invoice_id=inv1.id,
        allocated_amount=330400.00
    ))
    db.add(pay1)

    # 19. Delivery Challan & e-Way Bill
    dc1 = DeliveryChallan(
        challan_number="DC-1001",
        sales_order_id=so1.id,
        customer_id=c1.id,
        challan_date=datetime.now(timezone.utc) - timedelta(days=12),
        challan_type="Supply on Sale",
        dispatch_mode="Road",
        vehicle_number="MH-14-GH-9912",
        transporter_name="VRL Logistics Ltd",
        driver_name="Santosh Shinde",
        driver_phone="+91 98221 44556",
        delivery_address="Tata Motors Pimpri Works, Gate #4",
        status="Delivered"
    )
    dc1.items.append(DeliveryChallanItem(
        product_id=p1.id,
        product_name=p1.name,
        hsn_code=p1.hsn_code,
        quantity=20.00,
        unit="PCS"
    ))
    db.add(dc1)

    eway1 = EwayBill(
        eway_bill_number="331289045521",
        invoice_id=inv1.id,
        generated_date=datetime.now(timezone.utc) - timedelta(days=12),
        valid_until=datetime.now(timezone.utc) - timedelta(days=10),
        from_gstin=settings.COMPANY_GSTIN,
        to_gstin=c1.gstin,
        transporter_id="27AABCV5512F1Z4",
        transporter_name="VRL Logistics Ltd",
        vehicle_number="MH-14-GH-9912",
        approx_distance_km=45,
        status="Active"
    )
    db.add(eway1)

    # 20. Purchase Orders & Bills
    po1 = PurchaseOrder(
        po_number="PO-1001",
        vendor_id=v1.id,
        order_date=datetime.now(timezone.utc) - timedelta(days=20),
        delivery_date=datetime.now(timezone.utc) - timedelta(days=12),
        reference_number="RFQ-JINDAL-99",
        payment_terms="Net 30",
        source_of_supply="Haryana (06)",
        subtotal=780000.00,
        discount_amount=0.00,
        tax_total=140400.00,
        total_amount=920400.00,
        billed_amount=920400.00,
        status="Received",
        approval_status="Approved"
    )
    po1.items.append(PurchaseOrderItem(
        product_id=p5.id,
        product_name=p5.name,
        hsn_code=p5.hsn_code,
        quantity=2000.00,
        quantity_received=2000.00,
        unit="KGS",
        unit_price=390.00,
        gst_rate=18.00,
        tax_amount=140400.00,
        total=920400.00
    ))
    db.add(po1)
    db.flush()

    bill1 = Bill(
        bill_number="BILL-1001",
        vendor_bill_number="JSL/INV/2026/894",
        purchase_order_id=po1.id,
        vendor_id=v1.id,
        bill_date=datetime.now(timezone.utc) - timedelta(days=12),
        due_date=datetime.now(timezone.utc) + timedelta(days=18),
        payment_terms="Net 30",
        subtotal=780000.00,
        discount_amount=0.00,
        cgst_amount=0.00,
        sgst_amount=0.00,
        igst_amount=140400.00,
        tax_total=140400.00,
        total_amount=920400.00,
        amount_paid=0.00,
        balance_due=920400.00,
        status="Approved",
        approval_status="Approved"
    )
    bill1.items.append(BillItem(
        product_id=p5.id,
        product_name=p5.name,
        hsn_code=p5.hsn_code,
        quantity=2000.00,
        unit="KGS",
        unit_price=390.00,
        gst_rate=18.00,
        tax_amount=140400.00,
        total=920400.00
    ))
    db.add(bill1)

    # 21. Work Orders & Manufacturing QC
    wo1 = WorkOrder(
        work_order_number="WO-1001",
        bom_id=bom1.id,
        product_id=p1.id,
        target_warehouse_id=wh1.id,
        quantity_to_produce=30.00,
        quantity_produced=30.00,
        quantity_rejected=0.00,
        status="Completed",
        batch_number="BATCH-2026-VLV-01",
        assigned_supervisor="Vikram Patil",
        machine_center="Mazak 5-Axis CNC Center #1",
        start_time=datetime.now(timezone.utc) - timedelta(days=16),
        completion_time=datetime.now(timezone.utc) - timedelta(days=13)
    )
    wo1.consumptions.append(MaterialConsumption(
        product_id=p5.id,
        warehouse_id=wh3.id,
        quantity_planned=240.00,
        quantity_consumed=240.00,
        unit="KGS"
    ))
    db.add(wo1)
    db.flush()

    qc1 = QualityControl(
        qc_number="QC-1001",
        work_order_id=wo1.id,
        inspector_name="Rohan Joshi (Senior QA/QC Lead)",
        inspection_date=datetime.now(timezone.utc) - timedelta(days=13),
        total_inspected=30.00,
        quantity_passed=30.00,
        quantity_failed=0.00,
        status="Passed",
        test_parameters="Hydrostatic pressure test @ 150 bar held for 15 mins. Surface roughness Ra = 0.8 um verified by Mitutoyo profilometer.",
        remarks="Zero leaks. Dimensions within +/- 0.02 mm tolerance."
    )
    db.add(qc1)

    wo2 = WorkOrder(
        work_order_number="WO-1002",
        bom_id=bom1.id,
        product_id=p1.id,
        target_warehouse_id=wh1.id,
        quantity_to_produce=50.00,
        quantity_produced=0.00,
        quantity_rejected=0.00,
        status="In Progress",
        batch_number="BATCH-2026-VLV-02",
        assigned_supervisor="Vikram Patil",
        machine_center="Doosan Turning Center #4",
        start_time=datetime.now(timezone.utc) - timedelta(days=2)
    )
    wo2.consumptions.append(MaterialConsumption(
        product_id=p5.id,
        warehouse_id=wh3.id,
        quantity_planned=400.00,
        quantity_consumed=400.00,
        unit="KGS"
    ))
    db.add(wo2)

    # 22. Approvals Queue (Real Items)
    appr1 = Approval(
        approval_code="APR-1001",
        module="Sales Order",
        record_id=so3.id,
        record_number=so3.order_number,
        amount=float(so3.total_amount),
        customer_vendor_name="Mahindra Defense",
        requested_by="Rajesh Sharma",
        reason="Sales order discount & credit terms verification",
        status="Pending"
    )
    appr1.actions.append(ApprovalAction(
        action="Submitted", actor_name="Rajesh Sharma", comments="Submitted for management sign-off"
    ))

    appr2 = Approval(
        approval_code="APR-1002",
        module="Quote",
        record_id=q3.id,
        record_number=q3.quote_number,
        amount=float(q3.total_amount),
        customer_vendor_name="Mahindra Defense",
        requested_by="Rajesh Sharma",
        reason="Quotation special pricing rate approval",
        status="Pending"
    )
    appr2.actions.append(ApprovalAction(
        action="Submitted", actor_name="Rajesh Sharma", comments="Awaiting pricing committee review"
    ))
    db.add_all([appr1, appr2])

    # 23. Expenses
    exp1 = Expense(
        expense_number="EXP-1001",
        expense_date=datetime.now(timezone.utc) - timedelta(days=8),
        category="Factory Electricity",
        amount=145000.00,
        paid_through="HDFC Bank Current Account",
        vendor_name="Maharashtra State Electricity Distribution Co.",
        gst_treatment="Registered Business - Regular",
        gstin="27AAACM1122Q1ZZ",
        gst_rate=18.00,
        tax_amount=26100.00,
        notes="High tension industrial feeder electricity bill for Chakan Plant"
    )
    exp2 = Expense(
        expense_number="EXP-1002",
        expense_date=datetime.now(timezone.utc) - timedelta(days=4),
        category="Tooling Maintenance",
        amount=48000.00,
        paid_through="HDFC Bank Current Account",
        vendor_name="Kennametal India Carbide Tools",
        gst_treatment="Registered Business - Regular",
        gstin="27AAACK0988R1ZW",
        gst_rate=18.00,
        tax_amount=8640.00,
        notes="Carbide end mills and CNC indexable inserts"
    )
    db.add_all([exp1, exp2])

    # 24. Email Templates
    templates = [
        ("SO_APPROVED", "Sales Order Approved", "Your Sales Order #{order_number} is Confirmed", "<h1>Sales Order Approved</h1>"),
        ("INV_CREATED", "Tax Invoice Created", "Tax Invoice #{invoice_number} from VentUp", "<h1>Tax Invoice</h1>"),
        ("PAY_RECEIVED", "Payment Receipt", "Payment Receipt #{payment_number} Received", "<h1>Payment Acknowledgement</h1>")
    ]
    for code, name, subj, body in templates:
        db.add(EmailTemplate(code=code, name=name, subject=subj, body_html=body, is_system=True))

    # Email logs
    db.add(EmailLog(
        recipient_email="s.kulkarni@tatamotors.com",
        recipient_name="Sunil Kulkarni",
        subject=f"Sales Order #SO-1001 Approved - {settings.COMPANY_NAME}",
        template_code="SO_APPROVED",
        module="Sales Orders",
        record_number="SO-1001",
        status="Delivered",
        brevo_message_id="brevo-seed-so1001",
        sent_at=datetime.now(timezone.utc) - timedelta(days=15)
    ))
    db.add(EmailLog(
        recipient_email="s.kulkarni@tatamotors.com",
        recipient_name="Sunil Kulkarni",
        subject=f"Tax Invoice #INV-1001 from {settings.COMPANY_NAME}",
        template_code="INV_CREATED",
        module="Invoices",
        record_number="INV-1001",
        status="Delivered",
        brevo_message_id="brevo-seed-inv1001",
        sent_at=datetime.now(timezone.utc) - timedelta(days=14)
    ))
    db.add(EmailLog(
        recipient_email="s.kulkarni@tatamotors.com",
        recipient_name="Sunil Kulkarni",
        subject=f"Payment Receipt #PAY-1001 - {settings.COMPANY_NAME}",
        template_code="PAY_RECEIVED",
        module="Payments",
        record_number="PAY-1001",
        status="Delivered",
        brevo_message_id="brevo-seed-pay1001",
        sent_at=datetime.now(timezone.utc) - timedelta(days=10)
    ))

    # 25. Notifications
    notifs = [
        Notification(
            title="⚠️ Action Required: Sales Order #SO-1003 Pending Approval",
            message="Sales Manager Rajesh Sharma submitted SO-1003 for Mahindra Defense amounting to ₹5,48,700 for approval.",
            notification_type="Approval",
            link_url="/approvals",
            is_read=False
        ),
        Notification(
            title="💰 Payment Received: ₹3,30,400 from Tata Motors",
            message="Payment #PAY-1001 has been credited to HDFC Current Account and reconciled against Invoice #INV-1001.",
            notification_type="Payment",
            link_url="/sales/payments-received",
            is_read=True
        ),
        Notification(
            title="⚡ Work Order #WO-1002 In Progress",
            message="Plant Supervisor Vikram Patil started production of 50 units of SS-316 Valve Bodies on Doosan CNC Center #4.",
            notification_type="Order",
            link_url="/manufacturing/work-orders",
            is_read=False
        )
    ]
    db.add_all(notifs)

    # 26. Activity Logs
    activity = [
        ActivityLog(user_name="Rajesh Sharma", action="Created", module="Sales Orders", record_number="SO-1003", description="Created Sales Order #SO-1003 for Mahindra Defense amounting to ₹5,48,700"),
        ActivityLog(user_name="Priya Nair", action="Reconciled", module="Payments", record_number="PAY-1001", description="Applied ₹3,30,400 bank transfer against Invoice #INV-1001"),
        ActivityLog(user_name="Rohan Joshi", action="QC Passed", module="Manufacturing", record_number="QC-1001", description="Approved 30 units of SS-316 Valve Bodies under QC-1001"),
        ActivityLog(user_name="System", action="Sent Email", module="Emails", record_number="INV-1001", description="Dispatched automated Brevo invoice notification to s.kulkarni@tatamotors.com")
    ]
    db.add_all(activity)

    db.commit()
    logger.info("Successfully completed B2B ERP database seeding with rich manufacturing data.")
