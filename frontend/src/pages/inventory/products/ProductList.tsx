import React, { useState, useEffect } from 'react';
import { Boxes, Plus, Search, Filter, Download, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { api } from '../../../api/client';
import { Product } from '../../../types';
import { formatCurrency, getStatusBadge } from '../../../utils/formatters';
import { ProductModal } from './ProductModal';
import { useToast } from '../../../context/ToastContext';

export const ProductList: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const toast = useToast();

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const res = await api.getProducts({
        search: search || undefined,
        item_type: typeFilter !== 'All' ? typeFilter : undefined,
      });
      setProducts(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load products');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 200);
    return () => clearTimeout(timer);
  }, [search, typeFilter]);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <Boxes className="w-4 h-4 text-emerald-600" />
            <span>Inventory & Items Master</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Products & Raw Materials</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Finished goods catalogue, raw stock levels, reorder alerts, and HSN tax codes
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Item</span>
          </button>
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, product name, HSN code..."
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

        <div className="flex items-center space-x-2.5">
          <div className="flex items-center space-x-1.5 text-xs text-slate-500">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold">Type:</span>
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
          >
            <option value="All">All Classifications</option>
            <option value="Finished Goods">Finished Goods</option>
            <option value="Raw Material">Raw Material</option>
            <option value="Semi-Finished / WIP">WIP</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">SKU & Item Name</th>
                <th className="py-3.5 px-4">Classification</th>
                <th className="py-3.5 px-4">HSN / GST</th>
                <th className="py-3.5 px-4 text-right">Selling Price</th>
                <th className="py-3.5 px-4 text-right">Purchase Cost</th>
                <th className="py-3.5 px-4 text-right">Stock on Hand</th>
                <th className="py-3.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <div>Loading products...</div>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <Boxes className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600 text-sm">No items in catalogue</div>
                  </td>
                </tr>
              ) : (
                products.map((prod) => {
                  const isLow = prod.current_stock <= prod.reorder_point;
                  return (
                    <tr key={prod.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 text-[13px]">{prod.name}</div>
                        <span className="font-mono text-[10.5px] text-slate-500">{prod.sku}</span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-medium text-slate-700">
                          {prod.item_type}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-mono text-slate-800 font-medium">{prod.hsn_code}</div>
                        <div className="text-[11px] text-slate-400">GST {prod.gst_rate}%</div>
                      </td>

                      <td className="py-3 px-4 text-right font-black text-slate-900 text-[13px]">
                        {formatCurrency(prod.selling_price)}
                      </td>

                      <td className="py-3 px-4 text-right font-semibold text-slate-600 text-[12.5px]">
                        {formatCurrency(prod.purchase_price)}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="font-extrabold text-slate-900 text-[13px]">
                          {prod.current_stock} <span className="text-[10px] text-slate-400 font-medium">{prod.unit}</span>
                        </div>
                        {isLow ? (
                          <div className="text-[10.5px] font-bold text-amber-600 flex items-center justify-end gap-1">
                            <AlertTriangle className="w-3 h-3" /> Low (Reorder: {prod.reorder_point})
                          </div>
                        ) : (
                          <div className="text-[10.5px] text-slate-400">Safe Stock</div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            isLow
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                              isLow ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                          ></span>
                          {isLow ? 'Low Stock' : 'In Stock'}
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

      <ProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchProducts}
      />
    </div>
  );
};
