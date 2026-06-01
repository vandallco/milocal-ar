// FIX-20-06: Reemplazado mock completo por página "Coming Soon" estilizada.
// La versión anterior usaba ZAiEngine.getPremiumInsights("demo-wholesaler") con datos
// completamente hardcoded (heatmap CABA, trending products falsos). Se mantiene la URL
// para no romper links existentes y se muestra un estado próximamente premium.

import DashboardLayout from '@/components/shared/DashboardLayout';
import { Zap, TrendingUp, Map as MapIcon, Bell } from 'lucide-react';

export default function PremiumStatsPage() {
  const features = [
    {
      icon: MapIcon,
      title: 'Mapa de Calor de Demanda',
      description: 'Visualizá en tiempo real desde dónde te están buscando los minoristas de tu zona.',
      color: 'text-rose-500',
      bg: 'bg-rose-50',
    },
    {
      icon: TrendingUp,
      title: 'Tendencias de Productos',
      description: 'Descubrí qué productos están creciendo en demanda en tu región antes que la competencia.',
      color: 'text-[#7CB9E8]',
      bg: 'bg-[#F0F7FF]',
    },
    {
      icon: Bell,
      title: 'Alertas de Oportunidad',
      description: 'Recibí notificaciones automáticas cuando hay demanda insatisfecha en categorías de tu stock.',
      color: 'text-amber-500',
      bg: 'bg-amber-50',
    },
  ];

  return (
    <DashboardLayout role="MAYORISTA" userName="Insights Premium">
      <div className="max-w-4xl mx-auto py-12 px-6">

        {/* HEADER */}
        <header className="flex flex-col items-start gap-4 mb-16">
          <div className="flex items-center gap-3">
            <div className="bg-[#FF5C39] p-2.5 rounded-2xl text-white shadow-lg shadow-[#FF5C39]/25">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter italic">
              INSIGHTS <span className="text-[#7CB9E8]">PREMIUM</span>
            </h1>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-14">
            Inteligencia de Mercado &amp; Predicción de Demanda
          </p>
        </header>

        {/* COMING SOON CARD */}
        <div className="relative overflow-hidden bg-slate-900 rounded-[3rem] p-14 text-center shadow-2xl mb-12">
          {/* Decoración de fondo */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#7CB9E8]/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#FF5C39]/5 rounded-full blur-3xl -ml-16 -mb-16 pointer-events-none" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 bg-[#FF5C39]/15 border border-[#FF5C39]/30 text-[#FF5C39] text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-full mb-8">
              <Zap className="w-3 h-3 fill-current" /> Próximamente
            </span>

            <h2 className="text-3xl font-black text-white italic tracking-tight mb-4 leading-tight">
              Esta función estará<br />
              <span className="text-[#7CB9E8]">disponible muy pronto</span>
            </h2>

            <p className="text-sm font-medium text-slate-400 max-w-md mx-auto leading-relaxed">
              Estamos construyendo el motor de inteligencia de mercado con datos reales
              de demanda en tu zona. Cuando esté listo, será la herramienta más potente
              que tenés para crecer como mayorista.
            </p>
          </div>
        </div>

        {/* FEATURES PREVIEW */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <div
              key={i}
              className="bg-white border border-slate-100 rounded-[2rem] p-8 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className={`w-10 h-10 ${feature.bg} rounded-2xl flex items-center justify-center mb-5`}>
                <feature.icon className={`w-5 h-5 ${feature.color}`} />
              </div>
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight mb-2">
                {feature.title}
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                {feature.description}
              </p>
            </div>
          ))}
        </div>

      </div>
    </DashboardLayout>
  );
}

