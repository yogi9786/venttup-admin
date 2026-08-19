from sqlalchemy.orm import Session
from app.models.product import Product, StockMovement, Warehouse
from app.services.numbering_service import get_next_sequence_number
from app.models.notification import Notification

class InventoryService:

    @classmethod
    def record_stock_movement(
        cls,
        db: Session,
        product_id: int,
        movement_type: str, # IN, OUT, ADJUSTMENT, TRANSFER, PRODUCTION_CONSUMPTION, PRODUCTION_OUTPUT
        quantity: float,
        unit_cost: float = 0.0,
        from_warehouse_id: int = None,
        to_warehouse_id: int = None,
        reference_type: str = "Manual Adjustment",
        reference_id: str = "",
        notes: str = "",
        created_by: str = "Admin"
    ) -> StockMovement:
        """Create a ledger movement and update product stock."""
        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            raise ValueError("Product not found")

        movement_number = get_next_sequence_number(db, "MOVEMENT")

        # Update stock quantity
        if movement_type in ["IN", "PRODUCTION_OUTPUT", "RETURN"]:
            product.current_stock = float(product.current_stock or 0) + float(quantity)
        elif movement_type in ["OUT", "PRODUCTION_CONSUMPTION", "DISPATCH"]:
            product.current_stock = max(0.0, float(product.current_stock or 0) - float(quantity))
        elif movement_type == "ADJUSTMENT":
            # For direct adjustment, quantity passed is the new total or delta
            product.current_stock = float(quantity)

        # Check low stock threshold and trigger alert
        if float(product.current_stock) <= float(product.reorder_point or 10):
            notif = Notification(
                title=f"⚠️ Low Stock Alert: {product.name}",
                message=f"Product {product.name} (SKU: {product.sku}) stock is currently {product.current_stock} {product.unit}, which is at or below reorder level ({product.reorder_point} {product.unit}).",
                notification_type="LowStock",
                link_url="/inventory/products"
            )
            db.add(notif)

        movement = StockMovement(
            movement_number=movement_number,
            product_id=product.id,
            movement_type=movement_type,
            quantity=quantity,
            unit_cost=unit_cost,
            from_warehouse_id=from_warehouse_id,
            to_warehouse_id=to_warehouse_id,
            reference_type=reference_type,
            reference_id=reference_id,
            notes=notes,
            created_by=created_by
        )
        db.add(movement)
        db.commit()
        db.refresh(movement)
        return movement
