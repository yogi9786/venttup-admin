import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AdminLayout } from '../components/layout/AdminLayout';

// Auth
import { Login } from '../pages/auth/Login';

// Dashboard
import { Dashboard } from '../pages/dashboard/Dashboard';

// Profile
import { Profile } from '../pages/profile/Profile';

// Sales
import { CustomerList } from '../pages/sales/customers/CustomerList';
import { CustomerDetail } from '../pages/sales/customers/CustomerDetail';
import { QuoteList } from '../pages/sales/quotes/QuoteList';
import { SalesOrderList } from '../pages/sales/orders/SalesOrderList';
import { InvoiceList } from '../pages/sales/invoices/InvoiceList';
import { PaymentList } from '../pages/sales/payments/PaymentList';
import { DeliveryChallanList } from '../pages/sales/challans/DeliveryChallanList';
import { CreditNoteList } from '../pages/sales/credit-notes/CreditNoteList';
import { EwayBillList } from '../pages/sales/eway-bills/EwayBillList';

// Purchases
import { VendorList } from '../pages/purchases/vendors/VendorList';
import { PurchaseOrderList } from '../pages/purchases/orders/PurchaseOrderList';
import { BillList } from '../pages/purchases/bills/BillList';
import { PaymentMadeList } from '../pages/purchases/payments-made/PaymentMadeList';

// Inventory & Manufacturing
import { ProductList } from '../pages/inventory/products/ProductList';
import { WarehouseList } from '../pages/inventory/warehouses/WarehouseList';
import { StockMovementList } from '../pages/inventory/movements/StockMovementList';
import { BOMList } from '../pages/manufacturing/bom/BOMList';
import { WorkOrderList } from '../pages/manufacturing/work-orders/WorkOrderList';
import { QualityControlList } from '../pages/manufacturing/qc/QualityControlList';

// Operations, Accounting, Reports & Settings
import { TimesheetList } from '../pages/time-tracking/TimesheetList';
import { ChartOfAccounts } from '../pages/accounting/ChartOfAccounts';
import { JournalEntries } from '../pages/accounting/JournalEntries';
import { Expenses } from '../pages/accounting/Expenses';
import { ApprovalInbox } from '../pages/approvals/ApprovalInbox';
import { ReportsHub } from '../pages/reports/ReportsHub';
import { EmailLogViewer } from '../pages/emails/EmailLogViewer';
import { DocumentHub } from '../pages/documents/DocumentHub';
import { ActivityLogList } from '../pages/activity/ActivityLogList';
import { UserManagement } from '../pages/users/UserManagement';
import { CompanySettings } from '../pages/settings/CompanySettings';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-400">Authenticating Session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Sales Role restriction: Only allow access to /sales/customers* and /profile
  const isSalesOnly =
    user?.role === 'Sales' ||
    (user?.permissions && user.permissions.length <= 4 && user.permissions.every((p: string) => p.startsWith('customers.')));

  if (isSalesOnly) {
    const allowedPrefixes = ['/sales/customers', '/profile'];
    const isAllowed = allowedPrefixes.some((prefix) => location.pathname.startsWith(prefix));
    if (!isAllowed) {
      return <Navigate to="/sales/customers" replace />;
    }
  }

  return <>{children}</>;
};

export const AppRoutes: React.FC = () => {
  const { user } = useAuth();
  const isSalesOnly =
    user?.role === 'Sales' ||
    (user?.permissions && user.permissions.length <= 4 && user.permissions.every((p: string) => p.startsWith('customers.')));

  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Protected App Dashboard Layout */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={<Navigate to={isSalesOnly ? '/sales/customers' : '/dashboard'} replace />}
        />
        <Route path="dashboard" element={<Dashboard />} />

        {/* Profile */}
        <Route path="profile" element={<Profile />} />

        {/* Sales Module */}
        <Route path="sales">
          <Route path="customers" element={<CustomerList />} />
          <Route path="customers/:id" element={<CustomerDetail />} />
          <Route path="quotes" element={<QuoteList />} />
          <Route path="orders" element={<SalesOrderList />} />
          <Route path="invoices" element={<InvoiceList />} />
          <Route path="payments-received" element={<PaymentList />} />
          <Route path="delivery-challans" element={<DeliveryChallanList />} />
          <Route path="credit-notes" element={<CreditNoteList />} />
          <Route path="eway-bills" element={<EwayBillList />} />
        </Route>

        {/* Purchases Module */}
        <Route path="purchases">
          <Route path="vendors" element={<VendorList />} />
          <Route path="orders" element={<PurchaseOrderList />} />
          <Route path="bills" element={<BillList />} />
          <Route path="payments-made" element={<PaymentMadeList />} />
        </Route>

        {/* Inventory Module */}
        <Route path="inventory">
          <Route path="products" element={<ProductList />} />
          <Route path="categories" element={<ProductList />} />
          <Route path="warehouses" element={<WarehouseList />} />
          <Route path="movements" element={<StockMovementList />} />
        </Route>

        {/* Manufacturing Module */}
        <Route path="manufacturing">
          <Route path="bom" element={<BOMList />} />
          <Route path="work-orders" element={<WorkOrderList />} />
          <Route path="qc" element={<QualityControlList />} />
        </Route>

        {/* Time Tracking */}
        <Route path="time-tracking/timesheets" element={<TimesheetList />} />

        {/* Accounting */}
        <Route path="accounting">
          <Route path="chart-of-accounts" element={<ChartOfAccounts />} />
          <Route path="journal-entries" element={<JournalEntries />} />
          <Route path="expenses" element={<Expenses />} />
        </Route>

        {/* Approvals */}
        <Route path="approvals" element={<ApprovalInbox />} />

        {/* Reports */}
        <Route path="reports">
          <Route path="sales" element={<ReportsHub />} />
          <Route path="gst" element={<ReportsHub />} />
          <Route path="pl" element={<ReportsHub />} />
        </Route>

        {/* Support, Audit, System */}
        <Route path="emails" element={<EmailLogViewer />} />
        <Route path="documents" element={<DocumentHub />} />
        <Route path="activity-logs" element={<ActivityLogList />} />
        <Route path="users" element={<UserManagement />} />
        <Route path="settings" element={<CompanySettings />} />
      </Route>

      {/* Fallback */}
      <Route
        path="*"
        element={<Navigate to={isSalesOnly ? '/sales/customers' : '/dashboard'} replace />}
      />
    </Routes>
  );
};

