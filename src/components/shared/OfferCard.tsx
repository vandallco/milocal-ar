"use client";

import React, { useEffect, useRef } from 'react';
import LoyaltyBadge from './LoyaltyBadge';
import { trackOfferView } from '@/app/actions/audit-engine';
import { LABEL_CLASS } from '@/lib/design-tokens';
import ShareButton from './ShareButton';
import { toast } from 'sonner';

interface OfferCardProps {
  id: string;
  name: string;
  brand: string;
  price: number;
  provider: string;
  stock: number;
  deliveryOptions: ('DOMICILIO' | 'RETIRO')[];
  deliveryCost?: number | null;    // null = gratis, undefined = no aplica
  deliveryRadius?: number | null;  // radio en km
  paymentMethods: string[];
  reputationScore?: number;
  onAddToCart: (options: { quantity: number; delivery: 'DOMICILIO' | 'RETIRO'; payment: string }) => void;
  isFlash?: boolean;
  wholesalerId?: string;
}

export default function OfferCard({
  id,
  name,
  brand,
  price,
  provider,
  stock,
  deliveryOptions,
  deliveryCost,
  deliveryRadius,
  paymentMethods,
  reputationScore = 100,
  onAddToCart,
  isFlash = false,
  wholesalerId
}: OfferCardProps) {
  const [quantity, setQuantity] = React.useState(1);
  const [delivery, setDelivery] = React.useState<'DOMICILIO' | 'RETIRO'>(deliveryOptions[0] || 'RETIRO');
  const [payment, setPayment] = React.useState(paymentMethods[0] || 'Contado');
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        trackOfferView(id);
        observer.disconnect(); // Solo trackear una vez por carga
      }
    }, { threshold: 0.5 });

    if (cardRef.current) {
      observer.observe(cardRef.current);
    }

    return () => observer.disconnect();
  }, [id]);

  return (
    <div ref={cardRef} className={`bg-white border-2 p-6 rounded-card flex flex-col shadow-sm hover:shadow-xl transition-all group ${isFlash ? 'border-[#FF5C39]/20' : 'border-slate-100'}`}>
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            {isFlash && <span className="text-[9px] font-black bg-[#FF5C39]/10 text-[#FF5C39] border border-[#FF5C39]/20 px-2 py-0.5 rounded-full uppercase">�s� RELÁMPAGO</span>}
            <span className="text-[9px] font-black bg-[#7CB9E8]/10 text-[#7CB9E8] border border-[#7CB9E8]/20 px-2 py-0.5 rounded-full uppercase">{provider}</span>
            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase border ${stock < 20 ? 'bg-[#FF5C39]/10 text-[#FF5C39] border-[#FF5C39]/20' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
              {stock} UNIDADES
            </span>
          </div>
          <h3 className="font-black text-slate-900 text-lg leading-snug">{name}</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase">{brand}</p>
          <div className="mt-2 text-[10px] text-slate-500 font-bold">
            Reputación: <span className={reputationScore > 80 ? 'text-[#7CB9E8]' : 'text-[#FF5C39]'}>{reputationScore}%</span>
          </div>
        </div>
        <ShareButton 
          title={`¡Gran oferta en MiLocal.Ar!`}
          text={`Mirá este precio de ${provider}: ${name} a solo $${price.toLocaleString('es-AR')}`}
          url={typeof window !== 'undefined' ? window.location.href : ''}
          variant="ghost"
          className="p-2 text-slate-300 hover:text-[#7CB9E8]"
        />
      </div>

      <div className="my-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className={`${LABEL_CLASS} text-slate-400`}>Entrega</span>
          <div className="flex gap-1 flex-wrap justify-end">
            {deliveryOptions.includes('RETIRO') && (
              <span className={`text-[9px] font-black px-2 py-1 rounded-lg border bg-slate-50 text-slate-500 border-slate-100 flex items-center gap-1`}>
                �Y�� Retiro en local
              </span>
            )}
            {deliveryOptions.includes('DOMICILIO') && (
              <span className={`text-[9px] font-black px-2 py-1 rounded-lg border ${deliveryCost === 0 || deliveryCost === null ? 'bg-[#F0F7FF] text-[#7CB9E8] border-[#7CB9E8]/20' : 'bg-slate-50 text-slate-500 border-slate-100'} flex items-center gap-1`}>
                �Yss Reparto {deliveryCost && deliveryCost > 0 ? `($${Number(deliveryCost).toLocaleString()})` : 'GRATIS'}
              </span>
            )}
            {!deliveryOptions.includes('DOMICILIO') && (
              <span className="text-[9px] font-black px-2 py-1 rounded-lg border bg-amber-50 text-amber-600 border-amber-100">
                �s�️ Solo retiro
              </span>
            )}
          </div>
        </div>

        {/* Info de selección actual */}
        <div className="flex gap-1 mt-2">
           {deliveryOptions.map(opt => (
              <button
                key={opt}
                onClick={() => setDelivery(opt)}
                className={`flex-1 text-[9px] font-black py-2 rounded-xl border transition-all ${delivery === opt ? 'bg-slate-950 text-white border-slate-950 shadow-lg' : 'bg-slate-50 text-slate-400 border-slate-100'}`}
              >
                {opt === 'DOMICILIO' ? 'USAR REPARTO' : 'IR A RETIRAR'}
              </button>
           ))}
        </div>

        <div className="flex items-center justify-between">
          <span className={`${LABEL_CLASS} text-slate-400`}>Pago</span>
          <select 
            value={payment}
            onChange={(e) => setPayment(e.target.value)}
            className="text-[10px] font-bold bg-slate-50 border-none rounded-lg px-2 py-1 outline-none text-slate-600"
          >
            {paymentMethods.map(pm => (
              <option key={pm} value={pm}>{pm}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-auto pt-4 border-t border-slate-50">
        <div className="flex items-end justify-between mb-4">
          <div className="flex flex-col">
            <span className={`${LABEL_CLASS} text-slate-400`}>Precio Unitario</span>
            <span className="text-3xl font-black text-slate-900 tracking-tighter">${price.toLocaleString('es-AR')}</span>
          </div>
          <div className="flex items-center bg-slate-100 rounded-xl px-2 py-1">
            <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="w-8 h-8 font-black text-slate-400">-</button>
            <span className="w-8 text-center font-black text-slate-900">{quantity}</span>
            <button onClick={() => setQuantity(quantity + 1)} className="w-8 h-8 font-black text-slate-400">+</button>
          </div>
        </div>

        <button 
          onClick={() => onAddToCart({ quantity, delivery, payment })}
          className={`w-full py-4 rounded-2xl font-black text-sm transition-all shadow-lg active:scale-95 ${isFlash ? 'bg-[#7CB9E8] text-white shadow-[#7CB9E8]/20' : 'bg-slate-950 text-white shadow-slate-950/20'}`}
        >
          AGREGAR AL PEDIDO
        </button>
      </div>
    </div>
  );
}

