import React, { useState, useEffect } from 'react';
import { ShoppingBag, Plus, Search, Filter, Download, FileText, CheckCircle2, ArrowRight, X } from 'lucide-react';
import { api } from '../../../api/client';
import { PurchaseOrder } from '../../../types';
import { formatCurrency, formatDate, getStatusBadge } from '../../../utils/formatters';
import { useToast } from '../../../context/ToastContext';

export const PurchaseOrderList: React.FC = () => {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const toast = useToast();

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const res = await api.getPurchaseOrders({ search: search || undefined });
      setOrders(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load purchase orders');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [search]);

  const handleConvertToBill = async (po: PurchaseOrder) => {
    try {
      const res = await api.convertPoToBill(po.id);
      toast.success(res.data.message || 'Converted PO to Vendor Bill');
      fetchOrders();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to convert PO');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <ShoppingBag className="w-4 h-4 text-purple-600" />
            <span>Procurement & Inward Stock</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Purchase Orders (PO)</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Procurement orders sent to raw material suppliers and conversion to vendor bills
          </p>
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between gap-3">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PO number, supplier, reference..."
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
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">PO #</th>
                <th className="py-3.5 px-4">Vendor / Supplier</th>
                <th className="py-3.5 px-4">Order Date</th>
                <th className="py-3.5 px-4">Delivery Date</th>
                <th className="py-3.5 px-4 text-right">PO Total</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <div>Loading purchase orders...</div>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600 text-sm">No purchase orders found</div>
                  </td>
                </tr>
              ) : (
                orders.map((po) => {
                  const badge = getStatusBadge(po.status);
                  return (
                    <tr key={po.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-purple-700 text-[12.5px]">
                        {po.po_number}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">{po.vendor?.company_name || 'Vendor'}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(po.order_date)}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(po.delivery_date)}</td>
                      <td className="py-3 px-4 text-right font-black text-slate-900 text-[13px]">
                        {formatCurrency(po.total_amount)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${badge.dot}`}></span>
                          {po.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {po.status !== 'Billed' ? (
                          <button
                            onClick={() => handleConvertToBill(po)}
                            className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-[11px] font-bold border border-purple-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" /> Convert to Bill
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">Billed</span>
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
    </div>
  );
};
