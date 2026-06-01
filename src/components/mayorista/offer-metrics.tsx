'use client';

import * as React from 'react';
import { getOfferDetailedMetricsAction } from '@/app/actions/analytics/get-metrics';
import { BarChart3, ChevronDown, ChevronUp, MessageCircle, Smartphone, ShoppingBag, CreditCard, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface OfferMetricsProps {
  offerId: string;
}

export default function OfferMetrics({ offerId }: OfferMetricsProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [metrics, setMetrics] = React.useState<{
    waViews: number;
    appViews: number;
    ordersCount: number;
    creditsSpent: number;
  } | null>(null);

  React.useEffect(() => {
    if (isOpen && !metrics) {
      setLoading(true);
      getOfferDetailedMetricsAction(offerId)
        .then((res) => {
          if (res.success && res.metrics) {
            setMetrics(res.metrics);
          }
        })
        .catch((err) => console.error('Error al cargar métricas de la oferta:', err))
        .finally(() => setLoading(false));
    }
  }, [isOpen, offerId, metrics]);

  return (
    <div className="w-full bg-slate-50/50 rounded-xl border border-slate-100 mt-3 overflow-hidden">
      {/* Botón de Expansión */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-slate-500 hover:text-slate-700 hover:bg-slate-100/50 transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4 text-primary" /> Rendimiento de la Oferta
        </span>
        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {/* Panel Expandido */}
      {isOpen && (
        <div className="border-t border-slate-100 p-4 space-y-4 animate-in slide-in-from-top-2 duration-300">
          {loading ? (
            <div className="flex items-center justify-center py-6 text-slate-400 gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span className="text-xs font-bold uppercase tracking-wider">Cargando métricas...</span>
            </div>
          ) : metrics ? (
            <div className="space-y-4">
              {/* Grid de Métricas */}
              <div className="grid grid-cols-2 gap-3">
                {/* Vistas WhatsApp */}
                <div className="bg-white p-3 rounded-lg border border-slate-100 flex items-center gap-3">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Vistas WA</p>
                    <p className="text-sm font-black text-slate-800">{metrics.waViews}</p>
                  </div>
                </div>

                {/* Vistas App */}
                <div className="bg-white p-3 rounded-lg border border-slate-100 flex items-center gap-3">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Vistas App</p>
                    <p className="text-sm font-black text-slate-800">{metrics.appViews}</p>
                  </div>
                </div>

                {/* Conversión Reservas */}
                <div className="bg-white p-3 rounded-lg border border-slate-100 flex items-center gap-3">
                  <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Reservas</p>
                    <p className="text-sm font-black text-slate-800">{metrics.ordersCount}</p>
                  </div>
                </div>

                {/* Costo Créditos */}
                <div className="bg-white p-3 rounded-lg border border-slate-100 flex items-center gap-3">
                  <div className="p-2 bg-[#D6EBF7] text-[#4A90B8] rounded-lg">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Créditos</p>
                    <p className="text-sm font-black text-slate-800">-{metrics.creditsSpent}</p>
                  </div>
                </div>
              </div>

              {/* Tasa de conversión de la oferta */}
              {metrics.waViews + metrics.appViews > 0 && (
                <div className="pt-2">
                  <div className="flex justify-between text-[9px] font-black uppercase tracking-wider text-slate-400 mb-1">
                    <span>Conversión Real</span>
                    <span>
                      {Math.round(
                        (metrics.ordersCount / (metrics.waViews + metrics.appViews)) * 100
                      )}
                      %
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (metrics.ordersCount / (metrics.waViews + metrics.appViews)) * 100
                          ) || 5
                        )}%`,
                      }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400 text-center py-4 uppercase font-bold tracking-wider">
              No se pudieron cargar las métricas.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

