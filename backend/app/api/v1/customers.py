from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from app.database.session import get_db
from app.api.deps import get_current_user, require_permission
from app.core.permissions import Permission
from app.models.customer import Customer, CustomerAddress, CustomerContact
from app.models.notification import ActivityLog
from app.schemas.customer import CustomerCreate, CustomerUpdate, CustomerOut, CustomerImportResponse
from app.services.numbering_service import get_next_sequence_number
from app.services.email_service import BrevoEmailService

router = APIRouter()

@router.get("", response_model=List[CustomerOut])
def list_customers(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    gst_treatment: Optional[str] = None,
    sort_by: Optional[str] = "company_name",
    sort_order: Optional[str] = "asc",
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CUSTOMERS_VIEW.value))
):
    """Retrieve paginated list of customers with search and filters."""
    query = db.query(Customer)

    if search:
        s = f"%{search}%"
        query = query.filter(
            or_(
                Customer.company_name.ilike(s),
                Customer.display_name.ilike(s),
                Customer.customer_code.ilike(s),
                Customer.email.ilike(s),
                Customer.gstin.ilike(s),
                Customer.work_phone.ilike(s)
            )
        )

    if status_filter and status_filter != "All":
        query = query.filter(Customer.status == status_filter)

    if gst_treatment and gst_treatment != "All":
        query = query.filter(Customer.gst_treatment == gst_treatment)

    if sort_order == "desc":
        query = query.order_by(desc(getattr(Customer, sort_by, Customer.company_name)))
    else:
        query = query.order_by(getattr(Customer, sort_by, Customer.company_name))

    return query.offset(skip).limit(limit).all()

@router.post("", response_model=CustomerOut, status_code=status.HTTP_201_CREATED)
async def create_customer(
    payload: CustomerCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CUSTOMERS_CREATE.value))
):
    """Create a new B2B customer with addresses, contacts, and trigger welcome email."""
    # Check duplicate email
    existing = db.query(Customer).filter(Customer.email == payload.email.lower().strip()).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Customer with email '{payload.email}' already exists.")

    customer_code = get_next_sequence_number(db, "CUSTOMER")
    customer = Customer(
        customer_code=customer_code,
        customer_type=payload.customer_type,
        salutation=payload.salutation,
        first_name=payload.first_name,
        last_name=payload.last_name,
        company_name=payload.company_name,
        display_name=payload.display_name,
        email=payload.email.lower().strip(),
        work_phone=payload.work_phone,
        mobile=payload.mobile,
        website=payload.website,
        gst_treatment=payload.gst_treatment,
        gstin=payload.gstin.upper().strip() if payload.gstin else None,
        pan=payload.pan.upper().strip() if payload.pan else None,
        place_of_supply=payload.place_of_supply,
        currency=payload.currency,
        payment_terms=payload.payment_terms,
        credit_limit=payload.credit_limit,
        status=payload.status,
        portal_access=payload.portal_access,
        notes=payload.notes,
        outstanding_receivable=0.00,
        unused_credits=0.00
    )
    db.add(customer)
    db.flush()

    # Add addresses
    for addr in payload.addresses:
        address_obj = CustomerAddress(
            customer_id=customer.id,
            address_type=addr.address_type,
            attention=addr.attention,
            street1=addr.street1,
            street2=addr.street2,
            city=addr.city,
            state=addr.state,
            state_code=addr.state_code,
            zip_code=addr.zip_code,
            country=addr.country,
            phone=addr.phone,
            is_default=addr.is_default
        )
        db.add(address_obj)

    # Add contacts
    for ct in payload.contacts:
        contact_obj = CustomerContact(
            customer_id=customer.id,
            salutation=ct.salutation,
            first_name=ct.first_name,
            last_name=ct.last_name,
            email=ct.email,
            work_phone=ct.work_phone,
            mobile=ct.mobile,
            department=ct.department,
            designation=ct.designation,
            is_primary=ct.is_primary
        )
        db.add(contact_obj)

    # Audit log
    db.add(ActivityLog(
        user_name=current_user.full_name,
        action="Created",
        module="Customers",
        record_id=str(customer.id),
        record_number=customer.customer_code,
        description=f"Created customer '{customer.company_name}' ({customer.customer_code})"
    ))

    db.commit()
    db.refresh(customer)

    # Trigger customer welcome email
    if customer.email:
        try:
            await BrevoEmailService.send_customer_welcome_email(
                db=db,
                customer_email=customer.email,
                customer_name=customer.display_name or customer.company_name,
                company_name=customer.company_name,
                gstin=customer.gstin,
                payment_terms=customer.payment_terms,
                credit_limit=customer.credit_limit
            )
        except Exception as e:
            pass

    return customer

@router.get("/{customer_id}", response_model=CustomerOut)
def get_customer(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CUSTOMERS_VIEW.value))
):
    """Retrieve full 360 customer profile details."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/{customer_id}", response_model=CustomerOut)
async def update_customer(
    customer_id: int,
    payload: CustomerUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CUSTOMERS_EDIT.value))
):
    """Update customer record and trigger notification email."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    update_data = payload.dict(exclude_unset=True)
    changed_fields = []
    for field, val in update_data.items():
        old_val = getattr(customer, field, None)
        if old_val != val:
            changed_fields.append(f"{field.replace('_', ' ').title()}: {val}")
        setattr(customer, field, val)

    db.add(ActivityLog(
        user_name=current_user.full_name,
        action="Updated",
        module="Customers",
        record_id=str(customer.id),
        record_number=customer.customer_code,
        description=f"Updated details for customer '{customer.company_name}'"
    ))

    db.commit()
    db.refresh(customer)

    # Trigger customer notification email on profile updates
    if customer.email and changed_fields:
        try:
            await BrevoEmailService.send_customer_updated_email(
                db=db,
                customer_email=customer.email,
                customer_name=customer.display_name or customer.company_name,
                company_name=customer.company_name,
                changes_summary="; ".join(changed_fields[:6])
            )
        except Exception as e:
            pass

    return customer

@router.delete("/{customer_id}")
def delete_customer(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CUSTOMERS_DELETE.value))
):
    """Deactivate or remove a customer."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    # If customer has active invoices, mark inactive instead of hard delete
    if len(customer.invoices) > 0:
        customer.status = "Inactive"
        msg = f"Customer has existing transactions. Status set to Inactive."
    else:
        db.delete(customer)
        msg = "Customer deleted successfully."

    db.add(ActivityLog(
        user_name=current_user.full_name,
        action="Deactivated/Deleted",
        module="Customers",
        record_id=str(customer_id),
        record_number=customer.customer_code,
        description=f"Customer '{customer.company_name}' processed: {msg}"
    ))

    db.commit()
    return {"message": msg}

@router.get("/{customer_id}/transactions")
def get_customer_transactions(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CUSTOMERS_VIEW.value))
):
    """Return all transactions (Quotes, Orders, Invoices, Payments, Challans, Credit Notes) for customer 360 view."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    return {
        "quotes": [
            {
                "id": q.id,
                "quote_number": q.quote_number,
                "date": q.quote_date,
                "amount": float(q.total_amount),
                "status": q.status,
                "approval_status": q.approval_status
            }
            for q in customer.quotes
        ],
        "sales_orders": [
            {
                "id": so.id,
                "order_number": so.order_number,
                "date": so.order_date,
                "amount": float(so.total_amount),
                "status": so.status,
                "fulfillment_status": so.fulfillment_status,
                "invoicing_status": so.invoicing_status
            }
            for so in customer.sales_orders
        ],
        "invoices": [
            {
                "id": inv.id,
                "invoice_number": inv.invoice_number,
                "date": inv.invoice_date,
                "due_date": inv.due_date,
                "total_amount": float(inv.total_amount),
                "amount_paid": float(inv.amount_paid),
                "balance_due": float(inv.balance_due),
                "status": inv.status
            }
            for inv in customer.invoices
        ],
        "payments": [
            {
                "id": p.id,
                "payment_number": p.payment_number,
                "date": p.payment_date,
                "amount": float(p.amount),
                "payment_mode": p.payment_mode,
                "reference_number": p.reference_number,
                "status": p.status
            }
            for p in customer.payments
        ],
        "delivery_challans": [
            {
                "id": dc.id,
                "challan_number": dc.challan_number,
                "date": dc.challan_date,
                "type": dc.challan_type,
                "status": dc.status,
                "vehicle_number": dc.vehicle_number
            }
            for dc in customer.delivery_challans
        ],
        "credit_notes": [
            {
                "id": cn.id,
                "credit_note_number": cn.credit_note_number,
                "date": cn.credit_note_date,
                "total_amount": float(cn.total_amount),
                "remaining_balance": float(cn.remaining_balance),
                "status": cn.status
            }
            for cn in customer.credit_notes
        ]
    }

@router.post("/import-csv", response_model=CustomerImportResponse)
def import_customers_csv(
    payload: List[CustomerCreate],
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CUSTOMERS_CREATE.value))
):
    """Bulk import multiple customer records from parsed CSV data."""
    imported = []
    errors = []

    for idx, item in enumerate(payload):
        try:
            email_clean = item.email.lower().strip() if item.email else f"customer_{idx+1}@venttup-client.com"
            existing = db.query(Customer).filter(Customer.email == email_clean).first()
            if existing:
                # Update existing customer
                existing.company_name = item.company_name or existing.company_name
                existing.display_name = item.display_name or item.company_name or existing.display_name
                existing.gstin = item.gstin.upper().strip() if item.gstin else existing.gstin
                existing.pan = item.pan.upper().strip() if item.pan else existing.pan
                existing.gst_treatment = item.gst_treatment or existing.gst_treatment
                existing.place_of_supply = item.place_of_supply or existing.place_of_supply
                existing.work_phone = item.work_phone or existing.work_phone
                existing.mobile = item.mobile or existing.mobile
                existing.payment_terms = item.payment_terms or existing.payment_terms
                existing.credit_limit = item.credit_limit or existing.credit_limit
                imported.append(existing)
                continue

            customer_code = get_next_sequence_number(db, "CUSTOMER")
            cust = Customer(
                customer_code=customer_code,
                customer_type=item.customer_type or "Business",
                salutation=item.salutation or "Mr.",
                first_name=item.first_name or "Client",
                last_name=item.last_name or "",
                company_name=item.company_name,
                display_name=item.display_name or item.company_name,
                email=email_clean,
                work_phone=item.work_phone,
                mobile=item.mobile,
                website=item.website,
                gst_treatment=item.gst_treatment or "Registered Business - Regular",
                gstin=item.gstin.upper().strip() if item.gstin else None,
                pan=item.pan.upper().strip() if item.pan else None,
                place_of_supply=item.place_of_supply or "Maharashtra (27)",
                currency=item.currency or "INR",
                payment_terms=item.payment_terms or "Net 30",
                credit_limit=item.credit_limit or 500000.0,
                status=item.status or "Active",
                portal_access=item.portal_access or False,
                notes=item.notes,
                outstanding_receivable=0.00,
                unused_credits=0.00
            )
            db.add(cust)
            db.flush()

            # Add default addresses if provided
            if item.addresses:
                for addr in item.addresses:
                    db.add(CustomerAddress(
                        customer_id=cust.id,
                        address_type=addr.address_type or "Billing",
                        attention=addr.attention,
                        street1=addr.street1 or "Main Industrial Belt",
                        street2=addr.street2,
                        city=addr.city or "Pune",
                        state=addr.state or "Maharashtra",
                        state_code=addr.state_code or "27",
                        zip_code=addr.zip_code or "411001",
                        country=addr.country or "India",
                        phone=addr.phone,
                        is_default=addr.is_default
                    ))
            else:
                # Add default billing
                db.add(CustomerAddress(
                    customer_id=cust.id,
                    address_type="Billing",
                    street1="Industrial Estate",
                    city="Pune",
                    state="Maharashtra",
                    state_code="27",
                    zip_code="411001",
                    country="India",
                    is_default=True
                ))

            # Add primary contact
            db.add(CustomerContact(
                customer_id=cust.id,
                salutation=item.salutation or "Mr.",
                first_name=item.first_name or "Manager",
                last_name=item.last_name or "",
                email=email_clean,
                work_phone=item.work_phone,
                mobile=item.mobile,
                is_primary=True
            ))

            imported.append(cust)
        except Exception as e:
            errors.append(f"Row {idx + 1} ({getattr(item, 'company_name', 'Unknown')}): {str(e)}")

    if imported:
        db.add(ActivityLog(
            user_name=current_user.full_name,
            action="CSV Bulk Import",
            module="Customers",
            record_id=f"{len(imported)} records",
            record_number="BULK-IMPORT",
            description=f"Bulk imported {len(imported)} customer profiles via CSV"
        ))
        db.commit()

    return CustomerImportResponse(
        imported_count=len(imported),
        failed_count=len(errors),
        errors=errors,
        customers=imported
    )

@router.get("/{customer_id}/statement")
def get_customer_statement(
    customer_id: int,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.CUSTOMERS_VIEW.value))
):
    """Generate Zoho-style Statement of Accounts ledger for customer with running balance."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    ledger_entries = []

    # Invoices (Debit)
    for inv in customer.invoices:
        ledger_entries.append({
            "date": inv.invoice_date.isoformat() if hasattr(inv.invoice_date, 'isoformat') else str(inv.invoice_date),
            "type": "Invoice",
            "reference": inv.invoice_number,
            "description": f"Tax Invoice {inv.invoice_number}",
            "amount": float(inv.total_amount),
            "debit": float(inv.total_amount),
            "credit": 0.0,
            "due_date": inv.due_date.isoformat() if hasattr(inv.due_date, 'isoformat') else str(inv.due_date),
            "status": inv.status
        })

    # Payments (Credit)
    for p in customer.payments:
        ledger_entries.append({
            "date": p.payment_date.isoformat() if hasattr(p.payment_date, 'isoformat') else str(p.payment_date),
            "type": "Payment",
            "reference": p.payment_number,
            "description": f"Payment Received ({p.payment_mode}) - Ref: {p.reference_number or 'Direct'}",
            "amount": float(p.amount),
            "debit": 0.0,
            "credit": float(p.amount),
            "due_date": None,
            "status": p.status
        })

    # Credit Notes (Credit)
    for cn in customer.credit_notes:
        ledger_entries.append({
            "date": cn.credit_note_date.isoformat() if hasattr(cn.credit_note_date, 'isoformat') else str(cn.credit_note_date),
            "type": "Credit Note",
            "reference": cn.credit_note_number,
            "description": f"Credit Note Adjustment {cn.credit_note_number}",
            "amount": float(cn.total_amount),
            "debit": 0.0,
            "credit": float(cn.total_amount),
            "due_date": None,
            "status": cn.status
        })

    # Sort chronological
    ledger_entries.sort(key=lambda x: x["date"])

    running_balance = 0.0
    for entry in ledger_entries:
        running_balance += (entry["debit"] - entry["credit"])
        entry["running_balance"] = round(running_balance, 2)

    total_invoiced = sum(e["debit"] for e in ledger_entries)
    total_paid = sum(e["credit"] for e in ledger_entries)
    balance_due = total_invoiced - total_paid

    return {
        "customer": {
            "id": customer.id,
            "customer_code": customer.customer_code,
            "company_name": customer.company_name,
            "display_name": customer.display_name,
            "email": customer.email,
            "work_phone": customer.work_phone,
            "gstin": customer.gstin,
            "place_of_supply": customer.place_of_supply,
            "currency": customer.currency,
            "addresses": [
                {
                    "address_type": a.address_type,
                    "street1": a.street1,
                    "city": a.city,
                    "state": a.state,
                    "zip_code": a.zip_code,
                    "country": a.country
                }
                for a in customer.addresses
            ]
        },
        "statement_date": datetime.now(timezone.utc).isoformat(),
        "total_invoiced": round(total_invoiced, 2),
        "total_paid": round(total_paid, 2),
        "balance_due": round(balance_due, 2),
        "transactions": ledger_entries
    }

