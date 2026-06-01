'use client';

import { useEffect } from 'react';
import { logger } from '@/lib/logger';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    logger.error('CRITICAL: Error global de layout', { error: error.message, stack: error.stack, digest: error.digest });
  }, [error]);

  return (
    <html>
      <body className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 font-sans text-center">
        <div className="bg-slate-800 p-12 rounded-[4rem] shadow-2xl border-t-8 border-[#7CB9E8] max-w-lg w-full">
           <div className="text-6xl mb-8">�Ys?</div>
           <h1 className="text-4xl font-black text-white tracking-tighter mb-4 uppercase italic">Error Crítico</h1>
           <p className="text-slate-400 font-bold mb-10 text-lg">
             Hubo un error en los sistemas centrales. Estamos trabajando para restaurar el servicio.
           </p>
           
           <button
             onClick={() => reset()}
             className="w-full bg-[#7CB9E8] text-white font-black py-5 rounded-3xl hover:opacity-90 transition-all shadow-xl shadow-[#7CB9E8]/20 active:scale-95 uppercase tracking-widest"
           >
             Reiniciar Plataforma
           </button>
        </div>
        <div className="mt-12">
            <p className="text-[12px] font-black text-[#7CB9E8] uppercase tracking-[0.5em] mb-2">MiLocal.Ar</p>
            <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Sistema de Recuperación Automática</p>
        </div>
      </body>
    </html>
  );
}

