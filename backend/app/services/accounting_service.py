from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.accounting import Account, JournalEntry, JournalEntryLine, Expense
from app.models.sales import Invoice, Payment
from app.models.purchase import Bill
from app.services.numbering_service import get_next_sequence_number

class AccountingService:

    @classmethod
    def record_invoice_journal(cls, db: Session, invoice: Invoice):
        """Create double entry journal for a generated invoice."""
        entry_number = get_next_sequence_number(db, "JOURNAL")
        entry = JournalEntry(
            entry_number=entry_number,
            entry_date=invoice.invoice_date,
            reference=f"Invoice #{invoice.invoice_number}",
            notes=f"Auto-generated journal for Invoice #{invoice.invoice_number} ({invoice.customer.display_name if invoice.customer else ''})",
            total_debit=invoice.total_amount,
            total_credit=invoice.total_amount,
            status="Posted"
        )
        db.add(entry)
        db.flush()

        # Find or create AR account and Sales account
        ar_account = db.query(Account).filter(Account.name == "Accounts Receivable").first()
        sales_account = db.query(Account).filter(Account.name == "Sales Revenue").first()
        gst_account = db.query(Account).filter(Account.name == "Output GST Payable").first()

        if ar_account:
            # Debit Accounts Receivable
            db.add(JournalEntryLine(
                journal_entry_id=entry.id,
                account_id=ar_account.id,
                description=f"Debited for Invoice #{invoice.invoice_number}",
                debit_amount=invoice.total_amount,
                credit_amount=0.00
            ))
            ar_account.current_balance = float(ar_account.current_balance or 0) + float(invoice.total_amount)

        if sales_account:
            # Credit Sales Revenue
            db.add(JournalEntryLine(
                journal_entry_id=entry.id,
                account_id=sales_account.id,
                description=f"Revenue recognized for Invoice #{invoice.invoice_number}",
                debit_amount=0.00,
                credit_amount=invoice.subtotal
            ))
            sales_account.current_balance = float(sales_account.current_balance or 0) + float(invoice.subtotal)

        if gst_account and float(invoice.tax_total or 0) > 0:
            # Credit Output GST Payable
            db.add(JournalEntryLine(
                journal_entry_id=entry.id,
                account_id=gst_account.id,
                description=f"Output Tax for Invoice #{invoice.invoice_number}",
                debit_amount=0.00,
                credit_amount=invoice.tax_total
            ))
            gst_account.current_balance = float(gst_account.current_balance or 0) + float(invoice.tax_total)

        db.commit()

    @classmethod
    def get_financial_summary(cls, db: Session) -> dict:
        """Calculate high-level financial health summary."""
        total_revenue = db.query(func.sum(Invoice.total_amount)).filter(Invoice.status.in_(["Paid", "Sent", "Partially Paid"])).scalar() or 0.0
        total_expenses = db.query(func.sum(Expense.amount)).scalar() or 0.0
        total_bills = db.query(func.sum(Bill.total_amount)).filter(Bill.status.in_(["Paid", "Approved", "Partially Paid"])).scalar() or 0.0
        total_costs = float(total_expenses) + float(total_bills)
        net_profit = float(total_revenue) - total_costs
        margin = (net_profit / float(total_revenue) * 100) if total_revenue > 0 else 0.0

        # GST Summary
        output_gst = db.query(func.sum(Invoice.tax_total)).filter(Invoice.status != "Void").scalar() or 0.0
        input_gst = db.query(func.sum(Bill.tax_total)).filter(Bill.status != "Void").scalar() or 0.0
        net_gst_payable = max(0.0, float(output_gst) - float(input_gst))

        return {
            "total_revenue": float(total_revenue),
            "total_expenses": float(total_expenses),
            "total_bills": float(total_bills),
            "net_profit": net_profit,
            "profit_margin_pct": round(margin, 2),
            "output_gst": float(output_gst),
            "input_gst_credit": float(input_gst),
            "net_gst_payable": float(net_gst_payable)
        }
