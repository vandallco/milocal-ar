'use client';

import React, { useState, useEffect } from 'react';
import { 
  Heart, 
  MapPin, 
  ShoppingBag, 
  Clock, 
  CreditCard, 
  Truck, 
  Search, 
  Star, 
  MessageSquare,
  Sparkles, 
  Check, 
  AlertCircle,
  X,
  ArrowLeft
} from 'lucide-react';
import { toggleFollowPage } from '@/app/actions/tienda';
import { useBackNavigation } from '@/hooks/use-back-navigation';
import { useUrlState } from '@/hooks/use-url-state';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useEscapeKey } from '@/hooks/use-escape-key';
import { toast } from 'sonner';

interface TiendaPublicaViewProps {
  page: {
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
    user: {
      id: string;
      storeName: string;
      whatsappNumber: string;
      city: string;
      address: string;
      storefrontImageUrl: string | null;
    };
  };
  offers: Array<{
    id: string;
    wholesalePrice: number;
    stockQty: number;
    isFeatured: boolean;
    product: {
      id: string;
      name: string;
      description: string | null;
      imageUrl: string | null;
      category: string;
      sku: string | null;
      unitType: string;
      packSize: number;
    };
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    reviewer: {
      storeName: string;
      storefrontImageUrl: string | null;
    };
  }>;
  initialIsFollowing: boolean;
  currentUser: {
    id: string;
    role: string;
  } | null;
}

export default function TiendaPublicaView({
  page,
  offers,
  reviews,
  initialIsFollowing,
  currentUser
}: TiendaPublicaViewProps) {
  const { goBack } = useBackNavigation('/minorista/mayoristas');
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [followingLoading, setFollowingLoading] = useState(false);
  
  // URL states
  const [activeTab, setActiveTab] = useUrlState<'catalogo' | 'destacados' | 'resenas'>('tab', 'catalogo');
  const [searchQuery, setSearchQuery] = useUrlState<string>('q', '');
  const [localSearch, setLocalSearch] = useState<string>(searchQuery);
  const [sortOption, setSortOption] = useUrlState<string>('sort', 'relevante');

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(localSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch]);
  
  // Estados para Modal de Reserva
  const [selectedOffer, setSelectedOffer] = useState<any | null>(null);
  const [reserveQuantity, setReserveQuantity] = useState(1);
  const [isReserving, setIsReserving] = useState(false);
  const [reservationCode, setReservationCode] = useState<string | null>(null);
  const [reservationError, setReservationError] = useState<string | null>(null);

  // Hooks de Accesibilidad para el Modal
  const modalRef = useFocusTrap(!!selectedOffer);
  useEscapeKey(() => {
    setSelectedOffer(null);
    setReservationCode(null);
    setReservationError(null);
  }, !!selectedOffer);

  // Registrar visita asincr�nicamente al montar el componente
  useEffect(() => {
    const recordVisit = async () => {
      try {
        await fetch('/api/tienda/visita', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pageId: page.id })
        });
      } catch {
        // Error silencioso en produccín
      }
    };
    recordVisit();
  }, [page.id]);

  const handleFollowToggle = async () => {
    if (!currentUser) {
      toast.error("Deb�s iniciar sesín para seguir a un mayorista.");
      return;
    }
    setFollowingLoading(true);
    try {
      const res = await toggleFollowPage(page.id);
      if (res.success) {
        setIsFollowing(res.following ?? false);
        toast.success(res.following ? "Ahora sigues a este mayorista." : "Has dejado de seguir a este mayorista.");
      } else {
        toast.error(res.error || "Ocurr un error al cambiar tu preferencia de seguimiento.");
      }
    } catch {
      toast.error("Error de conexín al procesar la solicitud.");
    } finally {
      setFollowingLoading(false);
    }
  };

  // Filtrado de ofertas
  const filteredOffers = offers.filter(o => {
    const query = searchQuery.toLowerCase();
    const productName = o.product.name.toLowerCase();
    const productDesc = (o.product.description || '').toLowerCase();
    return productName.includes(query) || productDesc.includes(query);
  });

  const featuredOffers = offers.filter(o => o.isFeatured);

  // Ordenamiento client-side
  const sortedOffers = [...filteredOffers].sort((a, b) => {
    if (sortOption === 'precio_asc') return a.wholesalePrice - b.wholesalePrice;
    if (sortOption === 'precio_desc') return b.wholesalePrice - a.wholesalePrice;
    if (sortOption === 'nombre_asc') return a.product.name.localeCompare(b.product.name);
    // 'relevante': destacadas primero
    if (a.isFeatured && !b.isFeatured) return -1;
    if (!a.isFeatured && b.isFeatured) return 1;
    return 0;
  });

  const sortedFeaturedOffers = [...featuredOffers].sort((a, b) => {
    if (sortOption === 'precio_asc') return a.wholesalePrice - b.wholesalePrice;
    if (sortOption === 'precio_desc') return b.wholesalePrice - a.wholesalePrice;
    if (sortOption === 'nombre_asc') return a.product.name.localeCompare(b.product.name);
    return 0;
  });

  // L�gica para abrir modal de reserva
  const openReservationModal = (offer: any) => {
    if (!currentUser) {
      toast.error("Deb�s iniciar sesín como Minorista para hacer una reserva.");
      return;
    }
    if (currentUser.role !== 'MINORISTA') {
      toast.error("Solo las cuentas de Minorista pueden realizar reservas.");
      return;
    }
    setSelectedOffer(offer);
    setReserveQuantity(offer.product.packSize || 1);
    setReservationCode(null);
    setReservationError(null);
  };

  const handleConfirmReservation = async () => {
    if (!selectedOffer) return;
    setIsReserving(true);
    setReservationError(null);
    setReservationCode(null);

    try {
      const response = await fetch('/api/reservations/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offerId: selectedOffer.id,
          quantity: Number(reserveQuantity)
        })
      });
      const data = await response.json();
      if (data.success) {
        setReservationCode(data.orderId.slice(0, 8).toUpperCase());
        // Actualizar stock local temporalmente o avisar
      } else {
        setReservationError(data.error || 'Ocurr un error al procesar tu reserva.');
      }
    } catch (err) {
      setReservationError('Error de red al intentar conectarse al servidor.');
    } finally {
      setIsReserving(false);
    }
  };

  const averageRating = reviews.length > 0
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  return (
    <div className="min-h-screen bg-slate-50 pb-16 font-sans">
      {/* Cabecera / Portada */}
      <div className="relative h-48 md:h-64 lg:h-72 w-full overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-700 to-purple-800">
        <button 
          onClick={goBack} 
          className="absolute top-4 left-4 z-20 bg-white/90 backdrop-blur-sm hover:bg-white text-slate-800 px-4 py-2 rounded-xl shadow-md flex items-center gap-2 text-xs font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver
        </button>
        {page.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img 
            src={page.coverUrl} 
            alt="Portada comercial" 
            className="w-full h-full object-cover opacity-80"
          />
        )}
        <div className="absolute inset-0 bg-black/20" />
      </div>

      {/* Perfil & Datos R�pidos */}
      <div className="max-w-6xl mx-auto px-4 -mt-16 md:-mt-24 relative z-10">
        <div className="bg-white rounded-2xl shadow-xl p-6 border border-slate-100 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex flex-col md:flex-row items-center md:items-end gap-6">
            {/* Logo de la tienda */}
            <div className="w-32 h-32 md:w-36 md:h-36 rounded-2xl border-4 border-white bg-slate-200 overflow-hidden shadow-lg flex-shrink-0">
              {page.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img 
                  src={page.logoUrl} 
                  alt={`Logo de ${page.user.storeName}`} 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-indigo-100 text-indigo-700 font-bold text-3xl">
                  {page.user.storeName.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            {/* Informacín b�sica */}
            <div className="text-center md:text-left">
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-black text-slate-800">{page.user.storeName}</h1>
                <span className="bg-green-100 text-green-800 text-xs font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Mayorista Activo
                </span>
              </div>
              
              <div className="mt-2 text-slate-500 flex flex-wrap justify-center md:justify-start items-center gap-x-4 gap-y-1 text-sm font-medium">
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  {page.user.address}, {page.user.city}
                </span>
                {averageRating && (
                  <span className="flex items-center gap-1 text-amber-500">
                    <Star className="w-4 h-4 fill-current" />
                    {averageRating} ({reviews.length} opiniones)
                  </span>
                )}
              </div>
              <p className="mt-3 text-slate-600 max-w-xl text-sm italic font-normal leading-relaxed">
                {page.descripcion || "Bienvenido a nuestra distribuidora mayorista comercial."}
              </p>
            </div>
          </div>

          {/* Bot�n de seguir y contacto */}
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto self-center sm:self-end">
            <button
              onClick={handleFollowToggle}
              disabled={followingLoading}
              className={`flex items-center justify-center gap-2 px-6 py-3.5 min-h-[44px] rounded-xl font-bold text-sm tracking-wide transition-all shadow-md active:scale-95 w-full sm:w-auto ${
                isFollowing 
                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200' 
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-indigo-200'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFollowing ? 'fill-current' : ''}`} />
              <span>{isFollowing ? 'Siguiendo Mayorista' : 'Seguir Mayorista'}</span>
            </button>
            
            <a
              href={`https://wa.me/${page.user.whatsappNumber.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3.5 min-h-[44px] rounded-xl font-bold text-sm tracking-wide transition-all shadow-md active:scale-95 w-full sm:w-auto"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Contactar WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Pol�ticas log�sticas y de pago */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-start gap-4">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pedido M�nimo</p>
              <p className="text-base font-extrabold text-slate-800 mt-0.5">
                {page.pedidoMinimo ? `$${page.pedidoMinimo.toLocaleString('es-AR')}` : "Sin m�nimo"}
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-start gap-4">
            <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Costo de Envño</p>
              <p className="text-base font-extrabold text-slate-800 mt-0.5">
                {page.costoEnvio === 0 || page.costoEnvio === null ? (
                  <span className="text-emerald-600 font-extrabold">Gratis</span>
                ) : (
                  `$${page.costoEnvio.toLocaleString('es-AR')}`
                )}
                {page.envioGratisDesde && (
                  <span className="block text-[10px] text-slate-400 font-normal">
                    Gratis desde ${page.envioGratisDesde.toLocaleString('es-AR')}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-start gap-4">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tiempo de Entrega</p>
              <p className="text-base font-extrabold text-slate-800 mt-0.5">
                {page.tiempoEntrega || "A coordinar"}
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-start gap-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <CreditCard className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Medios de Pago</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {page.mediosPago.length > 0 ? (
                  page.mediosPago.map((mp, index) => (
                    <span 
                      key={index} 
                      className="bg-slate-100 text-slate-700 text-[9px] font-extrabold px-1.5 py-0.5 rounded capitalize"
                    >
                      {mp}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 font-medium">A coordinar</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Seccín de Cat�logo / Navegacín */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
          
          {/* Columna Izquierda: Buscador & Navegacín Tabs */}
          <div className="lg:col-span-1 flex flex-col gap-4 lg:gap-6">
            <div className="bg-white p-4 lg:p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider hidden lg:block">Navegacín</h3>
              
              <div className="flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible scrollbar-hide pb-2 lg:pb-0 whitespace-nowrap lg:whitespace-normal">
                <button
                  onClick={() => setActiveTab('catalogo')}
                  className={`flex items-center justify-between px-4 py-3 min-h-[44px] rounded-xl text-sm font-bold transition-all text-left flex-shrink-0 lg:flex-shrink-1 ${
                    activeTab === 'catalogo'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>Cat�logo de Ofertas</span>
                  <span className="bg-slate-200/60 text-slate-700 text-xs px-2 py-0.5 rounded-full font-bold ml-2">
                    {offers.length}
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('destacados')}
                  className={`flex items-center justify-between px-4 py-3 min-h-[44px] rounded-xl text-sm font-bold transition-all text-left flex-shrink-0 lg:flex-shrink-1 ${
                    activeTab === 'destacados'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500 fill-current" />
                    Destacados
                  </span>
                  <span className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 rounded-full font-bold ml-2">
                    {featuredOffers.length}
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('resenas')}
                  className={`flex items-center justify-between px-4 py-3 min-h-[44px] rounded-xl text-sm font-bold transition-all text-left flex-shrink-0 lg:flex-shrink-1 ${
                    activeTab === 'resenas'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>Opiniones y Reseñas</span>
                  <span className="bg-slate-200/60 text-slate-700 text-xs px-2 py-0.5 rounded-full font-bold ml-2">
                    {reviews.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Buscador R�pido */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-3">Buscar Producto</h3>
              <div className="relative">
                <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Ej. Aceite, Arroz, Harina..."
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  className="w-full bg-slate-50 pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm placeholder-slate-400 text-slate-700 font-medium"
                />
              </div>
            </div>
          </div>

          {/* Columna Derecha: Contenido del Cat�logo */}
          <div className="lg:col-span-3">
            
            {/* Vista de Cat�logo / Destacados */}
            {(activeTab === 'catalogo' || activeTab === 'destacados') && (
              <div>
                {activeTab === 'destacados' && (
                  <div className="mb-6 bg-gradient-to-r from-amber-50 to-amber-100/50 p-5 rounded-2xl border border-amber-200 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-white">
                      <Sparkles className="w-5 h-5 fill-current" />
                    </div>
                    <div>
                      <h2 className="font-extrabold text-amber-900 text-base">Productos Destacados</h2>
                      <p className="text-xs text-amber-700 font-medium">Los productos con mejor precio y stock garantizado seleccionados por el mayorista.</p>
                    </div>
                  </div>
                )}

                {/* Barra de control y ordenamiento */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Mostrando {(activeTab === 'catalogo' ? sortedOffers : sortedFeaturedOffers).length} productos
                  </div>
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

                {/* Grid de Ofertas */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {(activeTab === 'catalogo' ? sortedOffers : sortedFeaturedOffers).map((o) => (
                    <div 
                      key={o.id}
                      className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all flex flex-col overflow-hidden relative group"
                    >
                      {/* Badge Destacado */}
                      {o.isFeatured && (
                        <div className="absolute top-3 left-3 bg-amber-500 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full flex items-center gap-1 shadow z-10 uppercase tracking-wider">
                          <Sparkles className="w-3 h-3 fill-current" />
                          <span>Destacado</span>
                        </div>
                      )}

                      {/* Imagen del Producto */}
                      <div className="h-44 bg-slate-50 relative overflow-hidden flex items-center justify-center border-b border-slate-50 flex-shrink-0">
                        {o.product.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img 
                            src={o.product.imageUrl} 
                            alt={o.product.name} 
                            className="max-h-full max-w-full object-contain p-4 group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="text-slate-300 font-bold text-xs uppercase">Sin Foto</div>
                        )}
                      </div>

                      {/* Informacín de la oferta */}
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] bg-slate-100 text-slate-600 font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
                            {o.product.category}
                          </span>
                          <h4 className="font-extrabold text-slate-800 text-base mt-2 line-clamp-1 leading-snug">
                            {o.product.name}
                          </h4>
                          <p className="text-xs text-slate-400 font-medium mt-1">
                            Bulto: {o.product.packSize} {o.product.unitType}s
                          </p>
                          <p className="text-xs text-slate-500 line-clamp-2 mt-2 leading-relaxed font-normal">
                            {o.product.description || "Sin descripcín provista."}
                          </p>
                        </div>

                        <div className="mt-4 pt-4 border-t border-slate-50 flex items-end justify-between">
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Precio Mayorista</span>
                            <div className="text-xl font-black text-indigo-600 mt-0.5">
                              ${o.wholesalePrice.toLocaleString('es-AR')}
                              <span className="text-xs font-bold text-slate-400 ml-1">x {o.product.unitType}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 font-medium">
                              Total Bulto: ${(o.wholesalePrice * o.product.packSize).toLocaleString('es-AR')}
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 font-bold block uppercase">Stock</span>
                            <span className={`text-xs font-extrabold ${o.stockQty > 20 ? 'text-slate-600' : 'text-rose-600'}`}>
                              {o.stockQty} bultos
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Accín */}
                      <div className="px-4 pb-4">
                        <button
                          onClick={() => openReservationModal(o)}
                          className="w-full bg-slate-900 hover:bg-indigo-600 text-white font-bold text-xs py-2.5 rounded-xl transition-all tracking-wider uppercase active:scale-[0.98] shadow-sm flex items-center justify-center gap-1.5"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Reservar Mercader�a
                        </button>
                      </div>
                    </div>
                  ))}

                  {((activeTab === 'catalogo' ? sortedOffers : sortedFeaturedOffers).length === 0) && (
                    <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-slate-100 p-8 shadow-sm flex flex-col items-center justify-center gap-3">
                      <AlertCircle className="w-10 h-10 text-slate-300" />
                      <p className="font-bold text-slate-500">No encontramos ofertas cargadas en esta seccín.</p>
                      <p className="text-xs text-slate-400 max-w-xs font-normal">Intent� modificando tu consulta en el buscador.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Vista de Reseñas */}
            {activeTab === 'resenas' && (
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <h3 className="font-black text-slate-800 text-lg uppercase tracking-tight">Opiniones de Minoristas</h3>
                  <div className="flex items-center gap-1.5 text-amber-500 bg-amber-50 px-3 py-1 rounded-lg">
                    <Star className="w-5 h-5 fill-current" />
                    <span className="font-black text-base">{averageRating || 'S/D'}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-6">
                  {reviews.map((r) => (
                    <div key={r.id} className="border-b border-slate-100 last:border-0 pb-6 last:pb-0 flex items-start gap-4">
                      {/* Avatar del minorista */}
                      <div className="w-11 h-11 rounded-xl bg-slate-100 flex-shrink-0 overflow-hidden flex items-center justify-center">
                        {r.reviewer.storefrontImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img 
                            src={r.reviewer.storefrontImageUrl} 
                            alt={r.reviewer.storeName} 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-indigo-50 text-indigo-600 font-bold text-sm">
                            {r.reviewer.storeName.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <h4 className="font-extrabold text-slate-800 text-sm">{r.reviewer.storeName}</h4>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {new Date(r.createdAt).toLocaleDateString('es-AR')}
                          </span>
                        </div>

                        {/* Estrellas */}
                        <div className="flex items-center gap-0.5 text-amber-400 mt-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star 
                              key={i} 
                              className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-current' : 'text-slate-200'}`} 
                            />
                          ))}
                        </div>

                        <p className="mt-2 text-slate-600 text-xs leading-relaxed font-normal">
                          {r.comment || "El usuario no dej� comentarios escritos."}
                        </p>
                      </div>
                    </div>
                  ))}

                  {reviews.length === 0 && (
                    <div className="py-12 text-center flex flex-col items-center justify-center gap-3">
                      <MessageSquare className="w-10 h-10 text-slate-300" />
                      <p className="font-bold text-slate-500">A�n no hay opiniones escritas de clientes.</p>
                      <p className="text-xs text-slate-400 max-w-xs font-normal">Las opiniones aparecer�n una vez que los minoristas completen pedidos.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>

        </div>

      </div>

      {/* Modal de Reserva */}
      {selectedOffer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div ref={modalRef} role="dialog" aria-modal="true" className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            {/* Cabecera del modal */}
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <h3 className="font-black text-sm uppercase tracking-wider">Reservar Oferta</h3>
              <button 
                onClick={() => setSelectedOffer(null)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido */}
            <div className="p-6">
              {!reservationCode ? (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                    <div className="w-16 h-16 bg-white rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center flex-shrink-0">
                      {selectedOffer.product.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img 
                          src={selectedOffer.product.imageUrl} 
                          alt={selectedOffer.product.name} 
                          className="max-h-full max-w-full object-contain p-1"
                        />
                      ) : (
                        <span className="text-slate-300 text-[10px] font-bold">Sin foto</span>
                      )}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-800 text-sm leading-snug">{selectedOffer.product.name}</h4>
                      <p className="text-xs text-slate-400 font-medium">Bulto: {selectedOffer.product.packSize} {selectedOffer.product.unitType}s</p>
                      <p className="text-sm font-black text-indigo-600 mt-1">${selectedOffer.wholesalePrice.toLocaleString('es-AR')} c/u</p>
                    </div>
                  </div>

                  {/* Campo de cantidad */}
                  <div className="flex flex-col gap-1.5 mt-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cantidad de Unidades (Min: {selectedOffer.product.packSize})</label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setReserveQuantity(Math.max(selectedOffer.product.packSize, reserveQuantity - selectedOffer.product.packSize))}
                        className="w-10 h-10 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 font-black rounded-lg transition-all"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={selectedOffer.product.packSize}
                        step={selectedOffer.product.packSize}
                        value={reserveQuantity}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setReserveQuantity(val > 0 ? val : selectedOffer.product.packSize);
                        }}
                        className="flex-1 bg-slate-50 border border-slate-200 rounded-lg text-center font-extrabold text-slate-800 py-2 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setReserveQuantity(reserveQuantity + selectedOffer.product.packSize)}
                        className="w-10 h-10 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 font-black rounded-lg transition-all"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium block text-right mt-1">
                      Equivale a {Math.ceil(reserveQuantity / selectedOffer.product.packSize)} bultos.
                    </span>
                  </div>

                  {/* Resumen de costos */}
                  <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col gap-2">
                    <div className="flex justify-between items-center text-xs font-bold text-slate-500">
                      <span>Total de la Reserva</span>
                      <span className="text-base font-black text-slate-800">${(selectedOffer.wholesalePrice * reserveQuantity).toLocaleString('es-AR')}</span>
                    </div>

                    {page.pedidoMinimo && (selectedOffer.wholesalePrice * reserveQuantity) < page.pedidoMinimo && (
                      <div className="bg-rose-50 text-rose-600 p-2.5 rounded-lg border border-rose-100 text-[10px] font-bold flex items-center gap-1.5 mt-2">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        <span>�El total es inferior al Pedido M�nimo de ${page.pedidoMinimo.toLocaleString('es-AR')}!</span>
                      </div>
                    )}
                  </div>

                  {reservationError && (
                    <div className="bg-rose-50 text-rose-600 p-3 rounded-lg border border-rose-100 text-xs font-semibold flex items-center gap-2 mt-2">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{reservationError}</span>
                    </div>
                  )}

                  <button
                    onClick={handleConfirmReservation}
                    disabled={isReserving}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm py-3 rounded-xl transition-all shadow-lg shadow-indigo-100 mt-4 active:scale-[0.98]"
                  >
                    {isReserving ? 'Procesando Reserva...' : 'Confirmar Reserva'}
                  </button>
                </div>
              ) : (
                // �xito
                <div className="py-6 text-center flex flex-col items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
                    <Check className="w-7 h-7 stroke-[3px]" />
                  </div>
                  <div>
                    <h4 className="text-lg font-black text-slate-800">�Reserva Confirmada!</h4>
                    <p className="text-xs text-slate-400 max-w-xs mt-1 mx-auto font-medium leading-relaxed">
                      Se ha generado tu código de reserva de mercader�a. El mayorista recibir� la notificacín por sistema y WhatsApp.
                    </p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 border-dashed rounded-2xl p-4 w-full mt-2">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">C�digo de Reserva</span>
                    <span className="text-2xl font-black tracking-widest text-slate-800 mt-1 block">{reservationCode}</span>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedOffer(null);
                      setReservationCode(null);
                    }}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm py-3 rounded-xl transition-all mt-4"
                  >
                    Entendido
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
