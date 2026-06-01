"use client";

import React, { useState } from 'react';
import { createBillingPreference, simulateSuccessPayment } from '@/app/actions/billing';
import DashboardLayout from '@/components/shared/DashboardLayout';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { getPaymentInitiator, getAppPaymentMode } from '@/lib/paymentBridge';

const PLANS = {
  BRONCE: {
    name: 'Bronce (Básico)',
    price: 15000,
    benefits: ['Subida de hasta 100 productos', 'Pedidos por WhatsApp', 'Soporte Básico', 'Dashboard de Ventas']
  },
  PLATA: {
    name: 'Plata (Escalable)',
    price: 35000,
    benefits: ['Productos Ilimitados', 'Auditoría de Precios en vivo', 'Prioridad en Búsquedas', 'Mesa de Cobranza Pro']
  },
  ORO: {
    name: 'Oro (Líder del Sector)',
    price: 75000,
    benefits: ['Todo lo del plan Plata', 'Gestión de múltiples sucursales', 'Panel de Auditoría de Marcas', 'Soporte VIP 24/7']
  }
} as const;

export default function BillingView({ user }: { user: any }) {
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const router = useRouter();

  const handleSubscribe = async (planKey: string) => {
    setSelectedPlan(planKey);
    const plan = (PLANS as any)[planKey];
    const mode = getAppPaymentMode();
    
    setIsLoading(planKey);
    const initiator = await getPaymentInitiator(mode, planKey);
    setIsLoading(null);

    if (initiator.type === 'REAL' && initiator.url) {
      window.location.href = initiator.url;
    } else {
      toast.info("La integración de pagos real para este plan estará disponible próximamente.");
    }
  };



  return (
    <DashboardLayout role={user.role} userName={user.storeName}>
      <div className="max-w-6xl mx-auto py-12 px-6 space-y-12">
        
        {/* HEADER */}
        <header className="text-center space-y-4">
           <div className="inline-flex items-center justify-center bg-[#F0F7FF] text-[#7CB9E8] px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-[#7CB9E8]/20">
              Módulo de Suscripción SaaS
           </div>
           <h1 className="text-5xl font-black text-slate-900 tracking-tight">Elegí tu Plan de Crecimiento</h1>
           <p className="max-w-xl mx-auto text-slate-500 font-bold text-lg leading-relaxed lowercase">
              Unite a la red comercial más potente de Argentina y empezá a vender a miles de minoristas en tiempo real.
           </p>
        </header>

        {/* PLANS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
           {(Object.keys(PLANS) as Array<keyof typeof PLANS>).map((key) => {
              const plan = PLANS[key];
              const isRecommended = key === 'PLATA';
              
              return (
                 <div key={key} className={`relative bg-white border-2 ${isRecommended ? 'border-[#7CB9E8] shadow-2xl shadow-[#7CB9E8]/10' : 'border-slate-100 shadow-sm'} rounded-[3rem] p-10 flex flex-col transition-all hover:scale-[1.02]`}>
                    {isRecommended && (
                      <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-[#7CB9E8] text-white px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg">
                         El más elegido
                      </div>
                    )}
                    
                    <div className="mb-8">
                       <h3 className="text-xl font-black text-slate-900 mb-2 uppercase italic tracking-tight">{plan.name}</h3>
                       <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-black text-slate-900 tracking-tighter">${plan.price.toLocaleString('es-AR')}</span>
                          <span className="text-slate-400 font-bold text-xs">/ MES</span>
                       </div>
                    </div>

                    <ul className="space-y-4 mb-10 flex-1">
                       {plan.benefits.map((benefit, idx) => (
                          <li key={idx} className="flex items-center gap-3 text-sm font-bold text-slate-600">
                             <div className={`w-5 h-5 bg-[#F0F7FF] rounded-full flex items-center justify-center text-[#7CB9E8] text-[10px]`}>ño"</div>
                             {benefit}
                          </li>
                       ))}
                    </ul>

                    <button 
                      onClick={() => handleSubscribe(key)}
                      disabled={!!isLoading}
                      className={`w-full py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all active:scale-95 shadow-xl ${isRecommended ? 'bg-[#7CB9E8] text-white hover:bg-[#7CB9E8]/80 shadow-[#7CB9E8]/20' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/20'} disabled:opacity-50`}
                    >
                       {isLoading === key ? 'Procesando...' : 'Suscribirme Ahora'}
                    </button>
                    
                    <div className="mt-6 flex items-center justify-center gap-2 opacity-30 grayscale pointer-events-none grayscale">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Paga con</span>
                        <div className="bg-[#009EE3] text-white text-[8px] font-black px-1.5 py-0.5 rounded italic">Mercado Pago</div>
                    </div>
                 </div>
              );
           })}
        </div>

        {/* ADVISORY FOOTER */}
        <div className="bg-slate-50 border border-slate-100 rounded-[2.5rem] p-8 text-center">
           <p className="text-sm font-bold text-slate-500 leading-relaxed italic max-w-2xl mx-auto">
             "La suscripción es por mes adelantado. Podés dar de baja el servicio en cualquier momento desde tu panel de Mercado Pago. Al vencer el plazo, tus productos dejarán de ser visibles automáticamente en el catálogo de los Minoristas."
           </p>
        </div>

      </div>
      

    </DashboardLayout>
  );
}

