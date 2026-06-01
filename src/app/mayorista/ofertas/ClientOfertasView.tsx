'use client';

import React, { useState, useEffect } from 'react';
import { createFlashDeal, getPremiumSlotsUsed } from '@/app/actions/flash-deals';
import { Zap, Calendar, TrendingUp, DollarSign, Award, Bell, Shield, Users, CheckCircle, AlertTriangle } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  brand: string;
  suggestedRetailPrice: any;
}

interface AdSlot {
  id: string;
  slotType: string;
  cost: any;
  status: string;
}

interface Reservation {
  id: string;
  quantity: number;
  status: string;
  createdAt: string | Date;
  retailer: {
    storeName: string;
    whatsappNumber: string;
  };
}

interface FlashDeal {
  id: string;
  productId: string;
  promoPrice: any;
  stockLimit: number;
  startsAt: string | Date;
  expiresAt: string | Date;
  isPremium: boolean;
  product: Product;
  adSlot: AdSlot | null;
  reservations: Reservation[];
}

interface ClientOfertasViewProps {
  initialDeals: any[];
  products: Product[];
  categories: { id: string; name: string }[];
  wholesalerId: string;
}

export default function ClientOfertasView({
  initialDeals,
  products,
  categories,
  wholesalerId
}: ClientOfertasViewProps) {
  const [deals, setDeals] = useState<FlashDeal[]>(initialDeals);

  // Formulario
  const [selectedProductId, setSelectedProductId] = useState('');
  const [promoPrice, setPromoPrice] = useState('');
  const [stockLimit, setStockLimit] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isPremium, setIsPremium] = useState(false);
  const [deliveryRadius, setDeliveryRadius] = useState('20');
  const [deliveryCost, setDeliveryCost] = useState('0');

  // Estado del checker de slots premium
  const [premiumSlotsCount, setPremiumSlotsCount] = useState<number | null>(null);
  const [checkingSlots, setCheckingSlots] = useState(false);

  // Estados de UI
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | null }>({ text: '', type: null });

  // Calcular métricas
  const totalSalesCount = deals.reduce((acc, deal) => 
    acc + deal.reservations.filter(r => r.status === 'CONFIRMED' || r.status === 'COMPLETED').reduce((sum, r) => sum + r.quantity, 0)
  , 0);

  const totalEarnings = deals.reduce((acc, deal) => {
    const qty = deal.reservations.filter(r => r.status === 'CONFIRMED' || r.status === 'COMPLETED').reduce((sum, r) => sum + r.quantity, 0);
    return acc + (qty * Number(deal.promoPrice));
  }, 0);

  const activeDealsCount = deals.filter(deal => {
    const now = new Date();
    return new Date(deal.startsAt) <= now && new Date(deal.expiresAt) >= now && deal.stockLimit > 0;
  }).length;

  // Monitorear y validar disponibilidad de slots en tiempo real
  useEffect(() => {
    if (!startsAt || !selectedProductId) {
      setPremiumSlotsCount(null);
      return;
    }

    const checkSlots = async () => {
      setCheckingSlots(true);
      try {
        // Encontrar categoría del producto seleccionado
        const categoryId = "c-demo-default"; // fallback por defecto si no se cruza
        const res = await getPremiumSlotsUsed(categoryId, startsAt);
        if (res.success) {
          setPremiumSlotsCount(res.count);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setCheckingSlots(false);
      }
    };

    const delayDebounce = setTimeout(() => {
      checkSlots();
    }, 500);

    return () => clearTimeout(delayDebounce);
  }, [startsAt, selectedProductId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId || !promoPrice || !stockLimit || !startsAt || !expiresAt) {
      setMessage({ text: 'Por favor complete todos los campos requeridos.', type: 'error' });
      return;
    }

    setLoading(true);
    setMessage({ text: '', type: null });

    try {
      const res = await createFlashDeal({
        productId: selectedProductId,
        promoPrice: Number(promoPrice),
        stockLimit: Number(stockLimit),
        startsAt: new Date(startsAt),
        expiresAt: new Date(expiresAt),
        isPremium,
        deliveryRadius: Number(deliveryRadius),
        deliveryCost: Number(deliveryCost),
      });

      if (res.success && res.dealId) {
        setMessage({ text: '¡Oferta flash creada exitosamente!', type: 'success' });
        // Limpiar form
        setSelectedProductId('');
        setPromoPrice('');
        setStockLimit('');
        setStartsAt('');
        setExpiresAt('');
        setIsPremium(false);
        // Recargar la página o recargar datos (simulado agregando al estado de manera limpia)
        window.location.reload();
      } else {
        setMessage({ text: res.error || 'Error al crear la oferta.', type: 'error' });
      }
    } catch (err: any) {
      setMessage({ text: err.message || 'Error en la conexión.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pb-36 md:pb-20 space-y-6 md:space-y-10 px-4 md:px-0">
      
      {/* Encabezado */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-3xl font-black text-[#00275B] uppercase italic tracking-tight flex items-center gap-2 flex-wrap">
            <Zap className="w-7 h-7 md:w-8 md:h-8 text-amber-500 fill-amber-500 animate-pulse flex-shrink-0" /> Panel de Ofertas Relámpago
          </h1>
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mt-1 italic">
            Publicá ofertas de alta rotación por día y gestioná tus ventas prioritarias.
          </p>
        </div>
      </header>

      {/* Tarjetas de Métricas de Performance */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        
        <div className="bg-white border border-slate-100 p-5 md:p-6 rounded-[1.5rem] md:rounded-[2rem] shadow-sm flex items-center gap-4 md:gap-5 hover:shadow-md transition-all">
          <div className="p-3 md:p-4 bg-amber-500/10 rounded-2xl text-amber-500 flex-shrink-0">
            <Zap className="w-6 h-6 fill-amber-500" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Deals Activos</p>
            <h3 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight">{activeDealsCount}</h3>
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-5 md:p-6 rounded-[1.5rem] md:rounded-[2rem] shadow-sm flex items-center gap-4 md:gap-5 hover:shadow-md transition-all">
          <div className="p-3 md:p-4 bg-emerald-500/10 rounded-2xl text-emerald-500 flex-shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Unidades Reservadas</p>
            <h3 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight">{totalSalesCount}</h3>
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-5 md:p-6 rounded-[1.5rem] md:rounded-[2rem] shadow-sm flex items-center gap-4 md:gap-5 hover:shadow-md transition-all">
          <div className="p-3 md:p-4 bg-blue-500/10 rounded-2xl text-blue-500 flex-shrink-0">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Ingresos Estimados</p>
            <h3 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight text-ellipsis overflow-hidden whitespace-nowrap">
              ${totalEarnings.toLocaleString('es-AR')}
            </h3>
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-5 md:p-6 rounded-[1.5rem] md:rounded-[2rem] shadow-sm flex items-center gap-4 md:gap-5 hover:shadow-md transition-all">
          <div className="p-3 md:p-4 bg-indigo-500/10 rounded-2xl text-indigo-500 flex-shrink-0">
            <Award className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Comisión Plataforma</p>
            <h3 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight text-ellipsis overflow-hidden whitespace-nowrap">
              ${(totalEarnings * 0.005).toLocaleString('es-AR')}
            </h3>
          </div>
        </div>

      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-10">
        
        {/* Formulario de Creación */}
        <section className="lg:col-span-1 bg-white border border-slate-100 rounded-[2rem] md:rounded-[2.5rem] p-5 md:p-8 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400/5 rounded-full blur-2xl pointer-events-none" />
          
          <h2 className="text-lg font-black text-[#00275B] uppercase tracking-tight italic mb-6 flex items-center gap-2">
            �Y?. Crear Oferta Flash
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Producto */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                Seleccionar Producto Maestro
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00275B] transition-all"
                required
              >
                <option value="">Seleccione un producto...</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.brand} - {p.name}</option>
                ))}
              </select>
            </div>

            {/* Fila de Precios y Stock */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                  Precio Oferta ($)
                </label>
                <input
                  type="number"
                  placeholder="Ej: 1450"
                  value={promoPrice}
                  onChange={(e) => setPromoPrice(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00275B] transition-all"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                  Límite de Stock
                </label>
                <input
                  type="number"
                  placeholder="Ej: 200"
                  value={stockLimit}
                  onChange={(e) => setStockLimit(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00275B] transition-all"
                  required
                />
              </div>
            </div>

            {/* Fila de Fechas */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                  Inicio Oferta
                </label>
                <input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00275B] transition-all"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                  Fin Oferta
                </label>
                <input
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00275B] transition-all"
                  required
                />
              </div>
            </div>

            {/* Logística de Entrega */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                  Radio Entrega (km)
                </label>
                <input
                  type="number"
                  value={deliveryRadius}
                  onChange={(e) => setDeliveryRadius(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00275B] transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                  Costo Entrega ($)
                </label>
                <input
                  type="number"
                  value={deliveryCost}
                  onChange={(e) => setDeliveryCost(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00275B] transition-all"
                />
              </div>
            </div>

            {/* Destacado Premium Slot */}
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
              <input
                type="checkbox"
                id="isPremium"
                checked={isPremium}
                onChange={(e) => setIsPremium(e.target.checked)}
                className="mt-1 w-4 h-4 text-amber-500 focus:ring-amber-500 border-amber-300 rounded"
              />
              <div className="space-y-1">
                <label htmlFor="isPremium" className="text-xs font-black text-[#00275B] uppercase block cursor-pointer">
                  ñ PREMIUM SLOT DESTACADO
                </label>
                <p className="text-[9px] font-bold text-slate-500 leading-tight">
                  Posiciona tu oferta al inicio de la app. Tiene un costo promocional flat y está limitado a solo 5 por categoría al día en tu ciudad.
                </p>
              </div>
            </div>

            {/* Checker de Disponibilidad de Slots Premium */}
            {isPremium && (
              <div className="p-3.5 rounded-2xl border flex items-center justify-between text-[10px] font-black uppercase tracking-wider transition-all bg-white border-amber-300">
                <span>Disponibilidad en fecha:</span>
                {checkingSlots ? (
                  <span className="text-slate-400">Verificando...</span>
                ) : premiumSlotsCount !== null ? (
                  premiumSlotsCount >= 5 ? (
                    <span className="text-red-500 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> AGOTADO ({premiumSlotsCount}/5)
                    </span>
                  ) : (
                    <span className="text-emerald-500 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> DISPONIBLE ({premiumSlotsCount}/5)
                    </span>
                  )
                ) : (
                  <span className="text-slate-400">Sin datos</span>
                )}
              </div>
            )}

            {/* Botón de Submit */}
            <button
              type="submit"
              disabled={loading || (isPremium && premiumSlotsCount !== null && premiumSlotsCount >= 5)}
              className="w-full py-4 bg-[#00275B] text-white hover:bg-[#00377B] disabled:bg-slate-200 disabled:text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
            >
              {loading ? 'Creando Oferta...' : 'Publicar Oferta Relámpago'}
            </button>

            {/* Mensajes de feedback */}
            {message.text && (
              <div
                className={`p-3.5 rounded-2xl text-[10px] font-bold text-center border ${
                  message.type === 'success'
                    ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                }`}
              >
                {message.text}
              </div>
            )}

          </form>
        </section>

        {/* Listado e Historial */}
        <section className="lg:col-span-2 bg-white border border-slate-100 rounded-[2rem] md:rounded-[2.5rem] p-5 md:p-8 shadow-xl">
          <h2 className="text-lg font-black text-[#00275B] uppercase tracking-tight italic mb-6">
            📋 Historial de Ofertas Creadas
          </h2>

          {deals.length === 0 ? (
            <div className="p-16 text-center text-slate-400 font-bold border-2 border-dashed border-slate-100 rounded-3xl">
              Aún no has publicado ninguna oferta flash. ¡Comienza ahora para rotar tu inventario!
            </div>
          ) : (
            <div className="space-y-6 max-h-[50vh] lg:max-h-[700px] overflow-y-auto pr-2 scrollbar-hide">
              {deals.map(deal => {
                const now = new Date();
                const isActive = new Date(deal.startsAt) <= now && new Date(deal.expiresAt) >= now && deal.stockLimit > 0;
                const totalReserved = deal.reservations.filter(r => r.status === 'CONFIRMED' || r.status === 'COMPLETED').reduce((sum, r) => sum + r.quantity, 0);

                return (
                  <div
                    key={deal.id}
                    className={`p-6 rounded-3xl border transition-all duration-300 hover:shadow-md ${
                      deal.isPremium
                        ? 'border-amber-400 bg-amber-500/[0.02]'
                        : 'border-slate-100 bg-white'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full ${
                            isActive
                              ? 'bg-emerald-500/10 text-emerald-500'
                              : 'bg-slate-100 text-slate-500'
                          }`}>
                            {isActive ? '�-� Activa' : 'Expirada / Agotada'}
                          </span>
                          {deal.isPremium && (
                            <span className="bg-amber-400 text-[#00275B] text-[8px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full">
                              ⭐ Premium destacado
                            </span>
                          )}
                        </div>

                        <h4 className="text-base font-extrabold text-slate-800 tracking-tight">
                          {deal.product.brand} - {deal.product.name}
                        </h4>
                        
                        <p className="text-[10px] text-slate-400 font-bold">
                          Vigencia: {new Date(deal.startsAt).toLocaleDateString()} {new Date(deal.startsAt).toLocaleTimeString()} al {new Date(deal.expiresAt).toLocaleDateString()} {new Date(deal.expiresAt).toLocaleTimeString()}
                        </p>
                      </div>

                      {/* Detalles del Negocio */}
                      <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Precio</p>
                          <p className="text-base font-extrabold text-slate-800">${Number(deal.promoPrice).toLocaleString('es-AR')}</p>
                        </div>
                        <div className="w-[1px] h-8 bg-slate-200" />
                        <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Stock Lim.</p>
                          <p className="text-base font-extrabold text-slate-800">{deal.stockLimit} u</p>
                        </div>
                        <div className="w-[1px] h-8 bg-slate-200" />
                        <div>
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Reservadas</p>
                          <p className="text-base font-extrabold text-emerald-600">{totalReserved} u</p>
                        </div>
                      </div>

                    </div>

                    {/* Mostrar reservas activas de clientes minoristas */}
                    {deal.reservations.length > 0 && (
                      <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                          📋 Reservas Recibidas:
                        </p>
                        <div className="space-y-2">
                          {deal.reservations.map(res => (
                            <div key={res.id} className="flex justify-between items-center bg-slate-50/50 p-3 rounded-xl border border-slate-100 text-xs">
                              <span className="font-bold text-slate-700">
                                �Y�� {res.retailer.storeName}
                              </span>
                              <div className="flex items-center gap-3 font-extrabold">
                                <span className="text-slate-600">Cant: {res.quantity} u</span>
                                <span className="text-emerald-600">
                                  ${(res.quantity * Number(deal.promoPrice)).toLocaleString('es-AR')}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          )}
        </section>

      </div>

    </div>
  );
}

