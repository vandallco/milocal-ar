'use client';

import React, { useState, useEffect } from 'react';

interface ProvinceGateProps {
  children: React.ReactNode;
  userCity: string | null | undefined;
  userRole: string;
}

// Componente que controla el acceso según la provincia/ciudad configurada desde el Admin
export default function ProvinceGate({ children, userCity, userRole }: ProvinceGateProps) {
  const [status, setStatus] = useState<'cargando' | 'habilitado' | 'bloqueado'>('cargando');

  useEffect(() => {
    // Los ADMINs siempre tienen acceso sin importar la provincia/ciudad
    if (userRole === 'ADMIN') {
      setStatus('habilitado');
      return;
    }

    // Si el usuario no tiene ciudad registrada, permitimos acceso (dato incompleto)
    if (!userCity) {
      setStatus('habilitado');
      return;
    }

    // Consultamos la lista de provincias activas
    fetch('/api/config/provinces')
      .then((res) => res.json())
      .then(({ provinces }: { provinces: string[] }) => {
        // Si no hay provincias configuradas, permitimos todo (la plataforma aún no restringió)
        if (!provinces || provinces.length === 0) {
          setStatus('habilitado');
          return;
        }

        // Comparamos sin distinción de mayúsculas
        const ciudadUsuario = userCity.toLowerCase().trim();
        const estaHabilitada = provinces.some(
          (p) => p.toLowerCase().trim() === ciudadUsuario
        );

        setStatus(estaHabilitada ? 'habilitado' : 'bloqueado');
      })
      .catch(() => {
        // Si falla el fetch, permitimos el acceso para no bloquear usuarios válidos
        setStatus('habilitado');
      });
  }, [userCity, userRole]);

  // Pantalla de carga
  if (status === 'cargando') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#00275B]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-4 border-[#7CB9E8]/30 border-t-[#7CB9E8] animate-spin" />
          <p className="text-white/40 font-black text-[10px] uppercase tracking-widest">
            Verificando acceso...
          </p>
        </div>
      </div>
    );
  }

  // Pantalla de provincia no habilitada
  if (status === 'bloqueado') {
    return (
      <div className="min-h-screen bg-[#00275B] flex items-center justify-center p-6 relative overflow-hidden">
        {/* Fondo decorativo */}
        <div className="absolute inset-0 z-0">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#7CB9E8]/10 rounded-full blur-[120px] opacity-30" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#7CB9E8]/5 rounded-full blur-[120px] opacity-20" />
          <div
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
              backgroundSize: '40px 40px',
            }}
          />
        </div>

        <div className="relative z-10 text-center max-w-lg mx-auto">
          {/* Ícono animado */}
          <div className="w-24 h-24 bg-gradient-to-br from-[#7CB9E8] to-[#00275B] rounded-[2rem] flex items-center justify-center text-5xl mx-auto mb-8 shadow-2xl shadow-[#7CB9E8]/20">
            �Y"�
          </div>

          {/* Título */}
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tighter italic uppercase mb-4">
            MiLocal.Ar aún no está disponible en{' '}
            <span className="text-[#7CB9E8]">{userCity}</span>
          </h1>

          {/* Subtítulo */}
          <p className="text-[#7CB9E8]/40 font-bold text-sm leading-relaxed mb-10">
            Estamos expandiéndonos ciudad por ciudad. Te avisaremos cuando estemos
            disponibles en tu región. ¡Gracias por tu paciencia!
          </p>

          {/* Badge de estado */}
          <div className="inline-flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl px-6 py-3 mb-10">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-[0_0_10px_rgba(251,191,36,0.5)]" />
            <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">
              Próximamente en tu zona
            </span>
          </div>

          {/* Botón volver */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/login"
              className="px-8 py-4 bg-[#7CB9E8] hover:bg-white text-[#00275B] font-black text-[10px] uppercase tracking-widest rounded-2xl transition-all shadow-xl active:scale-95"
            >
              Volver al inicio
            </a>
            <a
              href="/shared/profile"
              className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white/60 font-black text-[10px] uppercase tracking-widest rounded-2xl border border-white/10 transition-all active:scale-95"
            >
              Mi perfil
            </a>
          </div>

          {/* Footer */}
          <p className="mt-16 text-[8px] font-black text-white/10 uppercase tracking-[0.5em]">
            MiLocal.Ar Network �?� Expansión Provincial 2026
          </p>
        </div>
      </div>
    );
  }

  // Usuario habilitado �?" renderizamos el contenido normalmente
  return <>{children}</>;
}

