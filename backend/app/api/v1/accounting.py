from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.accounting import Account, JournalEntry, JournalEntryLine, Expense, TaxRate, Employee, Project, Timesheet
from app.schemas.accounting import AccountSchema, JournalEntryCreate, JournalEntryOut, ExpenseCreate, ExpenseOut
from app.services.numbering_service import get_next_sequence_number
from app.services.accounting_service import AccountingService

router = APIRouter()

# Chart of Accounts
@router.get("/chart-of-accounts", response_model=List[AccountSchema])
def list_accounts(db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.ACCOUNTING_VIEW.value))):
    return db.query(Account).filter(Account.is_active == True).order_by(Account.code.asc()).all()

# Journal Entries
@router.get("/journal-entries", response_model=List[JournalEntryOut])
def list_journal_entries(db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.ACCOUNTING_VIEW.value))):
    return db.query(JournalEntry).order_by(desc(JournalEntry.entry_date)).all()

@router.post("/journal-entries", response_model=JournalEntryOut, status_code=status.HTTP_201_CREATED)
def create_journal_entry(
    payload: JournalEntryCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.ACCOUNTING_MANAGE.value))
):
    entry_number = get_next_sequence_number(db, "JOURNAL")
    tot_dr = sum([float(l.debit_amount or 0.0) for l in payload.lines])
    tot_cr = sum([float(l.credit_amount or 0.0) for l in payload.lines])

    if abs(tot_dr - tot_cr) > 0.01:
        raise HTTPException(status_code=400, detail=f"Journal entry is out of balance. Total Debit: ₹{tot_dr:,.2f}, Total Credit: ₹{tot_cr:,.2f}")

    entry = JournalEntry(
        entry_number=entry_number,
        entry_date=payload.entry_date or datetime.now(timezone.utc),
        reference=payload.reference,
        notes=payload.notes,
        total_debit=tot_dr,
        total_credit=tot_cr,
        status="Posted",
        created_by=current_user.full_name
    )

    for l in payload.lines:
        entry.lines.append(JournalEntryLine(
            account_id=l.account_id,
            description=l.description,
            debit_amount=l.debit_amount,
            credit_amount=l.credit_amount
        ))

    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry

# Expenses
@router.get("/expenses", response_model=List[ExpenseOut])
def list_expenses(db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.ACCOUNTING_VIEW.value))):
    return db.query(Expense).order_by(desc(Expense.expense_date)).all()

@router.post("/expenses", response_model=ExpenseOut, status_code=status.HTTP_201_CREATED)
def create_expense(
    payload: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.ACCOUNTING_MANAGE.value))
):
    exp_num = get_next_sequence_number(db, "EXPENSE")
    tax_amt = float(payload.amount) * (float(payload.gst_rate or 18.0) / 100.0)

    expense = Expense(
        expense_number=exp_num,
        expense_date=payload.expense_date or datetime.now(timezone.utc),
        category=payload.category,
        amount=payload.amount,
        paid_through=payload.paid_through,
        vendor_name=payload.vendor_name,
        gst_treatment=payload.gst_treatment,
        gstin=payload.gstin,
        gst_rate=payload.gst_rate,
        tax_amount=tax_amt,
        is_billable=payload.is_billable,
        notes=payload.notes
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return expense

# Financial Summary
@router.get("/financial-summary")
def get_financial_summary(db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.ACCOUNTING_VIEW.value))):
    return AccountingService.get_financial_summary(db)

# Time Tracking
@router.get("/timesheets")
def list_timesheets(db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.ACCOUNTING_VIEW.value))):
    sheets = db.query(Timesheet).order_by(desc(Timesheet.date)).all()
    return [
        {
            "id": t.id,
            "date": t.date,
            "employee_name": t.employee.name if t.employee else "Staff",
            "department": t.employee.department if t.employee else "Production",
            "project_name": t.project.name if t.project else "General Operations",
            "hours": float(t.hours),
            "is_billable": t.is_billable,
            "task_description": t.task_description,
            "status": t.status
        }
        for t in sheets
    ]
