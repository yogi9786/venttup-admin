import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Plus,
  Search,
  Filter,
  Download,
  FileText,
  Truck,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ArrowRight,
  X
} from 'lucide-react';
import { api } from '../../../api/client';
import { SalesOrder } from '../../../types';
import { formatCurrency, formatDate, getStatusBadge } from '../../../utils/formatters';
import { SalesOrderModal } from './SalesOrderModal';
import { useToast } from '../../../context/ToastContext';

export const SalesOrderList: React.FC = () => {
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const navigate = useNavigate();
  const toast = useToast();

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const res = await api.getSalesOrders({
        search: search || undefined,
        status_filter: statusFilter !== 'All' ? statusFilter : undefined,
      });
      setOrders(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load sales orders');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchOrders, 200);
    return () => clearTimeout(timer);
  }, [search, statusFilter]);

  const handleCreateInvoice = async (so: SalesOrder) => {
    try {
      const res = await api.createInvoiceFromOrder(so.id);
      toast.success(res.data.message || 'Tax Invoice generated successfully');
      fetchOrders();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to create invoice');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <ShoppingCart className="w-4 h-4 text-brand-600" />
            <span>Sales & Fulfillment</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Sales Orders</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Confirmed customer orders, manufacturing queues, and dispatch tracking
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Sales Order</span>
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
            placeholder="Search order number, customer name, PO reference..."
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
            <option value="All">All Orders</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Approved">Approved</option>
            <option value="In Production">In Production</option>
            <option value="Fulfilled">Fulfilled</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Order #</th>
                <th className="py-3.5 px-4">Customer Name</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4 text-right">Order Amount</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Invoicing</th>
                <th className="py-3.5 px-4 text-center">Fulfillment</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <div>Loading sales orders...</div>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400">
                    <ShoppingCart className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600 text-sm">No sales orders found</div>
                    <p className="text-xs text-slate-400 mt-0.5">Click 'New Sales Order' to record customer demand.</p>
                  </td>
                </tr>
              ) : (
                orders.map((so) => {
                  const badge = getStatusBadge(so.status);
                  return (
                    <tr key={so.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-brand-600 text-[12.5px]">
                        {so.order_number}
                        {so.reference_number && (
                          <div className="text-[10.5px] font-normal text-slate-400">{so.reference_number}</div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{so.customer?.company_name || 'Client'}</div>
                        <div className="text-[11px] text-slate-400">{so.delivery_method}</div>
                      </td>

                      <td className="py-3 px-4 text-slate-600">{formatDate(so.order_date)}</td>

                      <td className="py-3 px-4 text-right font-black text-slate-900 text-[13px]">
                        {formatCurrency(so.total_amount)}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${badge.dot}`}></span>
                          {so.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center font-medium text-slate-700">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[10.5px]">
                          {so.invoicing_status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center font-medium text-slate-700">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[10.5px]">
                          {so.fulfillment_status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        {so.invoicing_status !== 'Fully Invoiced' ? (
                          <button
                            onClick={() => handleCreateInvoice(so)}
                            className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold border border-indigo-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" /> Create Invoice
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">Invoiced</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <SalesOrderModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchOrders}
      />
    </div>
  );
};
