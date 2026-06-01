'use client';

import React, { useEffect } from 'react';
const AlertCircle = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
const RefreshCcw = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>;
const Home = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-20 h-20 bg-slate-900 text-white rounded-full flex items-center justify-center mb-6 shadow-2xl">
        <AlertCircle className="w-10 h-10" />
      </div>
      
      <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic mb-2">
        Fallo Crítico <span className="text-rose-600">Sistema Admin</span>
      </h2>
      
      <p className="text-slate-500 font-medium max-w-md mb-10 leading-relaxed uppercase text-[10px] tracking-widest">
        Se ha detectado una excepción en el núcleo administrativo. 
        Este evento ha sido registrado para auditoría.
      </p>

      <div className="flex flex-col sm:flex-row gap-4 w-full max-w-xs">
        <button
          onClick={() => reset()}
          className="flex-1 bg-slate-950 text-white font-black py-4 rounded-xl shadow-xl hover:bg-black transition-all active:scale-95 flex items-center justify-center gap-2 uppercase tracking-widest text-[10px]"
        >
          <RefreshCcw className="w-4 h-4" /> Reiniciar Núcleo
        </button>
        
        <Link
          href="/"
          className="flex-1 bg-white border border-slate-200 text-slate-400 font-black py-4 rounded-xl hover:bg-slate-50 transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-[10px]"
        >
          <Home className="w-4 h-4" /> Consola
        </Link>
      </div>
    </div>
  );
}

