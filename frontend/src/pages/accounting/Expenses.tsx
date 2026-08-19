import React, { useState, useEffect } from 'react';
import { DollarSign, Plus, Search, Filter, Download, CheckCircle2 } from 'lucide-react';
import { api } from '../../api/client';
import { Expense } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

export const Expenses: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const toast = useToast();

  const fetchExpenses = async () => {
    setIsLoading(true);
    try {
      const res = await api.getExpenses();
      setExpenses(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load factory expenses');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <DollarSign className="w-4 h-4 text-brand-600" />
            <span>Plant Operations & Overheads</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Factory Operating Expenses</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Electricity, machine maintenance, tooling calibration, fuel, and factory consumables
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Expense #</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Paid Through</th>
                <th className="py-3.5 px-4">Vendor / Payee</th>
                <th className="py-3.5 px-4 text-right">Tax (GST)</th>
                <th className="py-3.5 px-4 text-right">Total Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <div>Loading expenses...</div>
                  </td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <DollarSign className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600 text-sm">No expenses recorded</div>
                  </td>
                </tr>
              ) : (
                expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-brand-600 text-[12px]">{exp.expense_number}</td>
                    <td className="py-3 px-4 text-slate-600">{formatDate(exp.expense_date)}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{exp.category}</td>
                    <td className="py-3 px-4 text-slate-600">{exp.paid_through}</td>
                    <td className="py-3 px-4 text-slate-700">{exp.vendor_name || '-'}</td>
                    <td className="py-3 px-4 text-right font-medium text-slate-600">{formatCurrency(exp.tax_amount)}</td>
                    <td className="py-3 px-4 text-right font-black text-slate-900 text-[13px]">{formatCurrency(exp.amount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
