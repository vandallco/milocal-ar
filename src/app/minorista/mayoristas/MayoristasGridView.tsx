'use client';

import React, { useState, useEffect } from 'react';
import { 
  Search, 
  MapPin, 
  Heart, 
  ShoppingBag, 
  Truck, 
  Store,
  ChevronDown,
  AlertCircle
} from 'lucide-react';
import { toggleFollowPage } from '@/app/actions/tienda';
import { getOptimizedImageUrl, IMAGE_SIZES } from '@/lib/image-utils';
import { useUrlState } from '@/hooks/use-url-state';
import { toast } from 'sonner';
import { MayoristaCardSkeleton } from '@/components/shared/skeleton';

interface MayoristaItem {
  id: number;
  userId: string;
  slug: string;
  descripcion: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  pedidoMinimo: number | null;
  costoEnvio: number | null;
  envioGratisDesde: number | null;
  tiempoEntrega: string | null;
  mediosPago: string[];
  visitCount: number;
  storeName: string;
  city: string;
  address: string | null;
  storefrontImageUrl: string | null;
  isFollowing: boolean;
  distance: number | null;
}

interface MayoristasGridViewProps {
  initialItems: MayoristaItem[];
  initialNextCursor: string | null;
  cities: Array<{ id: string; name: string }>;
}

export default function MayoristasGridView({
  initialItems,
  initialNextCursor,
  cities
}: MayoristasGridViewProps) {
  const [items, setItems] = useState<MayoristaItem[]>(initialItems);
  
  // URL states
  const [activeTab, setActiveTab] = useUrlState<'todos' | 'favoritos'>('tab', 'todos');
  const [search, setSearch] = useUrlState<string>('q', '');
  const [selectedCityId, setSelectedCityId] = useUrlState<string>('city', '');
  const [nextCursor, setNextCursor] = useUrlState<string>('cursor', initialNextCursor || '');
  const [sortOption, setSortOption] = useUrlState<string>('sort', 'relevante');

  // Local state for search input text
  const [localSearch, setLocalSearch] = useState<string>(search);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Debounce search update in URL
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(localSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch]);

  // Efecto para volver a buscar cuando cambian los filtros
  useEffect(() => {
    const fetchFiltered = async () => {
      setLoading(true);
      try {
        const queryParams = new URLSearchParams({
          search,
          cityId: selectedCityId,
          followedOnly: activeTab === 'favoritos' ? 'true' : 'false',
          limit: '10'
        });
        const res = await fetch(`/api/minorista/mayoristas?${queryParams.toString()}`);
        const data = await res.json();
        if (data.success) {
          setItems(data.items);
          setNextCursor(data.nextCursor);
        }
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.error("Error al buscar mayoristas:", err);
        }
      } finally {
        setLoading(false);
      }
    };

    // Debounce para la búsqueda de texto
    const timer = setTimeout(fetchFiltered, 300);
    return () => clearTimeout(timer);
  }, [search, selectedCityId, activeTab]);

  // Cargar más elementos (Paginación por cursor)
  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const queryParams = new URLSearchParams({
        search,
        cityId: selectedCityId,
        followedOnly: activeTab === 'favoritos' ? 'true' : 'false',
        limit: '10',
        cursor: nextCursor
      });
      const res = await fetch(`/api/minorista/mayoristas?${queryParams.toString()}`);
      const data = await res.json();
      if (data.success) {
        setItems(prev => [...prev, ...data.items]);
        setNextCursor(data.nextCursor);
      }
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error("Error al cargar más mayoristas:", err);
      }
    } finally {
      setLoadingMore(false);
    }
  };

  // Seguir / Dejar de seguir en tiempo real
  const handleFollowToggle = async (itemId: number) => {
    try {
      const res = await toggleFollowPage(itemId);
      if (res.success) {
        // Actualizar estado local en el item modificado
        setItems(prev => prev.map(item => {
          if (item.id === itemId) {
            return { ...item, isFollowing: res.following ?? false };
          }
          return item;
        }));

        // Si estamos en la pestaña de favoritos y dejamos de seguir, removemos el item
        if (activeTab === 'favoritos' && !res.following) {
          setItems(prev => prev.filter(item => item.id !== itemId));
        }
        toast.success(res.following ? "Ahora sigues a este mayorista." : "Has dejado de seguir a este mayorista.");
      } else {
        toast.error(res.error || "No se pudo cambiar el estado de seguimiento.");
      }
    } catch (err) {
      toast.error("Error al intentar conectarse al servidor.");
    }
  };

  // Ordenamiento client-side
  const sortedItems = [...items].sort((a, b) => {
    if (sortOption === 'nombre_asc') return a.storeName.localeCompare(b.storeName);
    if (sortOption === 'pedido_min_asc') return (a.pedidoMinimo ?? 0) - (b.pedidoMinimo ?? 0);
    if (sortOption === 'visitas_desc') return b.visitCount - a.visitCount;
    // 'relevante' o por defecto: favoritos primero
    if (a.isFollowing && !b.isFollowing) return -1;
    if (!a.isFollowing && b.isFollowing) return 1;
    return 0;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 font-sans bg-slate-50 min-h-screen">
      
      {/* Cabecera del Directorio */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-200 pb-6 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-800 flex items-center gap-2">
            <Store className="w-8 h-8 text-indigo-600" />
            Distribuidoras Mayoristas
          </h1>
          <p className="text-slate-500 text-sm font-medium mt-1">
            Encontrá y seguí a los mejores mayoristas de cercanía para abastecer tu local minorista.
          </p>
        </div>

        {/* Tabs de Navegación */}
        <div className="bg-slate-200/60 p-1.5 rounded-2xl flex gap-1 self-start md:self-center shadow-sm">
          <button
            onClick={() => setActiveTab('todos')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
              activeTab === 'todos'
                ? 'bg-white text-slate-800 shadow'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            Todos
          </button>
          <button
            onClick={() => setActiveTab('favoritos')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 ${
              activeTab === 'favoritos'
                ? 'bg-white text-slate-800 shadow'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
            Mis Favoritos
          </button>
        </div>
      </div>

      {/* Buscador & Filtros */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4 mb-8">
        {/* Buscador de texto */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar distribuidora por nombre o rubro..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full bg-slate-50 pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm placeholder-slate-400 text-slate-700 font-semibold"
          />
        </div>

        {/* Filtro por Ciudad */}
        <div className="relative w-full md:min-w-[200px]">
          <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
          <select
            value={selectedCityId}
            onChange={(e) => setSelectedCityId(e.target.value)}
            className="w-full bg-slate-50 pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm text-slate-700 font-bold appearance-none cursor-pointer"
          >
            <option value="">Todas las ciudades</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
        </div>

        {/* Ordenamiento */}
        <div className="relative w-full md:min-w-[200px]">
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
            className="w-full bg-slate-50 pl-4 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm text-slate-700 font-bold appearance-none cursor-pointer"
          >
            <option value="relevante">Relevantes (Favoritos primero)</option>
            <option value="nombre_asc">Nombre A-Z</option>
            <option value="pedido_min_asc">Menor pedido mínimo</option>
            <option value="visitas_desc">Más populares</option>
          </select>
          <ChevronDown className="absolute right-3 top-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Grid de Distribuidores */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <MayoristaCardSkeleton key={idx} />
          ))}
        </div>
      ) : (
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedItems.map((item) => (
              <div 
                key={item.id}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all flex flex-col overflow-hidden relative group"
              >
                {/* Portada en la card */}
                <div className="h-28 bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-500 relative flex-shrink-0">
                  {item.coverUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={getOptimizedImageUrl(item.coverUrl, IMAGE_SIZES.tiendaCover)} 
                      alt="Portada de tienda" 
                      className="w-full h-full object-cover opacity-90" 
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  {/* Botón Favorito Flotante */}
                  <button
                    onClick={() => handleFollowToggle(item.id)}
                    className={`absolute top-3 right-3 p-2.5 rounded-full shadow-md backdrop-blur-sm active:scale-95 transition-all ${
                      item.isFollowing 
                        ? 'bg-rose-50 text-rose-600' 
                        : 'bg-white/80 hover:bg-white text-slate-500'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${item.isFollowing ? 'fill-current text-rose-500' : ''}`} />
                  </button>
                </div>

                {/* Logo circular superpuesto */}
                <div className="w-16 h-16 rounded-xl border-2 border-white bg-slate-100 shadow absolute top-12 left-5 overflow-hidden flex items-center justify-center">
                  {item.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={getOptimizedImageUrl(item.logoUrl, IMAGE_SIZES.avatarSmall)} 
                      alt={item.storeName} 
                      className="w-full h-full object-cover" 
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-indigo-50 text-indigo-700 font-bold text-lg">
                      {item.storeName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>

                {/* Contenido descriptivo */}
                <div className="p-5 pt-8 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="font-extrabold text-slate-800 text-base leading-snug line-clamp-1">
                      {item.storeName}
                    </h3>
                    
                    <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400 mt-1 uppercase">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{item.city}</span>
                      {item.distance !== null && (
                        <span className="text-indigo-600 font-black">
                          �?� A {item.distance} km
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 line-clamp-2 mt-2 leading-relaxed font-normal">
                      {item.descripcion || "Bienvenido a nuestra distribuidora mayorista comercial."}
                    </p>
                  </div>

                  {/* Datos logísticos rápidos */}
                  <div className="grid grid-cols-2 gap-3 border-t border-slate-50 pt-3 text-[11px] font-semibold text-slate-600">
                    <div className="flex items-center gap-1">
                      <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />
                      <div>
                        <span className="text-[9px] text-slate-400 font-bold uppercase block">Mínimo</span>
                        <span className="font-extrabold text-slate-800">
                          {item.pedidoMinimo ? `$${item.pedidoMinimo.toLocaleString('es-AR')}` : "Sin mínimo"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5 text-slate-400" />
                      <div>
                        <span className="text-[9px] text-slate-400 font-bold uppercase block">Envío</span>
                        <span className="font-extrabold text-slate-800">
                          {item.costoEnvio === 0 || item.costoEnvio === null ? "Gratis" : `$${item.costoEnvio}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Acciones */}
                  <a
                    href={`/mayorista/tienda/${item.slug}`}
                    className="w-full bg-slate-900 hover:bg-indigo-600 text-white font-bold text-xs py-3 rounded-xl tracking-wider text-center uppercase transition-all shadow active:scale-[0.98] mt-2 block"
                  >
                    Ver Catálogo
                  </a>
                </div>
              </div>
            ))}
          </div>

          {items.length === 0 && (
            <div className="py-16 text-center bg-white rounded-2xl border border-slate-100 p-8 shadow-sm flex flex-col items-center justify-center gap-3">
              <AlertCircle className="w-10 h-10 text-slate-300" />
              <p className="font-bold text-slate-500">No encontramos distribuidoras con estos filtros.</p>
              <p className="text-xs text-slate-400 max-w-xs font-normal">Intentá modificando tu búsqueda de texto o seleccionando otra ciudad.</p>
            </div>
          )}

          {/* Botón Cargar Más */}
          {nextCursor && (
            <div className="flex justify-center mt-12">
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="bg-white hover:bg-slate-50 text-slate-700 font-extrabold text-xs px-6 py-3.5 rounded-xl border border-slate-200 shadow-sm transition-all active:scale-95 flex items-center gap-2 uppercase tracking-wide"
              >
                {loadingMore ? 'Cargando...' : 'Cargar más distribuidoras'}
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );
}

