"use client";

import React from 'react';
import dynamic from 'next/dynamic';

const ResponsiveContainer = dynamic(() => import('recharts').then(mod => ({ default: mod.ResponsiveContainer as any })), { ssr: false }) as any;
const AreaChart = dynamic(() => import('recharts').then(mod => ({ default: mod.AreaChart as any })), { ssr: false }) as any;
const Area = dynamic(() => import('recharts').then(mod => ({ default: mod.Area as any })), { ssr: false }) as any;
const XAxis = dynamic(() => import('recharts').then(mod => ({ default: mod.XAxis as any })), { ssr: false }) as any;
const YAxis = dynamic(() => import('recharts').then(mod => ({ default: mod.YAxis as any })), { ssr: false }) as any;
const CartesianGrid = dynamic(() => import('recharts').then(mod => ({ default: mod.CartesianGrid as any })), { ssr: false }) as any;
const Tooltip = dynamic(() => import('recharts').then(mod => ({ default: mod.Tooltip as any })), { ssr: false }) as any;

import { TrendingUp, Users, Package, ArrowUpRight, ArrowDownRight, Target, Activity, FileText, Download, MessageSquare } from 'lucide-react';
import { getWeeklyReportHTML } from '@/app/actions/analytics/export-report';
import { RCButton, RCCard, RCBadge } from '@/components/ui/racing-club';
import EmptyState from '@/components/shared/EmptyState';

interface AnalyticsViewProps {
  stats: any;
}

export default function AnalyticsView({ stats }: AnalyticsViewProps) {
  const [isExporting, setIsExporting] = React.useState(false);

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const htmlContent = await getWeeklyReportHTML();
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
      }
    } catch (err) {
      console.error('Error al exportar reporte comercial:', err);
      alert('No se pudo generar el reporte en este momento. Por favor, reintente.');
    } finally {
      setIsExporting(false);
    }
  };

  const isSalesPositive = !stats.totalTodayTrend.startsWith('-');
  const isOrdersPositive = !stats.pendingOrdersTrend.startsWith('-');
  const isClientsPositive = !stats.activeClientsTrend.startsWith('-');
  const isStockPositive = stats.inventoryAlertsTrend === 'Estable';

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6 md:space-y-8 animate-in fade-in duration-700 pb-24 md:pb-12">
      {/* HEADER ANALYTICS */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 md:p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight uppercase italic flex items-center gap-2">
            <Activity className="w-7 h-7 md:w-8 md:h-8 text-primary" /> Inteligencia <span className="text-accent">Comercial</span>
          </h1>
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Métricas de Rendimiento y Conversión �?� MiLocal.ar</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <RCButton
            variant="outline"
            onClick={handleExportPDF}
            loading={isExporting}
            className="text-xs font-bold py-3.5 min-h-[44px] w-full sm:w-auto flex items-center justify-center"
          >
            <FileText className="w-4 h-4 mr-2" /> Reporte Semanal
          </RCButton>
          <div className="hidden md:flex bg-emerald-50 text-emerald-700 px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider items-center gap-1.5 border border-emerald-200/50">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Panel Online
          </div>
        </div>
      </header>

      {/* KPI GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard 
          title="Facturación Hoy" 
          value={`$${stats.totalToday.toLocaleString('es-AR')}`} 
          trend={stats.totalTodayTrend} 
          isPositive={isSalesPositive}
          icon={<TrendingUp className="w-5 h-5" />}
          color="celeste"
        />
        <MetricCard 
          title="Pedidos Nuevos" 
          value={stats.pendingOrders} 
          trend={stats.pendingOrdersTrend} 
          isPositive={isOrdersPositive}
          icon={<Package className="w-5 h-5" />}
          color="amber"
        />
        <MetricCard 
          title="Compradores �snicos" 
          value={stats.activeClientsCount} 
          trend={stats.activeClientsTrend} 
          isPositive={isClientsPositive}
          icon={<Users className="w-5 h-5" />}
          color="navy"
        />
        <MetricCard 
          title="Stock Bajo (Crítico)" 
          value={stats.inventoryAlerts} 
          trend={stats.inventoryAlertsTrend} 
          isPositive={isStockPositive}
          icon={<Target className="w-5 h-5" />}
          color="vermilion"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* CHART: TENDENCIA DE VENTAS */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-4 md:p-6 lg:p-8 shadow-sm border border-slate-100 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight italic">Historial de Ingresos</h3>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Ventas consolidadas (últimos 7 días)</p>
            </div>
            <div className="flex gap-1.5">
              <span className="px-3 py-1 bg-light-racing/30 text-primary text-[9px] font-bold rounded-lg uppercase">
                7 Días Activos
              </span>
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.salesHistory}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4A90B8" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#4A90B8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="label" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}}
                  dy={8}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}}
                  tickFormatter={(val: number) => `$${(val/1000).toFixed(0)}k`}
                />
                <Tooltip 
                  contentStyle={{borderRadius: '12px', border: '1px solid #f1f5f9', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', padding: '12px'}}
                  itemStyle={{fontWeight: 800, color: '#4A90B8', fontSize: 12}}
                />
                <Area 
                  type="monotone" 
                  dataKey="total" 
                  stroke="#4A90B8" 
                  strokeWidth={3} 
                  fillOpacity={1} 
                  fill="url(#colorTotal)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* DISTRIBUCION / OTROS DATOS */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-md relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-48 h-48 bg-primary/20 blur-[50px] rounded-full -translate-y-1/3 translate-x-1/3"></div>
            
            <div className="relative z-10 space-y-5">
              <h3 className="text-base font-black uppercase italic tracking-wider">Eficiencia de Embudo</h3>
              
              <div className="space-y-3.5">
                <ProgressItem label="Tasa de Conversión (Visita -> Reserva)" value={stats.conversionRate} color="celeste" />
                <ProgressItem label="Satisfacción del Cliente" value={stats.customerSatisfaction} color="celeste" />
                <ProgressItem label="Progreso Meta Mensual" value={stats.monthlyTrend} color="vermilion" />
              </div>

              <div className="pt-4 border-t border-white/10 flex justify-between items-center">
                <div>
                  <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider">Visitas WhatsApp</p>
                  <p className="text-lg font-black text-accent">{stats.waViews} <span className="text-xs font-normal text-slate-400">visitas</span></p>
                </div>
                <div>
                  <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider">Visitas Aplicación</p>
                  <p className="text-lg font-black text-primary-foreground">{stats.appViews} <span className="text-xs font-normal text-slate-400">visitas</span></p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider mb-4">Distribución por Categorías</h4>
            <div className="space-y-3">
              {stats.categoryDistribution.map((cat: any, i: number) => {
                const colors = ['bg-[#4A90B8]', 'bg-[#7BB3D9]', 'bg-[#D6EBF7]', 'bg-slate-300'];
                return (
                  <div key={i} className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${colors[i % colors.length]}`}></div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex-1">{cat.name}</p>
                    <span className="text-[11px] font-black text-slate-800">${cat.value.toLocaleString('es-AR')}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

      {/* SECCI�"N ANALÍTICA WHATSAPP */}
      <React.Suspense fallback={
        <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm animate-pulse h-48 flex items-center justify-center text-xs font-bold text-slate-400">
          Cargando métricas de WhatsApp...
        </div>
      }>
        <section className="bg-slate-50/50 rounded-3xl p-6 md:p-8 border border-slate-200/60 space-y-6 mt-10">
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight uppercase italic flex items-center gap-2">
              <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600">�Y'�</span> Analítica WhatsApp
            </h2>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Interacciones de Clientes, Difusiones y Automatizaciones por el Bot de WhatsApp</p>
          </div>

          {/* TODO: Conectar con el endpoint real de analíticas de WhatsApp una vez que esté implementada la integración con la API de Meta */}
          <div className="bg-white border border-slate-100 rounded-2xl p-8 flex flex-col items-center justify-center text-center shadow-sm">
            <EmptyState
              icon={MessageSquare}
              title="Aún no hay datos de WhatsApp"
              description="Las métricas de difusiones del bot se mostrarán aquí una vez que se realicen los primeros envíos a través de WhatsApp."
            />
          </div>
        </section>
      </React.Suspense>

    </div>
  );
}

function WhatsAppMetricCard({ title, value, trend, isPositive, description }: any) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-md transition-all duration-300">
      <div>
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-0.5">{title}</p>
        <p className="text-xl font-black text-slate-800 tracking-tight">{value}</p>
      </div>
      <div className="mt-3 pt-3 border-t border-slate-50 flex items-center justify-between text-[8px] font-bold uppercase">
        <span className="text-slate-400">{description}</span>
        <span className={isPositive ? 'text-emerald-600' : 'text-rose-600'}>{trend}</span>
      </div>
    </div>
  );
}

function MetricCard({ title, value, trend, isPositive, icon, color }: any) {
  const colors: any = {
    celeste: 'bg-light-racing/30 text-primary',
    amber: 'bg-amber-50 text-amber-600',
    navy: 'bg-slate-100 text-slate-700',
    vermilion: 'bg-rose-50 text-rose-600'
  };
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 group hover:shadow-md transition-all duration-300">
      <div className="flex justify-between items-start mb-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${colors[color]} group-hover:scale-105 transition-transform duration-300`}>
          {icon}
        </div>
        <div className={`flex items-center gap-0.5 text-[10px] font-bold uppercase ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
          {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
          {trend}
        </div>
      </div>
      <div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-0.5">{title}</p>
        <p className="text-2xl font-black text-slate-800 tracking-tight">{value}</p>
      </div>
    </div>
  );
}

function ProgressItem({ label, value, color }: any) {
  const colors: any = {
    emerald: 'bg-emerald-400',
    celeste: 'bg-accent',
    vermilion: 'bg-rose-400'
  };
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[9px] font-black uppercase tracking-wider text-slate-400">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
        <div className={`h-full ${colors[color] || 'bg-accent'} transition-all duration-1000`} style={{ width: `${value}%` }}></div>
      </div>
    </div>
  );
}

