from typing import List, Dict, Any, Optional
from pydantic import BaseModel

class KPICard(BaseModel):
    title: str
    value: str
    raw_value: float
    change_pct: Optional[float] = None
    is_positive: Optional[bool] = True
    subtitle: Optional[str] = None
    badge: Optional[str] = None
    color: Optional[str] = "blue"

class ChartSeriesPoint(BaseModel):
    name: str
    sales: float
    orders: int
    revenue: float
    target: Optional[float] = 0.0

class TopCustomerItem(BaseModel):
    id: int
    name: str
    company: str
    orders_count: int
    total_spent: float
    outstanding: float
    status: str

class TopProductItem(BaseModel):
    id: int
    name: str
    sku: str
    category: str
    quantity_sold: float
    revenue: float
    current_stock: float
    stock_status: str

class DashboardOverviewOut(BaseModel):
    kpis: Dict[str, KPICard]
    sales_trend: List[ChartSeriesPoint]
    invoice_status_distribution: Dict[str, int]
    top_customers: List[TopCustomerItem]
    top_products: List[TopProductItem]
    pending_approvals_count: int
    unread_notifications_count: int
    low_stock_count: int
    active_work_orders_count: int
