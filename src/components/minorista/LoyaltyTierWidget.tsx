'use client';

import React, { useState, useEffect } from 'react';
import { getLoyaltyInfo, updateMyLoyaltyTier } from '@/app/actions/loyalty';
import { Trophy, Star, ShieldCheck, Zap } from 'lucide-react';

export default function LoyaltyTierWidget() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getLoyaltyInfo().then(res => {
      if (res.success) setData(res);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="h-32 bg-slate-50 animate-pulse rounded-[2rem]" />;
  if (!data) return null;

  const tiers = {
    BRONCE: { color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100', icon: <Trophy size={20} />, next: 10 },
    PLATA: { color: 'text-slate-500', bg: 'bg-slate-50', border: 'border-slate-100', icon: <Star size={20} />, next: 25 },
    ORO: { color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-100', icon: <ShieldCheck size={20} />, next: 50 }
  };

  const currentTier = tiers[data.loyaltyTier as keyof typeof tiers] || tiers.BRONCE;
  const progress = Math.min(100, (data.monthlyOrders / currentTier.next) * 100);

  return (
    <div className={`p-6 rounded-[2rem] border-2 transition-all ${currentTier.bg} ${currentTier.border}`}>
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner ${currentTier.bg} border border-white/50`}>
             <span className={currentTier.color}>{currentTier.icon}</span>
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Nivel de Lealtad</p>
            <h3 className={`text-2xl font-black tracking-tighter italic uppercase ${currentTier.color}`}>
              USUARIO {data.loyaltyTier}
            </h3>
          </div>
        </div>
        <div className="text-right">
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Puntos Acumulados</p>
           <p className="text-2xl font-black text-slate-900 tracking-tighter">{data.loyaltyPoints.toLocaleString()}</p>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between items-end">
           <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
             {data.monthlyOrders} de {currentTier.next} pedidos para el siguiente nivel
           </p>
           <p className="text-[10px] font-black text-slate-900">{Math.round(progress)}%</p>
        </div>
        <div className="h-3 bg-white/50 rounded-full overflow-hidden border border-white/20">
           <div 
             className={`h-full transition-all duration-1000 ${data.loyaltyTier === 'ORO' ? 'bg-gradient-to-r from-amber-400 to-yellow-600' : 'bg-[#7CB9E8]'}`}
             style={{ width: `${progress}%` }}
           />
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-white/20 flex items-center gap-4">
         <div className="flex items-center gap-2 bg-white/40 px-3 py-1.5 rounded-xl border border-white/60">
            <Zap size={14} className="text-[#7CB9E8]" />
            <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">Multiplicador x{Number(data.pointsMultiplier).toFixed(1)}</span>
         </div>
         <p className="text-[9px] font-bold text-slate-400 uppercase leading-tight italic">
           Tus compras valen más. Cuanto más comprás, más puntos generás para canjes exclusivos.
         </p>
      </div>
    </div>
  );
}

