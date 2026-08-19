import React, { useState, useEffect } from 'react';
import { Clock, Plus, Search, Filter, Download, User, CheckCircle2 } from 'lucide-react';
import { api } from '../../api/client';
import { Timesheet } from '../../types';
import { formatDate } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

export const TimesheetList: React.FC = () => {
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const toast = useToast();

  const fetchTimesheets = async () => {
    setIsLoading(true);
    try {
      const res = await api.getTimesheets();
      setTimesheets(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load timesheets');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTimesheets();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <Clock className="w-4 h-4 text-brand-600" />
            <span>Workforce & Productivity</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Machinist & Engineering Timesheets</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Billable engineering design hours, CNC operator logs, and client project tracking
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Employee / Machinist</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4">Project Name</th>
                <th className="py-3.5 px-4">Task Description</th>
                <th className="py-3.5 px-4 text-right">Logged Hours</th>
                <th className="py-3.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">Loading timesheets...</td>
                </tr>
              ) : timesheets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">No time logs found</td>
                </tr>
              ) : (
                timesheets.map((ts) => (
                  <tr key={ts.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 text-slate-600">{formatDate(ts.date)}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{ts.employee_name}</td>
                    <td className="py-3 px-4 font-medium text-slate-700">{ts.department}</td>
                    <td className="py-3 px-4 font-semibold text-brand-600">{ts.project_name}</td>
                    <td className="py-3 px-4 text-slate-600">{ts.task_description}</td>
                    <td className="py-3 px-4 text-right font-black text-slate-900 text-[13px]">{ts.hours} hrs</td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {ts.status}
                      </span>
                    </td>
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
