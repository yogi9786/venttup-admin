import React, { useState, useEffect } from 'react';
import { Warehouse as WarehouseIcon, Plus, MapPin, Phone, User, CheckCircle2 } from 'lucide-react';
import { api } from '../../../api/client';
import { Warehouse } from '../../../types';
import { useToast } from '../../../context/ToastContext';

export const WarehouseList: React.FC = () => {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const toast = useToast();

  const fetchWarehouses = async () => {
    setIsLoading(true);
    try {
      const res = await api.getWarehouses();
      setWarehouses(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load warehouses');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWarehouses();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <WarehouseIcon className="w-4 h-4 text-emerald-600" />
            <span>Locations & Multi-facility</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Factory Warehouses</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Physical stock locations, raw material yards, and finished goods dispatch bays
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {warehouses.map((wh) => (
          <div
            key={wh.id}
            className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                    <WarehouseIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{wh.name}</h3>
                    <span className="font-mono text-[10.5px] text-slate-400 font-semibold">{wh.code}</span>
                  </div>
                </div>
                {wh.is_primary && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-brand-50 text-brand-700 border border-brand-200">
                    Primary Plant
                  </span>
                )}
              </div>

              <div className="space-y-2 mt-4 text-xs text-slate-600">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <span>{wh.address || 'Industrial Zone'}, {wh.city}, {wh.state}</span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Manager: <strong className="text-slate-800">{wh.manager_name || 'Plant Supervisor'}</strong></span>
                </div>
                {wh.manager_phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{wh.manager_phone}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="inline-flex items-center text-emerald-700 font-semibold text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Active Storage Hub
              </span>
              <span className="text-[11px] text-slate-400 font-medium">B2B Manufacturing</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
