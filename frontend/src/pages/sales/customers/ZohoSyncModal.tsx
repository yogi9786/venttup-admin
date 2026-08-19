import React, { useState, useEffect } from 'react';
import {
  X,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Mail,
  Building2,
  ExternalLink,
  ShieldCheck,
  Zap,
  ArrowRight
} from 'lucide-react';
import { api } from '../../../api/client';
import { useToast } from '../../../context/ToastContext';

interface ZohoSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const ZohoSyncModal: React.FC<ZohoSyncModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [statusData, setStatusData] = useState<any>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [triggerEmail, setTriggerEmail] = useState(false);
  const [syncResult, setSyncResult] = useState<any>(null);

  const toast = useToast();

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
      setSyncResult(null);
    }
  }, [isOpen]);

  const fetchStatus = async () => {
    setIsLoadingStatus(true);
    try {
      const res = await api.getZohoStatus();
      setStatusData(res.data);
    } catch (err) {
      console.error('Failed to fetch Zoho status', err);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncResult(null);

    try {
      toast.info('Connecting to Zoho Books API & fetching contacts...');
      const res = await api.syncZohoCustomers(triggerEmail);
      setSyncResult(res.data);
      toast.success(`Successfully synced ${res.data.total_synced} customers from Zoho Books!`);
      onSuccess();
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Failed to sync from Zoho Books. Please verify credentials in backend/.env';
      toast.error(msg);
    } finally {
      setIsSyncing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/90 w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                Zoho Books & CRM Live Sync
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/20 border border-amber-400/30 text-amber-300">
                  REST API v3
                </span>
              </h2>
              <p className="text-xs text-slate-400 font-medium">
                1-Click synchronization for customers, leads, GSTIN, and credit terms
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {isLoadingStatus ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              Checking Zoho API configuration...
            </div>
          ) : (
            <>
              {/* Connection Status Banner */}
              <div className={`p-4 rounded-2xl border ${
                statusData?.is_configured
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50/80 border-amber-200 text-amber-900'
              }`}>
                <div className="flex items-start space-x-3">
                  {statusData?.is_configured ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-sm">
                      {statusData?.is_configured ? 'Zoho Books API Ready for Live Sync' : 'Zoho Credentials Not Configured'}
                    </div>
                    <div className="text-slate-600 font-medium leading-relaxed">
                      {statusData?.is_configured ? (
                        <>Connected to Zoho Organization ID: <strong className="text-slate-900">{statusData?.organization_id}</strong> ({statusData?.domain})</>
                      ) : (
                        <>To sync live data directly from Zoho Books, add your <code>ZOHO_CLIENT_ID</code>, <code>ZOHO_CLIENT_SECRET</code>, <code>ZOHO_REFRESH_TOKEN</code>, and <code>ZOHO_ORGANIZATION_ID</code> in <code>backend/.env</code>.</>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* What Gets Synced */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Data Synced Automatically
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-700 font-medium">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
                    <span>Company & Display Names</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
                    <span>GSTIN, PAN & GST Treatment</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
                    <span>Billing & Shipping Addresses</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
                    <span>Credit Limits & Payment Terms</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
                    <span>Multiple Contact Persons</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
                    <span>Outstanding Receivables & Credits</span>
                  </div>
                </div>
              </div>

              {/* Email Trigger Option */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2">
                <label className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={triggerEmail}
                    onChange={(e) => setTriggerEmail(e.target.checked)}
                    className="mt-1 h-4 w-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-brand-600" />
                      Send Automated Welcome Email to Synced Customers
                    </span>
                    <span className="text-[11px] text-slate-500 font-normal block mt-0.5">
                      Automatically sends a branded GST-compliant onboarding email with their account details and portal access.
                    </span>
                  </div>
                </label>
              </div>

              {/* Sync Result Summary */}
              {syncResult && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 animate-fade-in space-y-2">
                  <div className="flex items-center gap-2 font-bold text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Sync Completed Successfully</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="p-2 bg-white/80 rounded-xl border border-emerald-200/60">
                      <div className="text-base font-extrabold text-emerald-700">{syncResult.created_count}</div>
                      <div className="text-[10px] text-slate-500 font-semibold">New Created</div>
                    </div>
                    <div className="p-2 bg-white/80 rounded-xl border border-emerald-200/60">
                      <div className="text-base font-extrabold text-blue-700">{syncResult.updated_count}</div>
                      <div className="text-[10px] text-slate-500 font-semibold">Updated</div>
                    </div>
                    <div className="p-2 bg-white/80 rounded-xl border border-emerald-200/60">
                      <div className="text-base font-extrabold text-purple-700">{syncResult.emails_dispatched}</div>
                      <div className="text-[10px] text-slate-500 font-semibold">Emails Sent</div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
          >
            Close
          </button>

          <button
            type="button"
            onClick={handleSync}
            disabled={isSyncing}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-bold shadow-md shadow-amber-900/20 inline-flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isSyncing ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Syncing from Zoho Books...</span>
              </>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5" />
                <span>Sync Now from Zoho</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
