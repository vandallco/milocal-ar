'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/shared/DashboardLayout';
import { ShoppingCart, Timer, TrendingDown, Truck, ShieldCheck, ChevronRight } from 'lucide-react';

export default function FlashOfferClientView({ offer, otherProducts }: { offer: any, otherProducts: any[] }) {
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0, isExpired: false });
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const calculate = () => {
      const diff = +new Date(offer.expiresAt) - +new Date();
      if (diff <= 0) return { hours: 0, minutes: 0, seconds: 0, isExpired: true };
      return {
        hours: Math.floor(diff / (1000 * 60 * 60)),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        isExpired: false,
      };
    };

    setTimeLeft(calculate());
    const timer = setInterval(() => setTimeLeft(calculate()), 1000);
    return () => clearInterval(timer);
  }, [offer.expiresAt]);

  const timeDisplay = `${String(timeLeft.hours).padStart(2, '0')}:${String(timeLeft.minutes).padStart(2, '0')}:${String(timeLeft.seconds).padStart(2, '0')}`;

  const discount = offer.product.suggestedRetailPrice 
    ? Math.round((1 - (Number(offer.wholesalePrice) / Number(offer.product.suggestedRetailPrice))) * 100)
    : 15;

  return (
    <DashboardLayout role="MINORISTA" userName="Invitado">
      <div className="max-w-6xl mx-auto py-10 px-6 space-y-12">
        
        {/* HEADER DE URGENCIA */}
        <div className={`p-4 rounded-3xl flex flex-col md:flex-row justify-between items-center gap-4 shadow-xl transition-colors duration-500 ${timeLeft.isExpired ? 'bg-slate-500 text-slate-100' : 'bg-[#FF5C39] text-white animate-pulse-slow'}`}>
           <div className="flex items-center gap-3">
              <Timer className="w-6 h-6" />
              <span className="font-black uppercase tracking-widest text-sm italic">
                {timeLeft.isExpired ? 'OFERTA FINALIZADA' : 'ÑOFERTA REL�MPAGO POR TIEMPO LIMITADO!'}
              </span>
           </div>
           <div className={`bg-black/20 px-6 py-2 rounded-2xl font-mono text-2xl font-black tracking-tighter ${timeLeft.isExpired ? 'text-red-500' : 'text-white'}`}>
              {timeDisplay}
           </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          
          {/* GALER�A / IMAGEN */}
          <div className="space-y-6">
             <div className="bg-white rounded-[3.5rem] p-4 border-2 border-slate-100 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-8 left-8 bg-[#FF5C39] text-white px-6 py-2 rounded-2xl font-black text-xl shadow-lg z-10">
                   -{discount}% OFF
                </div>
                {offer.product.images?.[0] ? (
                  <img src={offer.product.images[0]} alt={offer.product.name} className="w-full h-auto rounded-[3rem] object-cover group-hover:scale-105 transition-transform duration-700" />
                ) : (
                  <div className="w-full aspect-square bg-slate-50 rounded-[3rem] flex items-center justify-center text-8xl grayscale opacity-20">??</div>
                )}
             </div>
          </div>

          {/* INFO DE COMPRA */}
          <div className="flex flex-col justify-center space-y-8">
             <div>
                <p className="text-[#7CB9E8] font-black uppercase tracking-[0.3em] mb-2">{offer.product.brand}</p>
                <h1 className="text-5xl font-black text-slate-900 tracking-tighter italic uppercase leading-none">{offer.product.name}</h1>
             </div>

             <div className="flex items-end gap-4">
                <div>
                   <p className="text-slate-400 font-black line-through text-xl leading-none">${Number(offer.product.suggestedRetailPrice || Number(offer.wholesalePrice) * 1.3).toLocaleString()}</p>
                   <p className="text-6xl font-black text-slate-900 tracking-tighter">${Number(offer.wholesalePrice).toLocaleString()}</p>
                </div>
                <div className="bg-emerald-100 text-emerald-600 px-4 py-2 rounded-xl font-black text-xs uppercase mb-1">
                   Ahorro Directo
                </div>
             </div>

             {/* BARRA DE STOCK */}
             <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                   <span>Stock Disponible</span>
                   <span className="text-[#FF5C39]">�Quedan solo {offer.stockQty} bultos!</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                   <div className="h-full bg-[#FF5C39] w-[15%] rounded-full animate-progress-grow"></div>
                </div>
             </div>

             <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 space-y-6">
                <div className="flex items-center justify-between">
                   <span className="text-xs font-black uppercase text-slate-500">Cantidad</span>
                   <div className="flex items-center bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                      <button onClick={() => setQty(Math.max(1, qty-1))} className="px-4 py-2 font-black hover:bg-slate-50">-</button>
                      <span className="px-6 py-2 font-black text-lg">{qty}</span>
                      <button onClick={() => setQty(qty+1)} className="px-4 py-2 font-black hover:bg-slate-50">+</button>
                   </div>
                </div>
                <button 
                  disabled={timeLeft.isExpired}
                  className={`w-full py-6 rounded-2xl font-black text-xl uppercase italic tracking-tighter flex items-center justify-center gap-3 shadow-2xl transition-all ${
                    timeLeft.isExpired 
                      ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none active:scale-100' 
                      : 'bg-slate-900 text-white shadow-slate-900/20 hover:bg-[#7CB9E8] active:scale-95'
                  }`}
                >
                   {timeLeft.isExpired ? (
                     "Oferta Finalizada"
                   ) : (
                     <>
                       <ShoppingCart className="w-6 h-6" /> A�ADIR AL PEDIDO
                     </>
                   )}
                </button>
             </div>

             <div className="flex items-center gap-6 px-4">
                <div className="flex items-center gap-2">
                   <Truck className="w-5 h-5 text-slate-400" />
                   <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Entrega 24/48hs</span>
                </div>
                <div className="flex items-center gap-2">
                   <ShieldCheck className="w-5 h-5 text-slate-400" />
                   <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Compra Protegida</span>
                </div>
             </div>
          </div>
        </div>

        {/* M�S PRODUCTOS DEL PROVEEDOR */}
        <section className="pt-20 border-t border-slate-200 space-y-10">
           <div className="flex justify-between items-end">
              <div>
                 <h2 className="text-2xl font-black text-slate-900 uppercase italic">Más de {offer.wholesaler.storeName}</h2>
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Aprovecha el flete y completa tu pedido</p>
              </div>
              <button className="text-[#7CB9E8] font-black text-[10px] uppercase tracking-widest flex items-center gap-1 hover:underline">
                 Ver Cat�logo Completo <ChevronRight className="w-4 h-4" />
              </button>
           </div>

           <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
              {otherProducts.map(p => (
                <div key={p.id} className="bg-white p-4 rounded-3xl border border-slate-100 hover:shadow-xl transition-all group">
                   <div className="aspect-square bg-slate-50 rounded-2xl mb-4 overflow-hidden">
                      {p.product.images?.[0] ? (
                        <img src={p.product.images[0]} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-3xl grayscale opacity-20">??</div>
                      )}
                   </div>
                   <h4 className="font-black text-slate-900 text-[10px] uppercase leading-tight mb-2 h-8 overflow-hidden">{p.product.name}</h4>
                   <p className="font-black text-emerald-600 text-sm">${Number(p.wholesalePrice).toLocaleString()}</p>
                   <button className="w-full mt-4 bg-slate-50 text-slate-400 py-2 rounded-xl text-[8px] font-black uppercase hover:bg-slate-900 hover:text-white transition-all">
                      A�adir +
                   </button>
                </div>
              ))}
           </div>
        </section>

      </div>
    </DashboardLayout>
  );
}
