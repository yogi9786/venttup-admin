import React, { useRef, useState } from 'react';
import { X, Printer, Mail, Download, CheckCircle, Loader2 } from 'lucide-react';
import { Invoice } from '../../../types';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import { exportElementToPDF } from '../../../utils/pdfExport';
import { useToast } from '../../../context/ToastContext';

interface InvoicePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
  onSendEmail?: (inv: Invoice) => void;
}

export const InvoicePrintModal: React.FC<InvoicePrintModalProps> = ({
  isOpen,
  onClose,
  invoice,
  onSendEmail,
}) => {
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const printContentRef = useRef<HTMLDivElement>(null);
  const toast = useToast();

  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!printContentRef.current) return;
    setIsExportingPDF(true);
    try {
      await exportElementToPDF(printContentRef.current, {
        fileName: `Venttup_Tax_Invoice_${invoice.invoice_number.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
        margin: 6,
      });
      toast.success('Tax Invoice PDF downloaded successfully');
    } catch (err) {
      console.error('PDF Export Error:', err);
      toast.error('Failed to generate PDF document');
    } finally {
      setIsExportingPDF(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto print-modal-overlay">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full my-8 overflow-hidden animate-fade-in flex flex-col max-h-[92vh] print-document-root">
        {/* Top Control Bar (Hidden on print) */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 print:hidden no-print">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tax Invoice Document</span>
            <span className="font-mono text-xs font-bold text-brand-600 bg-brand-50 px-2.5 py-0.5 rounded-lg border border-brand-100">
              {invoice.invoice_number}
            </span>
          </div>

          <div className="flex items-center space-x-2.5">
            {onSendEmail && (
              <button
                onClick={() => onSendEmail(invoice)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5 text-slate-600" />
                <span>Send via Brevo</span>
              </button>
            )}

            <button
              onClick={handleDownloadPDF}
              disabled={isExportingPDF}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
              title="Direct high-resolution PDF download"
            >
              {isExportingPDF ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isExportingPDF ? 'Generating PDF...' : 'Download PDF'}</span>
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

        {/* Printable Tax Invoice Paper Layout */}
        <div
          ref={printContentRef}
          id="printable-invoice"
          className="p-8 sm:p-10 overflow-y-auto space-y-6 text-slate-800 text-xs font-sans bg-white"
        >
          {/* Header with Venttup Logo */}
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
                  <p>CIN: U29304PN2021PTC199882 • Email: accounts@venttup.com</p>
                </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-2xl font-black text-brand-700 uppercase tracking-tight">TAX INVOICE</div>
              <div className="mt-2 text-xs space-y-1">
                <div>
                  <span className="text-slate-500">Invoice Number: </span>
                  <span className="font-mono font-bold text-slate-900">{invoice.invoice_number}</span>
                </div>
                <div>
                  <span className="text-slate-500">Invoice Date: </span>
                  <span className="font-semibold text-slate-900">{formatDate(invoice.invoice_date)}</span>
                </div>
                <div>
                  <span className="text-slate-500">Payment Due: </span>
                  <span className="font-semibold text-slate-900">{formatDate(invoice.due_date)}</span>
                </div>
                <div>
                  <span className="text-slate-500">Payment Terms: </span>
                  <span className="font-semibold text-slate-900">{invoice.payment_terms || 'Net 30'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Billed To & Shipped To */}
          <div className="grid grid-cols-2 gap-8 py-2 page-break-avoid">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Billed To (Customer / Buyer)
              </span>
              <div className="font-bold text-sm text-slate-900">{invoice.customer?.company_name}</div>
              <div className="text-slate-600 mt-1 space-y-0.5">
                <p>{invoice.customer?.display_name}</p>
                <p>Email: {invoice.customer?.email}</p>
                <p className="font-semibold text-slate-800">
                  GSTIN: {invoice.customer?.gstin || 'Unregistered'} • Place of Supply: {invoice.place_of_supply}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Bank Settlement Details
              </span>
              <div className="font-bold text-slate-900">HDFC Bank Limited</div>
              <div className="text-slate-600 mt-1 space-y-0.5">
                <p>Account Name: Venttup Precision Manufacturing Pvt Ltd</p>
                <p>Current A/C: 50200067891234</p>
                <p>IFSC Code: HDFC0000123 • Branch: Chakan Industrial</p>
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
                  <th className="py-2.5 px-3 text-right w-24">Rate</th>
                  <th className="py-2.5 px-2 text-center w-16">GST</th>
                  <th className="py-2.5 px-3 text-right w-24">Tax</th>
                  <th className="py-2.5 px-3 text-right w-28">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {invoice.items?.map((it, idx) => (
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

          {/* Tax Breakdown & Totals */}
          <div className="grid grid-cols-2 gap-8 items-start pt-2 page-break-avoid">
            <div className="space-y-3 text-slate-600">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
                <span className="font-bold text-slate-800 block mb-1 text-[11px]">Indian GST Tax Classification</span>
                <div className="text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span>CGST (9%):</span>
                    <span className="font-semibold text-slate-800">{formatCurrency(invoice.cgst_amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>SGST (9%):</span>
                    <span className="font-semibold text-slate-800">{formatCurrency(invoice.sgst_amount)}</span>
                  </div>
                  {invoice.igst_amount > 0 && (
                    <div className="flex justify-between">
                      <span>IGST (18%):</span>
                      <span className="font-semibold text-slate-800">{formatCurrency(invoice.igst_amount)}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="text-[11px] text-slate-500">
                <p className="font-semibold text-slate-700">Terms & Conditions:</p>
                <p>1. All disputes are subject to Pune Jurisdiction.</p>
                <p>2. Interest @ 18% p.a. will be charged on overdue payments.</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal (Taxable Value):</span>
                <span className="font-semibold text-slate-900">{formatCurrency(invoice.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total GST Amount:</span>
                <span className="font-semibold text-slate-900">{formatCurrency(invoice.tax_total)}</span>
              </div>
              <div className="flex justify-between text-base font-black text-slate-900 border-t-2 border-slate-300 pt-2">
                <span>Invoice Total:</span>
                <span className="text-brand-700">{formatCurrency(invoice.total_amount)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 border-t border-slate-200 pt-1.5">
                <span>Amount Paid:</span>
                <span className="font-semibold">{formatCurrency(invoice.amount_paid)}</span>
              </div>
              <div className="flex justify-between text-rose-700 font-bold">
                <span>Balance Due:</span>
                <span>{formatCurrency(invoice.balance_due)}</span>
              </div>
            </div>
          </div>

          {/* Authorized Signature */}
          <div className="flex justify-between items-end pt-12 border-t border-slate-200 page-break-avoid">
            <div className="text-[10px] text-slate-400">
              Generated digitally by Venttup ERP System on {new Date().toLocaleString('en-IN')}
            </div>
            <div className="text-center">
              <div className="font-bold text-slate-800 text-xs">For Venttup Precision Manufacturing Pvt. Ltd.</div>
              <div className="h-12"></div>
              <div className="border-t border-slate-400 pt-1 text-[11px] font-semibold text-slate-600">
                Authorized Signatory
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
