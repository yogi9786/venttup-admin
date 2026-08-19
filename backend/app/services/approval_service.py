import logging
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.approval import Approval, ApprovalAction
from app.models.sales import Quote, SalesOrder, Invoice, CreditNote
from app.models.manufacturing import WorkOrder
from app.models.notification import ActivityLog, Notification
from app.services.numbering_service import get_next_sequence_number
from app.services.email_service import BrevoEmailService

logger = logging.getLogger(__name__)

class ApprovalService:

    @classmethod
    def create_approval_request(
        cls,
        db: Session,
        module: str,
        record_id: int,
        record_number: str,
        amount: float,
        customer_vendor_name: str,
        requested_by: str = "Admin",
        reason: str = "Standard Approval Request"
    ) -> Approval:
        """Create a new approval request in the queue."""
        approval_code = get_next_sequence_number(db, "APPROVAL")
        approval = Approval(
            approval_code=approval_code,
            module=module,
            record_id=record_id,
            record_number=record_number,
            amount=amount,
            customer_vendor_name=customer_vendor_name,
            requested_by=requested_by,
            reason=reason,
            status="Pending"
        )
        db.add(approval)
        db.commit()
        db.refresh(approval)

        # Log initial submission
        action = ApprovalAction(
            approval_id=approval.id,
            action="Submitted",
            actor_name=requested_by,
            comments=f"Submitted {module} #{record_number} for approval."
        )
        db.add(action)

        # In-app notification
        notif = Notification(
            title=f"New Approval Request: {module} #{record_number}",
            message=f"{requested_by} submitted {module} #{record_number} ({customer_vendor_name}) amounting to ₹{amount:,.2f} for approval.",
            notification_type="Approval",
            link_url=f"/approvals"
        )
        db.add(notif)
        db.commit()

        return approval

    @classmethod
    async def process_approval(
        cls,
        db: Session,
        approval_id: int,
        decision: str, # "Approved" or "Rejected"
        approver_name: str,
        decision_notes: str = ""
    ) -> Approval:
        """Approve or reject an approval request and update the underlying record."""
        approval = db.query(Approval).filter(Approval.id == approval_id).first()
        if not approval:
            raise ValueError("Approval record not found")

        approval.status = decision
        approval.approver_name = approver_name
        approval.approved_at = datetime.now(timezone.utc)
        approval.decision_notes = decision_notes

        action = ApprovalAction(
            approval_id=approval.id,
            action=decision,
            actor_name=approver_name,
            comments=decision_notes or f"Marked as {decision}"
        )
        db.add(action)

        # Update underlying record based on module
        if approval.module in ["Sales Order", "SalesOrder"]:
            order = db.query(SalesOrder).filter(SalesOrder.id == approval.record_id).first()
            if order:
                order.approval_status = decision
                if decision == "Approved":
                    order.status = "Confirmed"
                    # Trigger Brevo email to customer
                    try:
                        customer = order.customer
                        if customer and customer.email:
                            items_summary = ", ".join([f"{item.product_name} x {item.quantity} {item.unit}" for item in order.items])
                            await BrevoEmailService.send_sales_order_approved_email(
                                db=db,
                                customer_email=customer.email,
                                customer_name=customer.display_name or customer.company_name,
                                order_number=order.order_number,
                                order_date=order.order_date.strftime("%d %b %Y"),
                                total_amount=f"₹{order.total_amount:,.2f}",
                                items_summary=items_summary,
                                expected_delivery=order.expected_delivery_date.strftime("%d %b %Y") if order.expected_delivery_date else None
                            )
                    except Exception as e:
                        logger.error(f"Error triggering approval email for SO #{order.order_number}: {e}")
                else:
                    order.status = "Draft"

        elif approval.module in ["Quote", "Quotes"]:
            quote = db.query(Quote).filter(Quote.id == approval.record_id).first()
            if quote:
                quote.approval_status = decision
                if decision == "Approved":
                    quote.status = "Approved"

        elif approval.module in ["Invoice", "Invoices"]:
            invoice = db.query(Invoice).filter(Invoice.id == approval.record_id).first()
            if invoice:
                invoice.approval_status = decision
                if decision == "Approved":
                    invoice.status = "Sent"

        elif approval.module in ["Credit Note", "CreditNote"]:
            cn = db.query(CreditNote).filter(CreditNote.id == approval.record_id).first()
            if cn:
                cn.approval_status = decision
                if decision == "Approved":
                    cn.status = "Approved"

        elif approval.module in ["Work Order", "WorkOrder"]:
            wo = db.query(WorkOrder).filter(WorkOrder.id == approval.record_id).first()
            if wo:
                if decision == "Approved":
                    wo.status = "In Progress"

        # Record activity log
        log = ActivityLog(
            user_name=approver_name,
            action=decision,
            module="Approvals",
            record_id=str(approval.record_id),
            record_number=approval.record_number,
            description=f"{approver_name} {decision.lower()} {approval.module} #{approval.record_number}. Notes: {decision_notes or 'None'}"
        )
        db.add(log)

        # In-app notification
        notif = Notification(
            title=f"{approval.module} #{approval.record_number} {decision}",
            message=f"{approval.module} #{approval.record_number} has been {decision.lower()} by {approver_name}.",
            notification_type="Approval",
            link_url=f"/sales/orders" if "Order" in approval.module else "/approvals"
        )
        db.add(notif)

        db.commit()
        db.refresh(approval)
        return approval
