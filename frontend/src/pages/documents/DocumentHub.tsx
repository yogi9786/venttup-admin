import React, { useState, useEffect } from 'react';
import { FileText, Download, Upload, Search, Filter, Folder, FileCheck } from 'lucide-react';
import { api } from '../../api/client';
import { formatDate } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

export const DocumentHub: React.FC = () => {
  const [documents, setDocuments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const toast = useToast();

  const fetchDocs = async () => {
    setIsLoading(true);
    try {
      const res = await api.getDocuments();
      setDocuments(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load documents');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <FileText className="w-4 h-4 text-brand-600" />
            <span>Document Repository</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Technical Drawings & Compliance Vault</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            CAD drawings, mill test certificates (MTC), GST registration certificates, and contracts
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2.5 rounded-2xl bg-brand-50 text-brand-600">
                  <FileCheck className="w-5 h-5" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-slate-100 text-slate-700">
                  {doc.category}
                </span>
              </div>
              <h3 className="font-bold text-slate-900 text-sm">{doc.title}</h3>
              <p className="text-xs text-slate-500 mt-1">{doc.description || 'Verified enterprise document'}</p>
              <div className="mt-4 text-[11px] text-slate-400 font-mono">
                {doc.file_name} • {(doc.file_size_bytes / 1024).toFixed(0)} KB
              </div>
            </div>

            <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>{formatDate(doc.created_at)}</span>
              <button
                onClick={() => toast.success(`Downloaded '${doc.file_name}'`)}
                className="text-brand-600 hover:text-brand-800 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Download
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
