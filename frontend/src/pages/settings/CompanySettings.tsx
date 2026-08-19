import React, { useState, useEffect } from 'react';
import { Settings, Building2, Shield, Mail, Check, CreditCard, Hash } from 'lucide-react';
import { api } from '../../api/client';
import { useToast } from '../../context/ToastContext';

export const CompanySettings: React.FC = () => {
  const [settings, setSettings] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const toast = useToast();

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const res = await api.getCompanySettings();
      setSettings(res.data || {});
    } catch (err) {
      console.error(err);
      toast.error('Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <Settings className="w-4 h-4 text-brand-600" />
            <span>Master Configuration</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Company Profile & System Settings</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Indian GST credentials, auto-sequence numbering, bank settlement nodes, and Brevo mailer
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Company Legal Profile */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-brand-600" /> Legal Entity & Manufacturing Plant
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Legal Company Name</label>
              <input
                type="text"
                readOnly
                value="Venttup Precision Manufacturing Pvt. Ltd."
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Trade Brand</label>
              <input
                type="text"
                readOnly
                value="Venttup ERP"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">GSTIN (Principal Place of Business)</label>
              <input
                type="text"
                readOnly
                value="27AAACV1234F1Z8"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-brand-700"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Corporate CIN</label>
              <input
                type="text"
                readOnly
                value="U29304PN2021PTC199882"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Factory Address</label>
              <input
                type="text"
                readOnly
                value="Plot No. 45/2, Chakan Industrial Area, Phase II, Pune, Maharashtra - 410501"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Integration Status Cards */}
        <div className="space-y-4">
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-brand-600" /> Brevo Email Engine
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Connected
              </span>
            </div>
            <p className="text-slate-500">
              API key loaded from <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">.env</code>. Automatic client invoices & order confirmations are active.
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-emerald-600" /> Indian GST Engine
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Active (State 27)
              </span>
            </div>
            <p className="text-slate-500">
              Intra-state (CGST 9% + SGST 9%) and Inter-state (IGST 18%) automatic tax bifurcations enabled.
            </p>
          </div>

          {/* Sequence Prefixes */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-2xs space-y-2 text-xs">
            <span className="font-bold text-slate-900 flex items-center gap-1.5 block">
              <Hash className="w-4 h-4 text-purple-600" /> Document Sequences
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-600 pt-1">
              <div className="p-2 bg-slate-50 rounded-lg">Quotes: QT-2026-XXXX</div>
              <div className="p-2 bg-slate-50 rounded-lg">Orders: SO-2026-XXXX</div>
              <div className="p-2 bg-slate-50 rounded-lg">Invoices: INV-2026-XXXX</div>
              <div className="p-2 bg-slate-50 rounded-lg">Work Orders: WO-2026-XXXX</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
