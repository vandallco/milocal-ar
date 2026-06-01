'use client';

import { useEffect } from 'react';

export default function MinoristaError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[MINORISTA_ERROR]', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8 bg-slate-50 text-slate-900">
      <div className="relative bg-white rounded-[2rem] w-full max-w-md p-8 shadow-xl text-center space-y-6">
        <div className="w-16 h-16 bg-sky-50 rounded-full flex items-center justify-center text-3xl mx-auto text-[#7CB9E8]">
          🛑
        </div>
        <h2 className="text-xl font-black uppercase tracking-tight text-slate-900">Error en Mi Actividad</h2>
        <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
          No pudimos procesar tus pedidos o compras. Por favor, reintentá cargar la actividad.
        </p>
        <div className="pt-4 flex gap-4">
          <button
            onClick={() => window.location.href = '/minorista'}
            className="flex-1 py-3 bg-slate-100 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-all cursor-pointer"
          >
            Nueva Compra
          </button>
          <button
            onClick={reset}
            className="flex-1 py-3 bg-[#00275B] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#043373] transition-all cursor-pointer shadow-lg shadow-[#00275B]/20"
          >
            Reintentar
          </button>
        </div>
      </div>
    </div>
  );
}

