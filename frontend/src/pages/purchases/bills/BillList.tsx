import React, { useState, useEffect } from 'react';
import { FileText, Plus, Search, Filter, Download, DollarSign, CheckCircle2, X } from 'lucide-react';
import { api } from '../../../api/client';
import { Bill } from '../../../types';
import { formatCurrency, formatDate, getStatusBadge } from '../../../utils/formatters';
import { useToast } from '../../../context/ToastContext';

export const BillList: React.FC = () => {
  const [bills, setBills] = useState<Bill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const toast = useToast();

  const fetchBills = async () => {
    setIsLoading(true);
    try {
      const res = await api.getBills({ search: search || undefined });
      setBills(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load vendor bills');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBills();
  }, [search]);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <FileText className="w-4 h-4 text-purple-600" />
            <span>Purchases & Accounts Payable</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Vendor Bills (Inward GST)</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Vendor invoices received, input tax credit (ITC) reconciliation, and accounts payable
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
            placeholder="Search bill number, vendor name, invoice reference..."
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
                <th className="py-3.5 px-4">Bill #</th>
                <th className="py-3.5 px-4">Vendor Name</th>
                <th className="py-3.5 px-4">Bill Date</th>
                <th className="py-3.5 px-4">Due Date</th>
                <th className="py-3.5 px-4 text-right">Bill Total (INR)</th>
                <th className="py-3.5 px-4 text-right">Balance Due</th>
                <th className="py-3.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <div>Loading bills...</div>
                  </td>
                </tr>
              ) : bills.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600 text-sm">No vendor bills recorded</div>
                  </td>
                </tr>
              ) : (
                bills.map((b) => {
                  const badge = getStatusBadge(b.status);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-purple-700 text-[12.5px]">
                        {b.bill_number}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">{b.vendor?.company_name || 'Vendor'}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(b.bill_date)}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(b.due_date)}</td>
                      <td className="py-3 px-4 text-right font-black text-slate-900 text-[13px]">
                        {formatCurrency(b.total_amount)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-rose-700 text-[13px]">
                        {formatCurrency(b.balance_due)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${badge.dot}`}></span>
                          {b.status}
                        </span>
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
