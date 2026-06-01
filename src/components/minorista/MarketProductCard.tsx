'use client';

import React from 'react';
import { Plus } from 'lucide-react';

interface MarketProductCardProps {
  item: any;
  onAdd?: () => void;
}

export default function MarketProductCard({ item, onAdd }: MarketProductCardProps) {
  return (
    <div className={`bg-white border-2 p-6 rounded-[2rem] flex flex-col shadow-sm hover:shadow-xl transition-all group ${ item.isPromotion ? 'border-[#FF5C39]/20 hover:border-[#FF5C39]/40' : 'border-slate-100 hover:border-[#7CB9E8]/30' }`}>
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1 pr-4">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-[9px] font-black bg-[#7CB9E8]/10 text-[#7CB9E8] border border-[#7CB9E8]/20 px-2 py-0.5 rounded-full uppercase tracking-widest">{item.source}</span>
            {item.isPromotion && <span className="text-[9px] font-black bg-[#FF5C39]/10 text-[#FF5C39] border border-[#FF5C39]/20 px-2 py-0.5 rounded-full uppercase tracking-widest">OFERTA</span>}
          </div>
          <h3 className="font-black text-slate-900 text-lg leading-snug">{item.name}</h3>
          <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">{item.brand} · {item.unit}</p>
        </div>
      </div>
      <div className="mt-auto pt-4 border-t border-slate-50 space-y-3">
        <div className="flex items-baseline gap-3">
          {item.oldPrice && <span className="text-slate-300 line-through text-sm font-bold">${item.oldPrice.toLocaleString('es-AR')}</span>}
          <span className="text-3xl font-black text-slate-900 tracking-tighter">${item.price.toLocaleString('es-AR')}</span>
        </div>
        {item.suggestedWholesalePrice && (
          <div className="bg-[#F0F7FF] border border-[#7CB9E8]/20 rounded-xl px-4 py-2">
            <p className="text-[9px] font-black text-[#7CB9E8] uppercase tracking-widest">Precio sugerido al mayorista ({item.margin}% off retiro)</p>
            <p className="font-black text-[#00275B] text-lg">${Math.round(item.suggestedWholesalePrice).toLocaleString('es-AR')}</p>
          </div>
        )}
        
        {onAdd && (
          <button 
            onClick={(e) => {
              e.preventDefault();
              onAdd();
            }}
            className="w-full bg-slate-900 text-white py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-[#7CB9E8] transition-all active:scale-95 flex items-center justify-center gap-2 mt-2"
          >
            <Plus size={14} /> Añadir al Pedido
          </button>
        )}
      </div>
    </div>
  );
}

