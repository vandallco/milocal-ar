"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { getPublicMarketplace } from '@/app/actions/marketplace';
import OfferCard from '@/components/shared/OfferCard';
import { ShoppingBag, Search, MapPin, ShieldCheck, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PublicMarketplacePage() {
  const [products, setProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getPublicMarketplace().then(res => {
      if (res.success && res.products) setProducts(res.products);
      setIsLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] antialiased">
      {/* NAVBAR P�sBLICO */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-100 px-6 py-4 flex justify-between items-center">
        <h1 className="text-2xl font-black tracking-tighter text-slate-900 italic">
          MiLocal<span className="text-[#7CB9E8]">.Ar</span>
        </h1>
        <div className="flex items-center gap-4">
          <Link href="/login">
            <Button variant="ghost" className="font-black text-[10px] uppercase tracking-widest text-slate-500">Ingresar</Button>
          </Link>
          <Link href="/register">
            <Button className="bg-slate-900 text-white font-black text-[10px] uppercase tracking-widest px-6 py-2 rounded-xl shadow-xl shadow-slate-900/10">Crear Cuenta</Button>
          </Link>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* HERO SECTION */}
        <header className="mb-20 text-center space-y-6">
          <div className="inline-flex items-center gap-2 bg-[#F0F7FF] px-4 py-2 rounded-full border border-[#7CB9E8]/20 mb-4">
             <Zap className="w-4 h-4 text-[#7CB9E8] fill-[#7CB9E8]" />
             <span className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest">Marketplace B2B Argentina</span>
          </div>
          <h2 className="text-6xl md:text-7xl font-black text-slate-900 tracking-tighter italic leading-[0.9]">
            ABASTECIMIENTO <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7CB9E8] to-[#00275B]">INTELIGENTE</span>
          </h2>
          <p className="max-w-2xl mx-auto text-slate-500 font-medium text-lg leading-relaxed">
            Conectamos fábricas y mayoristas con comercios de cercanía. <br/>
            Eficiencia operativa, precios reales y geolocalización avanzada.
          </p>
        </header>

        {/* FEATURES GRID */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-24">
           {[
             { icon: <MapPin className="text-rose-500"/>, title: 'Geolocalización', text: 'Encontrá proveedores en tu misma zona y ahorrá en logística.' },
             { icon: <ShieldCheck className="text-emerald-500"/>, title: 'Confianza B2B', text: 'Solo usuarios verificados con reputación comunitaria.' },
             { icon: <ShoppingBag className="text-[#7CB9E8]"/>, title: 'Ofertas Flash', text: 'Stock de oportunidad directo de fábrica con precios imbatibles.' }
           ].map((feat, i) => (
             <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all">
                <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center mb-6">{feat.icon}</div>
                <h4 className="font-black text-slate-900 uppercase tracking-tight mb-2">{feat.title}</h4>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">{feat.text}</p>
             </div>
           ))}
        </section>

        {/* PRODUCT FEED */}
        <section className="space-y-12">
           <div className="flex flex-col md:flex-row justify-between items-center gap-6">
              <div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic">OFERTAS <span className="text-[#7CB9E8]">DESTACADAS</span></h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Explorá el catálogo actual de la red</p>
              </div>
              <div className="relative w-full md:w-96">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  placeholder="Buscar productos o categorías..." 
                  className="w-full bg-white border border-slate-200 rounded-2xl px-12 py-4 text-sm font-medium outline-none focus:ring-2 focus:ring-[#7CB9E8] transition-all"
                />
              </div>
           </div>

           {isLoading ? (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {[1,2,3,4].map(i => (
                  <div key={i} className="h-[400px] bg-slate-100 rounded-[2.5rem] animate-pulse"></div>
                ))}
             </div>
           ) : (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {products.map((p) => (
                  <div key={p.id} className="relative group">
                    <div className="absolute inset-0 bg-slate-900/10 rounded-[2.5rem] opacity-0 group-hover:opacity-100 backdrop-blur-[2px] z-20 flex items-center justify-center transition-all">
                       <Link href="/login">
                          <Button className="bg-white text-slate-900 font-black text-[10px] uppercase tracking-widest rounded-xl hover:bg-[#7CB9E8] hover:text-white transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 shadow-2xl">REVELAR PRECIOS B2B</Button>
                       </Link>
                    </div>
                    <OfferCard 
                      id={p.id}
                      name={p.name}
                      brand={p.brand || 'B2B'}
                      price={Number(p.suggestedRetailPrice || p.factoryCostPrice || 0)}
                      provider={p.factory?.storeName || 'Fábrica Directa'}
                      stock={100}
                      deliveryOptions={['DOMICILIO', 'RETIRO']}
                      paymentMethods={['Contado', 'Transferencia']}
                      reputationScore={98}
                      onAddToCart={() => {}}
                    />
                  </div>
                ))}
             </div>
           )}

           <div className="text-center pt-12">
              <Link href="/register">
                 <Button variant="outline" className="px-12 py-8 rounded-[2rem] border-2 border-slate-200 hover:border-[#7CB9E8] hover:text-[#7CB9E8] font-black text-xs uppercase tracking-[0.3em] transition-all active:scale-95">
                   VER CATÁLOGO COMPLETO
                 </Button>
              </Link>
           </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-slate-950 text-white mt-32 py-20 px-6">
         <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
            <div className="space-y-6">
               <h3 className="text-2xl font-black italic">MiLocal<span className="text-[#7CB9E8]">.Ar</span></h3>
               <p className="text-slate-500 text-xs font-bold leading-relaxed uppercase tracking-widest">Marketplace Argentina S.A. <br/> Buenos Aires, 2026.</p>
            </div>
            {/* Links Placeholder */}
            {['Redes', 'Legal', 'Soporte'].map(cat => (
              <div key={cat} className="space-y-4">
                 <h4 className="text-[10px] font-black uppercase tracking-widest text-[#7CB9E8]">{cat}</h4>
                 <div className="flex flex-col gap-2">
                    <span className="text-slate-600 text-[10px] font-bold uppercase hover:text-white cursor-pointer transition-colors tracking-tighter">Próximamente...</span>
                 </div>
              </div>
            ))}
         </div>
      </footer>
    </div>
  );
}

