from sqlalchemy.orm import Session
from app.models.setting import NumberingSequence

DEFAULT_SEQUENCES = {
    "CUSTOMER": ("CUST-", 1001),
    "VENDOR": ("VEND-", 1001),
    "QUOTE": ("QT-", 1001),
    "SALES_ORDER": ("SO-", 1001),
    "INVOICE": ("INV-", 1001),
    "CHALLAN": ("DC-", 1001),
    "PAYMENT": ("PAY-", 1001),
    "CREDIT_NOTE": ("CN-", 1001),
    "PO": ("PO-", 1001),
    "BILL": ("BILL-", 1001),
    "PAYMENT_MADE": ("PM-", 1001),
    "DEBIT_NOTE": ("DN-", 1001),
    "BOM": ("BOM-", 1001),
    "WORK_ORDER": ("WO-", 1001),
    "PRODUCTION_ORDER": ("PRD-", 1001),
    "QC": ("QC-", 1001),
    "EXPENSE": ("EXP-", 1001),
    "JOURNAL": ("JN-", 1001),
    "MOVEMENT": ("STK-", 1001),
    "APPROVAL": ("APR-", 1001),
}

def get_next_sequence_number(db: Session, module_code: str) -> str:
    """Generate and auto-increment the next official serial number for a module."""
    seq = db.query(NumberingSequence).filter(NumberingSequence.module == module_code).first()
    if not seq:
        prefix, start_num = DEFAULT_SEQUENCES.get(module_code, (f"{module_code}-", 1001))
        seq = NumberingSequence(module=module_code, prefix=prefix, next_number=start_num, zero_pad=4)
        db.add(seq)
        db.commit()
        db.refresh(seq)

    current_num = seq.next_number
    seq.next_number = current_num + 1
    db.commit()

    padded = str(current_num).zfill(seq.zero_pad)
    return f"{seq.prefix}{padded}"
