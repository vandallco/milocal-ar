"use client";

import React from 'react';
import { Card } from '@/components/ui/card';

interface AdminFinanceWidgetProps {
  revenueToday: number;
  totalSalesToday: number;
  ordersToday: number;
  historicalRevenue: number;
  mrr: number;
  salesLast7Days: { date: string; cpa: number; total: number; orders: number }[];
}

/**
 * FIX-24b: Widget de Finanzas y GMV para el War Room Admin
 */
export default function AdminFinanceWidget({ 
  revenueToday, 
  totalSalesToday, 
  ordersToday, 
  historicalRevenue, 
  mrr, 
  salesLast7Days 
}: AdminFinanceWidgetProps) {
  
  const totalGMVWeek = salesLast7Days.reduce((a, b) => a + b.total, 0);

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white border border-slate-100 p-8 rounded-[2.5rem] shadow-sm relative overflow-hidden group hover:scale-[1.02] transition-all">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full -mr-12 -mt-12 group-hover:scale-150 transition-transform"></div>
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3">Tus Ingresos Hoy</p>
          <p className="text-4xl font-black text-[#7CB9E8]">${revenueToday.toLocaleString('es-AR')}</p>
          <p className="text-[10px] font-bold text-slate-400 mt-4 uppercase">Fee CPA Retenido</p>
        </div>
        
        <div className="bg-slate-950 text-white p-8 rounded-[2.5rem] shadow-xl relative overflow-hidden group hover:scale-[1.02] transition-all">
          <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-12 -mt-12"></div>
          <p className="text-[10px] font-black uppercase text-[#7CB9E8] tracking-widest mb-3">MRR (Suscripciones)</p>
          <p className="text-4xl font-black">${mrr.toLocaleString('es-AR')}</p>
          <p className="text-[10px] font-bold text-white/40 mt-4 uppercase">Recurrencia Mayorista</p>
        </div>

        <div className="bg-white border border-slate-100 p-8 rounded-[2.5rem] shadow-sm">
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3">GMV Red (Hoy)</p>
          <p className="text-4xl font-black text-slate-900">${totalSalesToday.toLocaleString('es-AR')}</p>
          <div className="flex items-center gap-2 mt-4">
            <span className="text-[10px] font-bold text-[#7CB9E8] bg-[#F0F7FF] px-2 py-1 rounded">{ordersToday} PEDIDOS</span>
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-8 rounded-[2.5rem] shadow-sm">
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3">Histórico Plataforma</p>
          <p className="text-4xl font-black text-slate-900">${historicalRevenue.toLocaleString('es-AR')}</p>
          <p className="text-[10px] font-bold text-slate-400 mt-4 uppercase">CPA Acumulado</p>
        </div>
      </div>

      {/* GRÁFICO DE VENTAS 7 DÍAS */}
      <section className="bg-white border border-slate-100 p-10 rounded-[3rem] shadow-sm">
         <div className="flex justify-between items-end mb-10">
            <div>
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Crecimiento de la Red</h3>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">�sltimos 7 días de operación</p>
            </div>
            <div className="text-right">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">TOTAL GMV SEMANA</p>
             <p className="text-2xl font-black text-slate-950">${totalGMVWeek.toLocaleString('es-AR')}</p>
            </div>
         </div>
         <div className="h-64 flex items-end gap-4 px-2">
            {salesLast7Days.map((dia, i) => {
              const maxTotal = Math.max(...salesLast7Days.map(d => d.total), 1);
              const height = (dia.total / maxTotal) * 100;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-4 group">
                   <div className="relative w-full h-full flex flex-col justify-end">
                      <div 
                        className={`w-full rounded-2xl transition-all duration-1000 relative ${i === 6 ? 'bg-[#7CB9E8] shadow-lg shadow-[#7CB9E8]/20' : 'bg-slate-100 group-hover:bg-slate-200'}`}
                        style={{ height: `${height}%` }}
                      >
                        {dia.total > 0 && (
                          <div className="absolute -top-10 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[9px] font-black px-2 py-1 rounded whitespace-nowrap z-10 shadow-xl">
                            ${dia.total.toLocaleString()}
                          </div>
                        )}
                      </div>
                   </div>
                   <span className={`text-[10px] font-black uppercase tracking-tighter ${i === 6 ? 'text-[#00275B]' : 'text-slate-400'}`}>
                     {new Date(dia.date + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'short' })}
                   </span>
                </div>
              )
            })}
         </div>
      </section>
    </div>
  );
}

