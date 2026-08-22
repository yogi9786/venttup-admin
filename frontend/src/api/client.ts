import axios from 'axios';

const rawApiUrl = import.meta.env.VITE_API_URL;
const isPlaceholder = !rawApiUrl || rawApiUrl.includes('YOUR_VPS_IP');
const API_BASE_URL = isPlaceholder
  ? '/api/v1'
  : (rawApiUrl.endsWith('/api/v1') ? rawApiUrl : `${rawApiUrl.replace(/\/+$/, '')}/api/v1`);

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('venttup_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle 401s
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear token and redirect to login if not already on login page
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('venttup_token');
        localStorage.removeItem('venttup_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const api = {
  // Auth
  login: (data: any) => apiClient.post('/auth/login', data),
  getMe: () => apiClient.get('/auth/me'),

  // Dashboard
  getDashboard: (range: string = 'this_month') => apiClient.get(`/dashboard/overview?range_filter=${range}`),

  // Customers
  getCustomers: (params?: any) => apiClient.get('/customers', { params }),
  getCustomer: (id: number) => apiClient.get(`/customers/${id}`),
  getCustomerTransactions: (id: number) => apiClient.get(`/customers/${id}/transactions`),
  getCustomerStatement: (id: number, params?: any) => apiClient.get(`/customers/${id}/statement`, { params }),
  createCustomer: (data: any) => apiClient.post('/customers', data),
  importCustomersCSV: (data: any[]) => apiClient.post('/customers/import-csv', data),
  updateCustomer: (id: number, data: any) => apiClient.put(`/customers/${id}`, data),
  deleteCustomer: (id: number) => apiClient.delete(`/customers/${id}`),

  // Quotes
  getQuotes: (params?: any) => apiClient.get('/quotes', { params }),
  getQuote: (id: number) => apiClient.get(`/quotes/${id}`),
  createQuote: (data: any) => apiClient.post('/quotes', data),
  convertQuoteToOrder: (id: number) => apiClient.post(`/quotes/${id}/convert-to-order`),

  // Sales Orders
  getSalesOrders: (params?: any) => apiClient.get('/sales-orders', { params }),
  getSalesOrder: (id: number) => apiClient.get(`/sales-orders/${id}`),
  createSalesOrder: (data: any) => apiClient.post('/sales-orders', data),
  createInvoiceFromOrder: (id: number) => apiClient.post(`/sales-orders/${id}/create-invoice`),

  // Invoices
  getInvoices: (params?: any) => apiClient.get('/invoices', { params }),
  getInvoice: (id: number) => apiClient.get(`/invoices/${id}`),
  createInvoice: (data: any) => apiClient.post('/invoices', data),
  sendInvoiceEmail: (id: number) => apiClient.post(`/invoices/${id}/send-email`),

  // Payments Received
  getPayments: (params?: any) => apiClient.get('/payments', { params }),
  createPayment: (data: any) => apiClient.post('/payments', data),

  // Delivery Challans
  getDeliveryChallans: (params?: any) => apiClient.get('/delivery-challans', { params }),
  createDeliveryChallan: (data: any) => apiClient.post('/delivery-challans', data),

  // Credit Notes
  getCreditNotes: (params?: any) => apiClient.get('/credit-notes', { params }),
  createCreditNote: (data: any) => apiClient.post('/credit-notes', data),

  // e-Way Bills
  getEwayBills: (params?: any) => apiClient.get('/eway-bills', { params }),
  createEwayBill: (data: any) => apiClient.post('/eway-bills', data),

  // Vendors & Purchases
  getVendors: (params?: any) => apiClient.get('/vendors', { params }),
  createVendor: (data: any) => apiClient.post('/vendors', data),
  getPurchaseOrders: (params?: any) => apiClient.get('/purchase-orders', { params }),
  createPurchaseOrder: (data: any) => apiClient.post('/purchase-orders', data),
  convertPoToBill: (id: number) => apiClient.post(`/purchase-orders/${id}/convert-to-bill`),
  getBills: (params?: any) => apiClient.get('/bills', { params }),
  createBill: (data: any) => apiClient.post('/bills', data),
  getPaymentsMade: (params?: any) => apiClient.get('/payments-made', { params }),
  createPaymentMade: (data: any) => apiClient.post('/payments-made', data),

  // Products & Inventory
  getProducts: (params?: any) => apiClient.get('/products', { params }),
  createProduct: (data: any) => apiClient.post('/products', data),
  updateProduct: (id: number, data: any) => apiClient.put(`/products/${id}`, data),
  getCategories: () => apiClient.get('/products/categories'),
  getWarehouses: () => apiClient.get('/warehouses'),
  createWarehouse: (data: any) => apiClient.post('/warehouses', data),
  getStockMovements: (params?: any) => apiClient.get('/inventory/movements', { params }),
  createStockAdjustment: (data: any) => apiClient.post('/inventory/adjustments', data),

  // Manufacturing
  getBOMs: () => apiClient.get('/manufacturing/bom'),
  createBOM: (data: any) => apiClient.post('/manufacturing/bom', data),
  getWorkOrders: (params?: any) => apiClient.get('/manufacturing/work-orders', { params }),
  createWorkOrder: (data: any) => apiClient.post('/manufacturing/work-orders', data),
  startWorkOrder: (id: number) => apiClient.post(`/manufacturing/work-orders/${id}/start`),
  recordQCInspection: (id: number, data: any) => apiClient.post(`/manufacturing/work-orders/${id}/qc`, data),

  // Accounting & Time Tracking
  getAccounts: () => apiClient.get('/accounting/chart-of-accounts'),
  getJournalEntries: () => apiClient.get('/accounting/journal-entries'),
  createJournalEntry: (data: any) => apiClient.post('/accounting/journal-entries', data),
  getExpenses: () => apiClient.get('/accounting/expenses'),
  createExpense: (data: any) => apiClient.post('/accounting/expenses', data),
  getTimesheets: () => apiClient.get('/accounting/timesheets'),

  // Approvals
  getApprovals: (params?: any) => apiClient.get('/approvals', { params }),
  submitApprovalDecision: (id: number, decision: 'Approved' | 'Rejected', notes: string = '') =>
    apiClient.post(`/approvals/${id}/decision`, { decision, decision_notes: notes }),

  // Reports
  getSalesReport: () => apiClient.get('/reports/sales-summary'),
  getGSTReport: () => apiClient.get('/reports/gst-summary'),
  getPLReport: () => apiClient.get('/reports/profit-and-loss'),

  // Emails & Logs
  getEmailLogs: () => apiClient.get('/emails/logs'),
  getEmailTemplates: () => apiClient.get('/emails/templates'),

  // Documents
  getDocuments: (category?: string) => apiClient.get('/documents', { params: { category } }),

  // Global Search
  search: (query: string) => apiClient.get(`/search?q=${encodeURIComponent(query)}`),

  // Notifications & Audit
  getNotifications: () => apiClient.get('/notifications'),
  markNotificationRead: (id: number) => apiClient.post(`/notifications/${id}/read`),
  markAllNotificationsRead: () => apiClient.post('/notifications/read-all'),
  getActivityLogs: () => apiClient.get('/notifications/activity-logs'),

  // Users & Roles & Permissions
  getUsers: () => apiClient.get('/users'),
  createUser: (data: any) => apiClient.post('/users', data),
  updateUser: (id: number, data: any) => apiClient.put(`/users/${id}`, data),
  deleteUser: (id: number) => apiClient.delete(`/users/${id}`),
  resendUserCredentials: (id: number, data?: any) => apiClient.post(`/users/${id}/resend-credentials`, data || {}),
  getRoles: () => apiClient.get('/users/roles'),
  createRole: (data: any) => apiClient.post('/users/roles', data),
  updateRole: (id: number, data: any) => apiClient.put(`/users/roles/${id}`, data),
  deleteRole: (id: number) => apiClient.delete(`/users/roles/${id}`),
  getPermissions: () => apiClient.get('/users/permissions'),

  // Profile & Password
  updateProfile: (data: any) => apiClient.put('/auth/profile', data),
  changePassword: (data: any) => apiClient.post('/auth/change-password', data),

  // Company Settings
  getCompanySettings: () => apiClient.get('/settings/company'),
  getTaxRates: () => apiClient.get('/settings/taxes'),

  // Zoho Books & CRM Integration
  getZohoStatus: () => apiClient.get('/zoho/status'),
  syncZohoCustomers: (triggerEmail: boolean = false) => apiClient.post(`/zoho/sync/customers?trigger_email=${triggerEmail}`),
};

