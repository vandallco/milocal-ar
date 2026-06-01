'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import DOMPurify from 'isomorphic-dompurify';

export default function ComingSoonPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }

    if (session?.user && !session.user.isWaitlisted) {
      router.push('/');
      return;
    }

    // Cargar anuncio personalizado
    fetch('/api/config/announcement')
      .then(res => res.json())
      .then(data => {
        setAnnouncement(data.announcement);
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, [session, status, router]);

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#7CB9E8] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-[#7CB9E8]/10 rounded-full blur-[120px] opacity-20"></div>
        <div className="absolute inset-0 opacity-5" style={{ backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`, backgroundSize: '40px 40px' }}></div>
      </div>

      <div className="max-w-xl w-full text-center relative z-10 space-y-12 animate-in fade-in zoom-in-95 duration-1000">
        <div className="space-y-4">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-tr from-[#7CB9E8] to-[#00275B] rounded-[2.5rem] shadow-2xl mb-8 animate-float">
             <span className="text-4xl">�Y"�</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter">
            Estamos <span className="text-[#7CB9E8]">Llegando</span>
          </h1>
          <p className="text-[#7CB9E8]/40 text-[10px] font-black uppercase tracking-[0.4em]">Integrated Regional Rollout</p>
        </div>

        <div className="bg-white/5 border border-white/10 backdrop-blur-xl p-10 rounded-[3rem] shadow-2xl space-y-6">
          <div className="space-y-2">
            <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest">Estado de tu Zona</p>
            <h2 className="text-xl font-bold">{session?.user?.city || 'Tu localidad'}</h2>
          </div>

          <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>

          {announcement ? (
            <div 
              className="text-white/80 text-sm font-medium leading-relaxed"
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(announcement) }}
            />
          ) : (
            <p className="text-white/80 text-sm font-medium leading-relaxed">
              Tu localidad se encuentra en nuestra próxima etapa de lanzamiento. 
              Ya guardamos tus datos y te avisaremos por WhatsApp apenas esté disponible para operar.
            </p>
          )}

          <div className="pt-4">
             <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-[10px] font-black text-emerald-400 uppercase tracking-widest">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                Estás en Lista de Espera ño"
             </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="px-8 py-4 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-500/10 hover:border-rose-500/20 hover:text-rose-400 transition-all"
            >
              Cerrar Sesión
            </button>
            <Link 
              href="https://wa.me/5491138944520" 
              className="px-8 py-4 bg-[#7CB9E8] text-[#00275B] rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all shadow-xl shadow-[#7CB9E8]/20"
            >
              Contactar Soporte
            </Link>
        </div>

        <p className="text-[9px] font-bold text-white/10 uppercase tracking-widest">MiLocal.Ar © 2026 �?� Expansión Federal</p>
      </div>
    </div>
  );
}

