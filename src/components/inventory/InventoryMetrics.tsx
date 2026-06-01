// src/components/inventory/InventoryMetrics.tsx
'use client';

import React from 'react';
import { TrendingUp, Package, AlertTriangle, DollarSign } from 'lucide-react';

export default function InventoryMetrics({ stats }: { stats: any }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
            <Package size={20} />
          </div>
          <span className="text-[10px] font-bold text-emerald-500 bg-emerald-50 px-2 py-1 rounded-lg">+12%</span>
        </div>
        <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Total SKUs</p>
        <h3 className="text-2xl font-black text-slate-900 mt-1">{stats.totalSkus}</h3>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
            <AlertTriangle size={20} />
          </div>
        </div>
        <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Bajo Stock</p>
        <h3 className="text-2xl font-black text-slate-900 mt-1">{stats.lowStockCount}</h3>
        <p className="text-[10px] text-amber-600 font-medium mt-1">Requiere atención inmediata</p>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <DollarSign size={20} />
          </div>
        </div>
        <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Valorización</p>
        <h3 className="text-2xl font-black text-slate-900 mt-1">${stats.totalValue.toLocaleString()}</h3>
        <p className="text-[10px] text-slate-400 font-medium mt-1">Precio de venta total</p>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <TrendingUp size={20} />
          </div>
        </div>
        <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Margen Promedio</p>
        <h3 className="text-2xl font-black text-slate-900 mt-1">{stats.avgMargin}%</h3>
        <p className="text-[10px] text-slate-400 font-medium mt-1">Basado en costo vs venta</p>
      </div>
    </div>
  );
}

