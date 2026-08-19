from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.manufacturing import BillOfMaterials, BOMItem, WorkOrder, MaterialConsumption, QualityControl
from app.models.product import Product
from app.models.notification import ActivityLog
from app.schemas.manufacturing import BOMCreate, BOMOut, WorkOrderCreate, WorkOrderOut, QualityControlCreate, QualityControlOut
from app.services.numbering_service import get_next_sequence_number
from app.services.inventory_service import InventoryService
from app.services.approval_service import ApprovalService

router = APIRouter()

# Bill of Materials (BOM)
@router.get("/bom", response_model=List[BOMOut])
def list_boms(db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.MANUFACTURING_VIEW.value))):
    return db.query(BillOfMaterials).order_by(desc(BillOfMaterials.created_at)).all()

@router.post("/bom", response_model=BOMOut, status_code=status.HTTP_201_CREATED)
def create_bom(
    payload: BOMCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.BOM_MANAGE.value))
):
    product = db.query(Product).filter(Product.id == payload.finished_product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Finished product not found")

    bom_number = get_next_sequence_number(db, "BOM")
    raw_material_total = 0.0

    items_to_add = []
    for it in payload.items:
        raw_mat = db.query(Product).filter(Product.id == it.raw_material_id).first()
        cost_unit = float(it.unit_cost or (raw_mat.purchase_price if raw_mat else 0.0))
        item_cost = float(it.quantity_required) * cost_unit
        raw_material_total += item_cost

        items_to_add.append(BOMItem(
            raw_material_id=it.raw_material_id,
            quantity_required=it.quantity_required,
            unit=it.unit or (raw_mat.unit if raw_mat else "PCS"),
            scrap_percentage=it.scrap_percentage or 0.0,
            unit_cost=cost_unit,
            total_cost=item_cost,
            notes=it.notes
        ))

    labor = float(payload.labor_cost or 0.0)
    overhead = float(payload.overhead_cost or 0.0)
    total_cost = raw_material_total + labor + overhead

    bom = BillOfMaterials(
        bom_number=bom_number,
        name=payload.name,
        finished_product_id=product.id,
        output_quantity=payload.output_quantity or 1.0,
        unit=payload.unit or product.unit,
        version=payload.version or "v1.0",
        total_raw_material_cost=raw_material_total,
        labor_cost=labor,
        overhead_cost=overhead,
        total_cost=total_cost,
        is_active=True,
        is_default=True,
        notes=payload.notes
    )
    bom.items = items_to_add
    db.add(bom)
    db.commit()
    db.refresh(bom)
    return bom

# Work Orders
@router.get("/work-orders", response_model=List[WorkOrderOut])
def list_work_orders(
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.MANUFACTURING_VIEW.value))
):
    query = db.query(WorkOrder).order_by(desc(WorkOrder.created_at))
    if status_filter and status_filter != "All":
        query = query.filter(WorkOrder.status == status_filter)
    return query.all()

@router.post("/work-orders", response_model=WorkOrderOut, status_code=status.HTTP_201_CREATED)
def create_work_order(
    payload: WorkOrderCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.WORK_ORDERS_MANAGE.value))
):
    bom = db.query(BillOfMaterials).filter(BillOfMaterials.id == payload.bom_id).first()
    if not bom:
        raise HTTPException(status_code=404, detail="BOM not found")

    wo_number = get_next_sequence_number(db, "WORK_ORDER")
    work_order = WorkOrder(
        work_order_number=wo_number,
        bom_id=bom.id,
        product_id=payload.product_id,
        target_warehouse_id=payload.target_warehouse_id,
        quantity_to_produce=payload.quantity_to_produce,
        quantity_produced=0.0,
        quantity_rejected=0.0,
        status="Planned",
        batch_number=payload.batch_number or f"BATCH-{wo_number}",
        assigned_supervisor=payload.assigned_supervisor or current_user.full_name,
        machine_center=payload.machine_center or "CNC Machine Bay #2",
        start_time=datetime.now(timezone.utc)
    )

    # Calculate planned material consumption based on BOM
    qty_multiplier = float(payload.quantity_to_produce) / float(bom.output_quantity or 1.0)
    for bom_it in bom.items:
        planned_qty = float(bom_it.quantity_required) * qty_multiplier
        work_order.consumptions.append(MaterialConsumption(
            product_id=bom_it.raw_material_id,
            quantity_planned=planned_qty,
            quantity_consumed=0.0,
            unit=bom_it.unit
        ))

    db.add(work_order)
    db.commit()
    db.refresh(work_order)
    return work_order

@router.post("/work-orders/{wo_id}/start")
def start_work_order(
    wo_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.WORK_ORDERS_MANAGE.value))
):
    """Start production and consume raw materials from inventory."""
    wo = db.query(WorkOrder).filter(WorkOrder.id == wo_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work Order not found")

    wo.status = "In Progress"
    wo.start_time = datetime.now(timezone.utc)

    # Consume raw materials
    for c in wo.consumptions:
        c.quantity_consumed = c.quantity_planned
        InventoryService.record_stock_movement(
            db=db,
            product_id=c.product_id,
            movement_type="PRODUCTION_CONSUMPTION",
            quantity=float(c.quantity_consumed),
            reference_type="Work Order",
            reference_id=wo.work_order_number,
            notes=f"Raw material consumed in {wo.work_order_number}",
            created_by=current_user.full_name
        )

    db.commit()
    return {"message": f"Work Order #{wo.work_order_number} is now In Progress and raw materials have been deducted from stock."}

@router.post("/work-orders/{wo_id}/qc", response_model=QualityControlOut)
def record_qc_inspection(
    wo_id: int,
    payload: QualityControlCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.QC_MANAGE.value))
):
    """Submit Quality Control inspection and produce finished goods stock."""
    wo = db.query(WorkOrder).filter(WorkOrder.id == wo_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work Order not found")

    qc_number = get_next_sequence_number(db, "QC")
    qc = QualityControl(
        qc_number=qc_number,
        work_order_id=wo.id,
        inspector_name=payload.inspector_name or current_user.full_name,
        inspection_date=datetime.now(timezone.utc),
        total_inspected=payload.total_inspected,
        quantity_passed=payload.quantity_passed,
        quantity_failed=payload.quantity_failed,
        status=payload.status,
        defects_found=payload.defects_found,
        test_parameters=payload.test_parameters,
        remarks=payload.remarks
    )
    db.add(qc)

    wo.quantity_produced = payload.quantity_passed
    wo.quantity_rejected = payload.quantity_failed
    wo.status = "Completed" if payload.status == "Passed" else "Quality Check"
    wo.completion_time = datetime.now(timezone.utc)

    # Add passed finished goods into inventory
    if float(payload.quantity_passed) > 0:
        InventoryService.record_stock_movement(
            db=db,
            product_id=wo.product_id,
            movement_type="PRODUCTION_OUTPUT",
            quantity=float(payload.quantity_passed),
            reference_type="QC Completion",
            reference_id=qc_number,
            notes=f"Finished goods passed QC inspection #{qc_number} from {wo.work_order_number}",
            created_by=current_user.full_name
        )

    db.commit()
    db.refresh(qc)
    return qc
