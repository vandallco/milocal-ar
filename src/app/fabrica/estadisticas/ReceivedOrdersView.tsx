"use client";

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Package, 
  Truck, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Eye,
  Factory,
  ArrowRight,
  User
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { updatePurchaseOrderStatus } from '@/app/actions/fabrica-action';
import { useMessengerStore } from '@/lib/store/messenger-store';
import { startConversation } from '@/app/actions/chat';
import { MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

interface ReceivedOrdersViewProps {
  orders: any[];
}

const statusColors: any = {
  DRAFT: 'bg-slate-100 text-slate-500 border-slate-200',
  SENT: 'bg-[#F0F7FF] text-[#7CB9E8] border-[#7CB9E8]/20',
  CONFIRMED: 'bg-[#F0F7FF] text-[#7CB9E8] border-[#7CB9E8]/20',
  PROCESSING: 'bg-[#FF5C39]/10 text-[#FF5C39] border-[#FF5C39]/20',
  SHIPPED: 'bg-[#00275B]/10 text-[#00275B] border-[#00275B]/20',
  RECEIVED: 'bg-[#F0F7FF] text-[#7CB9E8] border-[#7CB9E8]/20',
  COMPLETADO: 'bg-[#F0F7FF] text-[#7CB9E8] border-[#7CB9E8]/20',
  CANCELLED: 'bg-rose-100 text-rose-600 border-rose-200'
};

const statusLabels: any = {
  DRAFT: 'Borrador',
  SENT: 'Recibido',
  CONFIRMED: 'Confirmado',
  PROCESSING: 'En Preparación',
  SHIPPED: 'Despachado',
  RECEIVED: 'Recibido por Cliente',
  COMPLETADO: 'Entregado',
  CANCELLED: 'Cancelado'
};

export default function ReceivedOrdersView({ orders }: ReceivedOrdersViewProps) {
  
  const [isLoading, setIsLoading] = React.useState(false);
  const { openConversation } = useMessengerStore();
  const [pendingStatusUpdate, setPendingStatusUpdate] = React.useState<{ orderId: string, newStatus: string } | null>(null);

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    setPendingStatusUpdate({ orderId, newStatus });
  };

  const confirmUpdateStatus = async () => {
    if (!pendingStatusUpdate) return;
    const { orderId, newStatus } = pendingStatusUpdate;
    setPendingStatusUpdate(null);
    const res = await updatePurchaseOrderStatus(orderId, newStatus);
    if (!res.success) {
      toast.error(res.error || 'Ocurrió un error al actualizar el estado.');
    } else {
      toast.success(`Estado actualizado a: ${statusLabels[newStatus]}`);
    }
  };

  const handleOpenChat = async (order: any) => {
    setIsLoading(true);
    const res = await startConversation(order.buyerId, 'ORDER_SUPPORT', order.id);
    if (res.success) openConversation(res.conversationId!);
    setIsLoading(false);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-black text-slate-900 tracking-tighter italic">Pedidos <span className="text-[#7CB9E8]">Recibidos</span></h2>
        <p className="text-slate-500 font-bold text-sm">�"rdenes de compra enviadas por tus distribuidores mayoristas.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <AnimatePresence mode="popLayout">
          {orders.map((order, idx) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card className="border-none shadow-xl shadow-slate-200/50 rounded-3xl overflow-hidden group hover:scale-[1.01] transition-transform duration-300 bg-white">
                <CardContent className="p-0">
                  <div className="flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
                    {/* Info Cliente & Estado */}
                    <div className="p-8 lg:w-80 shrink-0 space-y-4">
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-black text-slate-400 tracking-widest bg-slate-50 px-3 py-1 rounded-full uppercase">
                          {order.poNumber}
                        </span>
                        <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${statusColors[order.status]}`}>
                          {statusLabels[order.status]}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#7CB9E8]/10 flex items-center justify-center text-[#7CB9E8]">
                          <User size={20} />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Comprador</p>
                          <p className="text-sm font-black text-slate-900 truncate max-w-[150px]">{order.buyer?.name || 'Distribuidor'}</p>
                        </div>
                      </div>

                      <div className="pt-4 flex gap-2">
                        {order.status === 'SENT' && (
                          <button 
                            onClick={() => handleUpdateStatus(order.id, 'CONFIRMED')}
                            className="flex-1 bg-[#7CB9E8] text-white py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-[#7CB9E8]/80 transition-colors shadow-lg shadow-[#7CB9E8]/20"
                          >
                            Confirmar
                          </button>
                        )}
                        {order.status === 'CONFIRMED' && (
                          <button 
                            onClick={() => handleUpdateStatus(order.id, 'PROCESSING')}
                            className="flex-1 bg-[#FF5C39] text-white py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-[#FF5C39]/80 transition-colors flex items-center justify-center gap-2"
                          >
                             Preparar
                          </button>
                        )}
                        {order.status === 'PROCESSING' && (
                          <button 
                            onClick={() => handleUpdateStatus(order.id, 'SHIPPED')}
                            className="flex-1 bg-[#00275B] text-white py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-[#00275B]/80 transition-colors flex items-center justify-center gap-2"
                          >
                            <Truck size={14} /> Despachar
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Resumen de Items */}
                    <div className="flex-1 p-8 bg-slate-50/30">
                      <div className="flex justify-between items-end mb-6">
                        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Resumen del Pedido</h4>
                        <p className="text-2xl font-black text-slate-900 tracking-tight">${Number(order.totalAmount).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</p>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {Array.isArray(order.items) && order.items.slice(0, 4).map((item: any, i: number) => (
                          <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-2xl border border-slate-100">
                             <div className="w-8 h-8 rounded-lg bg-[#7CB9E8]/10 flex items-center justify-center text-[#7CB9E8] font-black text-[10px]">
                                {item.quantity}
                             </div>
                             <p className="text-xs font-bold text-slate-700 truncate">{item.productName}</p>
                          </div>
                        ))}
                        {order.items.length > 4 && (
                          <div className="flex items-center justify-center p-3 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">
                            + {order.items.length - 4} más productos
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Acciones de Detalle */}
                    <div className="p-8 lg:w-20 flex lg:flex-col items-center justify-center gap-3">
                       <button 
                         onClick={() => handleOpenChat(order)}
                         title="Chat con Distribuidor"
                         className="p-4 rounded-2xl bg-slate-900 text-white shadow-xl shadow-slate-900/20 hover:bg-[#7CB9E8] transition-all active:scale-90"
                       >
                          <MessageSquare size={20} strokeWidth={2.5} />
                       </button>
                       <button className="p-4 rounded-2xl bg-white shadow-sm border border-slate-100 text-slate-400 hover:text-[#7CB9E8] transition-all active:scale-90">
                          <Eye size={20} strokeWidth={2.5} />
                       </button>
                       {['SENT', 'CONFIRMED'].includes(order.status) && (
                         <button 
                           onClick={() => handleUpdateStatus(order.id, 'CANCELLED')}
                           className="p-4 rounded-2xl bg-white shadow-sm border border-slate-100 text-slate-400 hover:text-rose-500 transition-all active:scale-90"
                         >
                            <XCircle size={20} strokeWidth={2.5} />
                         </button>
                       )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {orders.length === 0 && (
          <div className="p-20 text-center space-y-4">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
              <Package size={40} />
            </div>
            <p className="text-slate-400 font-bold">Aún no has recibido pedidos de mayoristas.</p>
          </div>
        )}
      </div>
      {pendingStatusUpdate && (
        <ConfirmDialog
          isOpen={!!pendingStatusUpdate}
          title="Actualizar Estado del Pedido"
          description={`¿Estás seguro de que querés cambiar el estado de este pedido a "${statusLabels[pendingStatusUpdate.newStatus]}"?`}
          confirmText="Confirmar"
          cancelText="Cancelar"
          variant={pendingStatusUpdate.newStatus === 'CANCELLED' ? 'danger' : 'primary'}
          onConfirm={confirmUpdateStatus}
          onCancel={() => setPendingStatusUpdate(null)}
        />
      )}
    </div>
  );
}

