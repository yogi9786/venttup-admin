import React, { useState, useEffect } from 'react';
import { Factory, Plus, Search, Filter, Download, CheckCircle2, ChevronRight, Layers } from 'lucide-react';
import { api } from '../../../api/client';
import { BillOfMaterials } from '../../../types';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import { BOMModal } from './BOMModal';
import { useToast } from '../../../context/ToastContext';

export const BOMList: React.FC = () => {
  const [boms, setBOMs] = useState<BillOfMaterials[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const toast = useToast();

  const fetchBOMs = async () => {
    setIsLoading(true);
    try {
      const res = await api.getBOMs();
      setBOMs(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load BOMs');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBOMs();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <Factory className="w-4 h-4 text-brand-600" />
            <span>Manufacturing Engineering</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Bill of Materials (BOM)</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Engineering recipes, raw component consumption formulas, labor, and machine routing
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New BOM Recipe</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {boms.map((bom) => (
          <div
            key={bom.id}
            className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="font-mono text-[10.5px] font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded">
                    {bom.bom_number} • {bom.version}
                  </span>
                  <h3 className="font-bold text-slate-900 text-base mt-1.5">{bom.name}</h3>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Target Output: <strong className="text-slate-800">{bom.output_quantity} {bom.unit}</strong> of {bom.finished_product?.name}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Unit Cost</span>
                  <div className="text-lg font-black text-slate-900 mt-0.5">{formatCurrency(bom.total_cost)}</div>
                </div>
              </div>

              {/* Items List */}
              <div className="mt-4 pt-3 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Raw Component Recipe ({bom.items?.length || 0} Materials)
                </span>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {bom.items?.map((item, idx) => (
                    <div key={idx} className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-slate-800">{item.raw_material?.name}</div>
                        <div className="text-[10.5px] text-slate-400 font-mono">{item.raw_material?.sku}</div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-900">{item.quantity_required} {item.unit}</span>
                        <div className="text-[10.5px] text-slate-500">₹{item.unit_cost}/u</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="flex items-center text-emerald-700 font-semibold text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Active Production Version
              </span>
              <span>Labor: {formatCurrency(bom.labor_cost)}</span>
            </div>
          </div>
        ))}
      </div>

      <BOMModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchBOMs}
      />
    </div>
  );
};
