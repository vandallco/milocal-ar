import { getPublicStoreData } from "@/app/actions/public";
import { notFound } from "next/navigation";
import Link from 'next/link';

export default async function PublicStorePage({ params }: { params: { id: string } }) {
  const result = await getPublicStoreData(params.id);

  if (!result.success || !result.store) {
    notFound();
  }

  const { store, products } = result;

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Header Premium */}
      <header className="relative h-64 bg-slate-900 overflow-hidden">
        {store.storefrontImageUrl ? (
          <img 
            src={store.storefrontImageUrl} 
            className="w-full h-full object-cover opacity-60"
            alt={store.storeName}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#7CB9E8] to-[#00275B] opacity-80" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="bg-[#7CB9E8] text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">Tienda Oficial</span>
                <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              </div>
              <h1 className="text-4xl md:text-6xl font-black text-white italic uppercase tracking-tighter leading-none">
                {store.storeName}
              </h1>
              <p className="text-slate-300 font-bold flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                {store.address}, {store.city}
              </p>
            </div>
            <a 
              href={`https://wa.me/${store.whatsappNumber.replace(/[^\d]/g, '')}`}
              target="_blank"
              className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-4 rounded-2xl font-black uppercase italic tracking-tighter text-lg shadow-[0_20px_50px_rgba(16,185,129,0.3)] transition-all active:scale-95 flex items-center justify-center gap-3"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              Escribinos
            </a>
          </div>
        </div>
      </header>

      {/* Grid de Productos */}
      <main className="max-w-6xl mx-auto p-8 py-16">
        <div className="flex items-center justify-between mb-12">
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic">
            Nuestros <span className="text-[#7CB9E8]">Productos</span>
          </h2>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-white px-4 py-2 rounded-full border border-slate-100 italic">
            {products.length} art�culos disponibles
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {products.map(product => (
            <div key={product.id} className="group bg-white rounded-[2.5rem] border border-slate-100 p-6 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-2 flex flex-col h-full">
              <div className="aspect-square bg-slate-50 rounded-[2rem] overflow-hidden mb-6 relative shadow-inner border border-slate-50">
                {product.image ? (
                  <img src={product.image} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={product.name} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-5xl">??</div>
                )}
                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full border border-slate-100">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">En Stock</span>
                </div>
              </div>
              <div className="space-y-1 mb-6 flex-1">
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{product.brand}</p>
                <h3 className="text-xl font-black text-slate-900 leading-tight uppercase italic">{product.name}</h3>
                <p className="text-xs font-bold text-slate-400 italic">Por {product.unit || 'unidad'}</p>
              </div>
              <div className="pt-6 border-t border-dashed border-slate-100 flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Precio</span>
                  <p className="text-3xl font-black text-slate-900 tracking-tighter">${product.price.toLocaleString('es-AR')}</p>
                </div>
                <a 
                  href={`https://wa.me/${store.whatsappNumber.replace(/[^\d]/g, '')}?text=${encodeURIComponent(`�Hola! ?? Vi tu cat�logo en MiLocal.Ar y me interesa comprar: *${product.name}*`)}`}
                  target="_blank"
                  className="bg-slate-950 text-white w-14 h-14 rounded-2xl flex items-center justify-center hover:bg-emerald-500 transition-colors shadow-lg active:scale-90"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
                </a>
              </div>
            </div>
          ))}
        </div>

        {products.length === 0 && (
          <div className="bg-white rounded-[3rem] border-2 border-dashed border-slate-200 p-20 text-center flex flex-col items-center justify-center space-y-4">
            <span className="text-6xl opacity-20">??</span>
            <p className="text-slate-400 font-black uppercase tracking-widest text-sm italic">Pr�ximamente más productos</p>
          </div>
        )}
      </main>

      {/* Footer Powered By */}
      <footer className="py-20 text-center border-t border-slate-100 mt-20">
        <Link href="/" className="inline-flex flex-col items-center gap-3 group">
          <div className="w-16 h-16 bg-white border-2 border-slate-100 rounded-2xl flex flex-col items-center justify-center text-slate-900 shadow-sm group-hover:border-[#7CB9E8] transition-all text-xl font-black italic leading-none">
            <span className="text-[#7CB9E8] text-[10px] not-italic mb-1">O</span>
            FERTAR
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Impulsado por MiLocal.Ar</p>
        </Link>
      </footer>
    </div>
  );
}
