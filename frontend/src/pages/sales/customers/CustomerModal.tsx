import React, { useState } from 'react';
import {
  X,
  Building2,
  User,
  Mail,
  Phone,
  MapPin,
  Shield,
  Check,
  Globe,
  Plus,
  Trash2,
  Copy,
  CreditCard,
  FileText
} from 'lucide-react';
import { api } from '../../../api/client';
import { useToast } from '../../../context/ToastContext';

interface CustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialCustomer?: any;
}

interface ContactPersonItem {
  salutation: string;
  first_name: string;
  last_name: string;
  email: string;
  work_phone: string;
  mobile: string;
  designation: string;
  department: string;
  is_primary: boolean;
}

export const CustomerModal: React.FC<CustomerModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialCustomer,
}) => {
  const toast = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'gst' | 'address' | 'contacts' | 'notes'>('general');

  const [formData, setFormData] = useState({
    customer_type: initialCustomer?.customer_type || 'Business',
    company_name: initialCustomer?.company_name || '',
    display_name: initialCustomer?.display_name || '',
    salutation: initialCustomer?.salutation || 'Mr.',
    first_name: initialCustomer?.first_name || '',
    last_name: initialCustomer?.last_name || '',
    email: initialCustomer?.email || '',
    work_phone: initialCustomer?.work_phone || '',
    mobile: initialCustomer?.mobile || '',
    website: initialCustomer?.website || '',
    gst_treatment: initialCustomer?.gst_treatment || 'Registered Business - Regular',
    gstin: initialCustomer?.gstin || '',
    pan: initialCustomer?.pan || '',
    place_of_supply: initialCustomer?.place_of_supply || 'Maharashtra (27)',
    currency: initialCustomer?.currency || 'INR',
    payment_terms: initialCustomer?.payment_terms || 'Net 30',
    credit_limit: initialCustomer?.credit_limit || 500000,
    status: initialCustomer?.status || 'Active',
    portal_access: initialCustomer?.portal_access || false,
    notes: initialCustomer?.notes || '',

    // Billing Address
    billing_street1: initialCustomer?.addresses?.[0]?.street1 || '',
    billing_street2: initialCustomer?.addresses?.[0]?.street2 || '',
    billing_city: initialCustomer?.addresses?.[0]?.city || 'Pune',
    billing_state: initialCustomer?.addresses?.[0]?.state || 'Maharashtra',
    billing_zip_code: initialCustomer?.addresses?.[0]?.zip_code || '411001',
    billing_country: initialCustomer?.addresses?.[0]?.country || 'India',

    // Shipping Address
    shipping_street1: initialCustomer?.addresses?.[1]?.street1 || '',
    shipping_street2: initialCustomer?.addresses?.[1]?.street2 || '',
    shipping_city: initialCustomer?.addresses?.[1]?.city || 'Pune',
    shipping_state: initialCustomer?.addresses?.[1]?.state || 'Maharashtra',
    shipping_zip_code: initialCustomer?.addresses?.[1]?.zip_code || '411001',
    shipping_country: initialCustomer?.addresses?.[1]?.country || 'India',
  });

  const [contacts, setContacts] = useState<ContactPersonItem[]>(
    initialCustomer?.contacts?.length
      ? initialCustomer.contacts
      : [
          {
            salutation: 'Mr.',
            first_name: '',
            last_name: '',
            email: '',
            work_phone: '',
            mobile: '',
            designation: 'Key Account Manager',
            department: 'Procurement',
            is_primary: true,
          },
        ]
  );

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === 'company_name' && !prev.display_name) {
        updated.display_name = value;
      }
      if (name === 'gstin' && value.length >= 12 && !prev.pan) {
        // Auto-extract PAN from GSTIN (characters 3-12)
        updated.pan = value.substring(2, 12).toUpperCase();
      }
      return updated;
    });
  };

  const handleCopyBillingToShipping = () => {
    setFormData((prev) => ({
      ...prev,
      shipping_street1: prev.billing_street1,
      shipping_street2: prev.billing_street2,
      shipping_city: prev.billing_city,
      shipping_state: prev.billing_state,
      shipping_zip_code: prev.billing_zip_code,
      shipping_country: prev.billing_country,
    }));
    toast.success('Billing address copied to shipping address');
  };

  const handleAddContact = () => {
    setContacts((prev) => [
      ...prev,
      {
        salutation: 'Mr.',
        first_name: '',
        last_name: '',
        email: '',
        work_phone: '',
        mobile: '',
        designation: '',
        department: '',
        is_primary: false,
      },
    ]);
  };

  const handleRemoveContact = (index: number) => {
    if (contacts.length <= 1) return;
    setContacts((prev) => prev.filter((_, i) => i !== index));
  };

  const handleContactChange = (index: number, field: keyof ContactPersonItem, val: any) => {
    setContacts((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: val } : c))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const payload = {
        customer_type: formData.customer_type,
        company_name: formData.company_name,
        display_name: formData.display_name || formData.company_name,
        salutation: formData.salutation,
        first_name: formData.first_name || 'Client',
        last_name: formData.last_name || '',
        email: formData.email,
        work_phone: formData.work_phone,
        mobile: formData.mobile,
        website: formData.website,
        gst_treatment: formData.gst_treatment,
        gstin: formData.gstin ? formData.gstin.toUpperCase().trim() : undefined,
        pan: formData.pan ? formData.pan.toUpperCase().trim() : undefined,
        place_of_supply: formData.place_of_supply,
        currency: formData.currency,
        payment_terms: formData.payment_terms,
        credit_limit: Number(formData.credit_limit),
        status: formData.status,
        portal_access: formData.portal_access,
        notes: formData.notes,
        addresses: [
          {
            address_type: 'Billing',
            street1: formData.billing_street1 || 'Main Industrial Area',
            street2: formData.billing_street2 || undefined,
            city: formData.billing_city || 'Pune',
            state: formData.billing_state || 'Maharashtra',
            zip_code: formData.billing_zip_code || '411001',
            country: formData.billing_country || 'India',
            is_default: true,
          },
          ...(formData.shipping_street1
            ? [
                {
                  address_type: 'Shipping',
                  street1: formData.shipping_street1,
                  street2: formData.shipping_street2 || undefined,
                  city: formData.shipping_city || formData.billing_city || 'Pune',
                  state: formData.shipping_state || formData.billing_state || 'Maharashtra',
                  zip_code: formData.shipping_zip_code || formData.billing_zip_code || '411001',
                  country: formData.shipping_country || 'India',
                  is_default: false,
                },
              ]
            : []),
        ],
        contacts: contacts.filter((c) => c.first_name || c.email).map((c) => ({
          salutation: c.salutation,
          first_name: c.first_name || formData.first_name || 'Manager',
          last_name: c.last_name,
          email: c.email || formData.email,
          work_phone: c.work_phone,
          mobile: c.mobile,
          designation: c.designation,
          department: c.department,
          is_primary: c.is_primary,
        })),
      };

      if (initialCustomer?.id) {
        await api.updateCustomer(initialCustomer.id, payload);
        toast.success(`Customer '${formData.company_name}' updated successfully`);
      } else {
        await api.createCustomer(payload);
        toast.success(`Customer '${formData.company_name}' created successfully`);
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to save customer account');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full my-8 overflow-hidden animate-fade-in flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-brand-50 text-brand-600 border border-brand-100">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {initialCustomer ? 'Edit Customer Profile' : 'Add New Customer (Zoho Standard)'}
              </h2>
              <p className="text-xs text-slate-500">
                Configure B2B master account, GSTIN taxation, multiple addresses & contacts
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation (Zoho Form Tabs) */}
        <div className="flex items-center space-x-1 px-6 pt-3 border-b border-slate-100 bg-slate-50/30 overflow-x-auto">
          {[
            { id: 'general', label: 'Primary Details', icon: Building2 },
            { id: 'gst', label: 'GST & Financials', icon: Shield },
            { id: 'address', label: 'Address Master', icon: MapPin },
            { id: 'contacts', label: `Contact Persons (${contacts.length})`, icon: User },
            { id: 'notes', label: 'Remarks & Portal', icon: FileText },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 rounded-t-lg transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'border-brand-600 text-brand-600 bg-white shadow-2xs'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-6 flex-1">
          {/* TAB 1: General Info */}
          {activeTab === 'general' && (
            <div className="space-y-4">
              {/* Customer Type */}
              <div className="flex items-center space-x-4 pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Customer Type:</span>
                <label className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="customer_type"
                    value="Business"
                    checked={formData.customer_type === 'Business'}
                    onChange={handleChange}
                    className="text-brand-600 focus:ring-brand-500"
                  />
                  <span>Business (B2B / OEM / Corporate)</span>
                </label>
                <label className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="customer_type"
                    value="Individual"
                    checked={formData.customer_type === 'Individual'}
                    onChange={handleChange}
                    className="text-brand-600 focus:ring-brand-500"
                  />
                  <span>Individual / Consumer</span>
                </label>
              </div>

              {/* Company & Display Name */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    name="company_name"
                    value={formData.company_name}
                    onChange={handleChange}
                    placeholder="e.g. Bharat Forge Precision Division"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Display Name</label>
                  <input
                    type="text"
                    name="display_name"
                    value={formData.display_name}
                    onChange={handleChange}
                    placeholder="e.g. Bharat Forge"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                </div>
              </div>

              {/* Primary Contact Person Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Salutation</label>
                  <select
                    name="salutation"
                    value={formData.salutation}
                    onChange={handleChange}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
                  >
                    <option>Mr.</option>
                    <option>Ms.</option>
                    <option>Mrs.</option>
                    <option>Dr.</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    First Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    placeholder="Sunil"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name</label>
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleChange}
                    placeholder="Kulkarni"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              {/* Contact Methods */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Work Email <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="accounts@tatamotors.com"
                      className="w-full pl-8.5 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Work Phone</label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      name="work_phone"
                      value={formData.work_phone}
                      onChange={handleChange}
                      placeholder="020-66131000"
                      className="w-full pl-8.5 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile</label>
                  <input
                    type="text"
                    name="mobile"
                    value={formData.mobile}
                    onChange={handleChange}
                    placeholder="+91 98220 12345"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              {/* Website & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Website URL</label>
                  <div className="relative">
                    <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      name="website"
                      value={formData.website}
                      onChange={handleChange}
                      placeholder="https://tatamotors.com"
                      className="w-full pl-8.5 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Account Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Indian GST & Financials */}
          {activeTab === 'gst' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-brand-50/50 border border-brand-100 text-xs text-slate-700">
                <span className="font-bold text-brand-700">Indian GST Master Profile:</span> Configured for automatic CGST, SGST & IGST tax calculation across quotes and invoices.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">GST Treatment</label>
                  <select
                    name="gst_treatment"
                    value={formData.gst_treatment}
                    onChange={handleChange}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
                  >
                    <option>Registered Business - Regular</option>
                    <option>Registered Business - Composition</option>
                    <option>Unregistered Business</option>
                    <option>Overseas / Export</option>
                    <option>Special Economic Zone (SEZ)</option>
                    <option>Deemed Export</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN (15 Digits)</label>
                  <input
                    type="text"
                    name="gstin"
                    maxLength={15}
                    value={formData.gstin}
                    onChange={handleChange}
                    placeholder="27AAACT2727Q1ZW"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-900 uppercase focus:outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">PAN Number</label>
                  <input
                    type="text"
                    name="pan"
                    maxLength={10}
                    value={formData.pan}
                    onChange={handleChange}
                    placeholder="AAACT2727Q"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-900 uppercase focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Place of Supply</label>
                  <select
                    name="place_of_supply"
                    value={formData.place_of_supply}
                    onChange={handleChange}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
                  >
                    <option>Maharashtra (27)</option>
                    <option>Gujarat (24)</option>
                    <option>Karnataka (29)</option>
                    <option>Tamil Nadu (33)</option>
                    <option>Delhi (07)</option>
                    <option>Haryana (06)</option>
                    <option>Telangana (36)</option>
                    <option>Uttar Pradesh (09)</option>
                    <option>West Bengal (19)</option>
                    <option>Rajasthan (08)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Terms</label>
                  <select
                    name="payment_terms"
                    value={formData.payment_terms}
                    onChange={handleChange}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-500"
                  >
                    <option>Due on Receipt</option>
                    <option>Net 15</option>
                    <option>Net 30</option>
                    <option>Net 45</option>
                    <option>Net 60</option>
                    <option>Net 90</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Credit Limit (INR)</label>
                  <input
                    type="number"
                    name="credit_limit"
                    value={formData.credit_limit}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Address Master (Billing & Shipping) */}
          {activeTab === 'address' && (
            <div className="space-y-6">
              {/* Billing Address */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-brand-600" /> Billing Address
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address Line 1</label>
                  <input
                    type="text"
                    name="billing_street1"
                    value={formData.billing_street1}
                    onChange={handleChange}
                    placeholder="Plot No. 10, Industrial Estate"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      name="billing_city"
                      value={formData.billing_city}
                      onChange={handleChange}
                      placeholder="Pune"
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                    <input
                      type="text"
                      name="billing_state"
                      value={formData.billing_state}
                      onChange={handleChange}
                      placeholder="Maharashtra"
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">PIN / Zip Code</label>
                    <input
                      type="text"
                      name="billing_zip_code"
                      value={formData.billing_zip_code}
                      onChange={handleChange}
                      placeholder="411001"
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* Shipping Address */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Shipping / Plant Address
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyBillingToShipping}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-brand-600 border border-slate-200 text-[11px] font-semibold flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy from Billing
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Shipping Street Address</label>
                  <input
                    type="text"
                    name="shipping_street1"
                    value={formData.shipping_street1}
                    onChange={handleChange}
                    placeholder="Warehouse Gate 3, Plant 2"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      name="shipping_city"
                      value={formData.shipping_city}
                      onChange={handleChange}
                      placeholder="Pune"
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                    <input
                      type="text"
                      name="shipping_state"
                      value={formData.shipping_state}
                      onChange={handleChange}
                      placeholder="Maharashtra"
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">PIN / Zip Code</label>
                    <input
                      type="text"
                      name="shipping_zip_code"
                      value={formData.shipping_zip_code}
                      onChange={handleChange}
                      placeholder="411001"
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Contact Persons */}
          {activeTab === 'contacts' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Manage multiple secondary contact persons, procurement officers, and billing representatives.
                </span>
                <button
                  type="button"
                  onClick={handleAddContact}
                  className="px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 font-semibold text-xs flex items-center gap-1 border border-brand-200 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Contact Person
                </button>
              </div>

              {contacts.map((ct, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-xs">
                      Contact Person #{idx + 1} {ct.is_primary && '(Primary Contact)'}
                    </span>
                    {contacts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveContact(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">First Name</label>
                      <input
                        type="text"
                        value={ct.first_name}
                        onChange={(e) => handleContactChange(idx, 'first_name', e.target.value)}
                        placeholder="Ananya"
                        className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-brand-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Last Name</label>
                      <input
                        type="text"
                        value={ct.last_name}
                        onChange={(e) => handleContactChange(idx, 'last_name', e.target.value)}
                        placeholder="Deshmukh"
                        className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-brand-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Designation</label>
                      <input
                        type="text"
                        value={ct.designation}
                        onChange={(e) => handleContactChange(idx, 'designation', e.target.value)}
                        placeholder="Supply Chain Lead"
                        className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-brand-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email</label>
                      <input
                        type="email"
                        value={ct.email}
                        onChange={(e) => handleContactChange(idx, 'email', e.target.value)}
                        placeholder="ananya@tatamotors.com"
                        className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-brand-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Work Phone / Mobile</label>
                      <input
                        type="text"
                        value={ct.work_phone}
                        onChange={(e) => handleContactChange(idx, 'work_phone', e.target.value)}
                        placeholder="+91 98220 54321"
                        className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-brand-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 5: Notes & Portal */}
          {activeTab === 'notes' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Internal Remarks & Account Notes</label>
                <textarea
                  rows={4}
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Tier 1 automotive client. Requires delivery challan acknowledgment for each dispatched consignment..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-brand-500"
                />
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="portal_access"
                    checked={formData.portal_access}
                    onChange={(e) => setFormData((p) => ({ ...p, portal_access: e.target.checked }))}
                    className="h-4 w-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500"
                  />
                  <div>
                    <span className="font-bold text-slate-900 text-xs block">Enable Customer Self-Service Portal</span>
                    <span className="text-[11px] text-slate-500">
                      Allows customer to log in, view live manufacturing work orders, and download invoices
                    </span>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-[11px] text-slate-400">Indian GST & B2B Billing Compliant</span>
            </div>

            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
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
                    <span>{initialCustomer ? 'Update Customer' : 'Save Customer Master'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
