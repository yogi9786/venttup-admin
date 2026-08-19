import React, { useRef, useState } from 'react';
import { X, Printer, Download, Mail, Loader2 } from 'lucide-react';
import { Quote } from '../../../types';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import { exportElementToPDF } from '../../../utils/pdfExport';
import { useToast } from '../../../context/ToastContext';

interface QuotePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  quote: Quote | null;
}

export const QuotePrintModal: React.FC<QuotePrintModalProps> = ({ isOpen, onClose, quote }) => {
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const printContentRef = useRef<HTMLDivElement>(null);
  const toast = useToast();

  if (!isOpen || !quote) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!printContentRef.current) return;
    setIsExportingPDF(true);
    try {
      await exportElementToPDF(printContentRef.current, {
        fileName: `Venttup_Quotation_${quote.quote_number.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
        margin: 6,
      });
      toast.success('Quotation PDF downloaded successfully');
    } catch (err) {
      console.error('PDF Export Error:', err);
      toast.error('Failed to generate quotation PDF');
    } finally {
      setIsExportingPDF(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto print-modal-overlay">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full my-8 overflow-hidden animate-fade-in flex flex-col max-h-[92vh] print-document-root">
        {/* Top Control Bar */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 print:hidden no-print">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Price Quotation</span>
            <span className="font-mono text-xs font-bold text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded-lg border border-brand-100">
              {quote.quote_number}
            </span>
          </div>

          <div className="flex items-center space-x-2.5">
            <button
              onClick={handleDownloadPDF}
              disabled={isExportingPDF}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              {isExportingPDF ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>{isExportingPDF ? 'Generating...' : 'Download PDF'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>

            <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Quotation Paper Layout */}
        <div
          ref={printContentRef}
          id="printable-quote"
          className="p-8 sm:p-10 overflow-y-auto space-y-6 text-slate-800 text-xs font-sans bg-white"
        >
          {/* Header */}
          <div className="flex justify-between items-start border-b border-slate-200 pb-6 page-break-avoid">
            <div className="flex items-start gap-4">
              <img
                src="/venttup-logo.webp"
                alt="Venttup Logo"
                className="h-12 w-auto object-contain shrink-0"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
              <div>
                <div className="text-xl font-black text-slate-900 tracking-tight">
                  Venttup Precision Manufacturing Pvt. Ltd.
                </div>
                <div className="text-slate-500 text-[11.5px] mt-1 space-y-0.5">
                  <p>Plot No. 45/2, Chakan Industrial Area, Phase II</p>
                  <p>Pune, Maharashtra - 410501, India</p>
                  <p className="font-semibold text-slate-700">GSTIN: 27AAACV1234F1Z8 • State: Maharashtra (27)</p>
                  <p>CIN: U29304PN2021PTC199882 • Email: sales@venttup.com</p>
                </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-2xl font-black text-brand-700 uppercase tracking-tight">PRICE QUOTATION</div>
              <div className="mt-2 text-xs space-y-1">
                <div>
                  <span className="text-slate-500">Quote Number: </span>
                  <span className="font-mono font-bold text-slate-900">{quote.quote_number}</span>
                </div>
                <div>
                  <span className="text-slate-500">Quote Date: </span>
                  <span className="font-semibold text-slate-900">{formatDate(quote.quote_date)}</span>
                </div>
                <div>
                  <span className="text-slate-500">Valid Until: </span>
                  <span className="font-semibold text-slate-900">{formatDate(quote.expiry_date)}</span>
                </div>
                <div>
                  <span className="text-slate-500">Payment Terms: </span>
                  <span className="font-semibold text-slate-900">{quote.customer?.payment_terms || 'Net 30'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Customer Details */}
          <div className="grid grid-cols-2 gap-8 py-2 page-break-avoid">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Quotation Issued To
              </span>
              <div className="font-bold text-sm text-slate-900">{quote.customer?.company_name}</div>
              <div className="text-slate-600 mt-1 space-y-0.5">
                <p>{quote.customer?.display_name}</p>
                <p>Email: {quote.customer?.email}</p>
                <p className="font-semibold text-slate-800">
                  GSTIN: {quote.customer?.gstin || 'Unregistered'} • Place of Supply: {quote.place_of_supply}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Commercial & Lead Time Terms
              </span>
              <div className="text-slate-700 space-y-1">
                <p><b>Delivery Term:</b> Ex-Works Chakan Plant</p>
                <p><b>Estimated Lead Time:</b> 3-4 Weeks from PO Receipt</p>
                <p><b>Price Validity:</b> 30 Days from issue date</p>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden page-break-avoid">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100/80 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3">Item Description</th>
                  <th className="py-2.5 px-2 w-20">HSN</th>
                  <th className="py-2.5 px-2 text-center w-16">Qty</th>
                  <th className="py-2.5 px-3 text-right w-24">Unit Rate</th>
                  <th className="py-2.5 px-2 text-center w-16">GST</th>
                  <th className="py-2.5 px-3 text-right w-24">Tax</th>
                  <th className="py-2.5 px-3 text-right w-28">Total Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {quote.items?.map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-3 text-slate-400 font-mono">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{it.product_name}</td>
                    <td className="py-2.5 px-2 font-mono text-slate-500">{it.hsn_code}</td>
                    <td className="py-2.5 px-2 text-center font-medium text-slate-800">
                      {it.quantity} {it.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{formatCurrency(it.unit_price)}</td>
                    <td className="py-2.5 px-2 text-center text-slate-600">{it.gst_rate}%</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{formatCurrency(it.tax_amount)}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">{formatCurrency(it.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="grid grid-cols-2 gap-8 items-start pt-2 page-break-avoid">
            <div className="space-y-2 text-[11px] text-slate-500">
              <p className="font-semibold text-slate-700">Terms & Conditions:</p>
              <p>1. Prices are exclusive of freight and transit insurance unless specified.</p>
              <p>2. Tooling & mold development charges payable 50% advance along with Purchase Order.</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Taxable Amount:</span>
                <span className="font-semibold text-slate-900">{formatCurrency(quote.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total GST:</span>
                <span className="font-semibold text-slate-900">{formatCurrency(quote.tax_total)}</span>
              </div>
              <div className="flex justify-between text-base font-black text-slate-900 border-t-2 border-slate-300 pt-2">
                <span>Quotation Total:</span>
                <span className="text-brand-700">{formatCurrency(quote.total_amount)}</span>
              </div>
            </div>
          </div>

          {/* Signature */}
          <div className="flex justify-between items-end pt-12 border-t border-slate-200 page-break-avoid">
            <div className="text-[10px] text-slate-400">
              Generated digitally by Venttup ERP on {new Date().toLocaleString('en-IN')}
            </div>
            <div className="text-center">
              <div className="font-bold text-slate-800 text-xs">For Venttup Precision Manufacturing Pvt. Ltd.</div>
              <div className="h-12"></div>
              <div className="border-t border-slate-400 pt-1 text-[11px] font-semibold text-slate-600">
                Authorized Commercial Signatory
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
