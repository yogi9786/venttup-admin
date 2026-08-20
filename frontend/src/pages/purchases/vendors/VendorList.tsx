import React, { useState, useEffect } from 'react';
import { ShoppingBag, Plus, Search, Filter, Download, Building2, Phone, Mail, X } from 'lucide-react';
import { api } from '../../../api/client';
import { Vendor } from '../../../types';
import { formatCurrency, getStatusBadge } from '../../../utils/formatters';
import { VendorModal } from './VendorModal';
import { useToast } from '../../../context/ToastContext';

export const VendorList: React.FC = () => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const toast = useToast();

  const fetchVendors = async () => {
    setIsLoading(true);
    try {
      const res = await api.getVendors({ search: search || undefined });
      setVendors(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load suppliers');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchVendors, 200);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <ShoppingBag className="w-4 h-4 text-purple-600" />
            <span>Purchases & Procurement</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Suppliers & Vendors</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Raw material suppliers, tooling vendors, GSTIN verification, and accounts payable
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white shadow-sm text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Vendor</span>
          </button>
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between gap-3">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendor code, supplier name, GSTIN..."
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
                <th className="py-3.5 px-4">Vendor Code & Company</th>
                <th className="py-3.5 px-4">Contact Person</th>
                <th className="py-3.5 px-4">GSTIN & State</th>
                <th className="py-3.5 px-4">Payment Terms</th>
                <th className="py-3.5 px-4 text-right">Outstanding Payable</th>
                <th className="py-3.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <div>Loading suppliers...</div>
                  </td>
                </tr>
              ) : vendors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400">
                    <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600 text-sm">No suppliers registered</div>
                  </td>
                </tr>
              ) : (
                vendors.map((v) => {
                  const badge = getStatusBadge(v.status);
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 text-[13px]">{v.company_name}</div>
                        <span className="font-mono text-[10.5px] text-slate-400">{v.vendor_code}</span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{v.display_name}</div>
                        <div className="text-[11px] text-slate-400">{v.email}</div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-mono font-semibold text-slate-800">{v.gstin || 'N/A'}</div>
                        <div className="text-[11px] text-slate-400">{v.source_of_supply}</div>
                      </td>

                      <td className="py-3 px-4 text-slate-700 font-medium">{v.payment_terms}</td>

                      <td className="py-3 px-4 text-right font-black text-slate-900 text-[13px]">
                        {formatCurrency(v.outstanding_payable)}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${badge.dot}`}></span>
                          {v.status}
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

      <VendorModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchVendors}
      />
    </div>
  );
};
