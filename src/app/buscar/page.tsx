// src/app/buscar/page.tsx
import React, { Suspense } from 'react';
import { prisma } from '@/lib/dal/catalog';
import SearchBar from '@/components/search/SearchBar';
import { Filter, MapPin, Grid, List as ListIcon, Star } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

async function getCategories() {
  return await prisma.category.findMany({
    where: { parentId: null },
    include: { children: true }
  });
}

export default async function SearchPage({ searchParams }: { searchParams: any }) {
  const params = await searchParams;
  const q = params.q || '';
  const categoryId = params.categoryId;
  
  const categories = await getCategories();

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header Búsqueda */}
      <div className="bg-white border-b border-slate-200 pt-8 pb-4 sticky top-0 z-40">
        <div className="container mx-auto px-4">
          <SearchBar />
          <div className="flex items-center justify-between mt-6 overflow-x-auto pb-2 gap-4 no-scrollbar">
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-xl text-sm font-medium hover:bg-slate-200 transition-colors">
                <Filter size={16} />
                Filtros
              </button>
              <div className="h-6 w-px bg-slate-200 mx-2" />
              {categories.map((cat: any) => (
                <Link 
                  key={cat.id}
                  href={`/buscar?q=${q}&categoryId=${cat.id}`}
                  className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                    categoryId === cat.id ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-400'
                  }`}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-1">
              <button className="p-2 bg-slate-100 rounded-lg text-blue-600 shadow-sm">
                <Grid size={18} />
              </button>
              <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
                <ListIcon size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 mt-8">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Sidebar Filtros */}
          <aside className="hidden md:block w-64 space-y-8">
            <div>
              <h3 className="font-bold text-slate-900 mb-4">Ubicación</h3>
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                  <input type="radio" name="radius" className="w-4 h-4 text-blue-600" defaultChecked />
                  Cerca mío (50km)
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                  <input type="radio" name="radius" className="w-4 h-4 text-blue-600" />
                  Provincia
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                  <input type="radio" name="radius" className="w-4 h-4 text-blue-600" />
                  Todo el país
                </label>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-slate-900 mb-4">Rango de Precio</h3>
              <div className="flex items-center gap-2">
                <input type="number" placeholder="Min" className="w-full p-2 bg-white border border-slate-200 rounded-lg text-sm" />
                <span className="text-slate-400">-</span>
                <input type="number" placeholder="Max" className="w-full p-2 bg-white border border-slate-200 rounded-lg text-sm" />
              </div>
            </div>

            <div>
              <h3 className="font-bold text-slate-900 mb-4">Tipo de Vendedor</h3>
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded text-blue-600" />
                  Fábricas Directas
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded text-blue-600" />
                  Mayoristas Oficiales
                </label>
              </div>
            </div>
          </aside>

          {/* Grid de Resultados */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900">
                {q ? `Resultados para "${q}"` : 'Explorar Catálogo'}
                <span className="ml-2 text-sm font-normal text-slate-500">(0 productos)</span>
              </h2>
              <select className="bg-transparent text-sm font-medium text-slate-600 border-none focus:ring-0 cursor-pointer">
                <option>Más relevantes</option>
                <option>Menor precio</option>
                <option>Mayor precio</option>
                <option>Mejor reputación</option>
              </select>
            </div>

            <Suspense fallback={<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-80 bg-white rounded-2xl border border-slate-100 shadow-sm" />
              ))}
            </div>}>
              <SearchResults q={q} categoryId={categoryId} />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}

async function SearchResults({ q, categoryId }: { q: string, categoryId?: string }) {
  // En un entorno real, esto llamaría a la API interna o al DAL
  // Por ahora simulamos la búsqueda para mostrar la UI
  const results = await prisma.masterProduct.findMany({
    where: {
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { brand: { contains: q, mode: 'insensitive' } },
      ],
      categoryId: categoryId || undefined
    },
    include: {
      category: true,
      inventory: {
        include: { wholesaler: true }
      }
    },
    take: 20
  });

  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mb-4">
          <Search size={32} />
        </div>
        <h3 className="text-lg font-bold text-slate-900">No encontramos resultados</h3>
        <p className="text-slate-500 mt-2">Intenta con otros términos o ajusta los filtros.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {results.map((product) => {
        const bestOffer = product.inventory[0];
        return (
          <div key={product.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden group">
            <div className="aspect-square bg-slate-50 relative overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center text-slate-300">
                {/* Marcador de posición para imagen */}
                <div className="flex flex-col items-center">
                  <Grid size={48} strokeWidth={1} />
                  <span className="text-[10px] uppercase tracking-widest mt-2 font-bold">Sin Imagen</span>
                </div>
              </div>
              {product.brand && (
                <div className="absolute top-3 left-3 bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-[10px] font-bold text-slate-600 uppercase shadow-sm border border-slate-100">
                  {product.brand}
                </div>
              )}
            </div>
            <div className="p-4">
              <div className="text-[10px] font-bold text-blue-600 uppercase mb-1 tracking-wider">
                {product.category?.name || 'General'}
              </div>
              <h3 className="font-bold text-slate-900 line-clamp-1 mb-2 group-hover:text-blue-600 transition-colors">
                {product.name}
              </h3>
              
              <div className="flex items-end justify-between mt-4">
                <div>
                  <div className="text-[10px] text-slate-400 font-medium">Desde</div>
                  <div className="text-lg font-black text-slate-900">
                    ${bestOffer ? Number(bestOffer.wholesalePrice).toLocaleString() : '---'}
                  </div>
                </div>
                <Link 
                  href={`/producto/${product.id}`}
                  className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-600 transition-colors"
                >
                  Ver Proveedores
                </Link>
              </div>
              
              {bestOffer?.wholesaler && (
                <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded bg-slate-100 flex items-center justify-center text-[8px] font-bold">
                      {bestOffer.wholesaler.storeName?.[0]}
                    </div>
                    <span className="text-[10px] font-semibold text-slate-600">{bestOffer.wholesaler.storeName}</span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-bold text-amber-500">
                    <Star size={10} fill="currentColor" />
                    4.8
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Search({ size }: { size: number }) {
  return <SearchBarIcon size={size} />;
}

function SearchBarIcon({ size }: { size: number }) {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

