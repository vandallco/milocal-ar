"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Factory, 
  Calendar,
  ArrowUpRight,
  Target
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import ReceivedOrdersView from './ReceivedOrdersView';
import FabricaClientsView from './FabricaClientsView';
import RegionAnalytics from './RegionAnalytics';
import EmptyState from '@/components/shared/EmptyState';

interface FabricaAnalyticsViewProps {
  data: {
    monthlyVolume: any[];
    topDistributors: any[];
    allClients: any[];
    receivedOrders: any[];
    regionAnalytics: {
      provinces: any[];
      cities: any[];
    };
    productionEfficiency: number;
    totalUnitsProduced: number;
  };
}

export default function FabricaAnalyticsView({ data }: FabricaAnalyticsViewProps) {
  const [mgmtTab, setMgmtTab] = React.useState<'orders' | 'clients'>('orders');

  return (
    <div className="space-y-10 pb-20">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter italic">Inteligencia <span className="text-[#7CB9E8]">Comercial</span></h2>
          <p className="text-slate-500 font-bold text-sm">Visualiza el rendimiento de tu planta y mercado.</p>
        </div>
      </div>

      {/* KPI GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <KPICard title="Eficiencia Planta" value={`${data.productionEfficiency}%`} trend="+2.4%" icon={Target} color="from-[#7CB9E8] to-[#00275B]" />
         <KPICard title="Unidades Producidas" value={data.totalUnitsProduced.toLocaleString()} trend="+12%" icon={Factory} color="from-[#FF5C39] to-[#FF5C39]/80" />
         {/* TODO: Calcular el margen promedio en base a la diferencia entre costo de producción y precio de venta mayorista una vez que se conecte el módulo de costos */}
         <KPICard title="Márgen Promedio" value="--" trend="--" icon={TrendingUp} color="from-[#7CB9E8] to-[#00275B]" />
      </div>

      {/* ANALYTICS GEOGRÁFICOS */}
      <RegionAnalytics data={data.regionAnalytics} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Gráfico de Volumen (Simulado con Barras Framer) */}
        <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[2.5rem] overflow-hidden">
          <CardHeader className="p-8">
            <CardTitle className="text-xl font-black tracking-tight flex items-center gap-2">
              <BarChart3 className="text-[#7CB9E8]" /> Volumen de Producción
            </CardTitle>

            <CardDescription className="text-slate-400 font-bold">Unidades terminadas diarias</CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-12">
            {!data.monthlyVolume || data.monthlyVolume.length === 0 ? (
              <div className="py-12">
                <EmptyState
                  icon={BarChart3}
                  title="Sin datos de volumen de producción"
                  description="No se registran lotes de producción para el período seleccionado."
                />
              </div>
            ) : (
              <div className="h-64 flex items-end gap-3 px-4">
                {data.monthlyVolume.map((item: any, i: number) => {
                  const h = item.volumePercentage || 50;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-2">
                      <motion.div 
                        initial={{ height: 0 }}
                        animate={{ height: `${h}%` }}
                        transition={{ delay: i * 0.05, duration: 1 }}
                        className="w-full bg-gradient-to-t from-[#7CB9E8] to-[#00275B] rounded-lg group relative"
                      >
                         <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[9px] font-black px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                           {item.value || h * 10}
                         </div>
                      </motion.div>
                      <span className="text-[8px] font-black text-slate-300 uppercase">{item.label || `D-${i}`}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Distribuidores */}
        <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[2.5rem] overflow-hidden">
          <CardHeader className="p-8">
            <CardTitle className="text-xl font-black tracking-tight flex items-center gap-2">
              <Users className="text-[#7CB9E8]" /> Top Distribuidores
            </CardTitle>
            <CardDescription className="text-slate-400 font-bold">Por volumen de compra acumulado</CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8 space-y-4">
             {data.topDistributors.length > 0 ? data.topDistributors.map((dist, i) => (
               <div key={i} className="flex items-center justify-between p-4 rounded-3xl bg-slate-50 border border-slate-100 overflow-hidden relative">
                  <div className="flex items-center gap-4 relative z-10">
                    <div className="w-10 h-10 rounded-2xl bg-white shadow-sm flex items-center justify-center font-black text-slate-400">
                       {i + 1}
                    </div>
                    <div>
                      <p className="font-black text-slate-900 tracking-tight">{dist.name}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{dist.city}</p>
                    </div>
                  </div>
                  <div className="text-right relative z-10">
                    <p className="font-black text-slate-900">${dist.totalPurchased.toLocaleString()}</p>
                    <p className="text-[9px] font-black text-[#7CB9E8] uppercase tracking-widest">{dist.ordersCount} pedidos</p>
                  </div>
                  {/* Progress Bar Background */}
                  <div className="absolute left-0 top-0 h-full bg-[#7CB9E8]/5 transition-all" style={{ width: `${100 - (i * 15)}%` }} />
               </div>
             )) : (
               <div className="py-20 text-center text-slate-300 font-bold italic">No hay datos suficientes</div>
             )}
          </CardContent>
        </Card>
      </div>

      {/* SECCI�"N DE GESTI�"N INTEGRADA */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-t border-slate-100 pt-10">
          <div>
            <h3 className="text-2xl font-black text-slate-900 tracking-tighter italic uppercase">Gestión <span className="text-[#7CB9E8]">Operativa</span></h3>
            <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-1">Control de Distribución MiLocal.Ar</p>
          </div>
          <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100">
            <button 
              onClick={() => setMgmtTab('orders')}
              className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                mgmtTab === 'orders' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-900'
              }`}
            >
              Pedidos Recibidos
            </button>
            <button 
              onClick={() => setMgmtTab('clients')}
              className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                mgmtTab === 'clients' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:text-slate-900'
              }`}
            >
              Mis Clientes
            </button>
          </div>
        </div>

        {mgmtTab === 'orders' ? (
          <ReceivedOrdersView orders={data.receivedOrders} />
        ) : (
          <FabricaClientsView clients={data.allClients} />
        )}
      </div>
    </div>
  );
}

const KPICard = ({ title, value, trend, icon: Icon, color }: any) => (
  <Card className="border-none shadow-xl shadow-slate-200/50 rounded-[2rem] overflow-hidden relative group">
    <div className={`absolute top-0 right-0 p-8 text-white opacity-5 group-hover:scale-110 transition-transform duration-700`}>
      <Icon size={120} />
    </div>
    <CardContent className="p-8 space-y-1">
      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${color} text-white flex items-center justify-center shadow-lg mb-6`}>
        <Icon size={24} strokeWidth={2.5} />
      </div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</p>
      <div className="flex items-baseline gap-3">
        <h4 className="text-4xl font-black text-slate-900 tracking-tighter">{value}</h4>
        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${trend.startsWith('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
          {trend}
        </span>
      </div>
    </CardContent>
  </Card>
);

