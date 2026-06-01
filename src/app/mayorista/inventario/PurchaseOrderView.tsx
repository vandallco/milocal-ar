"use client";

import React, { useState } from 'react';
import { createPurchaseOrder } from '@/app/actions/mayorista-action';
import { Package, Truck, Clock, CheckCircle, XCircle, Plus, Send, Factory, ChevronRight, ShoppingBag } from 'lucide-react';

interface PurchaseOrderViewProps {
  initialOrders: any[];
  factories: any[];
}

export default function PurchaseOrderView({ initialOrders, factories }: PurchaseOrderViewProps) {
  const [activeTab, setActiveTab] = useState<'list' | 'create'>('list');
  const [orders, setOrders] = useState(initialOrders);
  const [selectedFactory, setSelectedFactory] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const getStatusBadge = (status: string) => {
    const styles: any = {
      'SENT': 'bg-blue-500/10 text-blue-500 border-blue-500/20',
      'ACCEPTED': 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
      'SHIPPED': 'bg-amber-500/10 text-amber-500 border-amber-500/20',
      'COMPLETADO': 'bg-slate-500/10 text-slate-500 border-slate-500/20',
      'CANCELLED': 'bg-rose-500/10 text-rose-500 border-rose-500/20',
    };
    return (
      <span className={`px-3 py-1 rounded-full text-[10px] font-bold border ${styles[status] || 'bg-slate-500/10 text-slate-500 border-slate-500/20'}`}>
        {status}
      </span>
    );
  };

  const handleAddItem = () => {
    setItems([...items, { name: '', quantity: 1, unitPrice: 0 }]);
  };

  const handleSubmit = async () => {
    if (!selectedFactory || items.length === 0) return;
    setIsSubmitting(true);
    try {
      const res = await createPurchaseOrder({
        supplierId: selectedFactory.id,
        items
      });
      if (res.success) {
        setOrders([res.po, ...orders]);
        setActiveTab('list');
        setItems([]);
        setSelectedFactory(null);
      }
    } catch (err) {
      alert("Error al crear el pedido");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8 animate-in fade-in duration-700">
      {/* HEADER GIGANTE */}
      <header className="relative py-12 px-10 bg-[#00275B] rounded-[3rem] overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#7CB9E8]/20 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
          <div>
            <h1 className="text-5xl font-black text-white tracking-tight italic uppercase">
              PEDIDOS A <span className="text-[#7CB9E8]">FÁBRICAS</span>
            </h1>
            <p className="text-[#7CB9E8]/60 font-medium text-sm mt-2 uppercase tracking-widest">Abastecimiento Estratégico B2B</p>
          </div>
          <div className="flex bg-white/5 p-2 rounded-[2rem] backdrop-blur-xl border border-white/10">
            <button 
              onClick={() => setActiveTab('list')}
              className={`px-8 py-4 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'list' ? 'bg-white text-[#00275B] shadow-lg' : 'text-white/60 hover:text-white'}`}
            >
              Mis �"rdenes
            </button>
            <button 
              onClick={() => setActiveTab('create')}
              className={`px-8 py-4 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'create' ? 'bg-white text-[#00275B] shadow-lg' : 'text-white/60 hover:text-white'}`}
            >
              Nueva Orden
            </button>
          </div>
        </div>
      </header>

      {activeTab === 'list' ? (
        <div className="grid grid-cols-1 gap-6">
          {orders.length === 0 ? (
            <div className="bg-white border-4 border-dashed border-slate-100 rounded-[4rem] p-32 text-center">
              <Package className="w-20 h-20 text-slate-100 mx-auto mb-6" />
              <p className="text-xl font-black text-slate-300 uppercase tracking-widest">No hay órdenes de compra registradas</p>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="group bg-white rounded-[3rem] p-8 shadow-sm hover:shadow-2xl transition-all border border-slate-50 flex flex-col md:flex-row items-center justify-between gap-8 border-l-[12px] border-l-[#00275B]">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 bg-slate-50 rounded-[2rem] flex flex-col items-center justify-center border border-slate-100 group-hover:bg-[#00275B] group-hover:text-white transition-all duration-500">
                    <Factory className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3">
                      <p className="text-[10px] font-black text-[#00275B] uppercase tracking-[0.2em]">{order.poNumber}</p>
                      {getStatusBadge(order.status)}
                    </div>
                    <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight mt-1">{order.supplier.storeName}</h3>
                    <p className="text-[11px] font-bold text-slate-400 mt-0.5 uppercase tracking-widest">{new Date(order.createdAt).toLocaleDateString('es-AR', { dateStyle: 'long' })}</p>
                  </div>
                </div>

                <div className="flex items-center gap-12 text-center md:text-right">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Items</p>
                    <p className="text-xl font-black text-slate-900">{order.items?.length || 0}</p>
                  </div>
                  <div className="pr-6">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Monto Total</p>
                    <p className="text-4xl font-black text-slate-900 tracking-tighter italic">${order.totalAmount.toLocaleString('es-AR')}</p>
                  </div>
                  <button className="p-5 bg-slate-50 text-slate-400 rounded-3xl hover:bg-[#00275B] hover:text-white transition-all">
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* SELECCION DE FABRICA */}
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-white rounded-[3rem] p-12 shadow-sm border border-slate-50 space-y-10">
              <h2 className="text-3xl font-black text-slate-900 italic uppercase">Configurar <span className="text-[#00275B]">Orden de Compra</span></h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {factories.map((f) => (
                  <button 
                    key={f.id}
                    onClick={() => setSelectedFactory(f)}
                    className={`p-6 rounded-[2rem] border-2 transition-all text-left flex items-center gap-4 ${selectedFactory?.id === f.id ? 'border-[#00275B] bg-[#7CB9E8]/10 shadow-xl' : 'border-slate-50 bg-slate-50/50 hover:border-slate-200'}`}
                  >
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${selectedFactory?.id === f.id ? 'bg-[#00275B] text-white' : 'bg-white text-[#00275B]'}`}>
                      <StoreIcon />
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-900 uppercase">{f.storeName}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">{f.city}</p>
                    </div>
                  </button>
                ))}
              </div>

              {selectedFactory && (
                <div className="space-y-6 pt-10 border-t border-slate-100 animate-in slide-in-from-bottom-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight italic">Items del Pedido</h3>
                    <button onClick={handleAddItem} className="bg-slate-900 text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-[#00275B] transition-all">
                      <Plus className="w-4 h-4" /> Agregar Item
                    </button>
                  </div>

                  <div className="space-y-3">
                    {items.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-4 items-center bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <div className="col-span-6">
                          <input 
                            placeholder="Nombre del Producto..."
                            className="w-full bg-white border-none rounded-xl px-4 py-3 text-sm font-bold shadow-sm"
                            value={item.name}
                            onChange={(e) => {
                              const newItems = [...items];
                              newItems[idx].name = e.target.value;
                              setItems(newItems);
                            }}
                          />
                        </div>
                        <div className="col-span-2">
                          <input 
                            type="number"
                            placeholder="Qty"
                            className="w-full bg-white border-none rounded-xl px-4 py-3 text-sm font-bold shadow-sm"
                            value={item.quantity}
                            onChange={(e) => {
                              const newItems = [...items];
                              newItems[idx].quantity = parseInt(e.target.value);
                              setItems(newItems);
                            }}
                          />
                        </div>
                        <div className="col-span-3">
                          <input 
                            type="number"
                            placeholder="Precio Unit."
                            className="w-full bg-white border-none rounded-xl px-4 py-3 text-sm font-bold shadow-sm"
                            value={item.unitPrice}
                            onChange={(e) => {
                              const newItems = [...items];
                              newItems[idx].unitPrice = parseFloat(e.target.value);
                              setItems(newItems);
                            }}
                          />
                        </div>
                        <div className="col-span-1 flex justify-end">
                           <button 
                            onClick={() => setItems(items.filter((_, i) => i !== idx))}
                            className="text-slate-300 hover:text-rose-500 transition-colors"
                           >
                            <XCircle className="w-5 h-5" />
                           </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RESUMEN DERECHA */}
          <div className="lg:col-span-4">
             <div className="bg-[#00275B] rounded-[3rem] p-12 text-white shadow-2xl sticky top-8 space-y-10 overflow-hidden">
                <div className="absolute top-0 left-0 w-64 h-64 bg-[#7CB9E8]/10 blur-[80px] rounded-full -translate-x-1/2 -translate-y-1/2"></div>
                
                <div className="relative z-10 space-y-8">
                  <div className="flex items-center gap-3">
                    <ShoppingBag className="w-8 h-8 text-[#7CB9E8]" />
                    <h3 className="text-3xl font-black uppercase italic tracking-tighter">RESUMEN <span className="text-[#7CB9E8]">FINANCIERO</span></h3>
                  </div>

                  <div className="space-y-6">
                    <div className="flex justify-between items-end border-b border-white/10 pb-6">
                      <div>
                        <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest mb-1">Items Totales</p>
                        <p className="text-3xl font-black uppercase">{items.length}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest mb-1">Proveedor</p>
                        <p className="text-xl font-black uppercase truncate max-w-[150px]">{selectedFactory?.storeName || '---'}</p>
                      </div>
                    </div>

                    <div className="pt-4">
                      <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest mb-2">Total a Invertir</p>
                      <p className="text-6xl font-black tracking-tighter italic">
                        ${items.reduce((acc, it) => acc + (it.quantity * it.unitPrice), 0).toLocaleString('es-AR')}
                      </p>
                    </div>

                    <button 
                      onClick={handleSubmit}
                      disabled={isSubmitting || !selectedFactory || items.length === 0}
                      className="w-full bg-white text-[#00275B] py-6 rounded-3xl font-black text-xs uppercase tracking-[0.3em] shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                      {isSubmitting ? 'ENVIANDO...' : <><Send className="w-5 h-5" /> ENVIAR PEDIDO A FABRICA</>}
                    </button>

                    <div className="bg-[#7CB9E8]/10 border border-[#7CB9E8]/20 p-6 rounded-3xl text-[10px] font-bold text-[#7CB9E8] leading-relaxed italic">
                      &quot;La fábrica recibirá esta notificación de inmediato y podrá aceptar o rechazar la orden según su disponibilidad de stock.&quot;
                    </div>
                  </div>
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}

const StoreIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2v0a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12v0a2 2 0 0 1-2-2V7"/></svg>
);

