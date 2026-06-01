// src/app/minorista/ClientKioscoView.tsx
"use client";

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  MessageCircle, 
  MapPin, 
  Grid3X3, 
  Check, 
  AlertTriangle, 
  Truck, 
  ArrowUpDown,
  Compass,
  ChevronRight,
  User,
  ShoppingBag,
  Package,
  Store
} from 'lucide-react';
import { calculateDistance } from '@/lib/geo-utils';
import { normalizePhoneNumber } from '@/lib/whatsapp-utils';
import { getCategoryEmoji } from '@/lib/category-utils';
import EmptyState from '@/components/shared/EmptyState';
import { useUrlState } from '@/hooks/use-url-state';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useEscapeKey } from '@/hooks/use-escape-key';
import { toast } from 'sonner';


interface ClientKioscoViewProps {
  inventoryData: any[];
  flashDeals?: any[];
  todayCategory?: any;
  tomorrowCategoryName?: string | null;
  userSession: any;
  userCoords?: { lat: number; lng: number } | null;
}

const CATEGORIES_LIST = [
  { name: 'Bebidas', icon: '�Y��', dbNames: ['Bebidas y Gaseosas', 'Bebidas Alcohólicas'] },
  { name: 'Golosinas', icon: '�Y��', dbNames: ['Golosinas y snacks'] },
  { name: 'Tabaco', icon: '�Ys�', dbNames: ['Kiosko y tabaquería'] },
  { name: 'Lácteos', icon: '�Y�>', dbNames: ['Lácteos y quesos'] },
  { name: 'Limpieza', icon: '�Y��', dbNames: ['Limpieza del hogar'] },
  { name: 'Perfumería', icon: '�Y��', dbNames: ['Perfumería y cuidado personal'] },
  { name: 'Alimentos', icon: '�YO�', dbNames: ['Alimentos secos y envasados'] },
  { name: 'Otros', icon: '�Y"�', dbNames: ['Fiambres y embutidos', 'Congelados', 'Panaderia y pastelería', 'Carnicería y aves', 'Verdulería y frutas', 'Fármacos y salud', 'Mascotas y veterinaria'] }
];

export default function ClientKioscoView({ 
  inventoryData, 
  flashDeals = [],
  todayCategory,
  tomorrowCategoryName,
  userSession, 
  userCoords 
}: ClientKioscoViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Inicialización de Pestaña Activa
  const [activeTab, setActiveTab] = useUrlState<'whatsapp' | 'cercania' | 'todas'>('tab', 'cercania');

  // Estados de Ubicación
  const [currentCity, setCurrentCity] = useState(userSession?.city || 'Salta Capital');
  const [latitude, setLatitude] = useState(userCoords?.lat || userSession?.latitude || -24.7829);
  const [longitude, setLongitude] = useState(userCoords?.lng || userSession?.longitude || -65.4232);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [selectedCityId, setSelectedCityId] = useState('');
  const [cities, setCities] = useState<any[]>([]);

  // Estados de Modal de Detalles y Reservas
  const [selectedOffer, setSelectedOffer] = useState<any | null>(null);
  const [isReserving, setIsReserving] = useState(false);
  const [reservationCode, setReservationCode] = useState<string | null>(null);
  const [reserveQuantity, setReserveQuantity] = useState(1);

  useEffect(() => {
    if (selectedOffer) {
      setReserveQuantity(selectedOffer.product.minimumOrderQty || 1);
    }
  }, [selectedOffer]);

  // Estados de Categorías y Filtros
  const [categoryName, setCategoryName] = useUrlState<string>('cat', '');
  const selectedCategory = CATEGORIES_LIST.find(c => c.name === categoryName) || null;
  const setSelectedCategory = (cat: any) => {
    setCategoryName(cat ? cat.name : '');
  };

  const [categoryFilter, setCategoryFilter] = useUrlState<'all' | 'delivery' | 'pickup'>('f', 'all');
  const [sortOrder, setSortOrder] = useUrlState<'desc' | 'asc_price' | 'desc_price'>('s', 'desc');
  
  const [urlSearch, setUrlSearch] = useUrlState<string>('q', '');
  const [searchQuery, setSearchQuery] = useState<string>(urlSearch);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setUrlSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Hooks de Accesibilidad para Modales
  const locationModalRef = useFocusTrap(isLocationModalOpen);
  const detailModalRef = useFocusTrap(!!selectedOffer);

  useEscapeKey(() => setIsLocationModalOpen(false), isLocationModalOpen);
  useEscapeKey(() => {
    setSelectedOffer(null);
    setReservationCode(null);
  }, !!selectedOffer);

  // Cargar ciudades para el modal de cambiar ubicación
  useEffect(() => {
    fetch('/api/cities')
      .then(res => res.json())
      .then(data => {
        if (data.cities) {
          setCities(data.cities.filter((c: any) => c.active));
        }
      })
      .catch(() => {
        // Fallback cities
        setCities([
          { id: '1', name: 'Salta Capital' },
          { id: '2', name: 'San Lorenzo' },
          { id: '3', name: 'Vaqueros' },
          { id: '4', name: 'Cerrillos' },
          { id: '5', name: 'Rosario de Lerma' }
        ]);
      });
  }, []);

  // Calcular distancias Haversine para las ofertas
  const offersWithDistance = inventoryData.map(o => {
    let distance = null;
    if (o.originLat && o.originLng && latitude && longitude) {
      distance = calculateDistance(latitude, longitude, o.originLat, o.originLng);
    }
    const hasDelivery = o.wholesaler?.offersDelivery || false;
    return {
      ...o,
      distance: distance !== null ? Math.round(distance * 10) / 10 : null,
      hasDelivery
    };
  });

  const searchedOffers = searchQuery.trim()
    ? offersWithDistance.filter(o => 
        o.product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        (o.product.brand && o.product.brand.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (o.wholesaler?.storeName && o.wholesaler.storeName.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : offersWithDistance;

  // 1. Filtrar ofertas para la Pestaña WhatsApp
  const whatsappOffers = searchedOffers.filter(o => o.channels?.includes('whatsapp'));

  // 2. Filtrar y segmentar ofertas para la Pestaña Cercanía (dentro de 40km)
  const cercaniaOffers = searchedOffers.filter(o => o.distance !== null && o.distance <= 40);
  const deliveryOffers = cercaniaOffers.filter(o => o.hasDelivery);
  const pickupOffers = cercaniaOffers.filter(o => !o.hasDelivery);

  // 3. Obtener conteo de ofertas por categoría
  const getCategoryCount = (dbNames: string[]) => {
    return searchedOffers.filter(o => dbNames.includes(o.product.category.name)).length;
  };

  // Filtrar ofertas de la categoría seleccionada
  let filteredCategoryOffers = selectedCategory 
    ? searchedOffers.filter(o => selectedCategory.dbNames.includes(o.product.category.name))
    : [];

  if (categoryFilter === 'delivery') {
    filteredCategoryOffers = filteredCategoryOffers.filter(o => o.hasDelivery);
  } else if (categoryFilter === 'pickup') {
    filteredCategoryOffers = filteredCategoryOffers.filter(o => !o.hasDelivery);
  }

  if (sortOrder === 'asc_price') {
    filteredCategoryOffers.sort((a, b) => a.wholesalePrice - b.wholesalePrice);
  } else if (sortOrder === 'desc_price') {
    filteredCategoryOffers.sort((a, b) => b.wholesalePrice - a.wholesalePrice);
  } else {
    filteredCategoryOffers.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }

  // Activar GPS del dispositivo
  const handleUseGPS = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setLatitude(lat);
          setLongitude(lng);
          
          // Buscar ciudad en backend
          fetch(`/api/geo/resolve?lat=${lat}&lng=${lng}`)
            .then(res => res.json())
            .then(data => {
              if (data.city) {
                setCurrentCity(data.city.name);
              }
            });
          setIsLocationModalOpen(false);
        },
        () => {
          toast.error('No pudimos acceder a tu ubicación GPS. Por favor selecciona tu ciudad manualmente.');
        }
      );
    }
  };

  // Cambiar ciudad manualmente
  const handleCityChange = (cityId: string) => {
    const city = cities.find(c => c.id === cityId);
    if (city) {
      setCurrentCity(city.name);
      if (city.latitude && city.longitude) {
        setLatitude(city.latitude);
        setLongitude(city.longitude);
      }
      setIsLocationModalOpen(false);
    }
  };

  // Confirmar Reserva desde la Web App
  const handleReserve = async (offer: any) => {
    setIsReserving(true);
    setReservationCode(null);
    try {
      const response = await fetch('/api/reservations/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offerId: offer.id,
          quantity: reserveQuantity
        })
      });
      const data = await response.json();
      if (data.success) {
        setReservationCode(data.orderId.slice(0, 8).toUpperCase());
      } else {
        toast.error(data.error || 'Ocurrió un error al procesar la reserva.');
      }
    } catch {
      toast.error('Error de conexión al realizar la reserva.');
    } finally {
      setIsReserving(false);
    }
  };

  return (
    <div className="pb-36 md:pb-8 pt-4 px-4 w-full max-w-2xl lg:max-w-4xl mx-auto bg-slate-50 min-h-screen relative font-sans text-[#1A1A2E]">
      
      {/* Header Fijo Premium */}
      <header className="flex items-center justify-between bg-white/95 backdrop-blur-md sticky top-14 z-40 p-4 -mx-4 border-b border-slate-100 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[#7BB3D9] flex items-center justify-center text-white font-bold italic tracking-tighter">ML</div>
          <div>
            <h1 className="text-sm font-black tracking-tight uppercase">MiLocal.ar</h1>
            <p className="text-[10px] text-slate-400 font-bold tracking-wider">MARKETPLACE B2B</p>
          </div>
        </div>

        {/* Ubicación actual cliqueable */}
        <button 
          onClick={() => setIsLocationModalOpen(true)}
          className="flex items-center gap-1 bg-[#D6EBF7] hover:bg-[#c2e2f3] text-[#4A90B8] text-[10px] font-black uppercase tracking-wider py-1.5 px-3 rounded-full transition-all"
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>{currentCity}</span>
        </button>
      </header>

      {/* Buscador de Productos */}
      <div className="mt-4 md:max-w-md md:mx-auto">
        <div className="relative">
          <input
            type="text"
            placeholder="Buscar por producto, marca o mayorista..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#7BB3D9] focus:ring-4 focus:ring-[#7BB3D9]/10 shadow-sm transition-all"
          />
          <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
          </svg>
        </div>
      </div>

      {/* REEMPLAZAR por tab bar responsive */}
      <div className="sticky top-14 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-100 -mx-4 md:-mx-0 px-4 mb-4">
        <div className="flex gap-1 overflow-x-auto scrollbar-hide py-2">
          {['whatsapp', 'cercania', 'todas'].map(tab => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab as any); setSelectedCategory(null); }}
              className={`
                flex-shrink-0 px-4 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider
                transition-all duration-200 min-h-[44px] flex items-center
                ${activeTab === tab
                  ? 'bg-[#4A90B8] text-white shadow-md'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                }
              `}
            >
              {tab === 'whatsapp' ? 'WhatsApp' : tab === 'cercania' ? 'Cercanía' : 'Todas'}
            </button>
          ))}
        </div>
      </div>

      {/* Pestaña: WHATSAPP */}
      {activeTab === 'whatsapp' && (
        <div className="space-y-6 mt-6">
          <div className="bg-[#D6EBF7] border border-[#7BB3D9]/30 rounded-2xl p-4 flex gap-3 items-start">
            <MessageCircle className="w-5 h-5 text-[#4A90B8] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-[#4A90B8]">Ofertas de WhatsApp</h2>
              <p className="text-[11px] text-slate-500 font-medium mt-1 leading-relaxed">
                Consultá las ofertas flash publicadas hoy en el Bot de WhatsApp. Toca una oferta para reservarla al instante.
              </p>
            </div>
          </div>

          {whatsappOffers.length === 0 ? (
            <EmptyState
              icon={MessageCircle}
              title="Sin ofertas de WhatsApp hoy"
              description="Los mayoristas publican ofertas por WhatsApp cada día. Volvé mañana para ver las novedades."
              size="md"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {whatsappOffers.map((o) => (
                <div 
                  key={o.id} 
                  onClick={() => setSelectedOffer(o)}
                  className="bg-white hover:border-[#7BB3D9] border border-slate-100 rounded-3xl p-4 shadow-sm transition-all cursor-pointer flex gap-4"
                >
                  <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center text-3xl shrink-0">
                    {getCategoryEmoji(o.product.category.name.toLowerCase())}
                  </div>
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-1">
                        <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">
                          {o.product.category.name}
                        </span>
                        {o.hasDelivery && (
                          <span className="bg-[#22C55E]/10 text-[#22C55E] text-[8px] font-black uppercase px-2 py-0.5 rounded-md flex items-center gap-0.5">
                            <Truck className="w-2.5 h-2.5" /> Reparto
                          </span>
                        )}
                      </div>
                      <h3 className="text-xs font-black leading-tight mt-0.5 text-slate-800">{o.product.name}</h3>
                      <p className="text-[9px] text-[#6B7280] font-bold tracking-wider mt-1">{o.wholesaler.storeName}</p>
                    </div>
                    <div className="flex justify-between items-end mt-2">
                      <span className="text-sm font-black text-slate-900">${o.wholesalePrice.toLocaleString('es-AR')}</span>
                      <span className="text-[9px] text-slate-400 font-bold tracking-wider">
                        {o.distance !== null ? `A ${o.distance} km` : ''}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pestaña: CERCANÍA */}
      {activeTab === 'cercania' && (
        <div className="space-y-6 mt-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-sm font-black uppercase tracking-tight">Ofertas Cercanas</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Mayoristas en un radio de 40 km</p>
            </div>
            <button 
              onClick={() => setIsLocationModalOpen(true)}
              className="text-[#4A90B8] hover:text-[#7BB3D9] text-[10px] font-black uppercase tracking-wider transition-all"
            >
              Cambiar Ubicación
            </button>
          </div>

          {cercaniaOffers.length === 0 ? (
            <EmptyState
              icon={Store}
              title="Sin ofertas en tu zona"
              description="No hay mayoristas con ofertas en un radio de 40km. Intentá cambiar tu ubicación."
              ctaLabel="Cambiar ubicación"
              onCtaClick={() => setIsLocationModalOpen(true)}
            />
          ) : (
            <div className="space-y-6">
              {/* Sección Con Reparto */}
              {deliveryOffers.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-[#22C55E] flex items-center gap-1 bg-[#22C55E]/10 py-1 px-3 rounded-full w-fit">
                    <Truck className="w-3.5 h-3.5" /> Con Reparto en tu zona
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {deliveryOffers.map((o) => (
                      <div 
                        key={o.id} 
                        onClick={() => setSelectedOffer(o)}
                        className="bg-white hover:border-[#7BB3D9] border border-slate-100 rounded-3xl p-4 shadow-sm transition-all cursor-pointer flex gap-4"
                      >
                        <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center text-3xl shrink-0">
                          {getCategoryEmoji(o.product.category.name.toLowerCase())}
                        </div>
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">
                              {o.product.category.name}
                            </span>
                            <h4 className="text-xs font-black leading-tight mt-0.5 text-slate-800">{o.product.name}</h4>
                            <p className="text-[9px] text-[#6B7280] font-bold tracking-wider mt-1">{o.wholesaler.storeName}</p>
                          </div>
                          <div className="flex justify-between items-end mt-2">
                            <span className="text-sm font-black text-slate-900">${o.wholesalePrice.toLocaleString('es-AR')}</span>
                            <span className="text-[9px] text-[#4A90B8] font-black uppercase tracking-wider">
                              {o.distance !== null ? `${o.distance} km` : ''}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Separador Visual */}
              {deliveryOffers.length > 0 && pickupOffers.length > 0 && (
                <div className="border-t border-slate-200/60 my-4" />
              )}

              {/* Sección Retiro en Depósito */}
              {pickupOffers.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-[#4A90B8] flex items-center gap-1 bg-[#D6EBF7] py-1 px-3 rounded-full w-fit">
                    �Y"� Retiro en depósito
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pickupOffers.map((o) => (
                      <div 
                        key={o.id} 
                        onClick={() => setSelectedOffer(o)}
                        className="bg-white hover:border-[#7BB3D9] border border-slate-100 rounded-3xl p-4 shadow-sm transition-all cursor-pointer flex gap-4"
                      >
                        <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center text-3xl shrink-0">
                          {getCategoryEmoji(o.product.category.name.toLowerCase())}
                        </div>
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">
                              {o.product.category.name}
                            </span>
                            <h4 className="text-xs font-black leading-tight mt-0.5 text-slate-800">{o.product.name}</h4>
                            <p className="text-[9px] text-[#6B7280] font-bold tracking-wider mt-1">{o.wholesaler.storeName}</p>
                          </div>
                          <div className="flex justify-between items-end mt-2">
                            <span className="text-sm font-black text-slate-900">${o.wholesalePrice.toLocaleString('es-AR')}</span>
                            <span className="text-[9px] text-slate-400 font-bold tracking-wider">
                              {o.distance !== null ? `A ${o.distance} km` : ''}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Pestaña: TODAS (Categorías) */}
      {activeTab === 'todas' && !selectedCategory && (
        <div className="space-y-6 mt-6">
          <div>
            <h2 className="text-sm font-black uppercase tracking-tight">Categorías de Ofertas</h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Explorá el catálogo completo por rubros</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {CATEGORIES_LIST.map((cat) => {
              const count = getCategoryCount(cat.dbNames);
              return (
                <div 
                  key={cat.name}
                  onClick={() => count > 0 && setSelectedCategory(cat)}
                  className={`bg-white border rounded-3xl p-5 shadow-sm flex flex-col items-center justify-between text-center transition-all ${
                    count > 0 ? 'border-slate-100 hover:border-[#7BB3D9] cursor-pointer' : 'border-slate-100 opacity-50 select-none'
                  }`}
                >
                  <div className="text-4xl">{cat.icon}</div>
                  <div className="mt-3">
                    <h3 className="text-xs font-black text-slate-800">{cat.name}</h3>
                    <span className="inline-block bg-[#D6EBF7] text-[#4A90B8] text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full mt-1.5">
                      {count} {count === 1 ? 'oferta' : 'ofertas'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Vista de Categoría Específica */}
      {activeTab === 'todas' && selectedCategory && (
        <div className="space-y-6 mt-6">
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setSelectedCategory(null)}
              className="w-8 h-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 font-bold text-sm bg-white hover:bg-slate-50"
            >
              �?�
            </button>
            <div>
              <h2 className="text-sm font-black uppercase tracking-tight">{selectedCategory.icon} {selectedCategory.name}</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Listado de ofertas vigentes</p>
            </div>
          </div>

          {/* Barra de Filtros y Orden */}
          <div className="flex gap-2 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm justify-between">
            {/* Filtros */}
            <div className="flex gap-1.5">
              <button 
                onClick={() => setCategoryFilter('all')}
                className={`text-[9px] font-black uppercase tracking-wider py-1 px-2.5 rounded-md transition-all ${
                  categoryFilter === 'all' ? 'bg-[#D6EBF7] text-[#4A90B8]' : 'bg-slate-50 text-slate-400'
                }`}
              >
                Todas
              </button>
              <button 
                onClick={() => setCategoryFilter('delivery')}
                className={`text-[9px] font-black uppercase tracking-wider py-1 px-2.5 rounded-md transition-all ${
                  categoryFilter === 'delivery' ? 'bg-[#D6EBF7] text-[#4A90B8]' : 'bg-slate-50 text-slate-400'
                }`}
              >
                Reparto
              </button>
            </div>

            {/* Ordenamiento */}
            <button 
              onClick={() => {
                if (sortOrder === 'desc') setSortOrder('asc_price');
                else if (sortOrder === 'asc_price') setSortOrder('desc_price');
                else setSortOrder('desc');
              }}
              className="flex items-center gap-1.5 bg-slate-50 text-slate-500 hover:text-slate-700 text-[9px] font-black uppercase tracking-wider py-1 px-2.5 rounded-md transition-all"
            >
              <ArrowUpDown className="w-3 h-3" />
              <span>
                {sortOrder === 'desc' && 'Recientes'}
                {sortOrder === 'asc_price' && 'Menor Precio'}
                {sortOrder === 'desc_price' && 'Mayor Precio'}
              </span>
            </button>
          </div>

          {filteredCategoryOffers.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Sin ofertas con estos filtros"
              description="Probá cambiando los filtros o explorá otra categoría."
              size="sm"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCategoryOffers.map((o) => (
                <div 
                  key={o.id} 
                  onClick={() => setSelectedOffer(o)}
                  className="bg-white hover:border-[#7BB3D9] border border-slate-100 rounded-3xl p-4 shadow-sm transition-all cursor-pointer flex gap-4"
                >
                  <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center text-3xl shrink-0">
                    {selectedCategory.icon}
                  </div>
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-1">
                        <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">
                          {o.product.category.name}
                        </span>
                        {o.hasDelivery && (
                          <span className="bg-[#22C55E]/10 text-[#22C55E] text-[8px] font-black uppercase px-2 py-0.5 rounded-md flex items-center gap-0.5">
                            <Truck className="w-2.5 h-2.5" /> Reparto
                          </span>
                        )}
                      </div>
                      <h3 className="text-xs font-black leading-tight mt-0.5 text-slate-800">{o.product.name}</h3>
                      <p className="text-[9px] text-[#6B7280] font-bold tracking-wider mt-1">{o.wholesaler.storeName}</p>
                    </div>
                    <div className="flex justify-between items-end mt-2">
                      <span className="text-sm font-black text-slate-900">${o.wholesalePrice.toLocaleString('es-AR')}</span>
                      <span className="text-[9px] text-slate-400 font-bold tracking-wider">
                        {o.distance !== null ? `${o.distance} km` : ''}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: Cambiar Ubicación */}
      {isLocationModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-4">
          <div ref={locationModalRef} role="dialog" aria-modal="true" className="bg-white w-full max-w-sm md:max-w-lg rounded-[2.5rem] p-6 shadow-2xl space-y-6 animate-in slide-in-from-bottom md:zoom-in-95 duration-300">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-black uppercase tracking-tight">Cambiar ubicación</h3>
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Elegí tu zona de búsqueda</p>
              </div>
              <button 
                onClick={() => setIsLocationModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-lg hover:bg-slate-200"
              >
                �-
              </button>
            </div>

            {/* GPS Button */}
            <button 
              onClick={handleUseGPS}
              className="w-full bg-[#D6EBF7] hover:bg-[#c2e2f3] text-[#4A90B8] flex items-center justify-center gap-2 font-black uppercase tracking-wider text-xs py-4 px-6 rounded-2xl transition-all"
            >
              <Compass className="w-5 h-5 animate-spin-slow" />
              <span>Usar GPS del Dispositivo</span>
            </button>

            <div className="relative flex items-center justify-center my-4">
              <div className="border-t border-slate-100 w-full absolute" />
              <span className="bg-white px-3 relative z-10 text-[9px] font-black uppercase tracking-widest text-slate-400">O seleccioná</span>
            </div>

            {/* Selector de Ciudades */}
            <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
              {cities.map((city) => (
                <button
                  key={city.id}
                  onClick={() => handleCityChange(city.id)}
                  className={`w-full text-left py-3.5 px-5 rounded-2xl border transition-all text-xs font-bold flex justify-between items-center ${
                    currentCity === city.name 
                      ? 'border-[#7BB3D9] bg-[#D6EBF7]/35 text-[#4A90B8]' 
                      : 'border-slate-100 hover:border-slate-200 text-slate-700'
                  }`}
                >
                  <span>{city.name}</span>
                  {currentCity === city.name && <Check className="w-4 h-4 text-[#4A90B8]" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Detalle de Oferta & Reserva */}
      {selectedOffer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-4">
          <div ref={detailModalRef} role="dialog" aria-modal="true" className="bg-white w-full max-w-sm md:max-w-lg rounded-[2.5rem] p-6 shadow-2xl space-y-6 animate-in slide-in-from-bottom md:zoom-in-95 duration-300 max-h-[85vh] md:max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">
                  {selectedOffer.product.category.name}
                </span>
                <h3 className="text-sm font-black leading-tight text-slate-800">{selectedOffer.product.name}</h3>
                <p className="text-[10px] text-[#6B7280] font-bold mt-1 tracking-wider">{selectedOffer.wholesaler.storeName}</p>
              </div>
              <button 
                onClick={() => {
                  setSelectedOffer(null);
                  setReservationCode(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-lg hover:bg-slate-200"
              >
                �-
              </button>
            </div>

            {/* Imagen Dummy / Categoria Placeholder */}
            <div className="w-full h-44 rounded-3xl bg-slate-100 flex items-center justify-center text-7xl select-none">
              {getCategoryEmoji(selectedOffer.product.category.name.toLowerCase())}
            </div>

            {/* Info de stock y volumen */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/60">
                <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">Stock Disponible</span>
                <span className="text-xs font-black text-slate-800 mt-1 block">{selectedOffer.stockQty} unidades</span>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/60">
                <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">Compra Mínima</span>
                <span className="text-xs font-black text-slate-800 mt-1 block">{selectedOffer.product.minimumOrderQty || 1} unidades</span>
              </div>
            </div>

            {/* Selector de cantidad y Total */}
            <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100 flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Cantidad a Reservar</span>
                
                <div className="flex items-center gap-3 bg-white border border-slate-200/60 rounded-xl px-2 py-1 shadow-sm">
                  <button
                    onClick={() => setReserveQuantity(prev => Math.max(selectedOffer.product.minimumOrderQty || 1, prev - 1))}
                    disabled={reserveQuantity <= (selectedOffer.product.minimumOrderQty || 1)}
                    className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-slate-100 disabled:opacity-30 text-slate-700 font-bold flex items-center justify-center transition-all select-none"
                  >
                    -
                  </button>
                  <span className="text-xs font-black text-slate-800 min-w-8 text-center">{reserveQuantity}</span>
                  <button
                    onClick={() => setReserveQuantity(prev => Math.min(selectedOffer.stockQty, prev + 1))}
                    disabled={reserveQuantity >= selectedOffer.stockQty}
                    className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-slate-100 disabled:opacity-30 text-slate-700 font-bold flex items-center justify-center transition-all select-none"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total Estimado</span>
                <span className="text-sm font-black text-slate-900">
                  ${(Number(selectedOffer.wholesalePrice) * reserveQuantity).toLocaleString('es-AR')}
                </span>
              </div>
            </div>

            {/* Alerta de Escrow */}
            <div className="bg-[#D6EBF7]/50 border border-[#7BB3D9]/20 rounded-2xl p-4 flex gap-3 items-center">
              <Check className="w-5 h-5 text-[#22C55E] shrink-0" />
              <p className="text-[10px] text-slate-600 font-bold leading-normal">
                Reserva protegida por MiLocal.ar. Se retira y abona directamente en el mayorista.
              </p>
            </div>

            {/* Acción de Reserva */}
            {reservationCode ? (
              <div className="bg-[#22C55E]/15 border border-[#22C55E]/30 rounded-3xl p-5 text-center space-y-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-[#22C55E]">¡Reserva Completada!</h4>
                <p className="text-[11px] text-slate-600 font-semibold leading-relaxed">
                  Presentá este código en el mostrador del mayorista:
                </p>
                <div className="text-lg font-black tracking-widest text-[#22C55E] bg-white border border-[#22C55E]/20 py-2 px-6 rounded-xl w-fit mx-auto">
                  {reservationCode}
                </div>
              </div>
            ) : (
              <div className="flex gap-3">
                {/* Botón Reservar */}
                <button
                  disabled={isReserving}
                  onClick={() => handleReserve(selectedOffer)}
                  className="flex-1 bg-[#7BB3D9] hover:bg-[#4A90B8] disabled:opacity-50 text-white font-black uppercase tracking-wider text-xs py-4 rounded-2xl transition-all shadow-md shadow-[#7BB3D9]/20"
                >
                  {isReserving ? 'Reservando...' : 'Reservar Ahora'}
                </button>

                {/* Botón WhatsApp */}
                <a
                  href={`https://wa.me/${normalizePhoneNumber(selectedOffer.wholesaler.whatsappNumber || '')}?text=${encodeURIComponent(`Hola! Quisiera consultar por la oferta de ${selectedOffer.product.name} en MiLocal.ar`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-[#22C55E] hover:bg-[#1ebd50] text-white flex items-center justify-center w-12 h-12 rounded-2xl transition-all shadow-md shadow-[#22C55E]/20"
                >
                  <MessageCircle className="w-5 h-5" />
                </a>
              </div>
            )}
          </div>
        </div>
      )}



    </div>
  );
}



