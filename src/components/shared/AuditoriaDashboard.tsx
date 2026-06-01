"use client";

import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  LineChart,
  Line
} from 'recharts';
import StatsWidget from './StatsWidget';
import { LABEL_CLASS, CHART_COLORS, BRAND } from '@/lib/design-tokens';

interface AuditData {
  views: number;
  inquiries: number;
  purchases: number;
  revenue: number;
  topProducts: Array<{ name: string; views: number; effectiveness: number }>;
  dailyActivity: Array<{ date: string; views: number; orders: number }>;
}

interface AuditoriaDashboardProps {
  role: 'MINORISTA' | 'MAYORISTA' | 'FABRICA' | 'ADMIN';
  data: AuditData;
}

const COLORS = Object.values(CHART_COLORS);

export default function AuditoriaDashboard({ role, data }: AuditoriaDashboardProps) {
  const effectiveness = data.views > 0 ? (data.purchases / data.views) * 100 : 0;

  return (
    <div className="space-y-10 pb-20">
      
      {/* Header Auditoría */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end bg-white p-8 rounded-panel shadow-sm border border-slate-50 gap-6">
        <div>
          <p className={`${LABEL_CLASS} text-slate-400 mb-2 italic tracking-[0.3em]`}>Data Intelligence �?� Auditoría Interna</p>
          <h1 className="text-5xl font-black text-slate-900 tracking-tighter italic uppercase">
            Panel <span className="text-[#7CB9E8]">Auditoría</span>
          </h1>
          <p className="text-slate-400 font-bold text-xs mt-2">Métricas de rendimiento para cuenta: <span className="text-slate-900 font-black">{role}</span></p>
        </div>
        <div className="flex flex-col items-end">
           <div className="bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-100 mb-2">
              <p className="text-[9px] font-black text-emerald-600 uppercase italic">Estado: Datos actualizados</p>
           </div>
           <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Motor: MiLocal.Ar Analytics</p>
        </div>
      </div>

      {/* KPIs de Rendimiento */}
      <StatsWidget 
        title="Impacto Comercial"
        stats={[
          { label: 'Visibilidad (Vistas)', value: data.views.toLocaleString(), icon: '👁️' },
          { label: 'Consultas B2B', value: data.inquiries.toLocaleString(), icon: '💬' },
          { label: 'Órdenes / Pedidos', value: data.purchases.toLocaleString(), icon: '📦' },
          { label: 'Efectividad de Venta', value: `${effectiveness.toFixed(1)}%`, icon: '📊' },
        ]}
        color="celeste"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        {/* Gráfico de Actividad Diaria */}
        <div className="bg-white border border-slate-100 rounded-modal p-8 shadow-sm flex flex-col h-[450px]">
          <div className="mb-8">
             <h3 className={`${LABEL_CLASS} text-slate-400 flex items-center gap-2`}>
               <span className="w-2 h-2 rounded-full bg-[#00275B]"></span>
               Actividad de los últimos 7 días
             </h3>
          </div>
          <div className="flex-1 w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.dailyActivity}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }} 
                  dy={10}
                />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '16px', 
                    border: 'none', 
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                    fontWeight: 'bold',
                    fontSize: '12px'
                  }}
                />
                <Line type="monotone" dataKey="views" stroke={BRAND.sky} strokeWidth={4} dot={{ r: 4, fill: BRAND.sky, strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} name="Vistas" />
                <Line type="monotone" dataKey="orders" stroke={BRAND.navy} strokeWidth={4} dot={{ r: 4, fill: BRAND.navy, strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} name="Pedidos" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Productos / Ofertas por Efectividad */}
        <div className="bg-primary text-white rounded-modal p-10 shadow-2xl flex flex-col relative overflow-hidden h-[450px]">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#7CB9E8]/10 rounded-full blur-2xl"></div>
          <div className="mb-8 relative z-10">
             <h3 className={`${LABEL_CLASS} text-[#7CB9E8] flex items-center gap-2`}>
               <span className="w-2 h-2 rounded-full bg-[#7CB9E8]"></span>
               Rendimiento por SKU / Oferta
             </h3>
             <p className="text-xs font-bold text-white/40 mt-1 uppercase italic">Ranking de efectividad pedidos/vistas</p>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar relative z-10">
             <div className="space-y-4">
                {data.topProducts.map((p, i) => (
                  <div key={i} className="bg-white/5 border border-white/5 p-4 rounded-2xl flex items-center justify-between group hover:bg-white/10 transition-all">
                     <div>
                        <p className={`${LABEL_CLASS} text-[#7CB9E8] mb-1`}>SKU {i+1}</p>
                        <p className="font-black text-sm uppercase truncate max-w-[150px]">{p.name}</p>
                     </div>
                     <div className="flex items-center gap-6">
                        <div className="text-right">
                           <p className="text-[8px] font-black text-white/30 uppercase">Vistas</p>
                           <p className="font-black text-xs">{p.views}</p>
                        </div>
                        <div className="text-right bg-[#7CB9E8]/20 px-3 py-1 rounded-lg ring-1 ring-[#7CB9E8]/30">
                           <p className={`${LABEL_CLASS} text-[#7CB9E8]`}>Efectividad</p>
                           <p className="font-black text-sm text-[#7CB9E8]">{(p.effectiveness * 100).toFixed(1)}%</p>
                        </div>
                     </div>
                  </div>
                ))}
                {data.topProducts.length === 0 && (
                  <div className="h-40 flex items-center justify-center text-center opacity-20">
                     <p className="font-black uppercase tracking-widest text-sm italic">Sin datos suficientes para el ranking</p>
                  </div>
                )}
             </div>
          </div>
        </div>

      </div>

      {/* Nota sobre protección de datos */}
      <div className="bg-slate-50 border border-slate-100 rounded-3xl p-6 flex items-center gap-4">
         <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-white text-xl shadow-lg">🛡️</div>
         <div>
            <p className={`${LABEL_CLASS} text-slate-900`}>Protección de Datos Internos</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase leading-relaxed">Esta auditoría utiliza datos reales de tu base de datos y no comparte información con Google Analytics ni terceros según tus políticas de privacidad.</p>
         </div>
      </div>

    </div>
  );
}

