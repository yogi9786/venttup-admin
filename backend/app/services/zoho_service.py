import logging
import httpx
from datetime import datetime, timezone
from typing import Optional, Dict, Any, List, Tuple
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.customer import Customer, CustomerAddress, CustomerContact
from app.models.notification import ActivityLog
from app.services.numbering_service import get_next_sequence_number
from app.services.email_service import BrevoEmailService

logger = logging.getLogger(__name__)

class ZohoBooksService:
    """Service to connect, sync, and process real-time events from Zoho Books & Zoho CRM API."""

    @classmethod
    async def get_access_token(cls) -> Tuple[Optional[str], Optional[str]]:
        """Exchange refresh token for a live Zoho Books OAuth2 access token."""
        if not settings.ZOHO_CLIENT_ID or not settings.ZOHO_CLIENT_SECRET or not settings.ZOHO_REFRESH_TOKEN:
            return None, "Zoho API credentials (ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_REFRESH_TOKEN) not configured in .env"

        domain = settings.ZOHO_DOMAIN or "zoho.in"
        token_url = f"https://accounts.{domain}/oauth/v2/token"
        params = {
            "refresh_token": settings.ZOHO_REFRESH_TOKEN,
            "client_id": settings.ZOHO_CLIENT_ID,
            "client_secret": settings.ZOHO_CLIENT_SECRET,
            "grant_type": "refresh_token"
        }

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(token_url, params=params)
                data = resp.json()
                if "access_token" in data:
                    return data["access_token"], None
                else:
                    err = data.get("error", resp.text)
                    logger.error(f"Zoho token refresh failed: {err}")
                    return None, f"Zoho OAuth error: {err}"
        except Exception as e:
            logger.error(f"Exception requesting Zoho access token: {e}")
            return None, f"Network error connecting to Zoho accounts: {str(e)}"

    @classmethod
    async def fetch_contacts(cls, access_token: str) -> Tuple[List[Dict[str, Any]], Optional[str]]:
        """Fetch all contacts/customers from Zoho Books API."""
        domain = settings.ZOHO_DOMAIN or "zoho.in"
        org_id = settings.ZOHO_ORGANIZATION_ID
        if not org_id:
            return [], "ZOHO_ORGANIZATION_ID not configured in .env"

        url = f"https://books.{domain}/api/v3/contacts"
        headers = {
            "Authorization": f"Zoho-oauthtoken {access_token}",
            "X-com-zoho-books-organizationid": org_id
        }
        params = {"contact_type": "customer", "per_page": 200}

        try:
            async with httpx.AsyncClient(timeout=25.0) as client:
                resp = await client.get(url, headers=headers, params=params)
                if resp.status_code == 200:
                    data = resp.json()
                    return data.get("contacts", []), None
                else:
                    return [], f"Zoho Books API error ({resp.status_code}): {resp.text}"
        except Exception as e:
            return [], f"Error calling Zoho Books API: {str(e)}"

    @classmethod
    async def sync_customers(
        cls,
        db: Session,
        trigger_welcome_email: bool = False,
        performed_by: str = "Admin Sync"
    ) -> Dict[str, Any]:
        """Fetch contacts from Zoho Books and sync into local database, optionally triggering emails."""
        token, err = await cls.get_access_token()
        if not token:
            return {"success": False, "error": err, "created_count": 0, "updated_count": 0}

        contacts, fetch_err = await cls.fetch_contacts(token)
        if fetch_err:
            return {"success": False, "error": fetch_err, "created_count": 0, "updated_count": 0}

        created_count = 0
        updated_count = 0
        email_sent_count = 0

        for c in contacts:
            email = (c.get("email") or "").lower().strip()
            company_name = c.get("company_name") or c.get("contact_name") or "Unnamed Zoho Customer"
            display_name = c.get("contact_name") or company_name
            gst_treatment = c.get("gst_treatment") or "business_regular"
            gstin = (c.get("gst_no") or c.get("tax_id") or "").upper().strip() or None
            pan = (c.get("pan_no") or (gstin[2:12] if gstin and len(gstin) >= 12 else None))
            phone = c.get("phone") or c.get("mobile") or ""
            website = c.get("website") or ""
            credit_limit = float(c.get("credit_limit") or 0.0)
            payment_terms = f"Net {c.get('payment_terms', 30)}" if str(c.get('payment_terms', '')).isdigit() else str(c.get('payment_terms') or 'Net 30')
            place_of_supply = c.get("place_of_supply") or "Maharashtra"

            # Check if customer already exists by email or company name
            existing = None
            if email:
                existing = db.query(Customer).filter(Customer.email == email).first()
            if not existing and company_name:
                existing = db.query(Customer).filter(Customer.company_name == company_name).first()

            if existing:
                # Update existing record
                existing.company_name = company_name
                existing.display_name = display_name
                if gstin: existing.gstin = gstin
                if pan: existing.pan = pan
                if gst_treatment: existing.gst_treatment = gst_treatment
                if phone: existing.work_phone = phone
                if website: existing.website = website
                existing.credit_limit = credit_limit
                existing.payment_terms = payment_terms
                existing.place_of_supply = place_of_supply
                updated_count += 1
            else:
                # Create new Customer
                cust_code = get_next_sequence_number(db, "CUSTOMER")
                new_cust = Customer(
                    customer_code=cust_code,
                    customer_type="Business",
                    salutation=c.get("salutation"),
                    first_name=c.get("first_name"),
                    last_name=c.get("last_name"),
                    company_name=company_name,
                    display_name=display_name,
                    email=email or f"customer_{cust_code.lower()}@venttup-imported.com",
                    work_phone=phone,
                    mobile=c.get("mobile"),
                    website=website,
                    gst_treatment=gst_treatment,
                    gstin=gstin,
                    pan=pan,
                    place_of_supply=place_of_supply,
                    currency="INR",
                    payment_terms=payment_terms,
                    credit_limit=credit_limit,
                    status="Active",
                    portal_access=True,
                    notes=f"Synced from Zoho Books (ID: {c.get('contact_id')})",
                    outstanding_receivable=float(c.get("outstanding_receivable_amount") or 0.0),
                    unused_credits=float(c.get("unused_credits_receivable_amount") or 0.0)
                )
                db.add(new_cust)
                db.flush()

                # Add billing address if present
                b_addr = c.get("billing_address")
                if b_addr and (b_addr.get("address") or b_addr.get("city")):
                    db.add(CustomerAddress(
                        customer_id=new_cust.id,
                        address_type="Billing",
                        street1=b_addr.get("address"),
                        street2=b_addr.get("street2"),
                        city=b_addr.get("city") or "Mumbai",
                        state=b_addr.get("state") or "Maharashtra",
                        state_code=b_addr.get("state_code") or "27",
                        zip_code=b_addr.get("zip") or "400001",
                        country=b_addr.get("country") or "India",
                        is_default=True
                    ))

                # Add shipping address if present
                s_addr = c.get("shipping_address")
                if s_addr and (s_addr.get("address") or s_addr.get("city")):
                    db.add(CustomerAddress(
                        customer_id=new_cust.id,
                        address_type="Shipping",
                        street1=s_addr.get("address"),
                        street2=s_addr.get("street2"),
                        city=s_addr.get("city") or "Mumbai",
                        state=s_addr.get("state") or "Maharashtra",
                        state_code=s_addr.get("state_code") or "27",
                        zip_code=s_addr.get("zip") or "400001",
                        country=s_addr.get("country") or "India",
                        is_default=True
                    ))

                created_count += 1

                # Send welcome email if requested and email is valid
                if trigger_welcome_email and email and "@" in email:
                    try:
                        sent = await BrevoEmailService.send_customer_welcome_email(
                            db=db,
                            customer_email=email,
                            customer_name=display_name,
                            company_name=company_name,
                            gstin=gstin,
                            payment_terms=payment_terms,
                            credit_limit=credit_limit
                        )
                        if sent:
                            email_sent_count += 1
                    except Exception as ex:
                        logger.error(f"Error triggering welcome email for synced Zoho customer: {ex}")

        # Audit log
        db.add(ActivityLog(
            user_name=performed_by,
            action="Zoho Books Sync",
            module="Customers",
            record_id="ZOHO_SYNC",
            record_number="ZOHO",
            description=f"Synced from Zoho Books: {created_count} created, {updated_count} updated, {email_sent_count} emails dispatched."
        ))

        db.commit()

        return {
            "success": True,
            "created_count": created_count,
            "updated_count": updated_count,
            "emails_dispatched": email_sent_count,
            "total_synced": len(contacts)
        }

    @classmethod
    async def process_webhook(cls, db: Session, payload: Dict[str, Any]) -> Dict[str, Any]:
        """Process incoming real-time webhooks from Zoho Books / Zoho CRM."""
        event_type = payload.get("event") or payload.get("type") or "contact_created"
        contact_data = payload.get("contact") or payload.get("data") or payload

        email = (contact_data.get("email") or "").lower().strip()
        company_name = contact_data.get("company_name") or contact_data.get("contact_name") or "Zoho Webhook Customer"
        display_name = contact_data.get("contact_name") or company_name
        gstin = contact_data.get("gst_no") or contact_data.get("tax_id")
        payment_terms = contact_data.get("payment_terms") or "Net 30"
        credit_limit = float(contact_data.get("credit_limit") or 0.0)

        existing = None
        if email:
            existing = db.query(Customer).filter(Customer.email == email).first()

        if not existing:
            cust_code = get_next_sequence_number(db, "CUSTOMER")
            cust = Customer(
                customer_code=cust_code,
                customer_type="Business",
                company_name=company_name,
                display_name=display_name,
                email=email or f"zoho_{cust_code.lower()}@venttup.com",
                work_phone=contact_data.get("phone"),
                gstin=gstin,
                pan=contact_data.get("pan_no"),
                payment_terms=payment_terms,
                credit_limit=credit_limit,
                status="Active",
                notes=f"Auto-imported via Zoho Webhook ({event_type})"
            )
            db.add(cust)
            db.commit()
            db.refresh(cust)

            # Trigger real-time welcome email
            if email and "@" in email:
                await BrevoEmailService.send_customer_welcome_email(
                    db=db,
                    customer_email=email,
                    customer_name=display_name,
                    company_name=company_name,
                    gstin=gstin,
                    payment_terms=payment_terms,
                    credit_limit=credit_limit
                )

            return {"message": "Customer created and welcome email dispatched", "customer_id": cust.id}

        return {"message": "Customer already exists, verified", "customer_id": existing.id}
