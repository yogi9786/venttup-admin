import React, { useState, useEffect } from 'react';
import { FileCheck2, Plus, Search, Filter, Download, ExternalLink, CheckCircle2 } from 'lucide-react';
import { api } from '../../../api/client';
import { EwayBill } from '../../../types';
import { formatDate, getStatusBadge } from '../../../utils/formatters';
import { useToast } from '../../../context/ToastContext';

export const EwayBillList: React.FC = () => {
  const [bills, setBills] = useState<EwayBill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const toast = useToast();

  const fetchBills = async () => {
    setIsLoading(true);
    try {
      const res = await api.getEwayBills({ search: search || undefined });
      setBills(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load e-Way bills');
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
            <FileCheck2 className="w-4 h-4 text-brand-600" />
            <span>Compliance & Logistics</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">e-Way Bills (GST Portal)</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Electronic waybills required under GST for inter-state and intra-state movement of goods &gt; ₹50,000
          </p>
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between gap-3">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search 12-digit e-way bill number, vehicle number..."
            className="w-full pl-9.5 pr-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-brand-500"
          />
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">e-Way Bill Number</th>
                <th className="py-3.5 px-4">Generated Date</th>
                <th className="py-3.5 px-4">Valid Until</th>
                <th className="py-3.5 px-4">From GSTIN</th>
                <th className="py-3.5 px-4">To GSTIN</th>
                <th className="py-3.5 px-4">Vehicle Number</th>
                <th className="py-3.5 px-4">Distance (KM)</th>
                <th className="py-3.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <div>Loading e-Way bills...</div>
                  </td>
                </tr>
              ) : bills.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400">
                    <FileCheck2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600 text-sm">No e-Way bills on record</div>
                  </td>
                </tr>
              ) : (
                bills.map((ewb) => {
                  const badge = getStatusBadge(ewb.status);
                  return (
                    <tr key={ewb.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-brand-600 text-[12.5px]">
                        {ewb.eway_bill_number}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(ewb.generated_date)}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(ewb.valid_until)}</td>
                      <td className="py-3 px-4 font-mono text-slate-700">{ewb.from_gstin}</td>
                      <td className="py-3 px-4 font-mono text-slate-700">{ewb.to_gstin}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{ewb.vehicle_number}</td>
                      <td className="py-3 px-4 font-semibold text-slate-700">{ewb.approx_distance_km} km</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${badge.dot}`}></span>
                          {ewb.status}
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
