import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  MoreVertical,
  Building2,
  Phone,
  Mail,
  Shield,
  Eye,
  Trash2,
  FileSpreadsheet,
  ArrowUpDown,
  CheckSquare,
  X
} from 'lucide-react';
import { api } from '../../../api/client';
import { Customer } from '../../../types';
import { formatCurrency, getStatusBadge } from '../../../utils/formatters';
import { CustomerModal } from './CustomerModal';
import { CustomerImportModal } from './CustomerImportModal';
import { ZohoSyncModal } from './ZohoSyncModal';
import { useToast } from '../../../context/ToastContext';

export const CustomerList: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [gstFilter, setGstFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isZohoModalOpen, setIsZohoModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const navigate = useNavigate();
  const toast = useToast();

  const fetchCustomers = async () => {
    setIsLoading(true);
    try {
      const res = await api.getCustomers({
        search: search || undefined,
        status_filter: statusFilter !== 'All' ? statusFilter : undefined,
        gst_treatment: gstFilter !== 'All' ? gstFilter : undefined,
      });
      setCustomers(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load customers');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchCustomers, 200);
    return () => clearTimeout(timer);
  }, [search, statusFilter, gstFilter]);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(customers.map((c) => c.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExportCSV = () => {
    if (customers.length === 0) {
      toast.error('No customer records to export');
      return;
    }
    const headers = [
      'Customer Code',
      'Company Name',
      'Contact Person',
      'Email',
      'Phone',
      'GST Treatment',
      'GSTIN',
      'PAN',
      'Place of Supply',
      'Payment Terms',
      'Credit Limit',
      'Receivables (INR)',
      'Status'
    ];

    const rows = customers.map((c) => [
      c.customer_code,
      `"${c.company_name}"`,
      `"${c.display_name || c.first_name}"`,
      c.email,
      c.work_phone || c.mobile || '',
      `"${c.gst_treatment || 'Registered'}"`,
      c.gstin || 'N/A',
      c.pan || 'N/A',
      `"${c.place_of_supply || ''}"`,
      c.payment_terms || 'Net 30',
      c.credit_limit,
      c.outstanding_receivable,
      c.status,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Venttup_Customers_Master_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Customer directory exported to CSV');
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      {/* Page Title & Actions Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <Users className="w-4 h-4 text-brand-600" />
            <span>Sales & Accounts CRM</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Enterprise Customers</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Manage B2B client master profiles, Indian GSTIN taxation, ledger receivables & bulk CSV import
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsZohoModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
            title="Sync Contacts & Leads from Zoho Books API"
          >
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            <span>Sync Zoho Books</span>
          </button>

          <button
            onClick={() => setIsImportModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-brand-600" />
            <span>Import CSV</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Customer</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-1 items-center space-x-3 max-w-md w-full">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by company, customer ID, email, GSTIN..."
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

        <div className="flex items-center space-x-2.5">
          <div className="flex items-center space-x-1.5 text-xs text-slate-500">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold">Status:</span>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          <select
            value={gstFilter}
            onChange={(e) => setGstFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
          >
            <option value="All">All GST Treatments</option>
            <option value="Registered Business - Regular">Registered Regular</option>
            <option value="Registered Business - Composition">Composition</option>
            <option value="Unregistered Business">Unregistered</option>
            <option value="Special Economic Zone (SEZ)">SEZ</option>
            <option value="Overseas / Export">Overseas</option>
          </select>
        </div>
      </div>

      {/* Main Customers Data Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={customers.length > 0 && selectedIds.length === customers.length}
                    onChange={handleSelectAll}
                    className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-3.5 w-3.5 cursor-pointer"
                  />
                </th>
                <th className="py-3.5 px-4">Company Name & ID</th>
                <th className="py-3.5 px-4">Primary Contact</th>
                <th className="py-3.5 px-4">GSTIN & Place of Supply</th>
                <th className="py-3.5 px-4 text-right">Outstanding Receivables</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <div>Loading customers...</div>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-600 text-sm">No customer accounts found</div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Add a new customer or import from your Zoho Books / CRM CSV file.
                    </p>
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const badge = getStatusBadge(c.status);
                  const isSelected = selectedIds.includes(c.id);

                  return (
                    <tr
                      key={c.id}
                      className={`hover:bg-slate-50/80 transition-colors group cursor-pointer ${
                        isSelected ? 'bg-sky-50/40' : ''
                      }`}
                      onClick={() => navigate(`/sales/customers/${c.id}`)}
                    >
                      {/* Select Checkbox */}
                      <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(c.id)}
                          className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-3.5 w-3.5 cursor-pointer"
                        />
                      </td>

                      {/* Company Name & Code */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 text-[13px] group-hover:text-brand-600 transition-colors">
                          {c.company_name}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <span className="px-1.5 py-0.2 rounded bg-slate-100 font-mono text-[10px] text-slate-600">
                            {c.customer_code}
                          </span>
                          {c.payment_terms && <span>• {c.payment_terms}</span>}
                        </div>
                      </td>

                      {/* Contact Info */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-700">
                          {c.display_name || `${c.first_name} ${c.last_name || ''}`}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center space-x-2 mt-0.5">
                          <span className="flex items-center gap-1 truncate max-w-[160px]">
                            <Mail className="w-3 h-3 text-slate-400" /> {c.email}
                          </span>
                          {c.work_phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3 text-slate-400" /> {c.work_phone}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* GST Details */}
                      <td className="py-3 px-4">
                        <div className="font-mono font-semibold text-slate-800 text-[11.5px]">
                          {c.gstin || <span className="text-slate-400 italic font-sans">Unregistered</span>}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {c.place_of_supply}
                        </div>
                      </td>

                      {/* Receivables */}
                      <td className="py-3 px-4 text-right">
                        <div className="font-bold text-slate-900 text-sm">
                          {formatCurrency(c.outstanding_receivable)}
                        </div>
                        <div className="text-[10.5px] text-slate-400 mt-0.5">
                          Limit: {formatCurrency(c.credit_limit)}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.bg} ${badge.text} ${badge.border}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${badge.dot}`}></span>
                          {c.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => navigate(`/sales/customers/${c.id}`)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-slate-100 transition-colors"
                          title="View 360 Profile & Statements"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <div>
            Showing <span className="font-bold text-slate-800">{customers.length}</span> enterprise customer accounts
          </div>
          <div className="text-slate-400 text-[11px]">Zoho Books & Indian GST B2B Compliant Master</div>
        </div>
      </div>

      {/* Customer Creation Modal */}
      <CustomerModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchCustomers}
      />

      {/* Customer CSV Import Modal */}
      <CustomerImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={fetchCustomers}
      />

      {/* Zoho Books Live Sync Modal */}
      <ZohoSyncModal
        isOpen={isZohoModalOpen}
        onClose={() => setIsZohoModalOpen(false)}
        onSuccess={fetchCustomers}
      />
    </div>
  );
};
