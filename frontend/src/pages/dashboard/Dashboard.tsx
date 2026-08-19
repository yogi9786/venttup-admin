import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  Users,
  DollarSign,
  CreditCard,
  ShoppingCart,
  ShoppingBag,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Plus,
  FileText,
  ShieldAlert,
  Factory,
  Boxes,
  Eye,
  Zap
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import { api } from '../../api/client';
import { DashboardOverview } from '../../types';
import { formatCurrency, formatNumber } from '../../utils/formatters';

export const Dashboard: React.FC = () => {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('this_month');
  const navigate = useNavigate();

  const fetchDashboard = async (range: string) => {
    setIsLoading(true);
    try {
      const res = await api.getDashboard(range);
      setData(res.data);
    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard(dateFilter);
  }, [dateFilter]);

  const dateFilterPills = [
    { label: 'Today', value: 'today' },
    { label: 'Last 7 Days', value: 'last_7_days' },
    { label: 'This Month', value: 'this_month' },
    { label: 'Last Month', value: 'last_month' },
    { label: 'This Quarter', value: 'this_quarter' },
    { label: 'This Year', value: 'this_year' },
  ];

  if (isLoading && !data) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Loading Live ERP Telemetry...</p>
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};

  return (
    <div className="space-y-7 max-w-[1600px] mx-auto animate-fade-in pb-12">
      {/* Top Header & Date Filter Pills (Inspired by Reference Image 1) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Executive Overview</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Real-time manufacturing analytics, GST billing, and sales operations
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center space-x-1.5 bg-white p-1 rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto">
          {dateFilterPills.map((pill) => {
            const isActive = dateFilter === pill.value;
            return (
              <button
                key={pill.value}
                onClick={() => setDateFilter(pill.value)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Cards Row (Reference Image 1 style: Clean cards, rounded corners, soft shadows, trend badges) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Total Customers */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Customers</span>
            <span className="p-1.5 rounded-xl bg-blue-50 text-blue-600">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-bold text-slate-900 mt-2">{kpis.total_customers?.value || '0'}</div>
          <div className="flex items-center space-x-1 text-[11px] text-emerald-600 font-semibold mt-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>+{kpis.total_customers?.change_pct || 12}% YoY</span>
          </div>
          <p className="text-[10.5px] text-slate-400 mt-0.5">{kpis.total_customers?.subtitle}</p>
        </div>

        {/* Total Sales */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Sales</span>
            <span className="p-1.5 rounded-xl bg-emerald-50 text-emerald-600">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-bold text-emerald-700 mt-2">{kpis.total_sales?.value || '₹0.00'}</div>
          <div className="flex items-center space-x-1 text-[11px] text-emerald-600 font-semibold mt-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>+{kpis.total_sales?.change_pct || 18.2}%</span>
          </div>
          <p className="text-[10.5px] text-slate-400 mt-0.5">{kpis.total_sales?.subtitle}</p>
        </div>

        {/* Outstanding Receivables */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Receivables</span>
            <span className="p-1.5 rounded-xl bg-amber-50 text-amber-600">
              <CreditCard className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-bold text-amber-700 mt-2">{kpis.outstanding_receivables?.value || '₹0.00'}</div>
          <div className="flex items-center space-x-1 text-[11px] text-amber-600 font-semibold mt-1">
            <Clock className="w-3.5 h-3.5" />
            <span>Pending Clearance</span>
          </div>
          <p className="text-[10.5px] text-slate-400 mt-0.5">{kpis.outstanding_receivables?.subtitle}</p>
        </div>

        {/* Payments Received */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Collected</span>
            <span className="p-1.5 rounded-xl bg-indigo-50 text-indigo-600">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-bold text-indigo-700 mt-2">{kpis.payments_received?.value || '₹0.00'}</div>
          <div className="flex items-center space-x-1 text-[11px] text-emerald-600 font-semibold mt-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>+{kpis.payments_received?.change_pct || 15.4}%</span>
          </div>
          <p className="text-[10.5px] text-slate-400 mt-0.5">Bank Reconciled</p>
        </div>

        {/* Total Orders */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Sales Orders</span>
            <span className="p-1.5 rounded-xl bg-sky-50 text-sky-600">
              <ShoppingCart className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-bold text-slate-900 mt-2">{kpis.total_orders?.value || '0'}</div>
          <div className="flex items-center space-x-1 text-[11px] text-sky-600 font-semibold mt-1">
            <Factory className="w-3.5 h-3.5" />
            <span>In Production Flow</span>
          </div>
          <p className="text-[10.5px] text-slate-400 mt-0.5">{kpis.total_orders?.subtitle}</p>
        </div>

        {/* Purchases */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Procurement</span>
            <span className="p-1.5 rounded-xl bg-purple-50 text-purple-600">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-bold text-slate-900 mt-2">{kpis.purchases_month?.value || '₹0.00'}</div>
          <div className="flex items-center space-x-1 text-[11px] text-purple-600 font-semibold mt-1">
            <Boxes className="w-3.5 h-3.5" />
            <span>Raw Stock & Tooling</span>
          </div>
          <p className="text-[10.5px] text-slate-400 mt-0.5">Vendor Bills Recorded</p>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Monthly Sales & Target Performance Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Revenue & Sales Trajectory</h2>
              <p className="text-xs text-slate-500">Monthly billing vs production target (INR)</p>
            </div>
            <div className="flex items-center space-x-3 text-xs font-semibold">
              <div className="flex items-center space-x-1.5">
                <span className="w-3 h-3 rounded-full bg-brand-600"></span>
                <span className="text-slate-600">Actual Revenue</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="w-3 h-3 rounded-full bg-slate-300"></span>
                <span className="text-slate-500">Sales Target</span>
              </div>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.sales_trend || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: '#E2E8F0' }} tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `₹${(val / 100000).toFixed(0)}L`}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <Tooltip
                  formatter={(val: any) => [formatCurrency(val), 'Amount']}
                  contentStyle={{ backgroundColor: '#0F172A', color: '#fff', borderRadius: '12px', border: 'none' }}
                  itemStyle={{ color: '#38BDF8' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#0284C7" strokeWidth={2.5} fillOpacity={1} fill="url(#salesGrad)" />
                <Area type="monotone" dataKey="target" stroke="#CBD5E1" strokeWidth={2} strokeDasharray="4 4" fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right 1 Col: Invoice Status Breakdown & Approvals */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900">Invoice Aging & Status</h2>
              <button
                onClick={() => navigate('/sales/invoices')}
                className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="p-3 rounded-2xl bg-emerald-50/60 border border-emerald-100 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span className="text-xs font-bold text-emerald-900">Fully Paid</span>
                </div>
                <span className="text-xs font-extrabold text-emerald-700">
                  {data?.invoice_status_distribution?.Paid || 0} Invoices
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-sky-50/60 border border-sky-100 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                  <span className="text-xs font-bold text-sky-900">Sent / Pending</span>
                </div>
                <span className="text-xs font-extrabold text-sky-700">
                  {data?.invoice_status_distribution?.Sent || 0} Invoices
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-rose-50/60 border border-rose-100 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
                  <span className="text-xs font-bold text-rose-900">Overdue (Action Required)</span>
                </div>
                <span className="text-xs font-extrabold text-rose-700">
                  {data?.invoice_status_distribution?.Overdue || 0} Invoices
                </span>
              </div>
            </div>
          </div>

          {/* Pending Approval Callout */}
          <div className="p-4 rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-800 text-white shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-slate-100">Pending Approvals</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-xs font-extrabold">
                {data?.pending_approvals_count || 0}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
              Sales orders & quotations require authorized manager sign-off before Brevo notifications are triggered.
            </p>
            <button
              onClick={() => navigate('/approvals')}
              className="mt-3 w-full py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs transition-colors flex items-center justify-center space-x-1 cursor-pointer"
            >
              <span>Review Pending Approvals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: Top B2B Clients & Top Sold Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performing Clients (Reference Image 1 Inspiration: Best Performing Clients/Employees) */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Key Enterprise Accounts</h2>
              <p className="text-xs text-slate-500">Highest volume manufacturing customers</p>
            </div>
            <button
              onClick={() => navigate('/sales/customers')}
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              All accounts <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {data?.top_customers?.map((cust) => (
              <div
                key={cust.id}
                onClick={() => navigate(`/sales/customers/${cust.id}`)}
                className="py-3 flex items-center justify-between hover:bg-slate-50 rounded-xl px-2 cursor-pointer transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs border border-slate-200">
                    {cust.company.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{cust.company}</div>
                    <div className="text-[11px] text-slate-400">{cust.orders_count} Sales Orders Fulfilled</div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-extrabold text-slate-900">{formatCurrency(cust.total_spent)}</div>
                  {cust.outstanding > 0 ? (
                    <div className="text-[11px] font-semibold text-amber-600">
                      Due: {formatCurrency(cust.outstanding)}
                    </div>
                  ) : (
                    <div className="text-[11px] font-semibold text-emerald-600">All Cleared</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Industrial Products */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Production & Inventory Top Items</h2>
              <p className="text-xs text-slate-500">Live stock levels & revenue contribution</p>
            </div>
            <button
              onClick={() => navigate('/inventory/products')}
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              Catalogue <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {data?.top_products?.map((prod) => (
              <div
                key={prod.id}
                onClick={() => navigate('/inventory/products')}
                className="py-3 flex items-center justify-between hover:bg-slate-50 rounded-xl px-2 cursor-pointer transition-colors"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs border border-emerald-100 shrink-0">
                    <Boxes className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{prod.name}</div>
                    <div className="text-[11px] text-slate-400">SKU: {prod.sku} • {prod.category}</div>
                  </div>
                </div>

                <div className="text-right shrink-0 ml-4">
                  <div className="text-xs font-extrabold text-slate-900">{formatCurrency(prod.revenue)}</div>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      prod.stock_status === 'In Stock'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {prod.current_stock} in stock
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Launchpad Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-bold text-slate-700 flex items-center gap-2">
          <Zap className="w-4 h-4 text-brand-600" />
          <span>Quick Actions:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/sales/quotes')}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-slate-500" /> New Quote
          </button>
          <button
            onClick={() => navigate('/sales/orders')}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-slate-500" /> New Sales Order
          </button>
          <button
            onClick={() => navigate('/sales/invoices')}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-slate-500" /> New Invoice
          </button>
          <button
            onClick={() => navigate('/sales/payments-received')}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <DollarSign className="w-3.5 h-3.5 text-emerald-600" /> Record Payment
          </button>
          <button
            onClick={() => navigate('/manufacturing/work-orders')}
            className="px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Factory className="w-3.5 h-3.5 text-brand-600" /> New Work Order
          </button>
        </div>
      </div>
    </div>
  );
};
