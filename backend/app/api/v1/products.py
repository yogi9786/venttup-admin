from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.database.session import get_db
from app.api.deps import require_permission
from app.core.permissions import Permission
from app.models.product import Product, ProductCategory
from app.models.notification import ActivityLog
from app.schemas.product import ProductCreate, ProductUpdate, ProductOut, CategorySchema

router = APIRouter()

@router.get("", response_model=List[ProductOut])
def list_products(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    item_type: Optional[str] = None, # Finished Goods, Raw Material, Semi-Finished / WIP, Service
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.PRODUCTS_VIEW.value))
):
    query = db.query(Product)
    if search:
        s = f"%{search}%"
        query = query.filter(
            or_(
                Product.name.ilike(s),
                Product.sku.ilike(s),
                Product.hsn_code.ilike(s),
                Product.description.ilike(s)
            )
        )
    if category_id:
        query = query.filter(Product.category_id == category_id)
    if item_type and item_type != "All":
        query = query.filter(Product.item_type == item_type)
    if status_filter and status_filter != "All":
        query = query.filter(Product.status == status_filter)

    return query.order_by(Product.name.asc()).offset(skip).limit(limit).all()

@router.post("", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.PRODUCTS_MANAGE.value))
):
    existing = db.query(Product).filter(Product.sku == payload.sku.strip()).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Product with SKU '{payload.sku}' already exists.")

    product = Product(
        name=payload.name,
        sku=payload.sku.strip(),
        product_code=payload.product_code or payload.sku.strip(),
        item_type=payload.item_type,
        category_id=payload.category_id,
        description=payload.description,
        unit=payload.unit,
        image_url=payload.image_url,
        hsn_code=payload.hsn_code,
        gst_rate=payload.gst_rate,
        is_tax_inclusive=payload.is_tax_inclusive,
        selling_price=payload.selling_price,
        purchase_price=payload.purchase_price,
        mrp=payload.mrp,
        current_stock=payload.current_stock,
        reorder_point=payload.reorder_point,
        min_stock=payload.min_stock,
        max_stock=payload.max_stock,
        lead_time_days=payload.lead_time_days,
        dimensions=payload.dimensions,
        weight_kg=payload.weight_kg,
        material_grade=payload.material_grade,
        status=payload.status
    )
    db.add(product)

    db.add(ActivityLog(
        user_name=current_user.full_name,
        action="Created",
        module="Products",
        record_id=str(product.sku),
        record_number=product.sku,
        description=f"Created product '{product.name}' (SKU: {product.sku})"
    ))

    db.commit()
    db.refresh(product)
    return product

@router.get("/categories", response_model=List[CategorySchema])
def list_categories(db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.PRODUCTS_VIEW.value))):
    return db.query(ProductCategory).filter(ProductCategory.is_active == True).all()

@router.post("/categories", response_model=CategorySchema, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategorySchema,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.PRODUCTS_MANAGE.value))
):
    cat = ProductCategory(
        name=payload.name,
        code=payload.code or payload.name.lower().replace(" ", "-"),
        description=payload.description,
        is_active=payload.is_active
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat

@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db), current_user = Depends(require_permission(Permission.PRODUCTS_VIEW.value))):
    prod = db.query(Product).filter(Product.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Product not found")
    return prod

@router.put("/{product_id}", response_model=ProductOut)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(require_permission(Permission.PRODUCTS_MANAGE.value))
):
    prod = db.query(Product).filter(Product.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Product not found")

    update_data = payload.dict(exclude_unset=True)
    for field, val in update_data.items():
        setattr(prod, field, val)

    db.commit()
    db.refresh(prod)
    return prod
