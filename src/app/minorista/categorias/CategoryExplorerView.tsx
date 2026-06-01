'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  Search, 
  MapPin, 
  Truck, 
  LayoutGrid, 
  SlidersHorizontal,
  ChevronRight,
  PackageSearch
} from 'lucide-react';
import { CATEGORY_STRUCTURE } from '@/lib/constants/categories';
import { getExplorerOffers } from '@/app/actions/marketplace';
import MarketProductCard from '@/components/minorista/MarketProductCard';
import { useCartStore } from '@/store/useCartStore';
import { toast } from 'sonner';
import { useUrlState } from '@/hooks/use-url-state';
import { CategoryGridSkeleton } from '@/components/shared/skeleton';

interface CategoryExplorerViewProps {
  userCoords: { lat: number; lng: number } | null;
  buyerId: string;
}

export default function CategoryExplorerView({ userCoords, buyerId }: CategoryExplorerViewProps) {
  const searchParams = useSearchParams();
  
  // URL states
  const [category, setCategory] = useUrlState<string>('cat', '');
  const [radiusStr, setRadiusStr] = useUrlState<string>('r', '30');
  const [deliveryStr, setDeliveryStr] = useUrlState<string>('delivery', 'false');
  const [searchTerm, setSearchTerm] = useUrlState<string>('q', '');
  const [sortOption, setSortOption] = useUrlState<string>('sort', 'relevante');

  const [localSearch, setLocalSearch] = useState<string>(searchTerm);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(localSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch]);

  const radius = Number(radiusStr) || 30;
  const onlyDelivery = deliveryStr === 'true';

  const filters = {
    category,
    radius,
    onlyDelivery,
    searchTerm
  };
  
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const addItem = useCartStore(state => state.addItem);

  const handleAddItem = (item: any) => {
    addItem({
      id: item.productId,
      wholesalerId: item.wholesalerId,
      wholesalerName: item.wholesalerName,
      name: item.name,
      price: item.price,
      quantity: 1
    });
    toast.success(`Añadido: ${item.name}`, {
      description: `Proveedor: ${item.wholesalerName}`,
      duration: 2000,
    });
  };

  const fetchOffers = useCallback(async () => {
    if (!userCoords) return;
    setLoading(true);
    try {
      const res = await getExplorerOffers({
        userLat: userCoords.lat,
        userLng: userCoords.lng,
        maxKm: filters.radius,
        category: filters.category,
        onlyDelivery: filters.onlyDelivery,
        searchTerm: filters.searchTerm,
        buyerId
      });
      if (res.success) setOffers(res.offers || []);
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error(err);
      }
    } finally {
      setLoading(false);
    }
  }, [userCoords, filters, buyerId]);

  useEffect(() => {
    const timer = setTimeout(() => fetchOffers(), 500);
    return () => clearTimeout(timer);
  }, [fetchOffers]);

  // Ordenamiento client-side
  const sortedOffers = [...offers].sort((a, b) => {
    if (sortOption === 'precio_asc') return a.price - b.price;
    if (sortOption === 'precio_desc') return b.price - a.price;
    if (sortOption === 'nombre_asc') return a.name.localeCompare(b.name);
    // 'relevante': destacadas primero
    if (a.isFeatured && !b.isFeatured) return -1;
    if (!a.isFeatured && b.isFeatured) return 1;
    return 0;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 uppercase italic tracking-tighter">Explorador de <span className="text-[#7CB9E8]">Ofertas</span></h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Encontrá los mejores precios de mayoristas en tu zona</p>
        </div>
        
        <div className="relative w-full md:w-96 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-[#7CB9E8] transition-colors" />
          <input 
            type="text" 
            placeholder="¿Qué estás buscando hoy?"
            className="w-full bg-white border border-slate-100 p-4 pl-12 rounded-2xl font-bold text-sm shadow-sm focus:ring-2 focus:ring-[#7CB9E8]/20 focus:border-[#7CB9E8] transition-all"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Sección: Cuadrados de Categorías */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 mb-2">
        {/* Botón "Todas" */}
        <button
          onClick={() => setCategory('')}
          className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-1.5 min-h-[90px] justify-center ${
            filters.category === '' 
              ? 'bg-[#00275B] text-white border-[#00275B] shadow-lg scale-[1.03]' 
              : 'bg-white text-slate-700 border-slate-100 hover:border-[#7CB9E8] hover:shadow-sm'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[9px] font-black uppercase tracking-wider text-center leading-tight">Todas</span>
          <span className={`text-[8px] font-bold ${filters.category === '' ? 'text-white/70' : 'text-slate-400'}`}>
            {offers.length} ofertas
          </span>
        </button>

        {/* Botones por categoría */}
        {CATEGORY_STRUCTURE.map(cat => {
          const count = offers.filter(o => {
            const offerCategory = (o.category || '').toLowerCase();
            return offerCategory.includes(cat.name.toLowerCase());
          }).length;
          const isActive = filters.category === cat.name;

          return (
            <button
              key={cat.name}
              onClick={() => setCategory(cat.name)}
              className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-1.5 min-h-[90px] justify-center ${
                isActive
                  ? 'bg-[#00275B] text-white border-[#00275B] shadow-lg scale-[1.03]'
                  : 'bg-white text-slate-700 border-slate-100 hover:border-[#7CB9E8] hover:shadow-sm'
              }`}
            >
              {/* CATEGORY_STRUCTURE.icon es un React.ReactNode con el emoji */}
              <span className="text-xl leading-none">{cat.icon}</span>
              <span className="text-[9px] font-black uppercase tracking-wider text-center leading-tight line-clamp-2">
                {cat.name}
              </span>
              <span className={`text-[8px] font-bold ${isActive ? 'text-white/70' : 'text-slate-400'}`}>
                {count > 0 ? `${count} oferta${count !== 1 ? 's' : ''}` : 'Sin ofertas'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filtros secundarios: Radio y Entrega */}
      <div className="bg-white border border-slate-100 rounded-[2rem] p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-5 pb-3 border-b border-slate-50">
          <SlidersHorizontal className="w-4 h-4 text-[#7CB9E8]" />
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Filtros Avanzados</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Radio de Cercanía */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                <MapPin className="w-3 h-3" /> Radio: {filters.radius}km
              </label>
            </div>
            <input 
              type="range" 
              min="1" 
              max="100" 
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-[#7CB9E8]"
              value={filters.radius}
              onChange={(e) => setRadiusStr(e.target.value)}
            />
            <div className="flex justify-between text-[8px] font-black text-slate-300 uppercase">
              <span>1km</span>
              <span>50km</span>
              <span>100km</span>
            </div>
          </div>

          {/* Entrega */}
          <div className="space-y-4 flex flex-col justify-end">
            <label className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100 cursor-pointer hover:bg-slate-100 transition-all group">
              <input 
                type="checkbox" 
                className="w-5 h-5 rounded border-slate-300 text-[#7CB9E8] focus:ring-[#7CB9E8] cursor-pointer"
                checked={filters.onlyDelivery}
                onChange={(e) => setDeliveryStr(String(e.target.checked))}
              />
              <div className="flex flex-col">
                <span className="text-xs font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                  <Truck className="w-3 h-3 text-[#7CB9E8]" /> Sólo con entrega
                </span>
                <span className="text-[9px] font-bold text-slate-400">Ver solo mayoristas que envían a domicilio</span>
              </div>
            </label>
          </div>
        </div>
      </div>


      {/* Results Grid */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-xl font-black text-slate-900 uppercase italic tracking-tight">
            Resultados <span className="text-slate-400 ml-2 text-sm font-bold">({sortedOffers.length} ofertas encontradas)</span>
          </h2>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <label htmlFor="sort-select" className="text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
              Ordenar por:
            </label>
            <select
              id="sort-select"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              className="bg-white border border-slate-200 text-xs font-bold text-slate-700 rounded-xl py-2 px-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer w-full sm:w-auto shadow-sm"
            >
              <option value="relevante">Relevantes (Destacados primero)</option>
              <option value="precio_asc">Menor precio</option>
              <option value="precio_desc">Mayor precio</option>
              <option value="nombre_asc">Nombre A-Z</option>
            </select>
          </div>
        </div>

        {loading ? (
          <CategoryGridSkeleton />
        ) : sortedOffers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedOffers.map((item) => (
              <MarketProductCard 
                key={item.id} 
                item={item} 
                onAdd={() => handleAddItem(item)} 
              />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-100 rounded-[3rem] p-20 text-center flex flex-col items-center gap-6 shadow-sm">
             <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
               <PackageSearch className="w-10 h-10" />
             </div>
             <div className="max-w-md">
               <h3 className="text-lg font-black text-slate-800 uppercase italic mb-2">No encontramos lo que buscás</h3>
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-loose">
                 Probá ajustando los filtros de radio o categoría para ver más opciones en otras zonas.
               </p>
             </div>
          </div>
        )}
      </div>

    </div>
  );
}

