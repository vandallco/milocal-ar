'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[GLOBAL_ERROR]', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-8 bg-slate-50 text-slate-900">
      <div className="relative bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl text-center space-y-6">
        <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center text-3xl mx-auto text-rose-500">
          �s�️
        </div>
        <h2 className="text-xl font-black uppercase tracking-tight text-slate-900">Algo salió mal</h2>
        <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
          Ocurrió un error inesperado al procesar la página. Por favor, intentá recargar o reintentar la acción.
        </p>
        <div className="pt-4 flex gap-4">
          <button
            onClick={() => window.location.href = '/'}
            className="flex-1 py-3 bg-slate-100 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-all cursor-pointer"
          >
            Ir al Inicio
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

