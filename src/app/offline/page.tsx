'use client';

const WifiOff = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="2" y1="2" x2="22" y2="22"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><path d="M12 20h.01"/></svg>;
const RefreshCw = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${className} animate-spin`}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>;
const Package = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M16.5 9.4 7.5 4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" y1="22" x2="12" y2="12"/></svg>;

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 select-none">
      <div className="max-w-md w-full text-center space-y-10">
        {/* Icon with animated pulse */}
        <div className="relative mx-auto w-28 h-28 bg-primary/5 rounded-[2.5rem] flex items-center justify-center">
          <div className="absolute inset-0 bg-primary/10 rounded-[2.5rem] animate-ping opacity-20" />
          <WifiOff className="w-14 h-14 text-primary relative z-10" />
        </div>

        {/* Title & Description */}
        <div className="space-y-4">
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic">
            Sin conexión
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed font-medium">
            Verificá tu conexión Wi-Fi o datos móviles. 
            Las funciones de consulta de catálogo siguen disponibles gracias a nuestra red de caché.
          </p>
        </div>

        {/* Features offline status */}
        <div className="bg-white rounded-modal p-6 border border-slate-100 space-y-5 shadow-xl shadow-black/5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Package className="w-6 h-6 text-emerald-500" />
            </div>
            <div className="text-left">
              <p className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Catálogo Disponible</p>
              <p className="text-xs text-slate-400 font-medium leading-tight">Podés navegar productos previamente visitados.</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-4">
          <button
            onClick={() => window.location.reload()}
            className="w-full bg-slate-900 text-white font-black py-5 rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:bg-black transition-all flex items-center justify-center gap-3 active:scale-95 shadow-2xl shadow-slate-900/20"
            aria-label="Reintentar conexión"
          >
            <RefreshCw className="w-4 h-4" />
            Reintentar Acceso
          </button>
          
          <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.5em] pt-4">
            MiLocal.Ar �?" B2B Distribution
          </p>
        </div>
      </div>
    </div>
  );
}

