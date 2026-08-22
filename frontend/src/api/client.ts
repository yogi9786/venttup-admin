import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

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
  login: (data: any) => apiClient.post('/v1/auth/login', data),
  getMe: () => apiClient.get('/v1/auth/me'),

  // Dashboard
  getDashboard: (range: string = 'this_month') => apiClient.get(`/v1/dashboard/overview?range_filter=${range}`),

  // Customers
  getCustomers: (params?: any) => apiClient.get('/v1/customers', { params }),
  getCustomer: (id: number) => apiClient.get(`/v1/customers/${id}`),
  getCustomerTransactions: (id: number) => apiClient.get(`/v1/customers/${id}/transactions`),
  getCustomerStatement: (id: number, params?: any) => apiClient.get(`/v1/customers/${id}/statement`, { params }),
  createCustomer: (data: any) => apiClient.post('/v1/customers', data),
  importCustomersCSV: (data: any[]) => apiClient.post('/v1/customers/import-csv', data),
  updateCustomer: (id: number, data: any) => apiClient.put(`/v1/customers/${id}`, data),
  deleteCustomer: (id: number) => apiClient.delete(`/v1/customers/${id}`),

  // Quotes
  getQuotes: (params?: any) => apiClient.get('/v1/quotes', { params }),
  getQuote: (id: number) => apiClient.get(`/v1/quotes/${id}`),
  createQuote: (data: any) => apiClient.post('/v1/quotes', data),
  convertQuoteToOrder: (id: number) => apiClient.post(`/v1/quotes/${id}/convert-to-order`),

  // Sales Orders
  getSalesOrders: (params?: any) => apiClient.get('/v1/sales-orders', { params }),
  getSalesOrder: (id: number) => apiClient.get(`/v1/sales-orders/${id}`),
  createSalesOrder: (data: any) => apiClient.post('/v1/sales-orders', data),
  createInvoiceFromOrder: (id: number) => apiClient.post(`/v1/sales-orders/${id}/create-invoice`),

  // Invoices
  getInvoices: (params?: any) => apiClient.get('/v1/invoices', { params }),
  getInvoice: (id: number) => apiClient.get(`/v1/invoices/${id}`),
  createInvoice: (data: any) => apiClient.post('/v1/invoices', data),
  sendInvoiceEmail: (id: number) => apiClient.post(`/v1/invoices/${id}/send-email`),

  // Payments Received
  getPayments: (params?: any) => apiClient.get('/v1/payments', { params }),
  createPayment: (data: any) => apiClient.post('/v1/payments', data),

  // Delivery Challans
  getDeliveryChallans: (params?: any) => apiClient.get('/v1/delivery-challans', { params }),
  createDeliveryChallan: (data: any) => apiClient.post('/v1/delivery-challans', data),

  // Credit Notes
  getCreditNotes: (params?: any) => apiClient.get('/v1/credit-notes', { params }),
  createCreditNote: (data: any) => apiClient.post('/v1/credit-notes', data),

  // e-Way Bills
  getEwayBills: (params?: any) => apiClient.get('/v1/eway-bills', { params }),
  createEwayBill: (data: any) => apiClient.post('/v1/eway-bills', data),

  // Vendors & Purchases
  getVendors: (params?: any) => apiClient.get('/v1/vendors', { params }),
  createVendor: (data: any) => apiClient.post('/v1/vendors', data),
  getPurchaseOrders: (params?: any) => apiClient.get('/v1/purchase-orders', { params }),
  createPurchaseOrder: (data: any) => apiClient.post('/v1/purchase-orders', data),
  convertPoToBill: (id: number) => apiClient.post(`/v1/purchase-orders/${id}/convert-to-bill`),
  getBills: (params?: any) => apiClient.get('/v1/bills', { params }),
  createBill: (data: any) => apiClient.post('/v1/bills', data),
  getPaymentsMade: (params?: any) => apiClient.get('/v1/payments-made', { params }),
  createPaymentMade: (data: any) => apiClient.post('/v1/payments-made', data),

  // Products & Inventory
  getProducts: (params?: any) => apiClient.get('/v1/products', { params }),
  createProduct: (data: any) => apiClient.post('/v1/products', data),
  updateProduct: (id: number, data: any) => apiClient.put(`/v1/products/${id}`, data),
  getCategories: () => apiClient.get('/v1/products/categories'),
  getWarehouses: () => apiClient.get('/v1/warehouses'),
  createWarehouse: (data: any) => apiClient.post('/v1/warehouses', data),
  getStockMovements: (params?: any) => apiClient.get('/v1/inventory/movements', { params }),
  createStockAdjustment: (data: any) => apiClient.post('/v1/inventory/adjustments', data),

  // Manufacturing
  getBOMs: () => apiClient.get('/v1/manufacturing/bom'),
  createBOM: (data: any) => apiClient.post('/v1/manufacturing/bom', data),
  getWorkOrders: (params?: any) => apiClient.get('/v1/manufacturing/work-orders', { params }),
  createWorkOrder: (data: any) => apiClient.post('/v1/manufacturing/work-orders', data),
  startWorkOrder: (id: number) => apiClient.post(`/v1/manufacturing/work-orders/${id}/start`),
  recordQCInspection: (id: number, data: any) => apiClient.post(`/v1/manufacturing/work-orders/${id}/qc`, data),

  // Accounting & Time Tracking
  getAccounts: () => apiClient.get('/v1/accounting/chart-of-accounts'),
  getJournalEntries: () => apiClient.get('/v1/accounting/journal-entries'),
  createJournalEntry: (data: any) => apiClient.post('/v1/accounting/journal-entries', data),
  getExpenses: () => apiClient.get('/v1/accounting/expenses'),
  createExpense: (data: any) => apiClient.post('/v1/accounting/expenses', data),
  getTimesheets: () => apiClient.get('/v1/accounting/timesheets'),

  // Approvals
  getApprovals: (params?: any) => apiClient.get('/v1/approvals', { params }),
  submitApprovalDecision: (id: number, decision: 'Approved' | 'Rejected', notes: string = '') =>
    apiClient.post(`/v1/approvals/${id}/decision`, { decision, decision_notes: notes }),

  // Reports
  getSalesReport: () => apiClient.get('/v1/reports/sales-summary'),
  getGSTReport: () => apiClient.get('/v1/reports/gst-summary'),
  getPLReport: () => apiClient.get('/v1/reports/profit-and-loss'),

  // Emails & Logs
  getEmailLogs: () => apiClient.get('/v1/emails/logs'),
  getEmailTemplates: () => apiClient.get('/v1/emails/templates'),

  // Documents
  getDocuments: (category?: string) => apiClient.get('/v1/documents', { params: { category } }),

  // Global Search
  search: (query: string) => apiClient.get(`/v1/search?q=${encodeURIComponent(query)}`),

  // Notifications & Audit
  getNotifications: () => apiClient.get('/v1/notifications'),
  markNotificationRead: (id: number) => apiClient.post(`/v1/notifications/${id}/read`),
  markAllNotificationsRead: () => apiClient.post('/v1/notifications/read-all'),
  getActivityLogs: () => apiClient.get('/v1/notifications/activity-logs'),

  // Users & Roles & Permissions
  getUsers: () => apiClient.get('/v1/users'),
  createUser: (data: any) => apiClient.post('/v1/users', data),
  updateUser: (id: number, data: any) => apiClient.put(`/v1/users/${id}`, data),
  deleteUser: (id: number) => apiClient.delete(`/v1/users/${id}`),
  resendUserCredentials: (id: number, data?: any) => apiClient.post(`/v1/users/${id}/resend-credentials`, data || {}),
  getRoles: () => apiClient.get('/v1/users/roles'),
  createRole: (data: any) => apiClient.post('/v1/users/roles', data),
  updateRole: (id: number, data: any) => apiClient.put(`/v1/users/roles/${id}`, data),
  deleteRole: (id: number) => apiClient.delete(`/v1/users/roles/${id}`),
  getPermissions: () => apiClient.get('/v1/users/permissions'),

  // Profile & Password
  updateProfile: (data: any) => apiClient.put('/v1/auth/profile', data),
  changePassword: (data: any) => apiClient.post('/v1/auth/change-password', data),

  // Company Settings
  getCompanySettings: () => apiClient.get('/v1/settings/company'),
  getTaxRates: () => apiClient.get('/v1/settings/taxes'),

  // Zoho Books & CRM Integration
  getZohoStatus: () => apiClient.get('/v1/zoho/status'),
  syncZohoCustomers: (triggerEmail: boolean = false) => apiClient.post(`/v1/zoho/sync/customers?trigger_email=${triggerEmail}`),
};
