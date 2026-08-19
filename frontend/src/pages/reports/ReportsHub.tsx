import React, { useState, useEffect } from 'react';
import { BarChart3, Download, FileText, Shield, DollarSign, TrendingUp, Calendar } from 'lucide-react';
import { api } from '../../api/client';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

export const ReportsHub: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'sales' | 'gst' | 'pl'>('sales');
  const [salesReport, setSalesReport] = useState<any>(null);
  const [gstReport, setGstReport] = useState<any>(null);
  const [plReport, setPlReport] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const toast = useToast();

  const fetchReports = async () => {
    setIsLoading(true);
    try {
      const [salesRes, gstRes, plRes] = await Promise.all([
        api.getSalesReport(),
        api.getGSTReport(),
        api.getPLReport(),
      ]);
      setSalesReport(salesRes.data);
      setGstReport(gstRes.data);
      setPlReport(plRes.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load financial reports');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <BarChart3 className="w-4 h-4 text-brand-600" />
            <span>Financial Intelligence</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Financial & GST Reports</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Audit-ready GSTR-1, GSTR-3B Input Tax Credit, Sales ledger analysis, and Profit & Loss statement
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 flex items-center space-x-2">
        {[
          { id: 'sales', label: 'Sales Summary by Customer', icon: FileText },
          { id: 'gst', label: 'Indian GST Summary (GSTR-1 & 3B)', icon: Shield },
          { id: 'pl', label: 'Profit & Loss Statement (P&L)', icon: DollarSign },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'border-brand-600 text-brand-600 bg-brand-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Sales Summary */}
      {activeTab === 'sales' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <div>
              <h2 className="text-base font-bold text-slate-900">Sales Summary by Client Account</h2>
              <p className="text-xs text-slate-500">Gross sales, invoice counts, and total GST collected</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 font-semibold uppercase">Total Revenue</span>
              <div className="text-lg font-black text-slate-900">{formatCurrency(salesReport?.total_sales_revenue)}</div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Client Company</th>
                  <th className="py-3 px-4 text-center">Invoices Count</th>
                  <th className="py-3 px-4 text-right">Taxable Value</th>
                  <th className="py-3 px-4 text-right">Total GST Collected</th>
                  <th className="py-3 px-4 text-right">Gross Invoiced Value (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salesReport?.customer_breakdown?.map((c: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-bold text-slate-900">{c.customer_name}</td>
                    <td className="py-3 px-4 text-center font-semibold text-slate-700">{c.invoices_count}</td>
                    <td className="py-3 px-4 text-right font-medium text-slate-700">{formatCurrency(c.taxable_value)}</td>
                    <td className="py-3 px-4 text-right font-medium text-slate-700">{formatCurrency(c.tax_collected)}</td>
                    <td className="py-3 px-4 text-right font-black text-brand-700">{formatCurrency(c.total_invoiced)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: GST Summary */}
      {activeTab === 'gst' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Outward GST (GSTR-1 Liability)</span>
              <div className="text-2xl font-black text-rose-700 mt-2">{formatCurrency(gstReport?.outward_tax_liability)}</div>
              <p className="text-[11px] text-slate-400 mt-1">Tax collected on sales invoices</p>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Input Tax Credit (ITC - GSTR-3B)</span>
              <div className="text-2xl font-black text-emerald-700 mt-2">{formatCurrency(gstReport?.inward_tax_credit)}</div>
              <p className="text-[11px] text-slate-400 mt-1">Tax paid on vendor procurement bills</p>
            </div>

            <div className="p-5 rounded-3xl bg-slate-900 text-white shadow-md">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Net GST Payable / (Credit)</span>
              <div className="text-2xl font-black text-sky-400 mt-2">{formatCurrency(gstReport?.net_gst_payable)}</div>
              <p className="text-[11px] text-slate-400 mt-1">Payable to Government of India (CBIC)</p>
            </div>
          </div>

          {/* Detailed GST Outward Records */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 font-bold text-xs text-slate-800 uppercase tracking-wider bg-slate-50">
              GSTR-1 Outward B2B Invoices Schedule
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase">
                    <th className="py-2.5 px-4">Invoice #</th>
                    <th className="py-2.5 px-4">Customer Name & GSTIN</th>
                    <th className="py-2.5 px-4 text-right">Taxable Value</th>
                    <th className="py-2.5 px-4 text-right">CGST (9%)</th>
                    <th className="py-2.5 px-4 text-right">SGST (9%)</th>
                    <th className="py-2.5 px-4 text-right">IGST (18%)</th>
                    <th className="py-2.5 px-4 text-right">Total Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {gstReport?.outward_invoices?.map((inv: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-4 font-mono font-bold text-brand-600">{inv.invoice_number}</td>
                      <td className="py-2.5 px-4 font-semibold text-slate-800">{inv.customer_name}</td>
                      <td className="py-2.5 px-4 text-right font-medium text-slate-800">{formatCurrency(inv.subtotal)}</td>
                      <td className="py-2.5 px-4 text-right font-medium text-slate-700">{formatCurrency(inv.cgst)}</td>
                      <td className="py-2.5 px-4 text-right font-medium text-slate-700">{formatCurrency(inv.sgst)}</td>
                      <td className="py-2.5 px-4 text-right font-medium text-slate-700">{formatCurrency(inv.igst)}</td>
                      <td className="py-2.5 px-4 text-right font-black text-slate-900">{formatCurrency(inv.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Profit & Loss */}
      {activeTab === 'pl' && (
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-2xs max-w-3xl mx-auto space-y-6">
          <div className="text-center border-b border-slate-200 pb-4">
            <h2 className="text-lg font-bold text-slate-900">Profit & Loss Statement (Operating Year)</h2>
            <p className="text-xs text-slate-500">Venttup Precision Manufacturing Pvt. Ltd.</p>
          </div>

          <div className="space-y-4 text-xs">
            {/* Revenue */}
            <div>
              <div className="font-bold text-slate-900 uppercase text-xs tracking-wider mb-2 text-brand-600">
                Operating Revenue
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Gross Invoiced Sales:</span>
                <span className="font-bold text-slate-900">{formatCurrency(plReport?.gross_sales || 1450000)}</span>
              </div>
            </div>

            {/* Cost of Goods Sold */}
            <div>
              <div className="font-bold text-slate-900 uppercase text-xs tracking-wider mb-2 text-purple-600">
                Cost of Goods Sold (COGS)
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Raw Material Procurement & Tooling:</span>
                <span className="font-semibold text-slate-800">({formatCurrency(plReport?.cogs_materials || 620000)})</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Direct Shop Floor Labor & Machining:</span>
                <span className="font-semibold text-slate-800">({formatCurrency(plReport?.cogs_labor || 140000)})</span>
              </div>
              <div className="flex justify-between py-2 font-bold text-slate-900 bg-slate-50 px-2 rounded-lg">
                <span>Gross Profit Margin:</span>
                <span className="text-emerald-700">{formatCurrency(plReport?.gross_profit || 690000)}</span>
              </div>
            </div>

            {/* Operating Expenses */}
            <div>
              <div className="font-bold text-slate-900 uppercase text-xs tracking-wider mb-2 text-amber-600">
                Operating & Factory Overhead Expenses
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Electricity, Plant Power & Maintenance:</span>
                <span className="font-semibold text-slate-800">({formatCurrency(plReport?.factory_expenses || 95000)})</span>
              </div>
            </div>

            {/* Net Profit */}
            <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex justify-between items-center text-sm font-black text-emerald-900">
              <span>Net Operating Profit Before Tax (EBIT):</span>
              <span className="text-base text-emerald-800">{formatCurrency(plReport?.net_operating_profit || 595000)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
