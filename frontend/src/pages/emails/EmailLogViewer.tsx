import React, { useState, useEffect } from 'react';
import { Mail, Search, Filter, Download, CheckCircle2, AlertCircle, Clock, Send } from 'lucide-react';
import { api } from '../../api/client';
import { EmailLog } from '../../types';
import { formatDateTime, getStatusBadge } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

export const EmailLogViewer: React.FC = () => {
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [activeView, setActiveView] = useState<'logs' | 'templates'>('logs');
  const [isLoading, setIsLoading] = useState(true);
  const toast = useToast();

  const fetchEmailData = async () => {
    setIsLoading(true);
    try {
      const [logsRes, tmplRes] = await Promise.all([
        api.getEmailLogs(),
        api.getEmailTemplates(),
      ]);
      setLogs(logsRes.data || []);
      setTemplates(tmplRes.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load email logs');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEmailData();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <Mail className="w-4 h-4 text-brand-600" />
            <span>Brevo Email Automation</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Transactional Email Logs & Templates</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Audit history for Brevo transactional email dispatches, delivery receipts, and HTML templates
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-white p-1 rounded-2xl border border-slate-200 shadow-2xs">
          <button
            onClick={() => setActiveView('logs')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeView === 'logs' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dispatch Logs ({logs.length})
          </button>
          <button
            onClick={() => setActiveView('templates')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeView === 'templates' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Email Templates ({templates.length})
          </button>
        </div>
      </div>

      {activeView === 'logs' ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Recipient Email & Name</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4">Template</th>
                  <th className="py-3.5 px-4">Record Ref</th>
                  <th className="py-3.5 px-4">Sent At</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-slate-400">Loading email logs...</td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-slate-400">No emails dispatched yet</td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{log.recipient_email}</div>
                        <div className="text-[11px] text-slate-400">{log.recipient_name || 'Client'}</div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800">{log.subject}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[10.5px]">
                          {log.template_code || 'General'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-brand-600">{log.record_number || '-'}</td>
                      <td className="py-3 px-4 text-slate-500">{formatDateTime(log.sent_at)}</td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {templates.map((tmpl) => (
            <div key={tmpl.id} className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded">
                  {tmpl.template_code}
                </span>
                <span className="text-emerald-700 text-xs font-bold">Active</span>
              </div>
              <h3 className="font-bold text-slate-900 text-sm">{tmpl.name}</h3>
              <p className="text-xs text-slate-500">{tmpl.subject}</p>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 font-mono line-clamp-3">
                {tmpl.body_html}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
