import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-24 h-24 bg-slate-900 rounded-[2rem] flex items-center justify-center text-4xl shadow-2xl mb-8">
        <span className="text-[#7CB9E8]">�Y"�</span>
      </div>
      <h1 className="text-6xl font-black text-slate-900 tracking-tighter mb-4">404</h1>
      <p className="text-slate-500 font-medium text-lg mb-8 max-w-md text-center">
        No pudimos encontrar la página que estás buscando en la red de <span className="font-bold text-slate-900">MiLocal.Ar</span>.
      </p>
      <Link 
        href="/"
        className="bg-slate-900 text-white font-black uppercase tracking-widest text-[10px] px-8 py-4 rounded-xl hover:bg-[#7CB9E8] hover:text-[#00275B] transition-all shadow-xl active:scale-95"
      >
        Volver al Inicio
      </Link>
    </div>
  );
}

