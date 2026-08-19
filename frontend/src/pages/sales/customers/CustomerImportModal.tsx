import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Building2,
  Trash2,
  Loader2
} from 'lucide-react';
import { api } from '../../../api/client';
import { useToast } from '../../../context/ToastContext';

interface CustomerImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ParsedCustomerRow {
  company_name: string;
  display_name?: string;
  salutation?: string;
  first_name: string;
  last_name?: string;
  email: string;
  work_phone?: string;
  mobile?: string;
  website?: string;
  gst_treatment: string;
  gstin?: string;
  pan?: string;
  place_of_supply: string;
  payment_terms: string;
  credit_limit: number;
  street1?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  shipping_street?: string;
  shipping_city?: string;
  shipping_state?: string;
  shipping_zip?: string;
  designation?: string;
  notes?: string;
  isValid: boolean;
  errors: string[];
}

export const CustomerImportModal: React.FC<CustomerImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedCustomerRow[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [activeStep, setActiveStep] = useState<'upload' | 'preview'>('upload');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toast = useToast();

  if (!isOpen) return null;

  // Download official Zoho-standard sample CSV template
  const handleDownloadSampleCSV = () => {
    const headers = [
      'Company Name',
      'Customer Display Name',
      'Salutation',
      'First Name',
      'Last Name',
      'Email',
      'Work Phone',
      'Mobile',
      'Website',
      'GST Treatment',
      'GSTIN',
      'PAN',
      'Place of Supply',
      'Payment Terms',
      'Credit Limit',
      'Billing Street',
      'Billing City',
      'Billing State',
      'Billing Zip',
      'Shipping Street',
      'Shipping City',
      'Shipping State',
      'Shipping Zip',
      'Contact Designation',
      'Notes',
    ];

    const sampleData = [
      [
        'Tata Motors Commercial Vehicles Ltd',
        'Tata Motors CV',
        'Mr.',
        'Sunil',
        'Kulkarni',
        's.kulkarni@tatamotors.com',
        '020-66131000',
        '+91 98220 12345',
        'https://tatamotors.com',
        'Registered Business - Regular',
        '27AAACT2727Q1ZW',
        'AAACT2727Q',
        'Maharashtra (27)',
        'Net 30',
        '1000000',
        'Plot 10, Pimpri Industrial Belt',
        'Pune',
        'Maharashtra',
        '411018',
        'Plot 10, Pimpri Industrial Belt',
        'Pune',
        'Maharashtra',
        '411018',
        'Procurement Head',
        'High volume tier 1 OEM customer',
      ],
      [
        'Bharat Forge Precision Division',
        'Bharat Forge',
        'Ms.',
        'Ananya',
        'Deshmukh',
        'ananya.d@bharatforge.com',
        '020-67042000',
        '+91 98900 98765',
        'https://bharatforge.com',
        'Registered Business - Regular',
        '27AAACB1234G1Z5',
        'AAACB1234G',
        'Maharashtra (27)',
        'Net 45',
        '2500000',
        'Mundhwa Industrial Area',
        'Pune',
        'Maharashtra',
        '411036',
        'Mundhwa Industrial Area',
        'Pune',
        'Maharashtra',
        '411036',
        'Supply Chain VP',
        'Forging components customer',
      ],
      [
        'Mahindra Heavy Engines Ltd',
        'Mahindra Heavy Engines',
        'Mr.',
        'Rajesh',
        'Verma',
        'r.verma@mahindra.com',
        '02135-667700',
        '+91 98110 55443',
        'https://mahindra.com',
        'Special Economic Zone (SEZ)',
        '27AAACM0000N1Z2',
        'AAACM0000N',
        'Maharashtra (27)',
        'Net 60',
        '3000000',
        'Chakan SEZ Phase II',
        'Pune',
        'Maharashtra',
        '410501',
        'Chakan SEZ Phase II',
        'Pune',
        'Maharashtra',
        '410501',
        'General Manager Ops',
        'SEZ zero-rated GST account',
      ],
    ];

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...sampleData.map((row) => row.map((v) => `"${v}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'Venttup_Zoho_Customers_Import_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Sample CSV template downloaded');
  };

  // Robust CSV parser supporting quotes, commas, newlines
  const parseCSVText = (text: string): string[][] => {
    const lines: string[][] = [];
    let currentRow: string[] = [];
    let currentCell = '';
    let insideQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const nextChar = text[i + 1];

      if (char === '"') {
        if (insideQuotes && nextChar === '"') {
          currentCell += '"';
          i++; // Skip escaped quote
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === ',' && !insideQuotes) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if ((char === '\r' || char === '\n') && !insideQuotes) {
        if (char === '\r' && nextChar === '\n') i++;
        currentRow.push(currentCell.trim());
        if (currentRow.some((c) => c.length > 0)) {
          lines.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }

    if (currentCell.length > 0 || currentRow.length > 0) {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c.length > 0)) {
        lines.push(currentRow);
      }
    }

    return lines;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const processFile = (selectedFile: File) => {
    if (!selectedFile.name.endsWith('.csv')) {
      toast.error('Please upload a valid .csv file');
      return;
    }

    setFile(selectedFile);
    setIsParsing(true);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = evt.target?.result as string;
        const rows = parseCSVText(text);

        if (rows.length < 2) {
          toast.error('CSV file is empty or missing headers');
          setIsParsing(false);
          return;
        }

        const rawHeaders = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
        const dataRows = rows.slice(1);

        // Helper to find column index with various aliases
        const findCol = (aliases: string[]) => {
          return rawHeaders.findIndex((h) =>
            aliases.some((a) => h.includes(a.replace(/[^a-z0-9]/g, '')))
          );
        };

        const colCompany = findCol(['companyname', 'company', 'client', 'customer']);
        const colDisplay = findCol(['customerdisplayname', 'displayname', 'display']);
        const colSalutation = findCol(['salutation', 'title']);
        const colFirstName = findCol(['firstname', 'contactname', 'name', 'primarycontact']);
        const colLastName = findCol(['lastname', 'surname']);
        const colEmail = findCol(['email', 'customeremail', 'mail']);
        const colWorkPhone = findCol(['workphone', 'phone', 'telephone']);
        const colMobile = findCol(['mobile', 'cell', 'cellphone']);
        const colWebsite = findCol(['website', 'url', 'web']);
        const colGstTreatment = findCol(['gsttreatment', 'treatment', 'gsttype']);
        const colGstin = findCol(['gstin', 'gst', 'taxnumber', 'gstno']);
        const colPan = findCol(['pan', 'panno']);
        const colPlaceOfSupply = findCol(['placeofsupply', 'pos', 'supplystate']);
        const colPaymentTerms = findCol(['paymentterms', 'terms', 'term']);
        const colCreditLimit = findCol(['creditlimit', 'limit']);
        const colStreet = findCol(['billingstreet', 'street', 'address', 'billingaddress']);
        const colCity = findCol(['billingcity', 'city']);
        const colState = findCol(['billingstate', 'state']);
        const colZip = findCol(['billingzip', 'zipcode', 'pincode', 'postalcode', 'zip']);
        const colShippingStreet = findCol(['shippingstreet', 'shippingaddress']);
        const colShippingCity = findCol(['shippingcity']);
        const colShippingState = findCol(['shippingstate']);
        const colShippingZip = findCol(['shippingzip', 'shippingpin']);
        const colDesignation = findCol(['contactdesignation', 'designation', 'role']);
        const colNotes = findCol(['notes', 'remarks', 'description']);

        const parsed: ParsedCustomerRow[] = dataRows.map((row) => {
          const errors: string[] = [];
          const company_name = colCompany !== -1 ? row[colCompany] : row[0] || '';
          const email = colEmail !== -1 ? row[colEmail] : '';
          const first_name = colFirstName !== -1 ? row[colFirstName] : 'Manager';

          if (!company_name) {
            errors.push('Missing Company Name');
          }

          if (!email || !email.includes('@')) {
            errors.push('Invalid or Missing Email');
          }

          const gstin = colGstin !== -1 ? row[colGstin]?.toUpperCase() : '';
          if (gstin && gstin.length !== 15) {
            errors.push('GSTIN should be 15 characters');
          }

          return {
            company_name: company_name.trim(),
            display_name: colDisplay !== -1 && row[colDisplay] ? row[colDisplay].trim() : company_name.trim(),
            salutation: colSalutation !== -1 ? row[colSalutation]?.trim() : 'Mr.',
            first_name: first_name.trim() || 'Client Contact',
            last_name: colLastName !== -1 ? row[colLastName]?.trim() : '',
            email: email.trim().toLowerCase(),
            work_phone: colWorkPhone !== -1 ? row[colWorkPhone]?.trim() : '',
            mobile: colMobile !== -1 ? row[colMobile]?.trim() : '',
            website: colWebsite !== -1 ? row[colWebsite]?.trim() : '',
            gst_treatment: colGstTreatment !== -1 && row[colGstTreatment] ? row[colGstTreatment].trim() : 'Registered Business - Regular',
            gstin: gstin || undefined,
            pan: colPan !== -1 ? row[colPan]?.toUpperCase().trim() : (gstin ? gstin.substring(2, 12) : undefined),
            place_of_supply: colPlaceOfSupply !== -1 && row[colPlaceOfSupply] ? row[colPlaceOfSupply].trim() : 'Maharashtra (27)',
            payment_terms: colPaymentTerms !== -1 && row[colPaymentTerms] ? row[colPaymentTerms].trim() : 'Net 30',
            credit_limit: colCreditLimit !== -1 && !isNaN(Number(row[colCreditLimit])) ? Number(row[colCreditLimit]) : 500000,
            street1: colStreet !== -1 ? row[colStreet]?.trim() : 'Industrial Area',
            city: colCity !== -1 ? row[colCity]?.trim() : 'Pune',
            state: colState !== -1 ? row[colState]?.trim() : 'Maharashtra',
            zip_code: colZip !== -1 ? row[colZip]?.trim() : '411001',
            shipping_street: colShippingStreet !== -1 ? row[colShippingStreet]?.trim() : undefined,
            shipping_city: colShippingCity !== -1 ? row[colShippingCity]?.trim() : undefined,
            shipping_state: colShippingState !== -1 ? row[colShippingState]?.trim() : undefined,
            shipping_zip: colShippingZip !== -1 ? row[colShippingZip]?.trim() : undefined,
            designation: colDesignation !== -1 ? row[colDesignation]?.trim() : 'Procurement Manager',
            notes: colNotes !== -1 ? row[colNotes]?.trim() : undefined,
            isValid: errors.length === 0,
            errors,
          };
        });

        setParsedRows(parsed);
        setActiveStep('preview');
        toast.success(`Parsed ${parsed.length} rows from CSV`);
      } catch (err) {
        console.error(err);
        toast.error('Failed to parse CSV file');
      } finally {
        setIsParsing(false);
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleRemoveRow = (index: number) => {
    setParsedRows((prev) => prev.filter((_, i) => i !== index));
  };

  const handleExecuteImport = async () => {
    const validRows = parsedRows.filter((r) => r.isValid);
    if (validRows.length === 0) {
      toast.error('No valid rows available to import');
      return;
    }

    setIsImporting(true);

    try {
      const payload = validRows.map((r) => ({
        customer_type: 'Business',
        salutation: r.salutation || 'Mr.',
        first_name: r.first_name,
        last_name: r.last_name || '',
        company_name: r.company_name,
        display_name: r.display_name || r.company_name,
        email: r.email,
        work_phone: r.work_phone,
        mobile: r.mobile,
        website: r.website,
        gst_treatment: r.gst_treatment,
        gstin: r.gstin,
        pan: r.pan,
        place_of_supply: r.place_of_supply,
        currency: 'INR',
        payment_terms: r.payment_terms,
        credit_limit: r.credit_limit,
        status: 'Active',
        notes: r.notes,
        addresses: [
          {
            address_type: 'Billing',
            street1: r.street1 || 'Main Industrial Belt',
            city: r.city || 'Pune',
            state: r.state || 'Maharashtra',
            state_code: '27',
            zip_code: r.zip_code || '411001',
            country: 'India',
            is_default: true,
          },
          ...(r.shipping_street
            ? [
                {
                  address_type: 'Shipping',
                  street1: r.shipping_street,
                  city: r.shipping_city || r.city || 'Pune',
                  state: r.shipping_state || r.state || 'Maharashtra',
                  state_code: '27',
                  zip_code: r.shipping_zip || r.zip_code || '411001',
                  country: 'India',
                  is_default: false,
                },
              ]
            : []),
        ],
        contacts: [
          {
            salutation: r.salutation || 'Mr.',
            first_name: r.first_name,
            last_name: r.last_name || '',
            email: r.email,
            work_phone: r.work_phone,
            mobile: r.mobile,
            designation: r.designation || 'Key Contact',
            is_primary: true,
          },
        ],
      }));

      const res = await api.importCustomersCSV(payload);
      toast.success(`Successfully imported ${res.data.imported_count} customer accounts`);
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.detail || 'Failed to complete CSV import');
    } finally {
      setIsImporting(false);
    }
  };

  const validCount = parsedRows.filter((r) => r.isValid).length;
  const invalidCount = parsedRows.length - validCount;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-5xl w-full my-8 overflow-hidden animate-fade-in flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Import Customers (Zoho Books / CRM CSV)</h2>
              <p className="text-xs text-slate-500">
                Bulk upload B2B client accounts, GSTIN master data, billing & shipping records
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Upload View */}
        {activeStep === 'upload' && (
          <div className="p-8 space-y-6 overflow-y-auto flex-1">
            {/* Download Template Banner */}
            <div className="p-4 rounded-2xl bg-brand-50/60 border border-brand-100 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-brand-600 text-white shadow-xs">
                  <Download className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-xs">Need the CSV Column Structure?</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Download pre-formatted Zoho-standard template with sample Indian GST & Address data
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownloadSampleCSV}
                className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-brand-700 border border-brand-200 text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Sample Template</span>
              </button>
            </div>

            {/* Drag & Drop Box */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 hover:border-brand-500 rounded-3xl p-10 text-center cursor-pointer transition-all bg-slate-50/50 hover:bg-brand-50/20 group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleFileChange}
              />
              <div className="w-14 h-14 rounded-2xl bg-white shadow-md border border-slate-200/80 text-brand-600 flex items-center justify-center mx-auto mb-3 group-hover:scale-105 transition-transform">
                <Upload className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">
                {file ? file.name : 'Click or Drag & Drop your Customer CSV File'}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Supports standard comma-separated (.csv) spreadsheets exported from Zoho Books, CRM, Tally or Excel
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200/60 text-slate-600 text-[11px] font-semibold">
                Maximum 500 customers per batch
              </div>
            </div>

            {/* Instructions list */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60 text-xs space-y-2 text-slate-600">
              <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">
                Zoho CSV Import Guidelines:
              </span>
              <ul className="list-disc list-inside space-y-1 text-[11.5px]">
                <li><b>Company Name</b> and <b>Email Address</b> are required for all accounts.</li>
                <li>GSTIN will be auto-capitalized and PAN extracted automatically if provided.</li>
                <li>Duplicate emails will automatically update existing customer records with fresh addresses.</li>
              </ul>
            </div>
          </div>
        )}

        {/* Step 2: Live Preview & Validation Table */}
        {activeStep === 'preview' && (
          <div className="p-6 space-y-4 overflow-y-auto flex-1 flex flex-col">
            {/* Summary Bar */}
            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <div className="flex items-center space-x-3 text-xs">
                <span className="font-bold text-slate-700">Total Rows: {parsedRows.length}</span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 text-[11px]">
                  <CheckCircle2 className="w-3 h-3" /> {validCount} Ready to Import
                </span>
                {invalidCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-200 text-[11px]">
                    <AlertTriangle className="w-3 h-3" /> {invalidCount} Contain Errors
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    setFile(null);
                    setParsedRows([]);
                    setActiveStep('upload');
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Re-upload File
                </button>
              </div>
            </div>

            {/* Preview Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden flex-1 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                    <th className="py-2.5 px-3 w-8">#</th>
                    <th className="py-2.5 px-3">Company & Display Name</th>
                    <th className="py-2.5 px-3">Contact Person & Email</th>
                    <th className="py-2.5 px-3">GSTIN & Place of Supply</th>
                    <th className="py-2.5 px-3">Billing Address</th>
                    <th className="py-2.5 px-3">Terms & Limit</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-center w-10">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {parsedRows.map((row, idx) => (
                    <tr
                      key={idx}
                      className={!row.isValid ? 'bg-rose-50/40' : 'hover:bg-slate-50/80'}
                    >
                      <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{row.company_name}</div>
                        <div className="text-[10.5px] text-slate-500">{row.display_name}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800">
                          {row.salutation} {row.first_name} {row.last_name}
                        </div>
                        <div className="text-[10.5px] text-slate-500">{row.email}</div>
                        {row.work_phone && <div className="text-[10px] text-slate-400">{row.work_phone}</div>}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-mono font-semibold text-slate-800">
                          {row.gstin || <span className="text-slate-400 italic">Unregistered</span>}
                        </div>
                        <div className="text-[10.5px] text-slate-500">{row.place_of_supply}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        <div>{row.street1}</div>
                        <div className="text-[10.5px] text-slate-500">
                          {row.city}, {row.state} - {row.zip_code}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800">{row.payment_terms}</div>
                        <div className="text-[10.5px] text-slate-500">Limit: ₹{row.credit_limit.toLocaleString('en-IN')}</div>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {row.isValid ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Valid
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 cursor-help"
                            title={row.errors.join(', ')}
                          >
                            {row.errors[0]}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(idx)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition-colors"
                          title="Remove row"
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
        )}

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            {activeStep === 'preview'
              ? `Ready to import ${validCount} valid B2B customer records.`
              : 'Select CSV or Excel exported customer sheet.'}
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {activeStep === 'preview' && (
              <button
                type="button"
                onClick={handleExecuteImport}
                disabled={isImporting || validCount === 0}
                className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
              >
                {isImporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Import {validCount} Customers</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
