from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.sales import Invoice, InvoiceItem, Payment, SalesOrder
from app.models.customer import Customer
from app.models.product import Product
from app.models.purchase import Bill
from app.models.accounting import Expense, Account

router = APIRouter()

@router.get("/sales-summary")
def get_sales_report(
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.REPORTS_VIEW.value))
):
    """Aggregated sales report with monthly breakdown and GST summary."""
    invoices = db.query(Invoice).filter(Invoice.status != "Void").order_by(desc(Invoice.invoice_date)).all()
    
    total_sales = sum([float(inv.total_amount) for inv in invoices])
    total_taxable = sum([float(inv.subtotal - (inv.discount_amount or 0)) for inv in invoices])
    total_cgst = sum([float(inv.cgst_amount or 0) for inv in invoices])
    total_sgst = sum([float(inv.sgst_amount or 0) for inv in invoices])
    total_igst = sum([float(inv.igst_amount or 0) for inv in invoices])
    total_paid = sum([float(inv.amount_paid or 0) for inv in invoices])
    total_due = sum([float(inv.balance_due or 0) for inv in invoices])

    records = [
        {
            "invoice_number": inv.invoice_number,
            "date": inv.invoice_date.strftime("%Y-%m-%d"),
            "customer_name": inv.customer.company_name if inv.customer else "Unknown",
            "gstin": inv.customer.gstin if inv.customer else "N/A",
            "place_of_supply": inv.place_of_supply,
            "taxable_amount": float(inv.subtotal - (inv.discount_amount or 0)),
            "cgst": float(inv.cgst_amount or 0),
            "sgst": float(inv.sgst_amount or 0),
            "igst": float(inv.igst_amount or 0),
            "total_tax": float(inv.tax_total or 0),
            "total_amount": float(inv.total_amount),
            "status": inv.status
        }
        for inv in invoices
    ]

    return {
        "summary": {
            "total_sales": total_sales,
            "total_taxable": total_taxable,
            "total_cgst": total_cgst,
            "total_sgst": total_sgst,
            "total_igst": total_igst,
            "total_paid": total_paid,
            "total_due": total_due,
            "total_invoices": len(invoices)
        },
        "records": records
    }

@router.get("/gst-summary")
def get_gst_report(
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.REPORTS_VIEW.value))
):
    """Indian GST Summary report (GSTR-1 outward & GSTR-3B input credit)."""
    invoices = db.query(Invoice).filter(Invoice.status != "Void").all()
    bills = db.query(Bill).filter(Bill.status != "Void").all()

    outward_taxable = sum([float(inv.subtotal) for inv in invoices])
    outward_cgst = sum([float(inv.cgst_amount or 0) for inv in invoices])
    outward_sgst = sum([float(inv.sgst_amount or 0) for inv in invoices])
    outward_igst = sum([float(inv.igst_amount or 0) for inv in invoices])
    outward_total = outward_cgst + outward_sgst + outward_igst

    inward_taxable = sum([float(b.subtotal) for b in bills])
    inward_cgst = sum([float(b.cgst_amount or 0) for b in bills])
    inward_sgst = sum([float(b.sgst_amount or 0) for b in bills])
    inward_igst = sum([float(b.igst_amount or 0) for b in bills])
    inward_total = inward_cgst + inward_sgst + inward_igst

    net_payable_cgst = max(0.0, outward_cgst - inward_cgst)
    net_payable_sgst = max(0.0, outward_sgst - inward_sgst)
    net_payable_igst = max(0.0, outward_igst - inward_igst)
    net_total_gst = net_payable_cgst + net_payable_sgst + net_payable_igst

    return {
        "gstr1_outward": {
            "taxable_turnover": outward_taxable,
            "cgst": outward_cgst,
            "sgst": outward_sgst,
            "igst": outward_igst,
            "total_tax_liability": outward_total
        },
        "gstr3b_itc_inward": {
            "taxable_purchases": inward_taxable,
            "itc_cgst": inward_cgst,
            "itc_sgst": inward_sgst,
            "itc_igst": inward_igst,
            "total_itc_available": inward_total
        },
        "net_tax_payable": {
            "net_cgst": net_payable_cgst,
            "net_sgst": net_payable_sgst,
            "net_igst": net_payable_igst,
            "net_total_gst": net_total_gst
        }
    }

@router.get("/profit-and-loss")
def get_profit_and_loss(
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.REPORTS_VIEW.value))
):
    """Profit & Loss Financial Statement."""
    total_sales = db.query(func.sum(Invoice.subtotal)).filter(Invoice.status != "Void").scalar() or 0.0
    cogs_materials = db.query(func.sum(Bill.subtotal)).filter(Bill.status != "Void").scalar() or 0.0
    gross_profit = float(total_sales) - float(cogs_materials)

    expenses = db.query(Expense.category, func.sum(Expense.amount).label("tot")).group_by(Expense.category).all()
    expense_breakdown = [{"category": e[0], "amount": float(e[1])} for e in expenses]
    total_operating_expenses = sum([e["amount"] for e in expense_breakdown])
    net_profit = gross_profit - total_operating_expenses

    return {
        "revenue": {
            "operating_revenue": float(total_sales),
            "other_income": 0.0,
            "total_revenue": float(total_sales)
        },
        "cogs": {
            "raw_material_purchases": float(cogs_materials),
            "direct_tooling_costs": float(cogs_materials) * 0.05,
            "total_cogs": float(cogs_materials) * 1.05
        },
        "gross_profit": gross_profit - (float(cogs_materials) * 0.05),
        "operating_expenses": {
            "breakdown": expense_breakdown,
            "total_expenses": total_operating_expenses
        },
        "net_profit": (gross_profit - (float(cogs_materials) * 0.05)) - total_operating_expenses
    }
