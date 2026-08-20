import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Download,
  Mail,
  Printer,
  DollarSign,
  CheckCircle2,
  Clock,
  AlertCircle,
  X
} from 'lucide-react';
import { api } from '../../../api/client';
import { Invoice } from '../../../types';
import { formatCurrency, formatDate, getStatusBadge } from '../../../utils/formatters';
import { InvoiceModal } from './InvoiceModal';
import { InvoicePrintModal } from './InvoicePrintModal';
import { useToast } from '../../../context/ToastContext';

export const InvoiceList: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const navigate = useNavigate();
  const toast = useToast();

  const fetchInvoices = async () => {
    setIsLoading(true);
    try {
      const res = await api.getInvoices({
        search: search || undefined,
        status_filter: statusFilter !== 'All' ? statusFilter : undefined,
      });
      setInvoices(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load invoices');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchInvoices, 200);
    return () => clearTimeout(timer);
  }, [search, statusFilter]);

  const handleSendEmail = async (inv: Invoice) => {
    try {
      toast.info(`Sending invoice ${inv.invoice_number} via Brevo...`);
      const res = await api.sendInvoiceEmail(inv.id);
      toast.success(res.data.message || 'Invoice dispatched to customer email');
      fetchInvoices();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to dispatch email');
    }
  };

  const handleOpenPrint = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setIsPrintModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <FileText className="w-4 h-4 text-brand-600" />
            <span>Sales & Accounts Receivable</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tax Invoices (GST)</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            GST-compliant invoices, automated Brevo customer email notifications, and payment collection
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Invoice</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice number, client name, PO reference..."
            className="w-full pl-10 pr-8 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center space-x-2.5">
          <div className="flex items-center space-x-1.5 text-xs text-slate-500">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold">Status:</span>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
          >
            <option value="All">All Invoices</option>
            <option value="Paid">Paid</option>
            <option value="Sent">Sent / Pending</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Invoice #</th>
                <th className="py-3.5 px-4">Customer Name</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Due Date</th>
                <th className="py-3.5 px-4 text-right">Amount (₹)</th>
                <th className="py-3.5 px-4 text-right">Balance Due</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Email</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <div>Loading invoices...</div>
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-400">
                    <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600 text-sm">No tax invoices found</div>
                    <p className="text-xs text-slate-400 mt-0.5">Click 'New Invoice' to generate a bill.</p>
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => {
                  const badge = getStatusBadge(inv.status);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-brand-600 text-[12.5px]">
                        {inv.invoice_number}
                        {inv.reference_number && (
                          <div className="text-[10.5px] font-normal text-slate-400">{inv.reference_number}</div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{inv.customer?.company_name || 'Client'}</div>
                        <div className="text-[11px] text-slate-400">{inv.place_of_supply}</div>
                      </td>

                      <td className="py-3 px-4 text-slate-600">{formatDate(inv.invoice_date)}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(inv.due_date)}</td>

                      <td className="py-3 px-4 text-right font-black text-slate-900 text-[13px]">
                        {formatCurrency(inv.total_amount)}
                      </td>

                      <td className="py-3 px-4 text-right font-bold text-rose-700 text-[13px]">
                        {formatCurrency(inv.balance_due)}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${badge.dot}`}></span>
                          {inv.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        {inv.email_sent ? (
                          <span className="inline-flex items-center text-[10.5px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            Sent ✓
                          </span>
                        ) : (
                          <button
                            onClick={() => handleSendEmail(inv)}
                            className="p-1 text-slate-400 hover:text-brand-600 transition-colors"
                            title="Send via Brevo"
                          >
                            <Mail className="w-4 h-4" />
                          </button>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          <button
                            onClick={() => handleOpenPrint(inv)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                            title="Print / View Invoice"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          {inv.balance_due > 0 && (
                            <button
                              onClick={() => navigate('/sales/payments-received')}
                              className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10.5px] font-bold transition-colors cursor-pointer"
                              title="Record Customer Payment"
                            >
                              Collect ₹
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <InvoiceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchInvoices}
      />

      <InvoicePrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        invoice={selectedInvoice}
        onSendEmail={handleSendEmail}
      />
    </div>
  );
};
