"use client";

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import Link from 'next/link';

export default function MoreOptionsSheet() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get('more') === 'true') {
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  }, [searchParams]);

  const closeSheet = () => {
    setIsOpen(false);
    // Remove ?more=true from url
    const params = new URLSearchParams(searchParams.toString());
    params.delete('more');
    const newSearch = params.toString();
    router.replace(`${pathname}${newSearch ? `?${newSearch}` : ''}`);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 z-[999990] bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={closeSheet}
      />

      {/* Sheet */}
      <div className="fixed bottom-0 left-0 right-0 z-[999999] bg-white rounded-t-[2.5rem] shadow-[0_-20px_50px_rgba(0,0,0,0.1)] transition-transform duration-300 transform translate-y-0 flex flex-col max-h-[85vh]">
        {/* Handle */}
        <div className="flex justify-center pt-4 pb-2" onClick={closeSheet}>
          <div className="w-12 h-1.5 bg-slate-200 rounded-full" />
        </div>

        <div className="px-8 pb-4 pt-2 flex justify-between items-center border-b border-slate-100">
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight italic uppercase">MÁS OPCIONES</h2>
            <p className="text-[10px] font-black tracking-[0.2em] uppercase text-slate-400">Panel de Control</p>
          </div>
          <button onClick={closeSheet} className="w-10 h-10 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center hover:bg-slate-200 active:scale-95 transition-all">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-3 pb-safe">
          <SectionTitle>Mi Cuenta</SectionTitle>
          <div className="space-y-2">
            <ListMenuButton href="/shared/profile" icon="�Y'�" title="Mi Perfil" desc="Datos de comercio" />
            <ListMenuButton href="/mensajes" icon="�Y'�" title="Mensajes" desc="Consultas con proveedores" />
            
            <div className="pt-4">
              <button 
                onClick={() => window.location.href = '/api/auth/signout'}
                className="w-full flex items-center gap-4 p-4 rounded-3xl border border-rose-100 bg-rose-50/50 hover:bg-rose-100 active:scale-[0.98] transition-all text-rose-600"
              >
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-xl shadow-inner border border-rose-100">
                  �Ys�
                </div>
                <div>
                  <h4 className="font-black leading-tight uppercase tracking-tight">Cerrar Sesión</h4>
                  <p className="text-[10px] font-bold opacity-70 mt-0.5 tracking-wide">Salir de tu cuenta de forma segura</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 pl-1">{children}</p>;
}


function ListMenuButton({ href, icon, title, desc }: { href: string, icon: string, title: string, desc: string }) {
  return (
    <Link href={href} className="flex items-center gap-4 p-4 rounded-3xl border border-slate-100 bg-white hover:bg-slate-50 active:scale-[0.98] transition-all shadow-sm">
      <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-xl shadow-inner border border-slate-100/50">
        {icon}
      </div>
      <div>
        <h4 className="font-black text-slate-900 leading-tight">{title}</h4>
        <p className="text-[10px] font-bold text-slate-400 mt-0.5 tracking-wide">{desc}</p>
      </div>
      <div className="ml-auto text-slate-300">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
      </div>
    </Link>
  );
}

