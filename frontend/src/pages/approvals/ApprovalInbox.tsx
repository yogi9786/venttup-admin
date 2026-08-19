import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Check,
  X,
  Clock,
  ShieldCheck,
  AlertCircle,
  Search,
  Filter,
  FileText,
  ShoppingCart,
  DollarSign
} from 'lucide-react';
import { api } from '../../api/client';
import { Approval } from '../../types';
import { formatCurrency, formatDateTime, getStatusBadge } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

export const ApprovalInbox: React.FC = () => {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [search, setSearch] = useState('');
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null);
  const [decisionNotes, setDecisionNotes] = useState('');
  const [isDecisionModalOpen, setIsDecisionModalOpen] = useState(false);
  const [decisionType, setDecisionType] = useState<'Approved' | 'Rejected'>('Approved');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toast = useToast();

  const fetchApprovals = async () => {
    setIsLoading(true);
    try {
      const res = await api.getApprovals({
        status_filter: statusFilter !== 'All' ? statusFilter : undefined,
      });
      setApprovals(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load approvals');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, [statusFilter]);

  const handleOpenDecision = (appr: Approval, type: 'Approved' | 'Rejected') => {
    setSelectedApproval(appr);
    setDecisionType(type);
    setDecisionNotes(type === 'Approved' ? 'Commercial terms verified and approved for release.' : 'Discount exceeds allowed authority matrix.');
    setIsDecisionModalOpen(true);
  };

  const handleConfirmDecision = async () => {
    if (!selectedApproval) return;
    setIsSubmitting(true);

    try {
      const res = await api.submitApprovalDecision(selectedApproval.id, decisionType, decisionNotes);
      toast.success(res.data.message || `Record ${decisionType.toLowerCase()} successfully`);
      setIsDecisionModalOpen(false);
      fetchApprovals();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to submit decision');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <CheckSquare className="w-4 h-4 text-amber-600" />
            <span>Governance & Authorizations</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Executive Approval Inbox</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Managerial sign-off workflow for High-Value Quotes, Sales Orders, Invoices, and Credit Notes
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          {['Pending', 'Approved', 'Rejected', 'All'].map((st) => {
            const isActive = statusFilter === st;
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Automated Brevo notification dispatched to client upon approval
        </div>
      </div>

      {/* Approvals List */}
      <div className="grid grid-cols-1 gap-4">
        {isLoading ? (
          <div className="py-24 text-center">
            <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-xs text-slate-400">Loading approval queues...</p>
          </div>
        ) : approvals.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-slate-200/80 text-center">
            <CheckSquare className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <div className="text-sm font-bold text-slate-700">No {statusFilter.toLowerCase()} approvals</div>
            <p className="text-xs text-slate-400 mt-0.5">All managerial workflows are currently up to date.</p>
          </div>
        ) : (
          approvals.map((appr) => {
            const badge = getStatusBadge(appr.status);
            return (
              <div
                key={appr.id}
                className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="space-y-2">
                  <div className="flex items-center space-x-2.5">
                    <span className="font-mono text-xs font-bold text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded-lg border border-brand-100">
                      {appr.record_number}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Module: <strong className="text-slate-800">{appr.module}</strong>
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
                      {appr.status}
                    </span>
                  </div>

                  <div className="text-sm font-bold text-slate-900">
                    {appr.customer_vendor_name || 'Enterprise Account'}
                  </div>

                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-4">
                    <span>Requested by: <strong className="text-slate-700">{appr.requested_by}</strong></span>
                    <span>Date: {formatDateTime(appr.requested_at)}</span>
                    {appr.reason && <span>Reason: <em className="text-slate-600">{appr.reason}</em></span>}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-end sm:items-center gap-4 shrink-0">
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Transaction Value</span>
                    <div className="text-xl font-black text-slate-900">{formatCurrency(appr.amount)}</div>
                  </div>

                  {appr.status === 'Pending' ? (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleOpenDecision(appr, 'Rejected')}
                        className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                      <button
                        onClick={() => handleOpenDecision(appr, 'Approved')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve & Dispatch</span>
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 text-right">
                      <div>Decided by: <strong>{appr.approver_name || 'Admin'}</strong></div>
                      <div>{formatDateTime(appr.approved_at)}</div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Decision Modal */}
      {isDecisionModalOpen && selectedApproval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <h2 className="text-base font-bold text-slate-900">
                {decisionType === 'Approved' ? 'Confirm Approval' : 'Confirm Rejection'}
              </h2>
              <button
                onClick={() => setIsDecisionModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Record:</span>
                  <span className="font-mono font-bold text-slate-900">{selectedApproval.record_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Value:</span>
                  <span className="font-bold text-slate-900">{formatCurrency(selectedApproval.amount)}</span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Manager Decision Notes</label>
                <textarea
                  rows={3}
                  value={decisionNotes}
                  onChange={(e) => setDecisionNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-brand-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-3">
                <button
                  onClick={() => setIsDecisionModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDecision}
                  disabled={isSubmitting}
                  className={`px-5 py-2 rounded-xl text-white font-semibold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                    decisionType === 'Approved' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span>Confirm {decisionType}</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
