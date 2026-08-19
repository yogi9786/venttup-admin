import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Check, Factory } from 'lucide-react';
import { api } from '../../../api/client';
import { Product } from '../../../types';
import { useToast } from '../../../context/ToastContext';
import { formatCurrency } from '../../../utils/formatters';

interface BOMModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const BOMModal: React.FC<BOMModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const toast = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [finishedProductId, setFinishedProductId] = useState<number | ''>('');
  const [name, setName] = useState('');
  const [version, setVersion] = useState('v1.0');
  const [outputQuantity, setOutputQuantity] = useState(1);
  const [laborCost, setLaborCost] = useState(1200);
  const [overheadCost, setOverheadCost] = useState(800);
  const [notes, setNotes] = useState('Standard manufacturing assembly recipe.');
  const [isLoading, setIsLoading] = useState(false);

  const [items, setItems] = useState<{ raw_material_id: number; quantity_required: number; unit: string; unit_cost: number }[]>([
    { raw_material_id: 0, quantity_required: 1, unit: 'KG', unit_cost: 0 },
  ]);

  useEffect(() => {
    if (isOpen) {
      api.getProducts().then((res) => {
        const prods: Product[] = res.data || [];
        setProducts(prods);
        const finished = prods.filter((p) => p.item_type === 'Finished Goods');
        if (finished.length > 0) {
          setFinishedProductId(finished[0].id);
          setName(`Standard BOM - ${finished[0].name}`);
        }
        const raw = prods.filter((p) => p.item_type === 'Raw Material');
        if (raw.length > 0) {
          setItems([{ raw_material_id: raw[0].id, quantity_required: 2, unit: raw[0].unit, unit_cost: raw[0].purchase_price }]);
        }
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRawMaterialSelect = (index: number, rawId: number) => {
    const raw = products.find((p) => p.id === rawId);
    if (!raw) return;
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        raw_material_id: raw.id,
        unit: raw.unit,
        unit_cost: raw.purchase_price,
      };
      return updated;
    });
  };

  const handleItemChange = (index: number, field: string, val: any) => {
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: val };
      return updated;
    });
  };

  const addItemRow = () => {
    const raw = products.filter((p) => p.item_type === 'Raw Material')[0];
    setItems((prev) => [
      ...prev,
      {
        raw_material_id: raw ? raw.id : 0,
        quantity_required: 1,
        unit: raw ? raw.unit : 'KG',
        unit_cost: raw ? raw.purchase_price : 0,
      },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const totalRawCost = items.reduce((sum, it) => sum + Number(it.quantity_required) * Number(it.unit_cost), 0);
  const totalBOMCost = totalRawCost + Number(laborCost) + Number(overheadCost);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!finishedProductId) {
      toast.error('Please select finished product');
      return;
    }
    setIsLoading(true);

    try {
      await api.createBOM({
        name,
        finished_product_id: Number(finishedProductId),
        version,
        output_quantity: Number(outputQuantity),
        labor_cost: Number(laborCost),
        overhead_cost: Number(overheadCost),
        notes,
        items: items.map((it) => ({
          raw_material_id: it.raw_material_id,
          quantity_required: Number(it.quantity_required),
          unit: it.unit,
          unit_cost: Number(it.unit_cost),
        })),
      });

      toast.success('Bill of Materials (BOM) created successfully');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to create BOM');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-3xl w-full my-8 overflow-hidden animate-fade-in flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-brand-50 text-brand-600">
              <Factory className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Create Bill of Materials (BOM)</h2>
              <p className="text-xs text-slate-500">Define raw materials, routing, labor, and production recipe</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Finished Output Product <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={finishedProductId}
                onChange={(e) => {
                  setFinishedProductId(Number(e.target.value));
                  const p = products.find((x) => x.id === Number(e.target.value));
                  if (p) setName(`Standard BOM - ${p.name}`);
                }}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
              >
                {products
                  .filter((p) => p.item_type === 'Finished Goods')
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">BOM Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Version</label>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Labor Cost (₹)</label>
              <input
                type="number"
                value={laborCost}
                onChange={(e) => setLaborCost(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Machine Overhead (₹)</label>
              <input
                type="number"
                value={overheadCost}
                onChange={(e) => setOverheadCost(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          {/* Raw Materials Table */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Required Raw Materials</span>
              <button
                type="button"
                onClick={addItemRow}
                className="px-2.5 py-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Component
              </button>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                    <th className="py-2.5 px-3">Raw Material</th>
                    <th className="py-2.5 px-2 w-24">Qty Required</th>
                    <th className="py-2.5 px-2 w-24">Unit</th>
                    <th className="py-2.5 px-3 text-right w-28">Est. Unit Cost</th>
                    <th className="py-2.5 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="p-2">
                        <select
                          value={item.raw_material_id}
                          onChange={(e) => handleRawMaterialSelect(idx, Number(e.target.value))}
                          className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-800"
                        >
                          {products
                            .filter((p) => p.item_type === 'Raw Material')
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.sku})
                              </option>
                            ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min="0.1"
                          step="0.1"
                          value={item.quantity_required}
                          onChange={(e) => handleItemChange(idx, 'quantity_required', Number(e.target.value))}
                          className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-800 text-center"
                        />
                      </td>
                      <td className="p-2 text-slate-600 font-medium">{item.unit}</td>
                      <td className="p-2 text-right font-bold text-slate-800">
                        {formatCurrency(item.unit_cost)}
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cost Summary Box */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Total Raw Material Cost:</span>
              <span className="font-semibold text-slate-900">{formatCurrency(totalRawCost)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Labor & Overhead Cost:</span>
              <span className="font-semibold text-slate-900">{formatCurrency(Number(laborCost) + Number(overheadCost))}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-300 pt-2">
              <span>Total Manufactured Unit Cost:</span>
              <span className="text-brand-700">{formatCurrency(totalBOMCost)}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Save BOM Recipe</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
