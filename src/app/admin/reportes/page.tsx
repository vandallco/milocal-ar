import { getFullMarketAnalytics, getSystemErrorLogs } from "@/app/actions/admin-query";
import StatsWidget from "@/components/shared/StatsWidget";
import AdminAnalyticsCharts from "@/components/admin/AdminAnalyticsCharts";
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const analytics = await getFullMarketAnalytics();
  const errors = await getSystemErrorLogs(10);

  // Mapeo de geoStats para el gráfico de barras
  const geoStats = Object.entries(analytics.salesByProvince).map(([name, amount]) => ({
    name,
    count: amount // Usamos el monto de ventas como métrica de altura
  })).sort((a, b) => b.count - a.count).slice(0, 8);

  const marketOverview = [
    { name: 'Ventas Totales', value: analytics.totalRevenue },
    { name: 'Usuarios Totales', value: analytics.totalUsers * 100 }, // Ponderación visual para el gráfico Pie
  ];

  return (
    <div className="p-8 space-y-12 pb-20">
      
      {/* Header MiLocal.Ar */}
      <div className="flex justify-between items-end bg-white p-8 rounded-[3rem] shadow-sm border border-slate-50">
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2 italic">Torre de Control �?� MiLocal.Ar</p>
          <h1 className="text-5xl font-black text-slate-900 tracking-tighter italic uppercase">
            Métricas <span className="text-[#7CB9E8]">Estratégicas</span>
          </h1>
        </div>
        <div className="text-right flex flex-col items-end">
          <div className="flex items-center gap-2 px-4 py-2 bg-[#F0F7FF] rounded-full border border-[#7CB9E8]/20 mb-2">
             <span className="w-2 h-2 rounded-full bg-[#7CB9E8] animate-pulse"></span>
             <p className="text-[9px] font-black text-[#7CB9E8] uppercase italic">Sincronizado en tiempo real</p>
          </div>
          <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Market Status: ACTIVE</p>
        </div>
      </div>

      {/* KPIs DE IMPACTO */}
      <div className="grid grid-cols-1 gap-6">
        <StatsWidget 
           title="Resumen del Ecosistema"
           stats={[
              { label: 'Ingresos Totales', value: `$${analytics.totalRevenue.toLocaleString()}`, icon: '💰' },
              { label: 'Usuarios Registrados', value: analytics.totalUsers, icon: '👥' },
              { label: 'Ventas por Provincia', value: geoStats.length, icon: '📍' },
              { label: 'Salud Técnica', value: errors.length > 5 ? 'REVISIÓN' : 'OPTIMA', icon: '🛡️' },
           ]}
           color="celeste"
        />
      </div>

      {/* Gráficos Recharts con Identidad Racing */}
      <AdminAnalyticsCharts 
        geoStats={geoStats}
        marketOverview={marketOverview}
      />

      {/* LOG DE ERRORES - SOLICITADO */}
      <div className="bg-[#00275B] border border-slate-800 rounded-[3.5rem] p-10 shadow-2xl relative overflow-hidden group">
         <div className="absolute top-0 right-0 w-64 h-64 bg-[#7CB9E8]/5 rounded-full blur-3xl -mr-20 -mt-20"></div>
         <div className="relative z-10">
            <div className="flex justify-between items-center mb-10">
               <div>
                  <h3 className="text-2xl font-black text-white italic uppercase tracking-tight">System Audit Log</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Monitor de excepciones críticas en producción</p>
               </div>
               <div className="bg-white/5 px-4 py-2 rounded-xl border border-white/10">
                  <p className="text-[11px] font-black text-[#7CB9E8] uppercase">{errors.length} EVENTOS RECIENTES</p>
               </div>
            </div>

            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-3 custom-scrollbar">
               {errors.length > 0 ? errors.map((error, i) => (
                 <div key={i} className="p-6 bg-white/5 rounded-3xl border border-white/5 hover:border-[#7CB9E8]/30 transition-all hover:bg-white/10 group cursor-default">
                    <div className="flex justify-between items-start mb-3">
                       <span className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ${error.message.toLowerCase().includes('critical') ? 'bg-rose-500/20 text-rose-500' : 'bg-amber-500/20 text-amber-500'}`}>
                          {error.message.toLowerCase().includes('critical') ? 'Critical' : 'Warning'}
                       </span>
                       <p className="text-[9px] font-bold text-white/30 uppercase">
                         {formatDistanceToNow(new Date(error.createdAt), { addSuffix: true, locale: es })}
                       </p>
                    </div>
                    <p className="text-sm font-black text-white leading-tight mb-2 tracking-tight">{error.message}</p>
                    <div className="flex items-center gap-3">
                       <p className="text-[10px] font-mono text-slate-500 bg-black/30 px-3 py-1 rounded-md border border-white/5">{error.path || 'Global Scope'}</p>
                       <p className="text-[9px] text-[#7CB9E8] font-bold uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">Trace ID: {error.id.slice(0,8)}</p>
                    </div>
                 </div>
               )) : (
                 <div className="py-24 text-center">
                    <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl">✅</div>
                    <p className="text-white font-black uppercase tracking-[0.2em]">Cero Errores Detectados</p>
                    <p className="text-slate-500 text-[10px] font-bold mt-2 uppercase">El sistema MiLocal.Ar está operando al 100% de eficiencia técnica.</p>
                 </div>
               )}
            </div>
         </div>
      </div>
    </div>
  );
}

