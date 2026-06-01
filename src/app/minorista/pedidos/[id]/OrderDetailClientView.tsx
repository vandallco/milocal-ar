"use client";

import React from 'react';
import Link from "next/link";
import { ChevronLeft, ShoppingCart, Package, Truck, Calendar } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { toast } from 'sonner';

import { useBackNavigation } from '@/hooks/use-back-navigation';

interface OrderDetailClientViewProps {
  order: any;
}

export default function OrderDetailClientView({ order }: OrderDetailClientViewProps) {
  const { goBack } = useBackNavigation('/minorista/pedidos');
  const [isMounted, setIsMounted] = React.useState(false);
  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  const statusMap: Record<string, string> = {
    PENDING: "ESPERANDO CONFIRMACI�N",
    ACCEPTED: "ACEPTADO",
    CONFIRMED: "CONFIRMADO",
    PREPARING: "EN PREPARACI�N",
    SHIPPED: "EN CAMINO",
    COMPLETADO: "ENTREGADO",
    CANCELLED: "CANCELADO"
  };

  const handleRepeatOrder = () => {
    order.items.forEach((item: any) => {
      useCartStore.getState().addItem({
        id: item.product.id,
        wholesalerId: order.wholesalerId,
        wholesalerName: order.wholesaler.storeName,
        name: item.product.name,
        price: Number(item.unitPrice),
        quantity: item.quantity
      });
    });
    toast.success("�Pedido añadido al carrito!", {
       description: "Se han cargado los productos del pedido anterior.",
       duration: 3000
    });
    window.location.href = '/minorista/pedidos';
  };

  if (!isMounted) {
    return (
      <div className="max-w-2xl mx-auto p-4 md:p-8 space-y-8 animate-in fade-in">
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
          <div className="bg-slate-200 h-48 animate-pulse" />
          <div className="p-8 md:p-12 space-y-6">
            <div className="h-4 w-64 bg-slate-200 rounded-lg animate-pulse" />
            <div className="h-4 w-48 bg-slate-100 rounded-lg animate-pulse" />
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-12 bg-slate-50 rounded-xl animate-pulse" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <button 
        onClick={goBack} 
        className="inline-flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-[#7CB9E8] transition-colors"
      >
        <ChevronLeft size={14} /> Volver a Mi Actividad
      </button>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="bg-[#00275B] p-8 md:p-12 text-white">
          <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-6">
            <div>
              <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-[0.2em] mb-2">Comprobante # {order.id.slice(0,8)}</p>
              <h1 className="text-3xl md:text-4xl font-black italic uppercase tracking-tighter leading-none">{order.wholesaler.storeName}</h1>
            </div>
            <div className={`self-start md:self-auto px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border shrink-0 ${
              order.status === 'COMPLETADO' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/20' :
              order.status === 'CANCELLED' ? 'bg-rose-500/20 text-rose-400 border-rose-500/20' : 'bg-[#7CB9E8]/20 text-[#7CB9E8] border-[#7CB9E8]/20'
            }`}>
              {statusMap[order.status] || order.status}
            </div>
          </div>
        </div>

        <div className="p-8 md:p-12 space-y-10">
          {/* Timeline Visual of State */}
          <div className="border-b border-slate-100 pb-6">
            <div className="flex items-center justify-between py-6 px-2">
              {(() => {
                const ORDER_STEPS = [
                  { key: 'PENDING', label: 'Pedido Recibido', icon: '??' },
                  { key: 'ACCEPTED', label: 'Aceptado', icon: '?' },
                  { key: 'CONFIRMED', label: 'Confirmado', icon: '??' },
                  { key: 'PREPARING', label: 'En Preparacín', icon: '??' },
                  { key: 'SHIPPED', label: 'En Camino', icon: '??' },
                  { key: 'COMPLETADO', label: 'Entregado', icon: '??' },
                ];

                const currentStepIndex = ORDER_STEPS.findIndex(s => s.key === order.status);
                const isCancelled = order.status === 'CANCELLED';

                return ORDER_STEPS.map((step, idx) => {
                  const isCompleted = idx <= currentStepIndex;
                  const isCurrent = idx === currentStepIndex;

                  return (
                    <div key={step.key} className="flex-1 flex flex-col items-center gap-2 relative">
                      {/* Line connector between steps */}
                      {idx < ORDER_STEPS.length - 1 && (
                        <div className={`absolute top-5 left-[50%] right-[-50%] h-0.5 z-0 ${
                          isCancelled ? 'bg-rose-100' :
                          idx < currentStepIndex ? 'bg-[#00275B]' : 'bg-slate-200'
                        }`} />
                      )}
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg border-2 z-10 bg-white transition-all ${
                        isCancelled ? 'border-rose-300 bg-rose-50 text-rose-500' :
                        isCompleted ? 'border-[#00275B] bg-[#00275B] text-white' :
                        'border-slate-200 bg-slate-50 text-slate-400'
                      } ${isCurrent && !isCancelled ? 'ring-4 ring-[#7CB9E8]/30 scale-110' : ''}`}>
                        {step.icon}
                      </div>
                      <p className={`text-[8px] font-black uppercase tracking-widest text-center ${
                        isCancelled ? 'text-rose-400 font-black' :
                        isCompleted ? 'text-[#00275B]' : 'text-slate-400'
                      }`}>
                        {step.label}
                      </p>
                    </div>
                  );
                });
              })()}
            </div>
            {order.status === 'CANCELLED' && (
              <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 text-center mt-2">
                <span className="text-xs font-black text-rose-600 uppercase tracking-widest">?? Pedido Cancelado</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-8 pb-8 border-b border-slate-50">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                <Calendar size={12} className="text-[#7CB9E8]" /> Fecha del Pedido
              </p>
              <p className="font-black text-slate-900 text-sm uppercase italic">{new Date(order.createdAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                <Truck size={12} className="text-[#7CB9E8]" /> Modalidad
              </p>
              <p className="font-black text-slate-900 text-sm uppercase italic">{order.deliveryType === 'DOMICILIO' ? 'Envño a Domicilio' : 'Retiro por Local'}</p>
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Package size={12} className="text-[#7CB9E8]" /> Desglose de Productos
            </h3>
            <div className="space-y-4">
              {order.items.map((item: any) => (
                <div key={item.id} className="flex justify-between items-start group">
                  <div className="flex-1">
                    <p className="text-base font-black text-slate-900 leading-tight group-hover:text-[#7CB9E8] transition-colors">{item.product.name}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">{item.quantity} unidades � ${Number(item.unitPrice).toLocaleString()}</p>
                  </div>
                  <p className="text-base font-black text-slate-900 ml-4">${(item.quantity * Number(item.unitPrice)).toLocaleString()}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-8 border-t-2 border-slate-900/5 space-y-4">
            <div className="flex justify-between items-center">
               <p className="text-sm font-black text-slate-400 uppercase italic tracking-tighter">Subtotal Productos</p>
               <p className="text-sm font-black text-slate-900">${Number(order.totalAmount).toLocaleString()}</p>
            </div>
            <div className="flex justify-between items-center bg-slate-900 text-white p-6 rounded-3xl shadow-xl shadow-slate-900/10">
              <span className="text-lg font-black uppercase italic tracking-tighter">Total Abonado</span>
              <span className="text-3xl font-black tracking-tighter">${Number(order.totalAmount).toLocaleString()}</span>
            </div>
          </div>

          <div className="pt-4">
            <button 
              onClick={handleRepeatOrder}
              className="w-full bg-[#7CB9E8] text-white py-5 rounded-[1.8rem] font-black text-[11px] uppercase tracking-[0.2em] hover:bg-[#00275B] transition-all active:scale-[0.98] shadow-lg shadow-[#7CB9E8]/20 flex items-center justify-center gap-3"
            >
              <ShoppingCart size={18} /> Repetir esta compra ahora
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
