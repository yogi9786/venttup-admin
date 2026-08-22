import logging
import httpx
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.email import EmailLog, EmailTemplate

logger = logging.getLogger(__name__)

def get_base_email_html(title: str, content_html: str, action_button: Optional[Dict[str, str]] = None) -> str:
    """Generate an ultra-premium, mobile-responsive HTML email styled with Venttup B2B ERP branding & official logo."""
    button_html = ""
    if action_button:
        button_html = f"""
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 28px 0;">
            <tr>
                <td align="center">
                    <a href="{action_button.get('url', '#')}" class="btn-primary" style="background: linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%); color: #ffffff; padding: 14px 32px; font-weight: 700; text-decoration: none; border-radius: 10px; display: inline-block; font-size: 14px; letter-spacing: 0.2px; box-shadow: 0 4px 12px rgba(37,99,235,0.25); text-align: center;">
                        {action_button.get('text', 'View Document in Portal')} &rarr;
                    </a>
                </td>
            </tr>
        </table>
        """

    # Logo URL with robust fallback and styling
    logo_img_tag = f"""
    <img src="https://venttup.com/wp-content/uploads/2023/12/venttup-logo.webp" alt="Venttup Logo" width="130" style="max-height: 38px; width: auto; display: block; border: 0; outline: none; text-decoration: none;" />
    """

    return f"""<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="x-apple-disable-message-reformatting">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <title>{title}</title>
    <!--[if mso]>
    <style type="text/css">
        body, table, td, a {{ font-family: Arial, Helvetica, sans-serif !important; }}
    </style>
    <![endif]-->
    <style type="text/css">
        /* Mobile Responsive Email Styles */
        @media only screen and (max-width: 600px) {{
            .main-container {{
                width: 100% !important;
                max-width: 100% !important;
                border-radius: 0 !important;
                border-left: 0 !important;
                border-right: 0 !important;
            }}
            .header-cell {{
                padding: 20px 20px !important;
            }}
            .content-cell {{
                padding: 24px 18px !important;
            }}
            .footer-cell {{
                padding: 20px 18px !important;
            }}
            .responsive-table {{
                width: 100% !important;
            }}
            .btn-primary {{
                display: block !important;
                width: 100% !important;
                box-sizing: border-box !important;
                padding: 14px 16px !important;
            }}
            .header-title {{
                font-size: 18px !important;
            }}
            .stack-cell {{
                display: block !important;
                width: 100% !important;
                text-align: left !important;
                padding-top: 10px !important;
            }}
        }}
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; color: #1E293B;">
    <!-- Ambient Background Container -->
    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #F1F5F9; min-height: 100%;">
        <tr>
            <td align="center" style="padding: 24px 12px;">
                <!-- Main Email Card -->
                <table class="main-container" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 620px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.04); border: 1px solid #E2E8F0;">
                    
                    <!-- Premium Brand Header -->
                    <tr>
                        <td class="header-cell" style="background: #0B132B; background: linear-gradient(135deg, #070B14 0%, #0F172A 100%); padding: 24px 32px; border-bottom: 2px solid #2563EB;">
                            <table border="0" cellpadding="0" cellspacing="0" width="100%">
                                <tr>
                                    <td valign="middle" align="left">
                                        <table border="0" cellpadding="0" cellspacing="0">
                                            <tr>
                                                <td valign="middle" style="padding-right: 12px;">
                                                    <div style="background: #ffffff; padding: 6px 10px; border-radius: 8px; display: inline-block;">
                                                        {logo_img_tag}
                                                    </div>
                                                </td>
                                                <td valign="middle">
                                                    <div style="color: #ffffff; font-size: 16px; font-weight: 800; letter-spacing: -0.3px; line-height: 1.2;">
                                                        {settings.COMPANY_NAME}
                                                    </div>
                                                    <div style="color: #94A3B8; font-size: 11px; font-weight: 500; margin-top: 2px;">
                                                        Precision B2B Manufacturing & Supply
                                                    </div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    <td class="stack-cell" valign="middle" align="right">
                                        <div style="display: inline-block; padding: 5px 12px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 20px;">
                                            <span style="color: #38BDF8; font-size: 11px; font-weight: 700; letter-spacing: 0.5px;">
                                                GSTIN: {settings.COMPANY_GSTIN}
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Email Content Area -->
                    <tr>
                        <td class="content-cell" style="padding: 36px 32px 28px 32px; background-color: #ffffff;">
                            <h2 class="header-title" style="color: #0F172A; font-size: 20px; font-weight: 700; margin: 0 0 18px 0; letter-spacing: -0.4px; line-height: 1.3;">
                                {title}
                            </h2>
                            <div style="color: #334155; font-size: 14px; line-height: 1.65;">
                                {content_html}
                            </div>
                            {button_html}
                            
                            <!-- Help & Support Desk Banner -->
                            <div style="margin-top: 32px; padding: 18px 20px; background-color: #F8FAFC; border-radius: 12px; border: 1px solid #E2E8F0;">
                                <table border="0" cellpadding="0" cellspacing="0" width="100%">
                                    <tr>
                                        <td valign="top" width="24" style="padding-right: 12px; font-size: 18px;">
                                            💬
                                        </td>
                                        <td valign="middle" style="font-size: 12px; color: #64748B; line-height: 1.5;">
                                            <strong style="color: #1E293B;">Need assistance with this transaction?</strong><br>
                                            Our accounts desk is available: 
                                            <a href="mailto:{settings.COMPANY_EMAIL}" style="color: #2563EB; text-decoration: none; font-weight: 600;">{settings.COMPANY_EMAIL}</a> 
                                            or call <strong style="color: #1E293B;">{settings.COMPANY_PHONE}</strong>
                                        </td>
                                    </tr>
                                </table>
                            </div>
                        </td>
                    </tr>

                    <!-- Verified Compliance Footer -->
                    <tr>
                        <td class="footer-cell" style="padding: 24px 32px; background-color: #F8FAFC; border-top: 1px solid #E2E8F0; text-align: center;">
                            <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 600; color: #475569;">
                                🏢 {settings.COMPANY_NAME}
                            </p>
                            <p style="margin: 0 0 10px 0; font-size: 11px; color: #94A3B8; line-height: 1.4;">
                                {settings.COMPANY_ADDRESS}
                            </p>
                            <div style="display: inline-block; padding: 4px 10px; background-color: #E2E8F0; border-radius: 12px; font-size: 10px; font-weight: 700; color: #475569; letter-spacing: 0.4px;">
                                🔒 SECURED VIA VENTTUP ERP • GST COMPLIANT TRANSACTION
                            </div>
                            <p style="margin: 12px 0 0 0; font-size: 11px; color: #94A3B8;">
                                Automated notification sent to your registered business email.
                            </p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>
</body>
</html>"""

class BrevoEmailService:
    """Service to send transactional emails via Brevo API v3 or sandbox logging."""

    @classmethod
    async def send_email(
        cls,
        db: Session,
        recipient_email: str,
        recipient_name: str,
        subject: str,
        html_content: str,
        template_code: Optional[str] = None,
        module: Optional[str] = None,
        record_number: Optional[str] = None
    ) -> bool:
        """Send an email using Brevo or log to database if in sandbox mode."""
        is_sandbox = settings.BREVO_SANDBOX_MODE or not settings.BREVO_API_KEY or "mock" in settings.BREVO_API_KEY.lower()
        status = "Sent"
        error_msg = None
        message_id = None

        if not is_sandbox:
            try:
                url = "https://api.brevo.com/v3/smtp/email"
                headers = {
                    "accept": "application/json",
                    "api-key": settings.BREVO_API_KEY,
                    "content-type": "application/json"
                }
                payload = {
                    "sender": {
                        "name": settings.BREVO_SENDER_NAME,
                        "email": settings.BREVO_SENDER_EMAIL
                    },
                    "to": [
                        {
                            "email": recipient_email,
                            "name": recipient_name
                        }
                    ],
                    "subject": subject,
                    "htmlContent": html_content
                }
                async with httpx.AsyncClient(timeout=10.0) as client:
                    resp = await client.post(url, json=payload, headers=headers)
                    if resp.status_code in [200, 201, 202]:
                        data = resp.json()
                        message_id = data.get("messageId", "brevo-msg-ok")
                        logger.info(f"Brevo email dispatched to {recipient_email}: {message_id}")
                    else:
                        status = "Failed"
                        error_msg = f"Brevo API error {resp.status_code}: {resp.text}"
                        logger.error(error_msg)
            except Exception as e:
                status = "Failed"
                error_msg = f"Exception sending email: {str(e)}"
                logger.error(error_msg)
        else:
            # Sandbox simulation
            message_id = f"sandbox-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}-{record_number or 'msg'}"
            logger.info(f"[Brevo Sandbox] Email simulated for {recipient_email} | Subject: '{subject}' | Ref: {record_number}")

        # Store in Database Email Logs
        try:
            email_log = EmailLog(
                recipient_email=recipient_email,
                recipient_name=recipient_name,
                subject=subject,
                template_code=template_code,
                module=module,
                record_number=record_number,
                status=status,
                brevo_message_id=message_id,
                error_message=error_msg,
                sent_at=datetime.now(timezone.utc)
            )
            db.add(email_log)
            db.commit()
        except Exception as e:
            db.rollback()
            logger.error(f"Error persisting email log: {e}")

        return status == "Sent"

    @classmethod
    async def send_sales_order_approved_email(
        cls,
        db: Session,
        customer_email: str,
        customer_name: str,
        order_number: str,
        order_date: str,
        total_amount: str,
        items_summary: str,
        expected_delivery: Optional[str] = None
    ) -> bool:
        """Trigger customer email when Sales Order is approved."""
        subject = f"Sales Order #{order_number} Approved - {settings.COMPANY_NAME}"
        content = f"""
        <p style="font-size: 15px; margin: 0 0 16px 0;">Dear <strong>{customer_name}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            We are pleased to inform you that your Sales Order <strong>#{order_number}</strong> has been verified and <strong>Approved</strong> for production and dispatch.
        </p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <table width="100%" style="font-size: 13px;">
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Order Reference:</td>
                    <td style="font-weight: 600; text-align: right;">#{order_number}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Order Date:</td>
                    <td style="font-weight: 600; text-align: right;">{order_date}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Expected Delivery:</td>
                    <td style="font-weight: 600; text-align: right; color: #0284C7;">{expected_delivery or 'Within 7 working days'}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Total Amount (incl. GST):</td>
                    <td style="font-weight: 700; font-size: 15px; text-align: right; color: #16A34A;">{total_amount}</td>
                </tr>
            </table>
        </div>
        <p style="font-size: 13px; color: #475569;"><strong>Items Summary:</strong> {items_summary}</p>
        """
        html = get_base_email_html("Sales Order Confirmed & In Progress", content)
        return await cls.send_email(
            db=db,
            recipient_email=customer_email,
            recipient_name=customer_name,
            subject=subject,
            html_content=html,
            template_code="SO_APPROVED",
            module="Sales Orders",
            record_number=order_number
        )

    @classmethod
    async def send_invoice_email(
        cls,
        db: Session,
        customer_email: str,
        customer_name: str,
        invoice_number: str,
        invoice_date: str,
        due_date: str,
        total_amount: str,
        balance_due: str
    ) -> bool:
        """Trigger customer invoice notification email."""
        subject = f"Tax Invoice #{invoice_number} from {settings.COMPANY_NAME}"
        content = f"""
        <p style="font-size: 15px; margin: 0 0 16px 0;">Dear <strong>{customer_name}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            Please find your Tax Invoice <strong>#{invoice_number}</strong> for recent industrial supplies.
        </p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <table width="100%" style="font-size: 13px;">
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Invoice Number:</td>
                    <td style="font-weight: 600; text-align: right;">#{invoice_number}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Invoice Date:</td>
                    <td style="font-weight: 600; text-align: right;">{invoice_date}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Due Date:</td>
                    <td style="font-weight: 600; text-align: right; color: #DC2626;">{due_date}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Total Amount:</td>
                    <td style="font-weight: 600; text-align: right;">{total_amount}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Balance Due:</td>
                    <td style="font-weight: 700; font-size: 15px; text-align: right; color: #2563EB;">{balance_due}</td>
                </tr>
            </table>
        </div>
        """
        html = get_base_email_html(f"Tax Invoice #{invoice_number}", content)
        return await cls.send_email(
            db=db,
            recipient_email=customer_email,
            recipient_name=customer_name,
            subject=subject,
            html_content=html,
            template_code="INV_CREATED",
            module="Invoices",
            record_number=invoice_number
        )

    @classmethod
    async def send_payment_receipt_email(
        cls,
        db: Session,
        customer_email: str,
        customer_name: str,
        payment_number: str,
        payment_date: str,
        amount_paid: str,
        payment_mode: str,
        reference_number: Optional[str] = None
    ) -> bool:
        """Trigger customer payment acknowledgement receipt."""
        subject = f"Payment Receipt #{payment_number} - {settings.COMPANY_NAME}"
        content = f"""
        <p style="font-size: 15px; margin: 0 0 16px 0;">Dear <strong>{customer_name}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            Thank you for your payment. We have successfully received and credited <strong>{amount_paid}</strong> towards your account.
        </p>
        <div style="background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <table width="100%" style="font-size: 13px;">
                <tr>
                    <td style="color: #065F46; padding: 4px 0;">Receipt Number:</td>
                    <td style="font-weight: 600; text-align: right; color: #065F46;">#{payment_number}</td>
                </tr>
                <tr>
                    <td style="color: #065F46; padding: 4px 0;">Payment Date:</td>
                    <td style="font-weight: 600; text-align: right; color: #065F46;">{payment_date}</td>
                </tr>
                <tr>
                    <td style="color: #065F46; padding: 4px 0;">Payment Mode:</td>
                    <td style="font-weight: 600; text-align: right; color: #065F46;">{payment_mode}</td>
                </tr>
                <tr>
                    <td style="color: #065F46; padding: 4px 0;">Reference / UTR:</td>
                    <td style="font-weight: 600; text-align: right; color: #065F46;">{reference_number or 'N/A'}</td>
                </tr>
                <tr>
                    <td style="color: #065F46; padding: 4px 0;">Amount Received:</td>
                    <td style="font-weight: 700; font-size: 16px; text-align: right; color: #047857;">{amount_paid}</td>
                </tr>
            </table>
        </div>
        """
        html = get_base_email_html("Payment Received with Thanks", content)
        return await cls.send_email(
            db=db,
            recipient_email=customer_email,
            recipient_name=customer_name,
            subject=subject,
            html_content=html,
            template_code="PAY_RECEIVED",
            module="Payments",
            record_number=payment_number
        )

    @classmethod
    async def send_quote_email(
        cls,
        db: Session,
        customer_email: str,
        customer_name: str,
        quote_number: str,
        quote_date: str,
        expiry_date: str,
        total_amount: str,
        items_summary: str
    ) -> bool:
        """Trigger customer price quotation email."""
        subject = f"Price Quotation #{quote_number} from {settings.COMPANY_NAME}"
        content = f"""
        <p style="font-size: 15px; margin: 0 0 16px 0;">Dear <strong>{customer_name}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            Thank you for reaching out to us. We are pleased to provide you with Price Quotation <strong>#{quote_number}</strong> for your manufacturing requirements.
        </p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <table width="100%" style="font-size: 13px;">
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Quotation Number:</td>
                    <td style="font-weight: 600; text-align: right;">#{quote_number}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Quote Date:</td>
                    <td style="font-weight: 600; text-align: right;">{quote_date}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Valid Until:</td>
                    <td style="font-weight: 600; text-align: right; color: #DC2626;">{expiry_date}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Total Value (incl. GST):</td>
                    <td style="font-weight: 700; font-size: 15px; text-align: right; color: #2563EB;">{total_amount}</td>
                </tr>
            </table>
        </div>
        <p style="font-size: 13px; color: #475569;"><strong>Components:</strong> {items_summary}</p>
        """
        html = get_base_email_html(f"Price Quotation #{quote_number}", content)
        return await cls.send_email(
            db=db,
            recipient_email=customer_email,
            recipient_name=customer_name,
            subject=subject,
            html_content=html,
            template_code="QUOTE_CREATED",
            module="Quotes",
            record_number=quote_number
        )

    @classmethod
    async def send_quote_converted_email(
        cls,
        db: Session,
        customer_email: str,
        customer_name: str,
        quote_number: str,
        order_number: str,
        total_amount: str
    ) -> bool:
        """Trigger customer email when quote is converted to live sales order."""
        subject = f"Order Confirmation: Quote #{quote_number} -> Sales Order #{order_number}"
        content = f"""
        <p style="font-size: 15px; margin: 0 0 16px 0;">Dear <strong>{customer_name}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            We are pleased to inform you that your accepted Price Quotation <strong>#{quote_number}</strong> has been transferred and confirmed as official <strong>Sales Order #{order_number}</strong>.
        </p>
        <div style="background: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <table width="100%" style="font-size: 13px;">
                <tr>
                    <td style="color: #166534; padding: 4px 0;">Previous Quotation:</td>
                    <td style="font-weight: 600; text-align: right;">#{quote_number}</td>
                </tr>
                <tr>
                    <td style="color: #166534; padding: 4px 0;">New Sales Order #:</td>
                    <td style="font-weight: 700; text-align: right; color: #15803D;">#{order_number}</td>
                </tr>
                <tr>
                    <td style="color: #166534; padding: 4px 0;">Order Value:</td>
                    <td style="font-weight: 700; font-size: 15px; text-align: right; color: #16A34A;">{total_amount}</td>
                </tr>
            </table>
        </div>
        <p style="font-size: 13px; color: #475569;">Our engineering & production planning teams are currently initiating the work order schedules.</p>
        """
        html = get_base_email_html("Sales Order Initiation Confirmation", content)
        return await cls.send_email(
            db=db,
            recipient_email=customer_email,
            recipient_name=customer_name,
            subject=subject,
            html_content=html,
            template_code="QUOTE_CONVERTED",
            module="Sales Orders",
            record_number=order_number
        )

    @classmethod
    async def send_delivery_challan_email(
        cls,
        db: Session,
        customer_email: str,
        customer_name: str,
        challan_number: str,
        challan_date: str,
        vehicle_number: Optional[str] = None,
        driver_name: Optional[str] = None
    ) -> bool:
        """Trigger customer delivery challan dispatch notification."""
        subject = f"Goods Dispatched: Delivery Challan #{challan_number} - {settings.COMPANY_NAME}"
        content = f"""
        <p style="font-size: 15px; margin: 0 0 16px 0;">Dear <strong>{customer_name}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            Your industrial consignment has been dispatched from our plant under Delivery Challan <strong>#{challan_number}</strong>.
        </p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <table width="100%" style="font-size: 13px;">
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Challan Number:</td>
                    <td style="font-weight: 600; text-align: right;">#{challan_number}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Dispatch Date:</td>
                    <td style="font-weight: 600; text-align: right;">{challan_date}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Vehicle / Transport:</td>
                    <td style="font-weight: 600; text-align: right;">{vehicle_number or 'Dedicated Freight'}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Driver / Contact:</td>
                    <td style="font-weight: 600; text-align: right;">{driver_name or 'N/A'}</td>
                </tr>
            </table>
        </div>
        """
        html = get_base_email_html(f"Delivery Challan #{challan_number}", content)
        return await cls.send_email(
            db=db,
            recipient_email=customer_email,
            recipient_name=customer_name,
            subject=subject,
            html_content=html,
            template_code="CHALLAN_DISPATCHED",
            module="Delivery Challans",
            record_number=challan_number
        )

    @classmethod
    async def send_customer_welcome_email(
        cls,
        db: Session,
        customer_email: str,
        customer_name: str,
        company_name: str,
        gstin: Optional[str] = None,
        payment_terms: Optional[str] = None,
        credit_limit: Optional[float] = None
    ) -> bool:
        """Trigger customer welcome & account onboarding email."""
        subject = f"Welcome to {settings.COMPANY_NAME} - Customer Account Registered"
        content = f"""
        <p style="font-size: 15px; margin: 0 0 16px 0;">Dear <strong>{customer_name}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            We are pleased to welcome <strong>{company_name}</strong> to the {settings.COMPANY_NAME} manufacturing & supply network. Your customer profile has been successfully onboarded in our ERP system.
        </p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <table width="100%" style="font-size: 13px;">
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Account Name:</td>
                    <td style="font-weight: 600; text-align: right;">{company_name}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">GSTIN:</td>
                    <td style="font-weight: 600; text-align: right; color: #0284C7;">{gstin or 'Not Provided'}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Default Payment Terms:</td>
                    <td style="font-weight: 600; text-align: right;">{payment_terms or 'Net 30'}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Approved Credit Limit:</td>
                    <td style="font-weight: 700; text-align: right; color: #16A34A;">₹{credit_limit or 0:,.2f}</td>
                </tr>
            </table>
        </div>
        <p style="font-size: 13px; color: #475569;">You will receive real-time email notifications for all quotations, sales orders, dispatch challans, tax invoices, and payment receipts.</p>
        """
        html = get_base_email_html("Customer Account Successfully Registered", content)
        return await cls.send_email(
            db=db,
            recipient_email=customer_email,
            recipient_name=customer_name,
            subject=subject,
            html_content=html,
            template_code="CUST_WELCOME",
            module="Customers",
            record_number=company_name
        )

    @classmethod
    async def send_customer_updated_email(
        cls,
        db: Session,
        customer_email: str,
        customer_name: str,
        company_name: str,
        changes_summary: str
    ) -> bool:
        """Trigger notification when customer profile or terms are modified by admin."""
        subject = f"Account Update Notification: {company_name} - {settings.COMPANY_NAME}"
        content = f"""
        <p style="font-size: 15px; margin: 0 0 16px 0;">Dear <strong>{customer_name}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            This is an automated notification that your customer profile and account parameters for <strong>{company_name}</strong> have been updated by our administrative team.
        </p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <p style="margin: 0 0 8px 0; font-weight: 600; font-size: 13px; color: #334155;">Updated Information:</p>
            <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #475569;">{changes_summary}</p>
        </div>
        """
        html = get_base_email_html("Customer Profile Updated", content)
        return await cls.send_email(
            db=db,
            recipient_email=customer_email,
            recipient_name=customer_name,
            subject=subject,
            html_content=html,
            template_code="CUST_UPDATED",
            module="Customers",
            record_number=company_name
        )

    @classmethod
    async def send_sales_order_created_email(
        cls,
        db: Session,
        customer_email: str,
        customer_name: str,
        order_number: str,
        order_date: str,
        total_amount: str,
        items_summary: str
    ) -> bool:
        """Trigger customer email when a Sales Order is created."""
        subject = f"Sales Order #{order_number} Confirmed - {settings.COMPANY_NAME}"
        content = f"""
        <p style="font-size: 15px; margin: 0 0 16px 0;">Dear <strong>{customer_name}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            Thank you for your business. We have created and registered Sales Order <strong>#{order_number}</strong> for your company.
        </p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <table width="100%" style="font-size: 13px;">
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Order Number:</td>
                    <td style="font-weight: 600; text-align: right;">#{order_number}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Order Date:</td>
                    <td style="font-weight: 600; text-align: right;">{order_date}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Total Value (incl. GST):</td>
                    <td style="font-weight: 700; font-size: 15px; text-align: right; color: #16A34A;">{total_amount}</td>
                </tr>
            </table>
        </div>
        <p style="font-size: 13px; color: #475569;"><strong>Components Ordered:</strong> {items_summary}</p>
        """
        html = get_base_email_html(f"Sales Order #{order_number} Received", content)
        return await cls.send_email(
            db=db,
            recipient_email=customer_email,
            recipient_name=customer_name,
            subject=subject,
            html_content=html,
            template_code="SO_CREATED",
            module="Sales Orders",
            record_number=order_number
        )

    @classmethod
    async def send_sales_order_status_email(
        cls,
        db: Session,
        customer_email: str,
        customer_name: str,
        order_number: str,
        new_status: str,
        notes: Optional[str] = None
    ) -> bool:
        """Trigger customer email when Sales Order status changes."""
        subject = f"Status Update: Sales Order #{order_number} is now {new_status}"
        content = f"""
        <p style="font-size: 15px; margin: 0 0 16px 0;">Dear <strong>{customer_name}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            The processing status for your Sales Order <strong>#{order_number}</strong> has been updated to:
        </p>
        <div style="text-align: center; margin: 20px 0; padding: 16px; background: #F1F5F9; border-radius: 8px;">
            <span style="font-size: 18px; font-weight: 700; color: #2563EB; letter-spacing: 0.5px;">
                {new_status.upper()}
            </span>
            {f'<p style="font-size: 13px; color: #64748B; margin: 8px 0 0 0;">{notes}</p>' if notes else ''}
        </div>
        <p style="font-size: 13px; color: #475569;">We will keep you updated as production and fulfillment proceed.</p>
        """
        html = get_base_email_html(f"Order #{order_number} Status: {new_status}", content)
        return await cls.send_email(
            db=db,
            recipient_email=customer_email,
            recipient_name=customer_name,
            subject=subject,
            html_content=html,
            template_code="SO_STATUS_CHANGED",
            module="Sales Orders",
            record_number=order_number
        )

    @classmethod
    async def send_credit_note_email(
        cls,
        db: Session,
        customer_email: str,
        customer_name: str,
        credit_note_number: str,
        credit_date: str,
        credit_amount: str,
        reason: Optional[str] = None
    ) -> bool:
        """Trigger customer credit note notification email."""
        subject = f"Credit Note #{credit_note_number} Issued - {settings.COMPANY_NAME}"
        content = f"""
        <p style="font-size: 15px; margin: 0 0 16px 0;">Dear <strong>{customer_name}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            A Credit Note <strong>#{credit_note_number}</strong> has been issued and credited towards your account.
        </p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <table width="100%" style="font-size: 13px;">
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Credit Note #:</td>
                    <td style="font-weight: 600; text-align: right;">#{credit_note_number}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Credit Date:</td>
                    <td style="font-weight: 600; text-align: right;">{credit_date}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Reason:</td>
                    <td style="font-weight: 600; text-align: right;">{reason or 'Adjustment / Return'}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 4px 0;">Credit Amount:</td>
                    <td style="font-weight: 700; font-size: 15px; text-align: right; color: #16A34A;">{credit_amount}</td>
                </tr>
            </table>
        </div>
        <p style="font-size: 13px; color: #475569;">This credit amount has been reflected in your statement of accounts.</p>
        """
        html = get_base_email_html(f"Credit Note #{credit_note_number}", content)
        return await cls.send_email(
            db=db,
            recipient_email=customer_email,
            recipient_name=customer_name,
            subject=subject,
            html_content=html,
            template_code="CREDIT_NOTE",
            module="Credit Notes",
            record_number=credit_note_number
        )

    @classmethod
    async def send_user_credentials_email(
        cls,
        db: Session,
        recipient_email: str,
        recipient_name: str,
        password: str,
        role_name: str,
        department: Optional[str] = None,
        designation: Optional[str] = None,
        login_url: Optional[str] = None
    ) -> bool:
        """Trigger employee welcome email with system login credentials."""
        subject = f"Welcome to {settings.COMPANY_NAME} ERP - Your Login Credentials"
        portal_url = login_url or f"{getattr(settings, 'FRONTEND_URL', 'https://venttup.duckdns.org')}/login"
        
        content = f"""
        <p style="font-size: 15px; margin: 0 0 16px 0;">Dear <strong>{recipient_name}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            An account has been created for you on the <strong>{settings.COMPANY_NAME} Enterprise Manufacturing & Sales ERP</strong> platform.
        </p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 20px; margin: 24px 0;">
            <p style="margin: 0 0 14px 0; font-size: 13px; font-weight: 700; color: #0F172A; text-transform: uppercase; letter-spacing: 0.5px;">
                🔐 Your Access Credentials
            </p>
            <table width="100%" style="font-size: 13px; border-collapse: collapse;">
                <tr>
                    <td style="color: #64748B; padding: 6px 0; width: 40%;">Portal URL:</td>
                    <td style="font-weight: 600; text-align: right; color: #2563EB;">
                        <a href="{portal_url}" style="color: #2563EB; text-decoration: none;">{portal_url}</a>
                    </td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 6px 0;">Work Email:</td>
                    <td style="font-weight: 700; text-align: right; color: #0F172A;">{recipient_email}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 6px 0;">Assigned Password:</td>
                    <td style="font-weight: 700; font-family: monospace; font-size: 15px; text-align: right; color: #DC2626; background: #FEF2F2; padding: 4px 10px; border-radius: 6px; display: inline-block;">
                        {password}
                    </td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 6px 0;">System Role:</td>
                    <td style="font-weight: 700; text-align: right; color: #16A34A;">{role_name}</td>
                </tr>
                <tr>
                    <td style="color: #64748B; padding: 6px 0;">Department & Title:</td>
                    <td style="font-weight: 600; text-align: right; color: #334155;">{department or 'Operations'} • {designation or 'Executive'}</td>
                </tr>
            </table>
        </div>
        <div style="background: #FEF3C7; border: 1px solid #FDE68A; border-radius: 8px; padding: 12px 16px; margin: 16px 0;">
            <p style="margin: 0; font-size: 12px; color: #92400E; line-height: 1.5;">
                ⚠️ <strong>Security Notice:</strong> Please sign in to the portal and change your password immediately in your profile settings. Do not share your credentials with anyone.
            </p>
        </div>
        """
        html = get_base_email_html(
            title="Your ERP Account & Credentials",
            content_html=content,
            action_button={"text": "Sign In to ERP Portal", "url": portal_url}
        )
        return await cls.send_email(
            db=db,
            recipient_email=recipient_email,
            recipient_name=recipient_name,
            subject=subject,
            html_content=html,
            template_code="USER_CREDENTIALS",
            module="Administration",
            record_number=recipient_email
        )



