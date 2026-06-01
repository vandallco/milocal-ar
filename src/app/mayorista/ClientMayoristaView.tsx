// src/app/mayorista/ClientMayoristaView.tsx �?" v5.1 (Fase 5.1: Inicio rediseñado)
"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Coins,
  Plus, 
  Package,
  BarChart3,
  DollarSign,
  Percent,
  ArrowRight,
  Tag,
  Store,
  Eye,
  ExternalLink,
  ShoppingCart,
  Ticket
} from 'lucide-react';
import EmptyState from '@/components/shared/EmptyState';
import { toast } from 'sonner';
import TierPriceModal from '@/components/mayorista/TierPriceModal';
import CouponModal from '@/components/mayorista/CouponModal';


interface MayoristaDashboardProps {
  stats: {
    profile: any;
    activeOffersCount: number;
    reservedUnits: number;
    monthlyRevenue: number;
    platformCommission: number;
    recentOrders: any[];
    offers: any[];
    creditsBalance?: number;
  };
}

export default function ClientMayoristaView({ stats }: MayoristaDashboardProps) {
  const [tierPriceModalOpen, setTierPriceModalOpen] = useState(false);
  const [selectedOfferForTiers, setSelectedOfferForTiers] = useState<any>(null);
  const [couponModalOpen, setCouponModalOpen] = useState(false);

  const offers = stats.offers || [];
  const creditsBalance = stats.creditsBalance ?? 0;
  const slug = stats.profile?.slug;

  // KPIs
  const activeOffersCount = stats.activeOffersCount ?? 0;
  const reservedUnits = stats.reservedUnits ?? 0;
  const monthlyRevenue = stats.monthlyRevenue ?? 0;
  const platformCommission = stats.platformCommission ?? 0;
  const recentOrders = stats.recentOrders || [];

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 pb-32 md:pb-8 pt-2 px-2 font-sans text-slate-800">
      
      {/* ============ SECCI�"N 1: CABECERA Y CR�?DITOS ============ */}
      <div className="bg-gradient-to-br from-[#00275B] via-[#043373] to-[#4A90B8] rounded-[2rem] p-6 md:p-8 text-white shadow-xl relative overflow-hidden transition-all duration-300 hover:shadow-2xl">
        <div className="absolute top-0 right-0 translate-x-12 -translate-y-12 opacity-10 pointer-events-none">
          <Coins className="w-56 h-56" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold uppercase tracking-wider text-[#D6EBF7]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              Panel Mayorista Activo
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight mt-1">¡Hola, {stats.profile?.storeName || 'Distribuidor'}!</h1>
            <p className="text-white/70 text-sm max-w-xl">
              Gestioná tu catálogo, revisá tus pedidos de minoristas y cargá créditos para destacar tus ofertas en WhatsApp.
            </p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-5 flex items-center justify-between gap-6 md:min-w-[280px] self-start md:self-auto">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#D6EBF7]">Saldo de Créditos</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-4xl font-black tracking-tight text-white">{creditsBalance}</span>
                <span className="text-xs font-bold text-[#D6EBF7] uppercase tracking-wider">créditos</span>
              </div>
            </div>
            <Link
              href="/mayorista/creditos"
              prefetch={false}
              className="flex items-center gap-2 bg-[#FF5C39] hover:bg-[#ff7253] text-white font-black text-xs uppercase tracking-wider py-3 px-4 rounded-xl transition-all active:scale-95 shadow-md shadow-orange-600/30"
            >
              <Coins className="w-4 h-4" />
              Cargar
            </Link>
          </div>
        </div>
      </div>

      {/* ============ SECCI�"N 2: KPIs ============ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="w-10 h-10 rounded-xl bg-[#D6EBF7]/50 flex items-center justify-center mb-4">
            <Tag className="w-5 h-5 text-[#4A90B8]" />
          </div>
          <p className="text-3xl font-black text-slate-900 tracking-tight">{activeOffersCount}</p>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1">Deals Activos</p>
        </div>

        {/* KPI 2 */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center mb-4">
            <Package className="w-5 h-5 text-amber-600" />
          </div>
          <p className="text-3xl font-black text-slate-900 tracking-tight">{reservedUnits}</p>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1">Unidades Reservadas</p>
        </div>

        {/* KPI 3 */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center mb-4">
            <DollarSign className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-3xl font-black text-slate-900 tracking-tight">
            ${monthlyRevenue.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1">Ingresos Estimados</p>
        </div>

        {/* KPI 4 */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center mb-4">
            <Percent className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-3xl font-black text-slate-900 tracking-tight">
            ${platformCommission.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1">Comisión Plataforma (0.5%)</p>
        </div>
      </div>

      {/* ============ SECCI�"N 3: MAIN GRID ============ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* COLUMNA IZQUIERDA Y CENTRO: TABLA DE OFERTAS */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-100 rounded-3xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-6 border-b border-slate-100 bg-slate-50/50">
              <div>
                <h2 className="text-base font-black text-slate-800 uppercase tracking-tight">Mis Ofertas</h2>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                  Listado general de ofertas comerciales publicadas
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCouponModalOpen(true)}
                  className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-black uppercase tracking-wider py-2.5 px-4 rounded-xl flex items-center gap-2 shadow-sm active:scale-95 transition-all cursor-pointer select-none"
                >
                  <Ticket className="w-4 h-4 text-[#FF5C39]" />
                  Cupón
                </button>
                <Link
                  href="/mayorista/inventario"
                  prefetch={false}
                  className="bg-[#00275B] hover:bg-[#043373] text-white text-xs font-black uppercase tracking-wider py-2.5 px-4 rounded-xl flex items-center gap-2 shadow-md active:scale-95 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  Nueva Oferta
                </Link>
              </div>
            </div>

            <div className="p-6">
              {offers.length === 0 ? (
                <EmptyState
                  icon={Tag}
                  title="No tenés ofertas activas"
                  description="Publicá tus productos para que los minoristas puedan comprarlos."
                  ctaLabel="Crear primera oferta"
                  ctaHref="/mayorista/inventario"
                />
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs font-bold text-slate-700">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400 uppercase text-[9px] tracking-wider">
                          <th className="py-3 px-2">Producto</th>
                          <th className="py-3 px-2">Precio</th>
                          <th className="py-3 px-2">Stock</th>
                          <th className="py-3 px-2">Canal</th>
                          <th className="py-3 px-2 text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {offers.map((o: any) => (
                          <tr key={o.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                            <td className="py-3.5 px-2 text-slate-800 font-black">
                              {o.productName || 'Producto'}
                              {o.isFeatured && (
                                <span className="ml-2 bg-amber-100 text-amber-800 text-[8px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider">�~. Destacado</span>
                              )}
                            </td>
                            <td className="py-3.5 px-2 text-slate-900">${o.wholesalePrice?.toLocaleString('es-AR') || '0'}</td>
                            <td className="py-3.5 px-2 text-slate-600">{o.stockQty || 0} unidades</td>
                            <td className="py-3.5 px-2">
                              <div className="flex gap-1 flex-wrap">
                                {o.channels?.includes('whatsapp') && (
                                  <span className="bg-[#D6EBF7] text-[#4A90B8] text-[8px] font-black uppercase px-2 py-0.5 rounded-md">WhatsApp</span>
                                )}
                                {o.flashDealEnabled && (
                                  <span className="bg-amber-50 text-amber-700 text-[8px] font-black uppercase px-2 py-0.5 rounded-md">Flash</span>
                                )}
                                {!o.channels?.includes('whatsapp') && !o.flashDealEnabled && (
                                  <span className="bg-slate-100 text-slate-400 text-[8px] font-black uppercase px-2 py-0.5 rounded-md">Web App</span>
                                )}
                              </div>
                            </td>
                             <td className="py-3.5 px-2 text-right">
                               <div className="flex justify-end items-center gap-3 text-[10px]">
                                 {o.isActive !== false && (
                                   <button
                                     onClick={() => {
                                       setSelectedOfferForTiers(o);
                                       setTierPriceModalOpen(true);
                                     }}
                                     className="text-slate-500 hover:text-[#00275B] transition-colors font-black flex items-center gap-1 cursor-pointer select-none"
                                     title="Configurar precios escalonados"
                                   >
                                     <BarChart3 className="w-3.5 h-3.5" />
                                     <span>Escalas</span>
                                   </button>
                                 )}
                                 <button
                                   onClick={() => toast.info("Próximamente: Podrás pausar y reanudar ofertas desde aquí.")}
                                   className="text-amber-600 hover:text-amber-800 transition-colors font-black cursor-pointer select-none"
                                 >
                                   Pausar
                                 </button>
                                 <Link href={`/mayorista/inventario?edit=${o.id}`} prefetch={false} className="text-[#4A90B8] hover:underline font-black">Editar</Link>
                               </div>
                             </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile List */}
                  <div className="md:hidden space-y-3">
                    {offers.map((o: any) => (
                      <div key={o.id} className="border border-slate-100 rounded-2xl p-4 space-y-3 hover:border-slate-200 transition-colors">
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <h4 className="text-xs font-black text-slate-800">
                              {o.productName}
                            </h4>
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                              ${o.wholesalePrice?.toLocaleString('es-AR')} · Stock: {o.stockQty} u
                            </span>
                          </div>
                          {o.isFeatured && (
                            <span className="bg-amber-100 text-amber-800 text-[8px] font-black px-2 py-0.5 rounded-md uppercase">�~. Dest.</span>
                          )}
                        </div>
                         <div className="flex justify-between items-center pt-2.5 border-t border-slate-50 text-[10px] font-black uppercase tracking-wider">
                           <div className="flex gap-1">
                             {o.channels?.includes('whatsapp') && (
                               <span className="bg-[#D6EBF7] text-[#4A90B8] text-[8px] px-2 py-0.5 rounded-md">WA</span>
                             )}
                             {o.flashDealEnabled && (
                               <span className="bg-amber-50 text-amber-700 text-[8px] px-2 py-0.5 rounded-md">Flash</span>
                             )}
                           </div>
                           <div className="flex items-center gap-3">
                             {o.isActive !== false && (
                               <button
                                 onClick={() => {
                                   setSelectedOfferForTiers(o);
                                   setTierPriceModalOpen(true);
                                 }}
                                 className="text-slate-500 hover:text-[#00275B] transition-colors font-black flex items-center gap-1 cursor-pointer select-none"
                               >
                                 <BarChart3 className="w-3.5 h-3.5" />
                                 <span>Escalas</span>
                               </button>
                             )}
                             <button
                               onClick={() => toast.info("Próximamente: Podrás pausar y reanudar ofertas desde aquí.")}
                               className="text-amber-600 hover:text-amber-800 transition-colors font-black cursor-pointer select-none"
                             >
                               Pausar
                             </button>
                             <Link href={`/mayorista/inventario?edit=${o.id}`} prefetch={false} className="text-[#4A90B8] hover:underline">Editar</Link>
                           </div>
                         </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: TIENDA P�sBLICA + ACTIVIDAD RECIENTE */}
        <div className="space-y-6">
          
          {/* TARJETA DE VISTA PREVIA DE TIENDA P�sBLICA */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-850 rounded-3xl p-6 text-white shadow-lg space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/10 text-[9px] font-black uppercase tracking-wider text-slate-300">
                  <Store className="w-3 h-3 text-[#7BB3D9]" />
                  Página Comercial
                </div>
                <h3 className="text-base font-black tracking-tight mt-1">Mi Tienda Pública</h3>
                <p className="text-[11px] text-slate-400 font-medium">
                  {slug ? `milocal.ar/tienda/${slug}` : 'Sin tienda configurada aún'}
                </p>
              </div>
            </div>
            
            <p className="text-xs text-slate-300 leading-relaxed">
              Los minoristas pueden acceder a tu catálogo completo, seguir tu tienda y recibir alertas de tus nuevas ofertas directamente en WhatsApp.
            </p>

            <div className="flex gap-2 pt-2">
              {slug ? (
                <Link
                  href={`/tienda/${slug}`}
                  target="_blank"
                  prefetch={false}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/15 border border-white/10 text-white text-xs font-black uppercase tracking-wider py-3 px-3 rounded-xl transition-all"
                >
                  <Eye className="w-4 h-4 text-slate-300" />
                  Ver
                </Link>
              ) : (
                <Link
                  href="/mayorista/tienda/editar"
                  prefetch={false}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/20 text-emerald-300 text-xs font-black uppercase tracking-wider py-3 px-3 rounded-xl transition-all"
                >
                  <Eye className="w-4 h-4" />
                  Crear Tienda
                </Link>
              )}
              <Link
                href="/mayorista/tienda"
                prefetch={false}
                className="flex-1 flex items-center justify-center gap-1.5 bg-[#7BB3D9] hover:bg-[#4A90B8] text-white text-xs font-black uppercase tracking-wider py-3 px-3 rounded-xl transition-all"
              >
                <ExternalLink className="w-4 h-4" />
                Gestionar
              </Link>
            </div>
          </div>

          {/* LISTA DE ACTIVIDAD RECIENTE: 5 PEDIDOS */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Actividad Reciente</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">�sltimos 5 pedidos recibidos</p>
            </div>

            <div className="space-y-3">
              {recentOrders.length === 0 ? (
                <EmptyState
                  icon={ShoppingCart}
                  title="Sin pedidos recibidos aún"
                  description="Cuando los minoristas reserven tus ofertas, los pedidos aparecerán acá."
                  size="sm"
                />
              ) : (
                recentOrders.map((order: any) => (
                  <div key={order.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100/70 transition-colors">
                    <div className="space-y-0.5">
                      <p className="text-xs font-black text-slate-800 truncate max-w-[130px]">{order.retailerName || 'Minorista'}</p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                        {new Date(order.createdAt).toLocaleDateString('es-AR')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black text-slate-900">${order.totalAmount?.toLocaleString('es-AR')}</p>
                      <span className={`inline-block text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md mt-0.5 ${
                        order.status === 'COMPLETADO' 
                          ? 'bg-emerald-50 text-emerald-700'
                          : order.status === 'PENDING'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            {recentOrders.length > 0 && (
              <Link 
                href="/mayorista/pedidos" 
                prefetch={false}
                className="block text-center text-xs font-black text-[#4A90B8] uppercase tracking-wider hover:underline pt-2"
              >
                Ver todos los pedidos �?'
              </Link>
            )}
          </div>

        </div>

      </div>

      {tierPriceModalOpen && selectedOfferForTiers && (
        <TierPriceModal
          product={{
            id: selectedOfferForTiers.productId,
            name: selectedOfferForTiers.productName,
            sku: selectedOfferForTiers.sku || 'N/A',
            wholesalePrice: selectedOfferForTiers.wholesalePrice,
            tierPrices: selectedOfferForTiers.tierPrices || []
          }}
          isOpen={tierPriceModalOpen}
          onClose={() => {
            setTierPriceModalOpen(false);
            setSelectedOfferForTiers(null);
          }}
          onSave={(tiers) => {
            toast.success(`Escalas de precio actualizadas para ${selectedOfferForTiers.productName}`);
            setTierPriceModalOpen(false);
            setSelectedOfferForTiers(null);
          }}
        />
      )}

      {couponModalOpen && (
        <CouponModal
          isOpen={couponModalOpen}
          onClose={() => setCouponModalOpen(false)}
          onSuccess={() => {
            toast.success("Cupón creado exitosamente");
          }}
        />
      )}

    </div>
  );
}

