from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Numeric
from sqlalchemy.orm import relationship
from app.database.base import Base

class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, index=True, nullable=False) # e.g. 1001, 2001
    name = Column(String(150), index=True, nullable=False)
    account_type = Column(String(50), nullable=False) # Asset, Liability, Equity, Income, Expense
    sub_category = Column(String(100), nullable=True) # Cash, Bank, Accounts Receivable, Inventory, Accounts Payable, Sales, Direct Expenses
    currency = Column(String(10), default="INR")
    current_balance = Column(Numeric(14, 2), default=0.00)
    bank_account_number = Column(String(50), nullable=True)
    ifsc_code = Column(String(20), nullable=True)
    is_active = Column(Boolean, default=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class JournalEntry(Base):
    __tablename__ = "journal_entries"

    id = Column(Integer, primary_key=True, index=True)
    entry_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. JN-1001
    entry_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    reference = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    total_debit = Column(Numeric(14, 2), default=0.00)
    total_credit = Column(Numeric(14, 2), default=0.00)
    status = Column(String(50), default="Posted") # Draft, Posted, Void
    created_by = Column(String(100), default="Accountant")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    lines = relationship("JournalEntryLine", back_populates="journal_entry", cascade="all, delete-orphan")

class JournalEntryLine(Base):
    __tablename__ = "journal_entry_lines"

    id = Column(Integer, primary_key=True, index=True)
    journal_entry_id = Column(Integer, ForeignKey("journal_entries.id", ondelete="CASCADE"), nullable=False)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False)
    description = Column(String(255), nullable=True)
    debit_amount = Column(Numeric(14, 2), default=0.00)
    credit_amount = Column(Numeric(14, 2), default=0.00)

    journal_entry = relationship("JournalEntry", back_populates="lines")
    account = relationship("Account")

class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    expense_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. EXP-1001
    expense_date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    category = Column(String(100), nullable=False) # Factory Electricity, Tooling Maintenance, Packaging, Logistics, Office Rent
    amount = Column(Numeric(14, 2), default=0.00, nullable=False)
    paid_through = Column(String(100), default="HDFC Current Account")
    vendor_name = Column(String(150), nullable=True)
    gst_treatment = Column(String(50), default="Registered Business - Regular")
    gstin = Column(String(20), nullable=True)
    gst_rate = Column(Numeric(5, 2), default=18.00)
    tax_amount = Column(Numeric(14, 2), default=0.00)
    is_billable = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)
    receipt_url = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class TaxRate(Base):
    __tablename__ = "tax_rates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False) # GST 18% (CGST 9% + SGST 9%), IGST 18%, GST 12%, GST 28%, GST 5%, GST 0%
    rate_percentage = Column(Numeric(5, 2), nullable=False)
    tax_type = Column(String(50), default="GST") # GST, IGST, TCS, TDS
    is_active = Column(Boolean, default=True)

# Time Tracking Models
class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)
    emp_code = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(150), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    department = Column(String(100), default="Production")
    hourly_rate = Column(Numeric(10, 2), default=450.00)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    project_code = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(200), nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    budget_amount = Column(Numeric(14, 2), default=0.00)
    status = Column(String(50), default="In Progress") # In Progress, Completed, On Hold
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class Timesheet(Base):
    __tablename__ = "timesheets"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    date = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    hours = Column(Numeric(5, 2), default=8.00)
    is_billable = Column(Boolean, default=True)
    task_description = Column(Text, nullable=True)
    status = Column(String(50), default="Approved")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    employee = relationship("Employee")
    project = relationship("Project")
