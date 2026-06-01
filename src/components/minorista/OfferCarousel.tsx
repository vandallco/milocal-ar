'use client';

import React from 'react';
import { Star, Plus } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';

interface OfferCarouselProps {
  offers: any[];
}

export default function OfferCarousel({ offers }: OfferCarouselProps) {
  const addItem = useCartStore(state => state.addItem);

  if (offers.length === 0) return null;

  return (
    <section id="ofertas-cerca-tuyo" className="mt-8 scroll-mt-24">
      <header className="flex justify-between items-end mb-6 px-4 md:px-0">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase italic leading-none flex items-center gap-2">
            <Star className="w-5 h-5 text-[#7CB9E8]" /> Ofertas cerca tuyo
          </h2>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#7CB9E8] animate-pulse"></span>
            Basado en tu ubicación actual
          </p>
        </div>
      </header>

      <div className="flex gap-4 overflow-x-auto pb-6 snap-x snap-mandatory scrollbar-hide px-4 md:px-0">
        {offers.map((offer) => (
          <div key={offer.id} className="min-w-[280px] bg-white border border-slate-100 rounded-[2rem] p-5 shadow-sm hover:shadow-md transition-all snap-center group relative overflow-hidden flex flex-col">
            <div className="flex items-start justify-between mb-3">
              <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center border border-slate-100 group-hover:bg-[#7CB9E8]/10 transition-colors text-xl">
                {offer.isSponsored ? '⭐' : '�Y"�'}
              </div>
            </div>

            <div className="space-y-1 mb-4 flex-1">
              <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{offer.brand}</p>
              <h4 className="font-black text-base text-slate-900 leading-tight uppercase italic">{offer.name}</h4>
              <p className="text-[9px] text-slate-400 font-bold uppercase mt-1">por {offer.wholesalerName}</p>
            </div>

            <div className="pt-4 border-t border-slate-50 flex items-center justify-between">
              <div>
                <p className="text-2xl font-black text-slate-900 tracking-tighter font-sans">${offer.price.toLocaleString('es-AR')}</p>
              </div>
              <button 
                onClick={() => addItem({ 
                  id: offer.productId, 
                  wholesalerId: offer.wholesalerId, 
                  wholesalerName: offer.wholesalerName, 
                  name: offer.name, 
                  price: offer.price, 
                  quantity: 1 
                })}
                className="bg-slate-900 text-white w-10 h-10 rounded-xl flex items-center justify-center hover:bg-[#7CB9E8] transition-colors active:scale-90"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

