"use client";

import { toast } from "sonner";
import { useState } from "react";

export default function ShareStoreWidget({ storeId, storeName }: { storeId: string, storeName: string }) {
  const [copied, setCopied] = useState(false);
  const publicUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/t/${storeId}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success("¡Link copiado al portapapeles!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsAppShare = () => {
    const text = `¡Hola! �Y'< Mirá nuestro catálogo online en MiLocal.Ar y hacé tu pedido por acá: ${publicUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <section className="mt-20 scroll-mt-24 px-4 md:px-0">
      <div className="bg-white border-2 border-emerald-100 rounded-[3rem] p-8 md:p-12 shadow-2xl shadow-emerald-500/5 relative overflow-hidden group">
        {/* Background Accent */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-emerald-50 rounded-full opacity-50 group-hover:scale-110 transition-transform duration-1000" />
        
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <span className="bg-emerald-500 text-white text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-lg shadow-emerald-500/20">Nuevo: Venta Digital</span>
              <span className="text-emerald-500 text-xl font-bold italic tracking-tighter">B2C Link</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-black text-slate-900 italic uppercase tracking-tighter leading-none">
              Tu Local tiene <span className="text-emerald-500">Tienda Online</span>
            </h2>
            <p className="text-slate-500 font-bold text-lg leading-relaxed max-w-lg">
              Compartí tu link personalizado con tus clientes por WhatsApp y recibí pedidos directos. Es tu catálogo digital siempre actualizado.
            </p>
          </div>

          <div className="space-y-6">
            <div className="bg-slate-50 border-2 border-slate-100 rounded-3xl p-6 flex items-center justify-between gap-4 group/box hover:border-emerald-200 transition-colors">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Tu URL Pública</p>
                <p className="text-sm font-black text-slate-600 truncate italic tracking-tight">{publicUrl}</p>
              </div>
              <button 
                onClick={handleCopy}
                className={`flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${copied ? 'bg-emerald-500 text-white' : 'bg-white border border-slate-200 text-slate-400 hover:text-emerald-500 shadow-sm'}`}
              >
                {copied ? 'ño"' : '�Y""'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button 
                onClick={handleWhatsAppShare}
                className="bg-emerald-500 text-white px-8 py-5 rounded-[1.5rem] font-black uppercase italic tracking-tighter text-base shadow-xl shadow-emerald-500/20 hover:bg-emerald-600 active:scale-95 transition-all flex items-center justify-center gap-3"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                Compartir WhatsApp
              </button>
              <a 
                href={publicUrl}
                target="_blank"
                className="bg-slate-900 text-white px-8 py-5 rounded-[1.5rem] font-black uppercase italic tracking-tighter text-base shadow-xl shadow-slate-900/20 hover:bg-slate-800 active:scale-95 transition-all flex items-center justify-center gap-3"
              >
                �Y'�️ Ver mi Tienda
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

