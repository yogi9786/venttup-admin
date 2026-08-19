import React, { useState, useEffect } from 'react';
import { ShieldCheck, Search, Filter, Download, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../../../api/client';
import { QualityControl } from '../../../types';
import { formatDate, getStatusBadge } from '../../../utils/formatters';
import { useToast } from '../../../context/ToastContext';

export const QualityControlList: React.FC = () => {
  const [qcRecords, setQcRecords] = useState<QualityControl[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const toast = useToast();

  const fetchQC = async () => {
    setIsLoading(true);
    try {
      const res = await api.getWorkOrders(); // backend attaches QC records
      const qcs: QualityControl[] = [];
      res.data?.forEach((wo: any) => {
        if (wo.qc_records) qcs.push(...wo.qc_records);
      });
      setQcRecords(qcs);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load quality control records');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchQC();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Quality Assurance & Testing</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Quality Control (QC) Logs</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            CMM inspections, pressure tests, tolerance certificates, and scrap rejection records
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">QC Certificate #</th>
                <th className="py-3.5 px-4">Inspector Name</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4 text-right">Inspected</th>
                <th className="py-3.5 px-4 text-right">Passed</th>
                <th className="py-3.5 px-4 text-right">Failed</th>
                <th className="py-3.5 px-4">Test Parameters</th>
                <th className="py-3.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <div>Loading quality records...</div>
                  </td>
                </tr>
              ) : qcRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400">
                    <ShieldCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600 text-sm">No QC inspections logged yet</div>
                  </td>
                </tr>
              ) : (
                qcRecords.map((qc) => {
                  const badge = getStatusBadge(qc.status);
                  return (
                    <tr key={qc.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-emerald-700 text-[12.5px]">
                        {qc.qc_number}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">{qc.inspector_name}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(qc.inspection_date)}</td>
                      <td className="py-3 px-4 text-right font-black text-slate-900">{qc.total_inspected}</td>
                      <td className="py-3 px-4 text-right font-extrabold text-emerald-700">{qc.quantity_passed}</td>
                      <td className="py-3 px-4 text-right font-bold text-rose-700">{qc.quantity_failed}</td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{qc.test_parameters}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${badge.dot}`}></span>
                          {qc.status}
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
