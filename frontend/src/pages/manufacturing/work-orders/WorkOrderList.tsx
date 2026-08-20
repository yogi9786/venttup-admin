import React, { useState, useEffect } from 'react';
import { Factory, Plus, Search, Filter, Play, ShieldCheck, CheckCircle2, Clock, X } from 'lucide-react';
import { api } from '../../../api/client';
import { WorkOrder } from '../../../types';
import { formatDate, getStatusBadge } from '../../../utils/formatters';
import { WorkOrderModal } from './WorkOrderModal';
import { QCInspectionModal } from './QCInspectionModal';
import { useToast } from '../../../context/ToastContext';

export const WorkOrderList: React.FC = () => {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null);
  const [isQCModalOpen, setIsQCModalOpen] = useState(false);

  const toast = useToast();

  const fetchWorkOrders = async () => {
    setIsLoading(true);
    try {
      const res = await api.getWorkOrders({ search: search || undefined });
      setWorkOrders(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load work orders');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkOrders();
  }, [search]);

  const handleStartProduction = async (wo: WorkOrder) => {
    try {
      const res = await api.startWorkOrder(wo.id);
      toast.success(res.data.message || 'Work order started & raw materials consumed from stock');
      fetchWorkOrders();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to start production');
    }
  };

  const handleOpenQC = (wo: WorkOrder) => {
    setSelectedWO(wo);
    setIsQCModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <Factory className="w-4 h-4 text-brand-600" />
            <span>Shop Floor Execution</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Production Work Orders</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            CNC machine schedules, batch tracking, raw material issue, and QC sign-offs
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Work Order</span>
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
            placeholder="Search work order #, batch, product..."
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
                <th className="py-3.5 px-4">WO # & Batch</th>
                <th className="py-3.5 px-4">Output Product</th>
                <th className="py-3.5 px-4">Machine Center</th>
                <th className="py-3.5 px-4 text-right">Target Qty</th>
                <th className="py-3.5 px-4 text-right">Produced Qty</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <div>Loading work orders...</div>
                  </td>
                </tr>
              ) : workOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <Factory className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600 text-sm">No work orders active</div>
                  </td>
                </tr>
              ) : (
                workOrders.map((wo) => {
                  const badge = getStatusBadge(wo.status);
                  return (
                    <tr key={wo.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-brand-600 text-[12.5px]">{wo.work_order_number}</div>
                        <span className="font-mono text-[10.5px] text-slate-400">{wo.batch_number}</span>
                      </td>

                      <td className="py-3 px-4 font-bold text-slate-900">{wo.product?.name || 'Product'}</td>
                      <td className="py-3 px-4 text-slate-600">{wo.machine_center}</td>

                      <td className="py-3 px-4 text-right font-black text-slate-900 text-[13px]">
                        {wo.quantity_to_produce}
                      </td>

                      <td className="py-3 px-4 text-right font-extrabold text-emerald-700 text-[13px]">
                        {wo.quantity_produced}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${badge.dot}`}></span>
                          {wo.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          {wo.status === 'Planned' && (
                            <button
                              onClick={() => handleStartProduction(wo)}
                              className="px-2.5 py-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-[11px] font-bold border border-brand-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" /> Start Job
                            </button>
                          )}

                          {wo.status === 'In Progress' && (
                            <button
                              onClick={() => handleOpenQC(wo)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold border border-emerald-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" /> Record QC
                            </button>
                          )}

                          {wo.status === 'Completed' && (
                            <span className="text-emerald-600 text-[11px] font-bold">Stock Added ✓</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <WorkOrderModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchWorkOrders}
      />

      <QCInspectionModal
        isOpen={isQCModalOpen}
        onClose={() => setIsQCModalOpen(false)}
        workOrder={selectedWO}
        onSuccess={fetchWorkOrders}
      />
    </div>
  );
};
