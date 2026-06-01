"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createFactoryOrder } from '@/app/actions/factory-orders';
import FactoryReviewModal from '@/components/mayorista/FactoryReviewModal';
const Factory = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M2 20V9l4-2 4 2 4-2 4 2 4-2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z"/><path d="M9 20v-5h6v5"/><path d="M22 20H2"/></svg>;
const Package = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M16.5 9.4 7.5 4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" y1="22" x2="12" y2="12"/></svg>;
const Truck = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-5l-4-4h-3v10"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>;
const Clock = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const CheckCircle = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>;
const XCircle = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>;
const Star = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
const Plus = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const Minus = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const Send = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;
const Filter = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>;
const ShoppingBag = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>;
const ArrowRight = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>;
const Info = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>;
const AlertTriangle = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
const ChevronRight = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="9 18 15 12 9 6"/></svg>;
const ChevronDown = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="6 9 12 15 18 9"/></svg>;
const ChevronUp = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="18 15 12 9 6 15"/></svg>;
const Store = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2v0a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12v0a2 2 0 0 1-2-2V7"/></svg>;

interface FabricaOrderViewProps {
  orders: any[];
  factories: any[];
  factoryProducts: any[];
}

export default function FabricaOrderView({
  orders,
  factories,
  factoryProducts
}: FabricaOrderViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'orders' | 'new_order'>('orders');
  const [statusFilter, setStatusFilter] = useState('ALL');
  
  // New Order State
  const [selectedFactoryId, setSelectedFactoryId] = useState('');
  const [orderItems, setOrderItems] = useState<any[]>([]);
  const [orderNotes, setOrderNotes] = useState('');
  const [orderPaymentType, setOrderPaymentType] = useState<'EFECTIVO' | 'TRANSFERENCIA'>('EFECTIVO');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Review Modal State
  const [reviewOrder, setReviewOrder] = useState<any | null>(null);

  const filteredOrders = orders.filter(o => statusFilter === 'ALL' || o.status === statusFilter);
  const selectedFactoryProducts = factoryProducts.filter(p => p.factoryId === selectedFactoryId);
  
  const subtotal = orderItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
  const totalItemsCount = orderItems.reduce((acc, item) => acc + item.quantity, 0);

  const handleAddItem = (product: any, qty: number) => {
    setOrderItems(prev => {
      const existing = prev.find(i => i.productId === product.id);
      if (existing) {
        return prev.map(i => i.productId === product.id ? { ...i, quantity: i.quantity + qty } : i);
      }
      return [...prev, {
        productId: product.id,
        productName: product.name,
        factoryId: product.factoryId,
        quantity: qty,
        unitPrice: Number(product.factoryCostPrice || product.suggestedRetailPrice || 0)
      }];
    });
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setOrderItems(prev => prev.map(i => {
      if (i.productId === productId) {
        const newQty = Math.max(1, i.quantity + delta);
        return { ...i, quantity: newQty };
      }
      return i;
    }));
  };

  const handleRemoveItem = (productId: string) => {
    setOrderItems(prev => prev.filter(i => i.productId !== productId));
  };

  const handleSubmitOrder = async () => {
    if (!selectedFactoryId || orderItems.length === 0) return;
    
    setIsSubmitting(true);
    try {
      const result = await createFactoryOrder({
        factoryId: selectedFactoryId,
        items: orderItems,
        notes: orderNotes,
        paymentType: orderPaymentType
      });

      if (result.success) {
        alert("¡Pedido enviado con éxito a la fábrica!");
        router.refresh();
      } else {
        alert("Error: " + result.error);
      }
    } catch (err) {
      alert("Error inesperado al enviar el pedido.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const configs: Record<string, string> = {
      'PENDING': 'bg-amber-50 text-amber-600 border-amber-100',
      'ACCEPTED': 'bg-[#F0F7FF] text-[#7CB9E8] border-[#7CB9E8]/20',
      'IN_PRODUCTION': 'bg-[#7CB9E8]/10 text-[#7CB9E8] border-[#7CB9E8]/20',
      'SHIPPED': 'bg-purple-50 text-purple-600 border-purple-100',
      'COMPLETADO': 'bg-emerald-50 text-emerald-600 border-emerald-100',
      'CANCELLED': 'bg-rose-50 text-rose-600 border-rose-100'
    };
    const labels: Record<string, string> = {
      'PENDING': 'Pendiente',
      'ACCEPTED': 'Aceptado',
      'IN_PRODUCTION': 'En Producción',
      'SHIPPED': 'Enviado',
      'COMPLETADO': 'Entregado',
      'CANCELLED': 'Cancelado'
    };
    return (
      <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${configs[status] || 'bg-slate-50 text-slate-500'}`}>
        {labels[status] || status}
      </span>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 md:space-y-8 antialiased pb-36 md:pb-20 px-4 md:px-0">
        
        {/* Header con Paleta Índigo */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 md:gap-6">
          <div>
             <h1 className="text-2xl md:text-3xl lg:text-4xl font-black text-slate-900 tracking-tighter uppercase italic flex items-center gap-3">
               Compras a <span className="text-[#7CB9E8]">Fábricas</span>
             </h1>
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mt-2">Pedidos directos a proveedores industriales</p>
          </div>

          <div className="flex bg-white p-1.5 rounded-[1.8rem] md:rounded-[2rem] shadow-xl shadow-[#7CB9E8]/10 border border-slate-100 overflow-x-auto scrollbar-hide w-full md:w-auto">
             <button 
                onClick={() => setActiveTab('orders')}
                className={`flex-1 min-w-0 px-4 md:px-8 py-3.5 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all min-h-[44px] flex items-center justify-center ${activeTab === 'orders' ? 'bg-[#7CB9E8] text-white shadow-lg shadow-[#7CB9E8]/20' : 'text-slate-400 hover:text-[#7CB9E8]'}`}
             >
                Mis Pedidos
             </button>
             <button 
                onClick={() => setActiveTab('new_order')}
                className={`flex-1 min-w-0 px-4 md:px-8 py-3.5 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all min-h-[44px] flex items-center justify-center ${activeTab === 'new_order' ? 'bg-[#7CB9E8] text-white shadow-lg shadow-[#7CB9E8]/20' : 'text-slate-400 hover:text-[#7CB9E8]'}`}
             >
                Nuevo Pedido
             </button>
          </div>
        </header>

        {activeTab === 'orders' ? (
          <div className="space-y-6">
            {/* Filtros */}
            <div className="flex flex-wrap gap-2">
              {['ALL', 'PENDING', 'IN_PRODUCTION', 'SHIPPED', 'COMPLETADO'].map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={`px-5 py-3 min-h-[44px] rounded-2xl text-[9px] font-black uppercase tracking-widest border transition-all flex items-center justify-center ${
                    statusFilter === f ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-400 border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  {f === 'ALL' ? 'Todos' : f.replace('_', ' ')}
                </button>
              ))}
            </div>

            {/* Listado de Pedidos */}
            <div className="grid grid-cols-1 gap-4">
               {filteredOrders.length === 0 ? (
                 <div className="bg-white border-2 border-dashed border-slate-100 rounded-[2rem] md:rounded-[3rem] py-16 md:py-24 text-center">
                    <Factory className="w-16 h-16 text-slate-100 mx-auto mb-4" />
                    <p className="text-sm font-black text-slate-300 uppercase tracking-widest">No hay pedidos registrados con este estado</p>
                 </div>
               ) : (
                 filteredOrders.map((order) => (
                    <div key={order.id} className="bg-white rounded-[2rem] md:rounded-[2.5rem] p-5 md:p-8 shadow-sm border border-slate-100 hover:shadow-xl hover:scale-[1.01] transition-all duration-300 group">
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 md:gap-8">
                         
                         {/* Fábrica */}
                         <div className="flex items-center gap-4 md:gap-6">
                            <div className="w-16 h-16 md:w-20 md:h-20 bg-[#F0F7FF] rounded-[1.2rem] md:rounded-[1.8rem] flex flex-col items-center justify-center border border-[#7CB9E8]/20 text-[#7CB9E8] group-hover:bg-[#7CB9E8] group-hover:text-white transition-colors flex-shrink-0">
                               <Factory className="w-7 h-7 md:w-8 md:h-8" />
                            </div>
                            <div>
                               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Fabricado por</p>
                               <h3 className="text-lg md:text-xl font-black text-slate-900 uppercase tracking-tight">{order.factory.storeName}</h3>
                               <p className="text-[11px] font-bold text-slate-400 uppercase">{order.factory.city} �?� {new Date(order.createdAt).toLocaleDateString('es-AR')}</p>
                            </div>
                         </div>

                         {/* Info Pedido */}
                         <div className="flex-1 text-center md:text-left border-l border-slate-100 pl-8 hidden md:block">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Resumen</p>
                            <p className="text-sm font-bold text-slate-700">{order.items.length} Tipos de Producto</p>
                            <p className="text-[10px] font-black text-[#7CB9E8] uppercase mt-1 tracking-widest">Pago {order.paymentType}</p>
                         </div>

                         {/* Status y Acciones */}
                         <div className="flex flex-col items-start md:items-end gap-3 w-full md:w-auto pt-4 md:pt-0 border-t md:border-none border-slate-100">
                            <div className="text-left md:text-right w-full">
                               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Monto Invertido</p>
                               <span className="text-2xl md:text-3xl font-black text-slate-900 tracking-tighter italic">${Number(order.totalAmount).toLocaleString('es-AR')}</span>
                            </div>
                            
                            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                               {getStatusBadge(order.status)}
                               
                               {/* Botón Calificar */}
                               {order.status === 'COMPLETADO' && !order.reviews.some((r: any) => r.reviewerId === order.buyerId) && (
                                 <button 
                                   onClick={() => setReviewOrder(order)}
                                   className="bg-[#7CB9E8] hover:bg-[#7CB9E8]/90 text-white px-5 py-3 min-h-[44px] rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-[#7CB9E8]/20 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer w-full sm:w-auto"
                                 >
                                   <Star className="w-3.5 h-3.5 fill-current" /> Calificar Fábrica
                                 </button>
                               )}
                             </div>
                          </div>

                      </div>
                   </div>
                 ))
               )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Selector Fábrica y Productos */}
            <div className="lg:col-span-2 space-y-6">
               <div className="bg-white rounded-2xl md:rounded-[3rem] p-5 md:p-10 border border-slate-100 shadow-sm space-y-8">
                  <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
                     <div className="w-12 h-12 bg-slate-950 rounded-2xl flex items-center justify-center text-white">
                        <Store className="w-6 h-6" />
                     </div>
                     <div className="flex-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Paso 1: Seleccionar Proveedor</label>
                        <select 
                           value={selectedFactoryId}
                           onChange={(e) => {
                             setSelectedFactoryId(e.target.value);
                             setOrderItems([]);
                           }}
                           className="w-full bg-transparent border-none text-xl font-black uppercase tracking-tight text-slate-900 focus:ring-0 cursor-pointer appearance-none p-0 mt-1"
                        >
                           <option value="">[ Elegir Fábrica Asociada ]</option>
                           {factories.map(f => (
                             <option key={f.id} value={f.id}>{f.storeName} ({f.city}) �?� {f.reputationScore}pts</option>
                           ))}
                        </select>
                     </div>
                  </div>

                  {!selectedFactoryId ? (
                    <div className="py-20 text-center space-y-4 opacity-30">
                       <AlertTriangle className="w-12 h-12 mx-auto" />
                       <p className="text-[10px] font-black uppercase tracking-[0.3em]">Selecciona una fábrica para ver catálogo</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       {selectedFactoryProducts.length === 0 ? (
                         <div className="col-span-2 py-10 text-center text-slate-400 font-bold uppercase text-xs">Sin productos disponibles</div>
                       ) : (
                         selectedFactoryProducts.map(p => (
                           <div key={p.id} className="bg-slate-50 p-6 rounded-[2.5rem] border border-slate-100 hover:border-[#7CB9E8] transition-all group">
                              <div className="flex gap-4">
                                 <div className="flex-1">
                                    <p className="text-[9px] font-black text-[#7CB9E8] uppercase tracking-widest mb-1">{p.category.name}</p>
                                    <h4 className="text-base font-black text-slate-900 uppercase tracking-tight">{p.name}</h4>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">Pack x{p.minimumOrderQty} �?� {p.brand}</p>
                                 </div>
                                 <div className="text-right">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Consignación</p>
                                    <p className="text-xl font-black text-slate-900 tracking-tighter">${Number(p.factoryCostPrice || p.suggestedRetailPrice).toLocaleString('es-AR')}</p>
                                 </div>
                              </div>
                              <button 
                                onClick={() => handleAddItem(p, 1)}
                                className="w-full mt-6 bg-white hover:bg-[#7CB9E8] hover:text-white text-[#7CB9E8] border border-[#7CB9E8]/20 font-black py-4 rounded-2xl text-[10px] uppercase tracking-widest shadow-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                              >
                                <Plus className="w-4 h-4" /> Agregar al Pedido
                              </button>
                           </div>
                         ))
                       )}
                    </div>
                  )}
               </div>
            </div>

            {/* CARRITO / RESUMEN */}
            <div className="space-y-6">
               <div className="bg-slate-950 rounded-2xl md:rounded-[3rem] p-5 md:p-10 text-white shadow-2xl shadow-[#7CB9E8]/10 sticky top-8">
                  <div className="flex items-center gap-3 mb-8">
                    <ShoppingBag className="w-6 h-6 text-[#7CB9E8]" />
                    <h3 className="text-2xl font-black uppercase italic tracking-tight">RESUMEN <span className="text-[#7CB9E8]">PEDIDO</span></h3>
                  </div>

                  <div className="space-y-4 max-h-[300px] overflow-y-auto mb-8 pr-2 custom-scrollbar">
                     {orderItems.length === 0 && (
                       <p className="text-slate-500 font-black uppercase tracking-widest text-[10px] text-center py-10 opacity-50">Carrito vacío</p>
                     )}
                     {orderItems.map((item, idx) => (
                       <div key={idx} className="flex items-center justify-between gap-4 bg-white/5 p-4 rounded-2xl border border-white/10 group">
                          <div className="flex-1 min-w-0">
                             <p className="text-xs font-black truncate uppercase tracking-tight">{item.productName}</p>
                             <p className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">${item.unitPrice.toLocaleString('es-AR')} u.</p>
                             <div className="flex items-center gap-2 mt-3">
                              <button onClick={() => handleUpdateQty(item.productId, -1)} className="w-11 h-11 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors"><Minus className="w-3.5 h-3.5" /></button>
                              <span className="w-6 text-center font-black text-sm">{item.quantity}</span>
                              <button onClick={() => handleUpdateQty(item.productId, 1)} className="w-11 h-11 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors"><Plus className="w-3.5 h-3.5" /></button>
                              <button onClick={() => handleRemoveItem(item.productId)} className="w-11 h-11 rounded-lg bg-rose-500/20 text-rose-500 flex items-center justify-center hover:bg-rose-500 transition-colors ml-2"><XCircle className="w-4 h-4" /></button>
                             </div>
                          </div>
                       </div>
                     ))}
                  </div>

                  <div className="space-y-4 pt-6 border-t border-white/10">
                     <div className="flex items-center gap-3">
                        <div className="flex-1">
                           <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1 ml-2">Tipo de Pago</p>
                           <div className="grid grid-cols-2 gap-2 bg-white/5 p-1.5 rounded-2xl">
                              <button 
                                onClick={() => setOrderPaymentType('EFECTIVO')}
                                className={`py-3 rounded-xl text-[9px] font-black uppercase transition-all ${orderPaymentType === 'EFECTIVO' ? 'bg-[#7CB9E8] text-white shadow-lg' : 'text-slate-500'}`}
                              >
                                Efectivo
                              </button>
                              <button 
                                onClick={() => setOrderPaymentType('TRANSFERENCIA')}
                                className={`py-3 rounded-xl text-[9px] font-black uppercase transition-all ${orderPaymentType === 'TRANSFERENCIA' ? 'bg-[#7CB9E8] text-white shadow-lg' : 'text-slate-500'}`}
                              >
                                Transferencia
                              </button>
                           </div>
                        </div>
                     </div>

                     <div className="pt-4">
                        <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1 ml-2">Notas (Opcional)</p>
                        <textarea 
                          value={orderNotes}
                          onChange={(e) => setOrderNotes(e.target.value)}
                          placeholder="Requisitos de logística, horarios..."
                          className="w-full bg-white/5 border-none rounded-2xl p-4 text-xs font-bold focus:ring-2 focus:ring-[#7CB9E8] transition-all h-20 resize-none placeholder:text-slate-700"
                        />
                     </div>

                     <div className="flex justify-between items-end pt-6">
                        <div>
                           <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest">Total a pagar</p>
                           <p className="text-3xl font-black tracking-tighter italic">${subtotal.toLocaleString('es-AR')}</p>
                        </div>
                        <p className="text-[10px] font-black text-slate-500 uppercase mb-1">{totalItemsCount} Unidades</p>
                     </div>

                     <button 
                        onClick={handleSubmitOrder}
                        disabled={isSubmitting || orderItems.length === 0}
                        className="w-full mt-6 bg-[#7CB9E8] hover:bg-[#7CB9E8]/90 disabled:bg-slate-800 text-white font-black py-6 rounded-[2rem] text-[11px] uppercase tracking-[0.3em] transition-all transform active:scale-95 shadow-2xl shadow-[#7CB9E8]/40 flex items-center justify-center gap-3 cursor-pointer"
                     >
                        {isSubmitting ? (
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <><Send className="w-5 h-5" /> Enviar Pedido a Fábrica</>
                        )}
                     </button>
                  </div>
               </div>
            </div>

          </div>
        )}
      {/* MODAL DE CALIFICACI�"N */}
      <FactoryReviewModal 
        isOpen={!!reviewOrder}
        onClose={() => setReviewOrder(null)}
        factoryOrderId={reviewOrder?.id}
        reviewedName={reviewOrder?.factory?.storeName}
        onSubmitted={() => router.refresh()}
      />
    </div>
  );
}

