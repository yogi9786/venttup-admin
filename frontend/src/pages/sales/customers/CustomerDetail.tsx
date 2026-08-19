import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  MapPin,
  Shield,
  CreditCard,
  Plus,
  FileText,
  ShoppingCart,
  DollarSign,
  Truck,
  RotateCcw,
  Clock,
  CheckCircle2,
  Calendar,
  Download,
  Printer,
  Edit,
  Loader2,
  Globe
} from 'lucide-react';
import { api } from '../../../api/client';
import { Customer } from '../../../types';
import { formatCurrency, formatDate, getStatusBadge } from '../../../utils/formatters';
import { CustomerModal } from './CustomerModal';
import { exportElementToPDF } from '../../../utils/pdfExport';
import { useToast } from '../../../context/ToastContext';

export const CustomerDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [transactions, setTransactions] = useState<any>(null);
  const [statementData, setStatementData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<
    'overview' | 'statement' | 'invoices' | 'orders' | 'quotes' | 'payments' | 'challans'
  >('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isExportingStatementPDF, setIsExportingStatementPDF] = useState(false);

  const statementRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const toast = useToast();

  const fetchCustomerData = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const [custRes, txRes, stmtRes] = await Promise.all([
        api.getCustomer(Number(id)),
        api.getCustomerTransactions(Number(id)),
        api.getCustomerStatement(Number(id)),
      ]);
      setCustomer(custRes.data);
      setTransactions(txRes.data);
      setStatementData(stmtRes.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load customer profile');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomerData();
  }, [id]);

  const handleDownloadStatementPDF = async () => {
    if (!statementRef.current || !customer) return;
    setIsExportingStatementPDF(true);
    try {
      await exportElementToPDF(statementRef.current, {
        fileName: `Venttup_Statement_${customer.customer_code}_${new Date().toISOString().slice(0, 10)}`,
        margin: 6,
      });
      toast.success('Customer Statement PDF downloaded successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate statement PDF');
    } finally {
      setIsExportingStatementPDF(false);
    }
  };

  if (isLoading || !customer) {
    return (
      <div className="py-24 text-center">
        <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Loading Customer 360 View...</p>
      </div>
    );
  }

  const badge = getStatusBadge(customer.status);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      {/* Back Navigation & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => navigate('/sales/customers')}
            className="p-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 transition-colors shadow-2xs cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-slate-400 font-mono">{customer.customer_code}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}>
                {customer.status}
              </span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{customer.company_name}</h1>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Edit className="w-3.5 h-3.5 text-slate-500" />
            <span>Edit Profile</span>
          </button>

          <button
            onClick={() => navigate('/sales/quotes')}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-slate-500" />
            <span>New Quote</span>
          </button>

          <button
            onClick={() => navigate('/sales/invoices')}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Invoice</span>
          </button>
        </div>
      </div>

      {/* Customer 360 Header Card */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 items-center">
        {/* Company & Contact Profile */}
        <div className="md:col-span-2 flex items-start space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center font-bold text-xl border border-brand-100 shrink-0 shadow-xs">
            {customer.company_name.substring(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-bold text-slate-900">{customer.company_name}</h2>
            </div>
            <div className="text-xs text-slate-600 font-medium mt-1">
              Primary Contact: <span className="font-semibold text-slate-800">{customer.display_name}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> {customer.email}
              </span>
              {customer.work_phone && (
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {customer.work_phone}
                </span>
              )}
              {customer.website && (
                <a
                  href={customer.website}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-brand-600 hover:underline"
                >
                  <Globe className="w-3.5 h-3.5" /> Website
                </a>
              )}
              <span className="flex items-center gap-1 font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                GSTIN: {customer.gstin || 'Unregistered'}
              </span>
            </div>
          </div>
        </div>

        {/* Outstanding Receivables Balance */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Outstanding Receivables</span>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {formatCurrency(customer.outstanding_receivable)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex justify-between">
            <span>Credit Limit:</span>
            <span className="font-semibold text-slate-700">{formatCurrency(customer.credit_limit)}</span>
          </div>
        </div>

        {/* Quick Action Shortcuts */}
        <div className="flex flex-col space-y-2">
          <button
            onClick={() => setActiveTab('statement')}
            className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-2xs"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Statement of Accounts</span>
          </button>

          <button
            onClick={() => navigate('/sales/payments-received')}
            className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* Tabs Navigation (Zoho Books 360 layout) */}
      <div className="border-b border-slate-200 flex items-center space-x-2 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview & Addresses', icon: Building2 },
          { id: 'statement', label: 'Statement of Accounts', icon: FileText },
          { id: 'invoices', label: `Invoices (${transactions?.invoices?.length || 0})`, icon: FileText },
          { id: 'orders', label: `Sales Orders (${transactions?.sales_orders?.length || 0})`, icon: ShoppingCart },
          { id: 'quotes', label: `Quotes (${transactions?.quotes?.length || 0})`, icon: FileText },
          { id: 'payments', label: `Payments (${transactions?.payments?.length || 0})`, icon: DollarSign },
          { id: 'challans', label: `Delivery Challans (${transactions?.delivery_challans?.length || 0})`, icon: Truck },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'border-brand-600 text-brand-600 bg-brand-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Billing & Shipping Address */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-brand-600" /> Address Directory
            </h3>
            {customer.addresses && customer.addresses.length > 0 ? (
              customer.addresses.map((addr, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60 text-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-slate-800 uppercase text-[10px] px-2 py-0.5 rounded bg-white border border-slate-200">
                      {addr.address_type} Address
                    </span>
                    {addr.is_default && <span className="text-[10px] text-brand-600 font-semibold">Default</span>}
                  </div>
                  <div className="font-medium text-slate-800 mt-1">{addr.street1}</div>
                  {addr.street2 && <div className="text-slate-600">{addr.street2}</div>}
                  <div className="text-slate-600">{addr.city}, {addr.state} - {addr.zip_code}</div>
                  <div className="text-slate-500 font-semibold">{addr.country}</div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 italic">No addresses registered.</p>
            )}
          </div>

          {/* GST & Terms */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-brand-600" /> GST & Financial Terms
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">GST Treatment:</span>
                <span className="font-semibold text-slate-800">{customer.gst_treatment}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">GSTIN:</span>
                <span className="font-mono font-bold text-slate-900">{customer.gstin || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">PAN:</span>
                <span className="font-mono font-bold text-slate-900">{customer.pan || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Place of Supply:</span>
                <span className="font-semibold text-slate-800">{customer.place_of_supply}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Payment Terms:</span>
                <span className="font-semibold text-slate-800">{customer.payment_terms}</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-slate-500">Currency:</span>
                <span className="font-bold text-slate-800">{customer.currency || 'INR'}</span>
              </div>
            </div>
          </div>

          {/* Contact Directory */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-brand-600" /> Contact Persons
            </h3>
            {customer.contacts && customer.contacts.length > 0 ? (
              customer.contacts.map((ct, idx) => (
                <div key={idx} className="p-3 rounded-2xl bg-slate-50 border border-slate-200/60 text-xs">
                  <div className="font-bold text-slate-900">
                    {ct.salutation} {ct.first_name} {ct.last_name} {ct.is_primary && '(Primary)'}
                  </div>
                  <div className="text-slate-500 text-[11px]">
                    {ct.designation || 'Key Contact'} {ct.department ? `• ${ct.department}` : ''}
                  </div>
                  <div className="mt-1.5 text-slate-600 flex items-center gap-1">
                    <Mail className="w-3 h-3 text-slate-400" /> {ct.email}
                  </div>
                  {ct.work_phone && (
                    <div className="text-slate-600 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-slate-400" /> {ct.work_phone}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 italic">No secondary contacts listed.</p>
            )}
          </div>
        </div>
      )}

      {/* Tab Content 2: Statement of Accounts (Zoho Books Style) */}
      {activeTab === 'statement' && (
        <div className="space-y-4">
          {/* Statement Actions Bar */}
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Statement of Accounts</h3>
              <p className="text-xs text-slate-500">Summary of all debit tax invoices, credit receipts & running ledger balance</p>
            </div>

            <div className="flex items-center space-x-2.5">
              <button
                onClick={handleDownloadStatementPDF}
                disabled={isExportingStatementPDF}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                {isExportingStatementPDF ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>{isExportingStatementPDF ? 'Generating...' : 'Download Statement PDF'}</span>
              </button>
            </div>
          </div>

          {/* Printable Statement Container */}
          <div
            ref={statementRef}
            id="printable-statement"
            className="bg-white p-8 rounded-3xl border border-slate-200 shadow-2xs space-y-6 text-slate-800 text-xs"
          >
            {/* Header with Logo */}
            <div className="flex justify-between items-start border-b border-slate-200 pb-6">
              <div className="flex items-start gap-4">
                <img
                  src="/venttup-logo.webp"
                  alt="Venttup"
                  className="h-12 w-auto object-contain"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <div>
                  <div className="text-lg font-black text-slate-900">Venttup Precision Manufacturing Pvt. Ltd.</div>
                  <div className="text-slate-500 text-[11.5px] mt-0.5 space-y-0.5">
                    <p>Plot No. 45/2, Chakan Industrial Area, Phase II, Pune - 410501</p>
                    <p>GSTIN: 27AAACV1234F1Z8 • accounts@venttup.com</p>
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xl font-black text-brand-700 uppercase tracking-tight">STATEMENT OF ACCOUNTS</div>
                <div className="text-slate-500 text-xs mt-1">
                  Statement Date: <span className="font-semibold text-slate-800">{new Date().toLocaleDateString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Client Info & Summary KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 col-span-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">To Client</span>
                <div className="font-bold text-sm text-slate-900">{customer.company_name}</div>
                <div className="text-slate-600 text-[11.5px] mt-0.5 space-y-0.5">
                  <p>{customer.display_name} • {customer.email}</p>
                  <p>GSTIN: {customer.gstin || 'Unregistered'} • Place of Supply: {customer.place_of_supply}</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Total Invoiced</span>
                <div className="text-lg font-black text-slate-900">
                  {formatCurrency(statementData?.total_invoiced || customer.outstanding_receivable)}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-center">
                <span className="text-[10px] font-bold text-rose-600 uppercase tracking-wider block mb-1">Net Balance Due</span>
                <div className="text-lg font-black text-rose-700">
                  {formatCurrency(statementData?.balance_due ?? customer.outstanding_receivable)}
                </div>
              </div>
            </div>

            {/* Transactions Ledger Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Reference #</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3 text-right">Invoiced (Dr)</th>
                    <th className="py-2.5 px-3 text-right">Paid (Cr)</th>
                    <th className="py-2.5 px-3 text-right">Running Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {statementData?.transactions?.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No transactions recorded for this client ledger.
                      </td>
                    </tr>
                  ) : (
                    statementData?.transactions?.map((tx: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 text-slate-600">{formatDate(tx.date)}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{tx.type}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-brand-600">{tx.reference}</td>
                        <td className="py-2.5 px-3 text-slate-600">{tx.description}</td>
                        <td className="py-2.5 px-3 text-right font-medium text-slate-900">
                          {tx.debit > 0 ? formatCurrency(tx.debit) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium text-emerald-700">
                          {tx.credit > 0 ? formatCurrency(tx.credit) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                          {formatCurrency(tx.running_balance)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Signatory */}
            <div className="flex justify-between items-end pt-8 border-t border-slate-200">
              <div className="text-[10px] text-slate-400">
                Digitally generated statement by Venttup ERP on {new Date().toLocaleString('en-IN')}
              </div>
              <div className="text-center">
                <div className="font-bold text-slate-800 text-xs">For Venttup Precision Manufacturing Pvt. Ltd.</div>
                <div className="h-10"></div>
                <div className="border-t border-slate-400 pt-1 text-[11px] font-semibold text-slate-600">
                  Authorized Accounts Officer
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content 3: Invoices */}
      {activeTab === 'invoices' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4 text-right">Total Amount</th>
                <th className="py-3 px-4 text-right">Paid</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions?.invoices?.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">No invoices generated for this client yet.</td>
                </tr>
              ) : (
                transactions?.invoices?.map((inv: any) => {
                  const b = getStatusBadge(inv.status);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => navigate('/sales/invoices')}>
                      <td className="py-3 px-4 font-mono font-bold text-brand-600">{inv.invoice_number}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(inv.date)}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(inv.due_date)}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">{formatCurrency(inv.total_amount)}</td>
                      <td className="py-3 px-4 text-right font-medium text-emerald-700">{formatCurrency(inv.amount_paid)}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">{formatCurrency(inv.balance_due)}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${b.bg} ${b.text} ${b.border}`}>
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab Content 4: Sales Orders */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Order Date</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-center">Order Status</th>
                <th className="py-3 px-4 text-center">Fulfillment</th>
                <th className="py-3 px-4 text-center">Invoicing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions?.sales_orders?.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">No sales orders found for this client.</td>
                </tr>
              ) : (
                transactions?.sales_orders?.map((so: any) => {
                  const b = getStatusBadge(so.status);
                  return (
                    <tr key={so.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => navigate('/sales/orders')}>
                      <td className="py-3 px-4 font-mono font-bold text-brand-600">{so.order_number}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(so.date)}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">{formatCurrency(so.amount)}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${b.bg} ${b.text} ${b.border}`}>
                          {so.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center text-slate-600">{so.fulfillment_status}</td>
                      <td className="py-3 px-4 text-center text-slate-600">{so.invoicing_status}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab Content 5: Quotes */}
      {activeTab === 'quotes' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Quote #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Approval</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions?.quotes?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">No quotation proposals found.</td>
                </tr>
              ) : (
                transactions?.quotes?.map((q: any) => {
                  const b = getStatusBadge(q.status);
                  return (
                    <tr key={q.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => navigate('/sales/quotes')}>
                      <td className="py-3 px-4 font-mono font-bold text-brand-600">{q.quote_number}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(q.date)}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">{formatCurrency(q.amount)}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${b.bg} ${b.text} ${b.border}`}>
                          {q.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-700">{q.approval_status}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab Content 6: Payments */}
      {activeTab === 'payments' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Payment #</th>
                <th className="py-3 px-4">Payment Date</th>
                <th className="py-3 px-4 text-right">Amount Received</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4">Reference / UTR</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions?.payments?.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">No payment receipts recorded yet.</td>
                </tr>
              ) : (
                transactions?.payments?.map((p: any) => (
                  <tr key={p.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => navigate('/sales/payments-received')}>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-700">{p.payment_number}</td>
                    <td className="py-3 px-4 text-slate-600">{formatDate(p.date)}</td>
                    <td className="py-3 px-4 text-right font-black text-emerald-700">{formatCurrency(p.amount)}</td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{p.payment_mode}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">{p.reference_number || '-'}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab Content 7: Delivery Challans */}
      {activeTab === 'challans' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Challan #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Vehicle #</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions?.delivery_challans?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">No delivery challans generated yet.</td>
                </tr>
              ) : (
                transactions?.delivery_challans?.map((dc: any) => (
                  <tr key={dc.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => navigate('/sales/delivery-challans')}>
                    <td className="py-3 px-4 font-mono font-bold text-brand-600">{dc.challan_number}</td>
                    <td className="py-3 px-4 text-slate-600">{formatDate(dc.date)}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{dc.type}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{dc.vehicle_number || '-'}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                        {dc.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Customer Modal */}
      {isEditModalOpen && (
        <CustomerModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSuccess={fetchCustomerData}
          initialCustomer={customer}
        />
      )}
    </div>
  );
};
