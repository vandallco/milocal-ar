'use client';
import { useDemoMode } from '@/hooks/use-demo-mode';
import { X } from 'lucide-react';
import Link from 'next/link';

export default function DemoBanner() {
  const { isDemoMode, shouldShow, launchDate, isAdmin, bannerDismissed, dismissBanner } = useDemoMode();

  // Si no está en modo demo o no debe mostrarse, o está descartado, o es administrador, no se muestra.
  if (!isDemoMode || !shouldShow || bannerDismissed || isAdmin) return null;

  // Calcular días restantes para el lanzamiento
  let daysRemaining = 0;
  if (launchDate) {
    const diffTime = launchDate.getTime() - new Date().getTime();
    daysRemaining = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  }

  return (
    <div className="w-full bg-[#D6EBF7] text-[#1A1A2E] px-4 py-2.5 flex items-center justify-between border-b border-[#7BB3D9]/30 z-[10000] sticky top-0 animate-in slide-in-from-top duration-300 font-sans shadow-sm">
      <div className="flex items-center justify-between w-full max-w-md mx-auto text-[11px] font-bold">
        {/* Celular: Texto Corto */}
        <span className="md:hidden">
          �Ys? <span className="uppercase text-[#4A90B8] mr-1">Modo Demo</span> · {daysRemaining > 0 ? `Lanzamiento en ${daysRemaining} días` : 'Próximamente'}
        </span>
        {/* Escritorio / Tablet: Texto Completo */}
        <span className="hidden md:inline">
          �Ys? Estás explorando *MiLocal.ar* en modo demo. {daysRemaining > 0 ? `Lanzamiento oficial en ${daysRemaining} días.` : ''}
        </span>

        <div className="flex items-center gap-3">
          <Link href="/register" className="text-[#4A90B8] underline hover:text-[#7BB3D9] uppercase tracking-wider text-[9px] font-black">
            Acceso Completo
          </Link>
          <button 
            onClick={dismissBanner}
            className="p-1 hover:bg-[#7BB3D9]/20 rounded-full transition-colors text-slate-500"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

