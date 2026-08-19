import React, { useState } from 'react';
import { X, ShieldCheck, Check } from 'lucide-react';
import { api } from '../../../api/client';
import { WorkOrder } from '../../../types';
import { useToast } from '../../../context/ToastContext';

interface QCInspectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  workOrder: WorkOrder | null;
  onSuccess: () => void;
}

export const QCInspectionModal: React.FC<QCInspectionModalProps> = ({
  isOpen,
  onClose,
  workOrder,
  onSuccess,
}) => {
  const toast = useToast();
  const [inspectorName, setInspectorName] = useState('Rahul Patil (QC Head)');
  const [totalInspected, setTotalInspected] = useState(workOrder ? workOrder.quantity_to_produce : 10);
  const [quantityPassed, setQuantityPassed] = useState(workOrder ? workOrder.quantity_to_produce : 10);
  const [quantityFailed, setQuantityFailed] = useState(0);
  const [status, setStatus] = useState<'Passed' | 'Rejected' | 'Conditional Pass'>('Passed');
  const [defectsFound, setDefectsFound] = useState('Nil. Dimensional tolerances & surface roughness meet aerospace ISO specs.');
  const [testParameters, setTestParameters] = useState('CMM Inspection, Hardness Test, Hydrostatic Pressure 25 bar');
  const [remarks, setRemarks] = useState('Batch cleared for finished goods dispatch.');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen || !workOrder) return null;

  const handlePassedChange = (val: number) => {
    setQuantityPassed(val);
    const failed = Math.max(0, totalInspected - val);
    setQuantityFailed(failed);
    if (failed > 0) setStatus('Conditional Pass');
    else setStatus('Passed');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await api.recordQCInspection(workOrder.id, {
        work_order_id: workOrder.id,
        inspector_name: inspectorName,
        total_inspected: Number(totalInspected),
        quantity_passed: Number(quantityPassed),
        quantity_failed: Number(quantityFailed),
        status,
        defects_found: defectsFound,
        test_parameters: testParameters,
        remarks,
      });

      toast.success(`QC Inspection recorded: ${quantityPassed} units passed & added to Finished Goods inventory!`);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to record QC inspection');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-xl w-full overflow-hidden animate-fade-in">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Record Quality Control Inspection</h2>
              <p className="text-xs text-slate-500">Inspect batch {workOrder.batch_number} for {workOrder.product?.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Inspector Name</label>
              <input
                type="text"
                required
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">QC Decision Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
              >
                <option value="Passed">Passed (100% Quality Clearance)</option>
                <option value="Conditional Pass">Conditional Pass</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Total Inspected</label>
              <input
                type="number"
                value={totalInspected}
                onChange={(e) => setTotalInspected(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-700 mb-1">Qty Passed (Stock+)</label>
              <input
                type="number"
                value={quantityPassed}
                onChange={(e) => handlePassedChange(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-black text-emerald-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-rose-700 mb-1">Qty Rejected (Scrap)</label>
              <input
                type="number"
                value={quantityFailed}
                onChange={(e) => setQuantityFailed(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-black text-rose-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Test Parameters & Methods</label>
            <input
              type="text"
              value={testParameters}
              onChange={(e) => setTestParameters(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Defects & Remarks</label>
            <textarea
              rows={2}
              value={defectsFound}
              onChange={(e) => setDefectsFound(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-brand-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Approve & Complete Work Order</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
