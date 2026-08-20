// Common Types
export interface User {
  id: number;
  email: string;
  full_name: string;
  phone?: string;
  department?: string;
  designation?: string;
  avatar_url?: string;
  is_active?: boolean;
  is_superuser: boolean;
  role?: string;
  roles?: any[];
  permissions?: string[];
  last_login?: string;
  created_at?: string;
}

export interface CustomerAddress {
  id?: number;
  address_type: 'Billing' | 'Shipping';
  attention?: string;
  street1: string;
  street2?: string;
  city: string;
  state: string;
  state_code?: string;
  zip_code: string;
  country: string;
  phone?: string;
  is_default: boolean;
}

export interface CustomerContact {
  id?: number;
  salutation?: string;
  first_name: string;
  last_name?: string;
  email: string;
  work_phone?: string;
  mobile?: string;
  department?: string;
  designation?: string;
  is_primary: boolean;
}

export interface Customer {
  id: number;
  customer_code: string;
  customer_type: string;
  salutation?: string;
  first_name: string;
  last_name?: string;
  company_name: string;
  display_name: string;
  email: string;
  work_phone?: string;
  mobile?: string;
  website?: string;
  gst_treatment: string;
  gstin?: string;
  pan?: string;
  place_of_supply: string;
  currency: string;
  payment_terms: string;
  credit_limit: number;
  outstanding_receivable: number;
  unused_credits: number;
  status: 'Active' | 'Inactive';
  notes?: string;
  created_at: string;
  updated_at: string;
  addresses?: CustomerAddress[];
  contacts?: CustomerContact[];
}

export interface Vendor {
  id: number;
  vendor_code: string;
  salutation?: string;
  first_name: string;
  last_name?: string;
  company_name: string;
  display_name: string;
  email: string;
  work_phone?: string;
  mobile?: string;
  gst_treatment: string;
  gstin?: string;
  pan?: string;
  source_of_supply: string;
  payment_terms: string;
  bank_name?: string;
  bank_account_number?: string;
  bank_ifsc?: string;
  outstanding_payable: number;
  unused_credits: number;
  status: string;
  notes?: string;
  created_at: string;
}

export interface ProductCategory {
  id: number;
  name: string;
  code?: string;
  description?: string;
  is_active: boolean;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  product_code?: string;
  item_type: 'Finished Goods' | 'Raw Material' | 'Semi-Finished / WIP' | 'Service';
  category_id?: number;
  category?: ProductCategory;
  description?: string;
  unit: string;
  image_url?: string;
  hsn_code: string;
  gst_rate: number;
  selling_price: number;
  purchase_price: number;
  current_stock: number;
  reorder_point: number;
  min_stock: number;
  max_stock: number;
  dimensions?: string;
  weight_kg?: number;
  material_grade?: string;
  status: 'Active' | 'Discontinued';
  created_at: string;
}

export interface StockMovement {
  id: number;
  movement_number: string;
  product_id: number;
  product?: Product;
  movement_type: string;
  quantity: number;
  unit_cost: number;
  reference_type?: string;
  reference_id?: string;
  notes?: string;
  created_by: string;
  created_at: string;
}

export interface Warehouse {
  id: number;
  code: string;
  name: string;
  address?: string;
  city?: string;
  state?: string;
  manager_name?: string;
  manager_phone?: string;
  is_primary: boolean;
  is_active: boolean;
}

// Manufacturing Types
export interface BOMItem {
  id?: number;
  raw_material_id: number;
  raw_material?: Product;
  quantity_required: number;
  unit: string;
  scrap_percentage?: number;
  unit_cost?: number;
  total_cost?: number;
  notes?: string;
}

export interface BillOfMaterials {
  id: number;
  bom_number: string;
  name: string;
  finished_product_id: number;
  finished_product?: Product;
  output_quantity: number;
  unit: string;
  version: string;
  total_raw_material_cost: number;
  labor_cost: number;
  overhead_cost: number;
  total_cost: number;
  is_active: boolean;
  notes?: string;
  items: BOMItem[];
  created_at: string;
}

export interface WorkOrder {
  id: number;
  work_order_number: string;
  production_order_id?: number;
  bom_id: number;
  bom?: BillOfMaterials;
  product_id: number;
  product?: Product;
  quantity_to_produce: number;
  quantity_produced: number;
  quantity_rejected: number;
  status: 'Planned' | 'In Progress' | 'Quality Check' | 'Completed' | 'Cancelled';
  batch_number?: string;
  assigned_supervisor?: string;
  machine_center?: string;
  start_time?: string;
  completion_time?: string;
  created_at: string;
}

export interface QualityControl {
  id: number;
  qc_number: string;
  work_order_id: number;
  inspector_name: string;
  inspection_date: string;
  total_inspected: number;
  quantity_passed: number;
  quantity_failed: number;
  status: 'Passed' | 'Rejected' | 'Conditional Pass';
  defects_found?: string;
  test_parameters?: string;
  remarks?: string;
}

// Sales Types
export interface LineItem {
  id?: number;
  product_id: number;
  product_name: string;
  hsn_code?: string;
  quantity: number;
  unit: string;
  unit_price: number;
  discount_percentage?: number;
  discount_amount?: number;
  gst_rate: number;
  cgst_amount?: number;
  sgst_amount?: number;
  igst_amount?: number;
  tax_amount: number;
  total: number;
}

export interface Quote {
  id: number;
  quote_number: string;
  customer_id: number;
  customer?: Customer;
  quote_date: string;
  expiry_date?: string;
  reference_number?: string;
  salesperson_name: string;
  place_of_supply: string;
  subtotal: number;
  discount_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  tax_total: number;
  total_amount: number;
  status: string;
  approval_status: string;
  customer_notes?: string;
  terms_conditions?: string;
  items: LineItem[];
  created_at: string;
}

export interface SalesOrder {
  id: number;
  order_number: string;
  quote_id?: number;
  customer_id: number;
  customer?: Customer;
  order_date: string;
  expected_delivery_date?: string;
  reference_number?: string;
  salesperson_name: string;
  delivery_method: string;
  payment_terms: string;
  place_of_supply: string;
  subtotal: number;
  discount_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  tax_total: number;
  total_amount: number;
  invoiced_amount: number;
  status: string;
  approval_status: string;
  invoicing_status: string;
  fulfillment_status: string;
  customer_notes?: string;
  terms_conditions?: string;
  items: LineItem[];
  created_at: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  sales_order_id?: number;
  customer_id: number;
  customer?: Customer;
  invoice_date: string;
  due_date: string;
  reference_number?: string;
  salesperson_name: string;
  place_of_supply: string;
  payment_terms: string;
  subtotal: number;
  discount_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  tax_total: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  status: string;
  approval_status: string;
  email_sent: boolean;
  email_sent_at?: string;
  customer_notes?: string;
  terms_conditions?: string;
  items: LineItem[];
  created_at: string;
}

export interface Payment {
  id: number;
  payment_number: string;
  customer_id: number;
  customer?: Customer;
  payment_date: string;
  amount: number;
  unused_amount: number;
  payment_mode: string;
  reference_number?: string;
  deposit_to: string;
  notes?: string;
  status: string;
  approval_status: string;
  created_at: string;
}

export interface DeliveryChallan {
  id: number;
  challan_number: string;
  sales_order_id?: number;
  customer_id: number;
  customer?: Customer;
  challan_date: string;
  challan_type: string;
  dispatch_mode: string;
  vehicle_number?: string;
  transporter_name?: string;
  driver_name?: string;
  driver_phone?: string;
  delivery_address: string;
  status: string;
  notes?: string;
  items: { product_id: number; product_name: string; hsn_code?: string; quantity: number; unit: string }[];
  created_at: string;
}

export interface CreditNote {
  id: number;
  credit_note_number: string;
  customer_id: number;
  customer?: Customer;
  invoice_id?: number;
  credit_note_date: string;
  reason: string;
  subtotal: number;
  tax_total: number;
  total_amount: number;
  remaining_balance: number;
  status: string;
  notes?: string;
  items: LineItem[];
  created_at: string;
}

export interface EwayBill {
  id: number;
  eway_bill_number: string;
  invoice_id?: number;
  generated_date: string;
  valid_until?: string;
  from_gstin: string;
  to_gstin: string;
  transporter_name?: string;
  vehicle_number: string;
  approx_distance_km: number;
  status: string;
}

// Purchase Types
export interface PurchaseOrder {
  id: number;
  po_number: string;
  vendor_id: number;
  vendor?: Vendor;
  order_date: string;
  delivery_date?: string;
  reference_number?: string;
  payment_terms: string;
  source_of_supply: string;
  subtotal: number;
  tax_total: number;
  total_amount: number;
  billed_amount: number;
  status: string;
  notes?: string;
  items: LineItem[];
  created_at: string;
}

export interface Bill {
  id: number;
  bill_number: string;
  vendor_bill_number?: string;
  purchase_order_id?: number;
  vendor_id: number;
  vendor?: Vendor;
  bill_date: string;
  due_date: string;
  payment_terms: string;
  subtotal: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  tax_total: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  status: string;
  items: LineItem[];
  created_at: string;
}

export interface PaymentMade {
  id: number;
  payment_number: string;
  vendor_id: number;
  vendor?: Vendor;
  bill_id?: number;
  payment_date: string;
  amount: number;
  payment_mode: string;
  reference_number?: string;
  paid_from: string;
  notes?: string;
  status: string;
  created_at: string;
}

// Accounting & Time Tracking
export interface Account {
  id: number;
  code: string;
  name: string;
  account_type: string;
  sub_category?: string;
  currency: string;
  current_balance: number;
  bank_account_number?: string;
  ifsc_code?: string;
}

export interface Expense {
  id: number;
  expense_number: string;
  expense_date: string;
  category: string;
  amount: number;
  paid_through: string;
  vendor_name?: string;
  gstin?: string;
  gst_rate: number;
  tax_amount: number;
  notes?: string;
}

export interface Timesheet {
  id: number;
  date: string;
  employee_name: string;
  department: string;
  project_name: string;
  hours: number;
  is_billable: boolean;
  task_description?: string;
  status: string;
}

// Approval Types
export interface Approval {
  id: number;
  approval_code: string;
  module: string;
  record_id: number;
  record_number: string;
  requested_by: string;
  requested_at: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  amount: number;
  customer_vendor_name?: string;
  reason?: string;
  approver_name?: string;
  approved_at?: string;
  decision_notes?: string;
  actions: { id: number; action: string; actor_name: string; comments?: string; created_at: string }[];
}

// Email & Notification Types
export interface EmailLog {
  id: number;
  recipient_email: string;
  recipient_name?: string;
  subject: string;
  template_code?: string;
  module?: string;
  record_number?: string;
  status: string;
  brevo_message_id?: string;
  error_message?: string;
  sent_at: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  link_url?: string;
  is_read: boolean;
  created_at: string;
}

export interface ActivityLog {
  id: number;
  user_name: string;
  action: string;
  module: string;
  record_number?: string;
  description: string;
  ip_address?: string;
  created_at: string;
}

// Dashboard Types
export interface KPICardData {
  title: string;
  value: string;
  raw_value: number;
  change_pct?: number;
  is_positive?: boolean;
  subtitle?: string;
  badge?: string;
  color?: string;
}

export interface ChartPoint {
  name: string;
  sales: number;
  orders: number;
  revenue: number;
  target?: number;
}

export interface DashboardOverview {
  kpis: Record<string, KPICardData>;
  sales_trend: ChartPoint[];
  invoice_status_distribution: Record<string, number>;
  top_customers: {
    id: number;
    name: string;
    company: string;
    orders_count: number;
    total_spent: number;
    outstanding: number;
    status: string;
  }[];
  top_products: {
    id: number;
    name: string;
    sku: string;
    category: string;
    quantity_sold: number;
    revenue: number;
    current_stock: number;
    stock_status: string;
  }[];
  pending_approvals_count: number;
  unread_notifications_count: number;
  low_stock_count: number;
  active_work_orders_count: number;
}
