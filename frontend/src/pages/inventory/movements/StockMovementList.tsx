import React, { useState, useEffect } from 'react';
import { ArrowLeftRight, Search, Filter, Download, CheckCircle2, TrendingUp, TrendingDown } from 'lucide-react';
import { api } from '../../../api/client';
import { StockMovement } from '../../../types';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import { useToast } from '../../../context/ToastContext';

export const StockMovementList: React.FC = () => {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const toast = useToast();

  const fetchMovements = async () => {
    setIsLoading(true);
    try {
      const res = await api.getStockMovements({ search: search || undefined });
      setMovements(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load stock movements');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMovements();
  }, [search]);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <ArrowLeftRight className="w-4 h-4 text-emerald-600" />
            <span>Inventory Audit Trail</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Stock Movements & Ledgers</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Immutable physical stock ledger, inward receipts, production issues, and dispatch deductions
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
            placeholder="Search movement #, product name, reference..."
            className="w-full pl-9.5 pr-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-brand-500"
          />
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Movement #</th>
                <th className="py-3.5 px-4">Product Name</th>
                <th className="py-3.5 px-4">Movement Type</th>
                <th className="py-3.5 px-4 text-right">Quantity Delta</th>
                <th className="py-3.5 px-4 text-right">Valuation (₹)</th>
                <th className="py-3.5 px-4">Reference</th>
                <th className="py-3.5 px-4">Date & Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <div>Loading stock movements...</div>
                  </td>
                </tr>
              ) : movements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <ArrowLeftRight className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600 text-sm">No stock movements recorded</div>
                  </td>
                </tr>
              ) : (
                movements.map((m) => {
                  const isPositive = m.quantity > 0;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-800 text-[12px]">
                        {m.movement_number}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{m.product?.name || 'Product'}</div>
                        <div className="font-mono text-[10.5px] text-slate-400">{m.product?.sku}</div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700">{m.movement_type}</td>
                      <td className="py-3 px-4 text-right font-black text-[13px]">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            isPositive ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isPositive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                          {isPositive ? `+${m.quantity}` : m.quantity}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-700">
                        {formatCurrency(Math.abs(m.quantity) * m.unit_cost)}
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">{m.reference_id || '-'}</td>
                      <td className="py-3 px-4 text-slate-500">{formatDateTime(m.created_at)}</td>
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
