"use client";

import React, { useState, useEffect } from 'react';
import Link from "next/link";
import { useRouter, useSearchParams } from 'next/navigation';
import { useCartStore } from '@/store/useCartStore';
import { submitOrder, validateCartItems } from '@/app/actions/checkout';
import ReviewModal from "@/components/minorista/ReviewModal";
import { getWhatsAppLink } from '@/lib/whatsapp-utils';
import { toast } from 'sonner';
import { getWholesalerOffers } from '@/app/actions/marketplace';
import { Plus, ShoppingCart, Zap, MessageCircle, Package, Calendar } from 'lucide-react';
import OrderChatDialog from '@/components/chat/OrderChatDialog';
import { useSession } from 'next-auth/react';
import ReservasClientView from '@/app/minorista/reservas/ReservasClientView';
import { useUrlState } from '@/hooks/use-url-state';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useEscapeKey } from '@/hooks/use-escape-key';

const Truck = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>;
const ChevronRight = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m9 18 6-6-6-6"/></svg>;

interface PedidosClientViewProps {
  orders: any[];
  initialReservations?: any[];
}

export default function PedidosClientView({ orders, initialReservations = [] }: PedidosClientViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  
  // Tab activo sincronizado con URL (resuelve también subtabs de reservas)
  const [tabParam, setTabParam] = useUrlState<string>('tab', 'pedidos');
  const activeMainTab = (tabParam === 'reservas' || tabParam === 'pendientes' || tabParam === 'confirmadas' || tabParam === 'historial') ? 'reservas' : 'pedidos';
  const setActiveMainTab = (newTab: 'pedidos' | 'reservas') => {
    setTabParam(newTab);
  };

  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [reviewWholesalerName, setReviewWholesalerName] = useState('');
  const [showInvoice, setShowInvoice] = useState<string | null>(null);
  const [invoiceData, setInvoiceData] = useState<any>(null);
  const [isLoadingInvoice, setIsLoadingInvoice] = useState(false);
  
  // Evitar hydration mismatch
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Cart Logic
  const cartItems = useCartStore(state => state.items);
  const removeItem = useCartStore(state => state.removeItem);
  const updateQuantity = useCartStore(state => state.updateQuantity);
  const clearWholesalerCart = (wId: string) => {
     cartItems.filter(i => i.wholesalerId === wId).forEach(i => removeItem(i.id, wId));
  };
  
  const [isProcessing, setIsProcessing] = useState<Record<string, boolean>>({});
  const [deliveryChoices, setDeliveryChoices] = useState<Record<string, "DOMICILIO" | "RETIRO">>({});
  const [wholesalersMeta, setWholesalersMeta] = useState<Record<string, any>>({});
  const [cartValidationReport, setCartValidationReport] = useState<any[]>([]);
  const [pendingDeleteWholesaler, setPendingDeleteWholesaler] = useState<string | null>(null);

  // Hooks de Accesibilidad
  const invoiceModalRef = useFocusTrap(!!showInvoice);
  useEscapeKey(() => setShowInvoice(null), !!showInvoice);

  // Validate cart items on mount
  useEffect(() => {
    if (cartItems.length > 0) {
      validateCartItems(cartItems as any).then(res => {
        if (res.success && res.report && res.report.length > 0) {
          setCartValidationReport(res.report);
          toast.error("Atención: Algunos productos en tu carrito ya no están disponibles o no tienen stock suficiente.");
        }
      });
    }
  }, []);

  // Skeleton loader during hydration
  if (!isMounted) {
    return (
      <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-8">
        <div className="h-8 w-48 bg-slate-200 rounded-2xl animate-pulse" />
        <div className="h-12 w-full bg-slate-100 rounded-2xl animate-pulse" />
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white border border-slate-100 rounded-[2rem] p-5 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-200 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-40 bg-slate-200 rounded-lg" />
                  <div className="h-3 w-24 bg-slate-100 rounded-lg" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Group items
  const groupedCart = cartItems.reduce((acc, item) => {
    if (!acc[item.wholesalerId]) acc[item.wholesalerId] = { name: item.wholesalerName, items: [] };
    acc[item.wholesalerId].items.push(item);
    return acc;
  }, {} as Record<string, {name: string, items: any[]}>);

  // Fetch basic metadata for wholesalers in cart
  useEffect(() => {
    const activeIds = Object.keys(groupedCart);
    if (activeIds.length === 0) {
      setWholesalersMeta({});
      return;
    }
    
    import('@/app/actions/retail').then(async ({ getWholesalersMeta }) => {
       const meta = await getWholesalersMeta(activeIds);
       setWholesalersMeta(meta);
    });
  }, [Object.keys(groupedCart).length]);

  const handleCheckout = async (wId: string) => {
    try {
      setIsProcessing(prev => ({ ...prev, [wId]: true }));
      const items = groupedCart[wId].items.map(i => ({ id: i.id, quantity: i.quantity, wholesalerId: wId }));
      const delivery = deliveryChoices[wId] || "RETIRO";
      
      const result = await submitOrder(items, delivery, "EFECTIVO");

      if (result.success) {
         clearWholesalerCart(wId);
         toast.success(`¡Pedido a ${groupedCart[wId].name} enviado con éxito!`, {
           description: "El mayorista confirmará tu pedido pronto.",
         });
         setTimeout(() => {
           router.refresh(); // Recargar para ver el historial actualizado
         }, 1500);
      }
    } catch (err: any) {
      toast.error("Error al procesar el pedido", {
        description: err.message,
      });
    } finally {
      setIsProcessing(prev => ({ ...prev, [wId]: false }));
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACCEPTED":  return "bg-[#F0F7FF] text-[#7CB9E8] border-[#7CB9E8]/20";
      case "CONFIRMED": return "bg-[#00275B]/10 text-[#00275B] border-[#00275B]/20";
      case "PREPARING": return "bg-violet-100 text-violet-700 border-violet-200";
      case "SHIPPED":   return "bg-purple-100 text-purple-700 border-purple-200";
      case "COMPLETADO": return "bg-emerald-100 text-emerald-700 border-emerald-200";
      case "CANCELLED": return "bg-rose-100 text-rose-700 border-rose-200";
      default: return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  const statusMap: Record<string, string> = {
    PENDING: "ESPERANDO CONFIRMACIÓN",
    ACCEPTED: "ACEPTADO",
    CONFIRMED: "CONFIRMADO",
    PREPARING: "EN PREPARACIÓN",
    SHIPPED: "EN CAMINO",
    COMPLETADO: "ENTREGADO",
    CANCELLED: "CANCELADO"
  };

  // Separar pedidos: los PENDING son invisibles en historial (solo el vendedor los gestiona)
  // El comprador los ve en una sección aparte como "esperando confirmación"
  const pendingOrders = orders.filter(o => o.status === 'PENDING');
  const visibleOrders = orders.filter(o => o.status !== 'PENDING');

   const WholesalerUpsell = ({ wholesalerId, wholesalerName, currentItemIds }: { wholesalerId: string, wholesalerName: string, currentItemIds: string[] }) => {
    const [upsellOffers, setUpsellOffers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isExpanded, setIsExpanded] = useState(false);
    const [itemQuantities, setItemQuantities] = useState<Record<string, number>>({});
    const addItem = useCartStore(state => state.addItem);

    useEffect(() => {
      getWholesalerOffers(wholesalerId).then(res => {
        if (res.success && res.offers) {
          const filtered = res.offers.filter((o: any) => !currentItemIds.includes(o.productId));
          setUpsellOffers(filtered);
          const qtys: Record<string, number> = {};
          filtered.forEach((o: any) => { qtys[o.productId] = 1; });
          setItemQuantities(qtys);
        }
        setLoading(false);
      });
    }, [wholesalerId, currentItemIds.length]);

    if (loading || upsellOffers.length === 0) return null;

    const displayedOffers = isExpanded ? upsellOffers : upsellOffers.slice(0, 10);
    const remainingCount = upsellOffers.length - 10;

    return (
      <div className="mt-8 pt-6 border-t border-slate-50">
        <div className="flex items-center justify-between mb-4">
           <div className="flex items-center gap-2">
              <Zap className="w-3 h-3 text-[#FF5C39] fill-[#FF5C39]" />
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Ofertas de {wholesalerName}</p>
           </div>
           {!isExpanded && upsellOffers.length > 10 && (
              <span className="text-[8px] font-bold text-slate-300 uppercase">Mostrando 10 de {upsellOffers.length}</span>
           )}
        </div>
        
        <div className="grid grid-cols-2 gap-3 mb-4">
          {displayedOffers.map(offer => (
            <div key={offer.id} className="bg-slate-50 rounded-2xl p-3 border border-slate-100 flex flex-col justify-between group transition-all hover:border-[#7CB9E8]/30">
               <div className="mb-2">
                 <h4 className="text-[9px] font-black text-slate-700 uppercase leading-tight mb-1 line-clamp-1">{offer.name}</h4>
                 <p className="text-[8px] font-bold text-slate-400 uppercase">{offer.brand}</p>
               </div>
               
               <div className="space-y-3">
                  <div className="flex items-center justify-between bg-white/50 rounded-lg p-1 border border-slate-100">
                     <button 
                       onClick={() => setItemQuantities(prev => ({ ...prev, [offer.productId]: Math.max(1, (prev[offer.productId] || 1) - 1) }))}
                       className="w-11 h-11 flex items-center justify-center rounded-lg bg-slate-100 active:bg-slate-200 transition-colors text-[14px] font-black text-slate-400 hover:text-slate-900"
                     >-</button>
                     <span className="text-[10px] font-black text-slate-900">{itemQuantities[offer.productId] || 1}</span>
                     <button 
                       onClick={() => setItemQuantities(prev => ({ ...prev, [offer.productId]: (prev[offer.productId] || 1) + 1 }))}
                       className="w-11 h-11 flex items-center justify-center rounded-lg bg-slate-100 active:bg-slate-200 transition-colors text-[14px] font-black text-slate-400 hover:text-slate-900"
                     >+</button>
                  </div>

                  <div className="flex items-center justify-between">
                     <p className="text-xs font-black text-slate-900">${offer.price.toLocaleString()}</p>
                     <button 
                       onClick={() => {
                         addItem({
                           id: offer.productId,
                           wholesalerId: offer.wholesalerId,
                           wholesalerName: wholesalerName,
                           name: offer.name,
                           price: offer.price,
                           quantity: itemQuantities[offer.productId] || 1
                         });
                         toast.success(`Añadido: ${itemQuantities[offer.productId]}x ${offer.name}`);
                       }}
                       className="w-11 h-11 bg-slate-900 text-white rounded-xl flex items-center justify-center hover:bg-[#7CB9E8] transition-all active:scale-90 shadow-lg shadow-slate-900/10"
                     >
                       <Plus size={16} />
                     </button>
                  </div>
               </div>
            </div>
          ))}
        </div>

        {remainingCount > 0 && !isExpanded && (
           <button 
             onClick={() => setIsExpanded(true)}
             className="w-full py-3 bg-slate-50 border border-slate-100 rounded-xl text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] hover:bg-[#7CB9E8]/5 hover:text-[#7CB9E8] hover:border-[#7CB9E8]/20 transition-all flex items-center justify-center gap-2"
           >
              Ver {remainingCount} ofertas más de este proveedor <ChevronRight className="w-3 h-3" />
           </button>
        )}
        
        {isExpanded && (
           <button 
             onClick={() => setIsExpanded(false)}
             className="w-full py-3 text-[9px] font-black text-slate-300 uppercase tracking-widest hover:text-slate-500 transition-colors"
           >
              Ver menos
           </button>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-8">
        <header className="flex justify-between items-end mb-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase italic leading-none">Mi Actividad</h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Compras, pedidos y reservas</p>
          </div>
          <Link href="/minorista" className="bg-slate-900 text-white px-5 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-[#7CB9E8] transition-colors active:scale-95 shadow-lg shadow-slate-900/10">
            Nueva Compra
          </Link>
        </header>

        {/* ====== SELECTOR DE TABS PRINCIPAL ====== */}
        <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100">
          <button
            onClick={() => setActiveMainTab('pedidos')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              activeMainTab === 'pedidos'
                ? 'bg-[#00275B] text-white shadow-lg'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <Package className="w-4 h-4" />
            Pedidos
            {orders.length > 0 && (
              <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full ${
                activeMainTab === 'pedidos' ? 'bg-white/20' : 'bg-slate-100'
              }`}>{orders.length}</span>
            )}
          </button>
          <button
            onClick={() => setActiveMainTab('reservas')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              activeMainTab === 'reservas'
                ? 'bg-[#00275B] text-white shadow-lg'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Reservas
            {initialReservations.length > 0 && (
              <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full ${
                activeMainTab === 'reservas' ? 'bg-white/20' : 'bg-slate-100'
              }`}>{initialReservations.length}</span>
            )}
          </button>
        </div>

        {/* ====== TAB: RESERVAS ====== */}
        {activeMainTab === 'reservas' && (
          <ReservasClientView initialOrders={initialReservations} />
        )}

        {/* ====== TAB: PEDIDOS ====== */}
        {activeMainTab === 'pedidos' && (<>

        {/* ==========================================================
            SECCION 1: CARRITOS ACTIVOS (PENDIENTES DE ENVÍO)
            ========================================================== */}
        {isMounted && Object.keys(groupedCart).length > 0 && (
          <section className="space-y-4">
             <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Carritos Pendientes</h2>
             
             <div className="space-y-4">
                {Object.entries(groupedCart).map(([wId, data]) => {
                  const wInfo = wholesalersMeta[wId];
                  const subtotal = data.items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
                  const delivery = deliveryChoices[wId] || "RETIRO";
                  const currentShippingCost = (delivery === 'DOMICILIO') ? Number(wInfo?.deliveryCost || 0) : 0;
                  
                  return (
                    <div key={wId} className="bg-white border border-slate-100 rounded-[2rem] p-6 shadow-sm">
                       <div className="flex justify-between items-center mb-6">
                          <div className="flex items-center gap-3">
                             <h3 className="text-base font-black uppercase italic text-slate-900">{data.name}</h3>
                             <button 
                               onClick={() => setPendingDeleteWholesaler(wId)}
                               className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center gap-2 text-slate-300 hover:text-rose-500 transition-colors group/del"
                               title="Eliminar Carrito"
                             >
                               <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                               <span className="text-[8px] font-black uppercase tracking-widest hidden sm:inline opacity-0 group-hover/del:opacity-100 transition-opacity">Eliminar carrito de compra</span>
                             </button>
                          </div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">{data.items.length} productos</span>
                       </div>

                       {cartValidationReport.some(r => data.items.some(i => i.id === r.id)) && (
                         <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-xl">
                            <p className="text-[10px] font-black text-rose-600 uppercase tracking-widest">�s�️ Problemas de Disponibilidad</p>
                            <div className="mt-2 space-y-1">
                               {cartValidationReport.filter(r => data.items.some(i => i.id === r.id)).map((r, idx) => (
                                 <p key={idx} className="text-[10px] font-bold text-rose-500">· {r.name}: {r.issue === 'OUT_OF_STOCK' ? 'Sin stock suficiente' : 'Producto ya no disponible'}</p>
                               ))}
                            </div>
                         </div>
                       )}

                       <div className="space-y-3 mb-6">
                          {data.items.slice(0, 3).map(item => (
                            <div key={item.id} className="flex justify-between items-center text-xs">
                               <p className="font-bold text-slate-600">{item.quantity}x {item.name}</p>
                               <p className="font-black text-slate-900">${(item.price * item.quantity).toLocaleString()}</p>
                            </div>
                          ))}
                          {data.items.length > 3 && <p className="text-[10px] font-bold text-[#7CB9E8] uppercase">+ {data.items.length - 3} más</p>}
                       </div>

                       <div className="flex gap-2 p-1 bg-slate-50 rounded-xl mb-6">
                           <button onClick={() => setDeliveryChoices(prev => ({ ...prev, [wId]: 'RETIRO' }))} className={`flex-1 py-3 px-4 min-h-[44px] rounded-lg text-[9px] font-black uppercase tracking-widest ${delivery === 'RETIRO' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}>Retiro</button>
                           <button onClick={() => setDeliveryChoices(prev => ({ ...prev, [wId]: 'DOMICILIO' }))} className={`flex-1 py-3 px-4 min-h-[44px] rounded-lg text-[9px] font-black uppercase tracking-widest ${delivery === 'DOMICILIO' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}>Envío</button>
                        </div>

                       {/* UPSELL: Más del mismo proveedor */}
                       <WholesalerUpsell 
                         wholesalerId={wId} 
                         wholesalerName={data.name} 
                         currentItemIds={data.items.map(i => i.id)} 
                       />

                       <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                          <div>
                             <p className="text-[9px] font-black text-slate-400 uppercase">Total Estimado</p>
                             <p className="text-xl font-black text-slate-900 tracking-tighter">${(subtotal + currentShippingCost).toLocaleString()}</p>
                          </div>
                          <button 
                            onClick={() => handleCheckout(wId)}
                            disabled={isProcessing[wId]}
                            className="bg-[#7CB9E8] text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-900 transition-all disabled:opacity-50 shadow-lg shadow-[#7CB9E8]/20"
                          >
                             {isProcessing[wId] ? '...' : 'Confirmar Pedido'}
                          </button>
                       </div>
                    </div>
                  );
                })}
             </div>
          </section>
        )}

        {/* ==========================================================
            SECCION 2: HISTORIAL DE ACTIVIDAD (Estilo MercadoPago)
            ========================================================== */}
        <section className="space-y-4">
           <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Historial</h2>
           
           <div className="bg-white border border-slate-100 rounded-[2rem] overflow-hidden shadow-sm">
             {(visibleOrders.length === 0 && pendingOrders.length === 0) ? (
                <div className="p-12 text-center">
                   <p className="text-slate-300 font-black uppercase text-[10px] tracking-widest">Sin actividad reciente</p>
                </div>
             ) : (
                <div className="divide-y divide-slate-50">
                   {[...pendingOrders, ...visibleOrders].map((order) => {
                      const hasUnread = order.orderChat?.messages?.length > 0;
                      return (
                        <div 
                          key={order.id} 
                          className="flex items-center gap-4 p-5 hover:bg-slate-50 transition-colors group"
                        >
                           <Link href={`/minorista/pedidos/${order.id}`} prefetch={false} className="flex items-center gap-4 flex-1 min-w-0">
                             <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl shadow-inner border border-slate-100 ${
                               order.status === 'PENDING' ? 'bg-amber-50 text-amber-500' :
                               order.status === 'COMPLETADO' ? 'bg-emerald-50 text-emerald-500' :
                               order.status === 'CANCELLED' ? 'bg-rose-50 text-rose-500' : 'bg-[#F0F7FF] text-[#7CB9E8]'
                             }`}>
                               {order.status === 'COMPLETADO' ? 'ño.' : order.status === 'CANCELLED' ? 'ño.' : '�Y"�'}
                             </div>
                             
                             <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-start">
                                   <h4 className="font-black text-slate-900 uppercase italic truncate text-sm">{order.wholesaler.storeName}</h4>
                                   <p className="font-black text-slate-900 text-sm ml-4">${Number(order.totalAmount).toLocaleString()}</p>
                                </div>
                                <div className="flex items-center gap-2 mt-0.5">
                                   <p className={`text-[10px] font-black uppercase tracking-tight ${
                                     order.status === 'PENDING' ? 'text-amber-500' :
                                     order.status === 'COMPLETADO' ? 'text-emerald-500' :
                                     order.status === 'CANCELLED' ? 'text-rose-500' : 'text-[#7CB9E8]'
                                   }`}>
                                     {statusMap[order.status] || order.status}
                                   </p>
                                   <span className="text-[10px] text-slate-300 font-bold">· {new Date(order.createdAt || Date.now()).toLocaleDateString()}</span>
                                </div>
                             </div>
                           </Link>

                           <div className="flex items-center gap-3">
                              <div className="relative">
                                 <OrderChatDialog 
                                    orderId={order.id}
                                    senderId={session?.user?.id || ''}
                                    wholesalerName={order.wholesaler.storeName}
                                    userRole={session?.user?.role}
                                 />
                                 {hasUnread && (
                                   <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white text-[8px] font-black flex items-center justify-center rounded-full border-2 border-white animate-bounce shadow-sm">
                                     !
                                   </span>
                                 )}
                              </div>
                              <Link href={`/minorista/pedidos/${order.id}`} prefetch={false} className="opacity-60 md:opacity-0 md:group-hover:opacity-100 transition-opacity min-w-[44px] min-h-[44px] flex items-center justify-center">
                                 <ChevronRight className="w-5 h-5 text-slate-300" />
                              </Link>
                           </div>
                        </div>
                      );
                   })}
                </div>
             )}
           </div>
          </section>
        </>)}
      </div>

      {/* Modales de Review e Invoices */}
      <ReviewModal
        orderId={reviewOrderId || ''}
        wholesalerName={reviewWholesalerName}
        isOpen={!!reviewOrderId}
        onClose={() => setReviewOrderId(null)}
        onSubmitted={() => router.refresh()}
      />

      {pendingDeleteWholesaler && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setPendingDeleteWholesaler(null)} />
          <div className="relative bg-white rounded-[2rem] w-full max-w-sm p-8 shadow-2xl animate-in zoom-in duration-200">
            <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight mb-2">Eliminar Carrito</h3>
            <p className="text-sm text-slate-500 mb-6">
              ¿Estás seguro de eliminar el carrito de {groupedCart[pendingDeleteWholesaler]?.name}?
              Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setPendingDeleteWholesaler(null)}
                className="flex-1 py-3 bg-slate-100 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  clearWholesalerCart(pendingDeleteWholesaler);
                  toast.success("Carrito eliminado");
                  setPendingDeleteWholesaler(null);
                }}
                className="flex-1 py-3 bg-rose-500 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-rose-600 transition-all cursor-pointer"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {showInvoice && (
         <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 overflow-y-auto">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowInvoice(null)} />
            <div ref={invoiceModalRef} role="dialog" aria-modal="true" className="relative bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in duration-300">
               <div className="bg-slate-900 p-8 text-white">
                  <div className="flex justify-between items-center mb-2">
                     <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest">Documento Digital</p>
                     <button onClick={() => setShowInvoice(null)} className="text-2xl hover:text-[#7CB9E8] transition-colors">&times;</button>
                  </div>
                  <h3 className="text-2xl font-black italic uppercase tracking-tighter">Comprobante de Pedido</h3>
               </div>
               <div className="p-8 space-y-4">
                  <p className="text-slate-500 text-sm">El comprobante fiscal oficial se genera una vez que el mayorista acepta y procesa el pedido.</p>
                  <button onClick={() => setShowInvoice(null)} className="w-full bg-slate-100 hover:bg-slate-200 text-slate-900 font-black py-4 rounded-2xl text-[10px] uppercase tracking-widest transition-all">Cerrar</button>
               </div>
            </div>
         </div>
      )}
   </>
 );
}

