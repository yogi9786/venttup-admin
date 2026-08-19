import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Check, FileText } from 'lucide-react';
import { api } from '../../../api/client';
import { Customer, Product } from '../../../types';
import { useToast } from '../../../context/ToastContext';
import { formatCurrency } from '../../../utils/formatters';

interface QuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const QuoteModal: React.FC<QuoteModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const toast = useToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const [customerId, setCustomerId] = useState<number | ''>('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [expiryDays, setExpiryDays] = useState('30');
  const [customerNotes, setCustomerNotes] = useState('Looking forward to your valued business.');
  const [terms, setTerms] = useState('1. Rates are ex-works Chakan Plant.\n2. Payment terms: 30 days from invoice date.\n3. GST 18% applicable extra as shown.');

  const [items, setItems] = useState<
    {
      product_id: number;
      product_name: string;
      hsn_code: string;
      quantity: number;
      unit: string;
      unit_price: number;
      discount_percentage: number;
      gst_rate: number;
    }[]
  >([
    {
      product_id: 0,
      product_name: '',
      hsn_code: '8479',
      quantity: 10,
      unit: 'PCS',
      unit_price: 0,
      discount_percentage: 0,
      gst_rate: 18,
    },
  ]);

  useEffect(() => {
    if (isOpen) {
      api.getCustomers().then((res) => {
        setCustomers(res.data || []);
        if (res.data?.length > 0) setCustomerId(res.data[0].id);
      });
      api.getProducts().then((res) => {
        setProducts(res.data || []);
        if (res.data?.length > 0 && items[0].product_id === 0) {
          const p = res.data[0];
          setItems([
            {
              product_id: p.id,
              product_name: p.name,
              hsn_code: p.hsn_code,
              quantity: 10,
              unit: p.unit,
              unit_price: p.selling_price,
              discount_percentage: 0,
              gst_rate: p.gst_rate,
            },
          ]);
        }
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleProductSelect = (index: number, prodId: number) => {
    const prod = products.find((p) => p.id === prodId);
    if (!prod) return;

    setItems((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        product_id: prod.id,
        product_name: prod.name,
        hsn_code: prod.hsn_code,
        unit: prod.unit,
        unit_price: prod.selling_price,
        gst_rate: prod.gst_rate,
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
    const p = products[0];
    setItems((prev) => [
      ...prev,
      {
        product_id: p ? p.id : 0,
        product_name: p ? p.name : '',
        hsn_code: p ? p.hsn_code : '8479',
        quantity: 1,
        unit: p ? p.unit : 'PCS',
        unit_price: p ? p.selling_price : 0,
        discount_percentage: 0,
        gst_rate: p ? p.gst_rate : 18,
      },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Calculations
  const calculatedItems = items.map((it) => {
    const lineSub = Number(it.quantity) * Number(it.unit_price);
    const lineDisc = lineSub * (Number(it.discount_percentage || 0) / 100);
    const taxable = Math.max(0, lineSub - lineDisc);
    const tax = taxable * (Number(it.gst_rate || 18) / 100);
    const lineTotal = taxable + tax;
    return { ...it, lineSub, lineDisc, taxable, tax, lineTotal };
  });

  const subtotal = calculatedItems.reduce((sum, it) => sum + it.lineSub, 0);
  const totalDiscount = calculatedItems.reduce((sum, it) => sum + it.lineDisc, 0);
  const totalTax = calculatedItems.reduce((sum, it) => sum + it.tax, 0);
  const totalAmount = subtotal - totalDiscount + totalTax;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) {
      toast.error('Please select a customer');
      return;
    }
    setIsLoading(true);

    try {
      const payload = {
        customer_id: Number(customerId),
        reference_number: referenceNumber || undefined,
        customer_notes: customerNotes,
        terms_conditions: terms,
        items: calculatedItems.map((it) => ({
          product_id: it.product_id,
          product_name: it.product_name,
          hsn_code: it.hsn_code,
          quantity: Number(it.quantity),
          unit: it.unit,
          unit_price: Number(it.unit_price),
          discount_percentage: Number(it.discount_percentage),
          discount_amount: it.lineDisc,
          gst_rate: Number(it.gst_rate),
          tax_amount: it.tax,
          total: it.lineTotal,
        })),
      };

      await api.createQuote(payload);
      toast.success('Quotation generated successfully');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to create quotation');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full my-8 overflow-hidden animate-fade-in flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-brand-50 text-brand-600">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Create Quotation</h2>
              <p className="text-xs text-slate-500">Calculate itemized bill of materials, GST tax split, and price quote</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-6 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Customer <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={customerId}
                onChange={(e) => setCustomerId(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company_name} ({c.customer_code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reference / RFQ #</label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="e.g. RFQ-TM-2026-99"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Validity (Days)</label>
              <select
                value={expiryDays}
                onChange={(e) => setExpiryDays(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
              >
                <option value="15">15 Days</option>
                <option value="30">30 Days</option>
                <option value="45">45 Days</option>
                <option value="60">60 Days</option>
              </select>
            </div>
          </div>

          {/* Line Items Table */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Line Items</span>
              <button
                type="button"
                onClick={addItemRow}
                className="px-2.5 py-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                    <th className="py-2.5 px-3">Product / SKU</th>
                    <th className="py-2.5 px-2 w-20">HSN</th>
                    <th className="py-2.5 px-2 w-20">Qty</th>
                    <th className="py-2.5 px-2 w-28">Rate (₹)</th>
                    <th className="py-2.5 px-2 w-16">Disc %</th>
                    <th className="py-2.5 px-2 w-20">GST %</th>
                    <th className="py-2.5 px-3 text-right w-28">Total (₹)</th>
                    <th className="py-2.5 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {calculatedItems.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="p-2">
                        <select
                          value={item.product_id}
                          onChange={(e) => handleProductSelect(idx, Number(e.target.value))}
                          className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-800"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.sku})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2 font-mono text-slate-500">{item.hsn_code}</td>
                      <td className="p-2">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))}
                          className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-800 text-center"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          value={item.unit_price}
                          onChange={(e) => handleItemChange(idx, 'unit_price', Number(e.target.value))}
                          className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-800 text-right"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          value={item.discount_percentage}
                          onChange={(e) => handleItemChange(idx, 'discount_percentage', Number(e.target.value))}
                          className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-800 text-center"
                        />
                      </td>
                      <td className="p-2 text-center font-medium text-slate-700">{item.gst_rate}%</td>
                      <td className="p-2 text-right font-bold text-slate-900">{formatCurrency(item.lineTotal)}</td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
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

          {/* Totals & Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Notes</label>
                <textarea
                  rows={2}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Terms & Conditions</label>
                <textarea
                  rows={3}
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-semibold text-slate-900">{formatCurrency(subtotal)}</span>
              </div>
              {totalDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Total Discount:</span>
                  <span className="font-semibold">-{formatCurrency(totalDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600 border-t border-slate-200/60 pt-2">
                <span>GST Tax (CGST + SGST / IGST 18%):</span>
                <span className="font-semibold text-slate-900">{formatCurrency(totalTax)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 border-t-2 border-slate-300 pt-2.5">
                <span>Grand Total:</span>
                <span className="text-brand-700">{formatCurrency(totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Generate Quotation</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
