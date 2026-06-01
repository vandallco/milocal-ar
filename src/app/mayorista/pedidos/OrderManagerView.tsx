"use client";

import React, { useState, useEffect } from 'react';
const Shield = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>;
const Download = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const MessageCircle = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>;
import { updateWholesaleOrderStatus, bulkAcceptOrders } from '@/app/actions/orders';
import { ArrowLeft } from 'lucide-react';
import { useBackNavigation } from '@/hooks/use-back-navigation';
import ReviewStars from '@/components/minorista/ReviewStars';
import MayoristaReviewModal from '@/components/mayorista/MayoristaReviewModal';
import { getWhatsAppLink } from '@/lib/whatsapp-utils';
import OrderChatDialog from '@/components/chat/OrderChatDialog';
import { startConversation, proposePriceOffer } from '@/app/actions/chat';
import { useMessengerStore } from '@/lib/store/messenger-store';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useUrlState } from '@/hooks/use-url-state';
import { toast } from 'sonner';
import Pagination from '@/components/shared/Pagination';

interface Order {
  id: string;
  status: string;
  totalAmount: number;
  paymentType: string;
  createdAt: string;
  isFlash?: boolean;
  integrityHash?: string | null;
  hasMyReview?: boolean;
  orderChat?: {
    messages: { id: string }[];
  };
  retailer: {
    id: string; 
    storeName: string;
    address: string;
    city: string;
    whatsappNumber: string;
  };
  items: {
    id: string;
    quantity: number;
    product: {
      name: string;
      brand: string;
    }
  }[];
}

interface OrderManagerViewProps {
  orders: Order[];
}

export default function OrderManagerView({ orders }: OrderManagerViewProps) {
  const router = useRouter();
  const { goBack } = useBackNavigation('/mayorista');
  const { data: session } = useSession();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useUrlState<'PENDING' | 'ACCEPTED' | 'PROCESSING' | 'HISTORY'>('tab', 'PENDING');
  const [searchTerm, setSearchTerm] = useUrlState<string>('q', '');
  
  // Local state for search input text
  const [localSearch, setLocalSearch] = useState<string>(searchTerm);

  // Estados para Negociación Modal (9.2)
  const [negotiateOrder, setNegotiateOrder] = useState<Order | null>(null);
  const [negotiateAmount, setNegotiateAmount] = useState<string>('');

  // Paginación Client-Side (9.1)
  const [pageStr, setPageStr] = useUrlState<string>('page', '1');
  const currentPage = Number(pageStr) || 1;
  const ITEMS_PER_PAGE = 10;
  
  // Debounce search update in URL
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(localSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch]);

  // Resetear página al cambiar tab o búsqueda
  useEffect(() => {
    setPageStr('1');
  }, [activeTab, searchTerm]);

  const exportCsv = () => {
    const params = new URLSearchParams({ type: 'orders' });
    window.open(`/api/csv/export?${params.toString()}`, '_blank');
  };
  
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [reviewRetailerName, setReviewRetailerName] = useState('');
  
  // Agrupar pedidos por estado lógico
  const filtered = orders.filter(o => 
    searchTerm === '' || 
    o.retailer.storeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const pendingOrders = filtered.filter(o => o.status === 'PENDING');
  const acceptedOrders = filtered.filter(o => o.status === 'ACCEPTED' || o.status === 'CONFIRMED');
  const processingOrders = filtered.filter(o => o.status === 'PREPARING' || o.status === 'SHIPPED');
  const historyOrders = filtered.filter(o => o.status === 'COMPLETADO' || o.status === 'CANCELLED');

  const currentList = 
    activeTab === 'PENDING' ? pendingOrders :
    activeTab === 'ACCEPTED' ? acceptedOrders :
    activeTab === 'PROCESSING' ? processingOrders :
    historyOrders;

  // Paginación slice de pedidos
  const totalPages = Math.ceil(currentList.length / ITEMS_PER_PAGE);
  const displayedOrders = currentList.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const toggleOrder = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(oid => oid !== id) : [...prev, id]
    );
  };

  const handleBulkAccept = async () => {
    if (selectedIds.length === 0) return;
    setIsProcessing(true);
    try {
      await bulkAcceptOrders(selectedIds);
      toast.success("Pedidos aceptados correctamente.");
      setSelectedIds([]);
      router.refresh();
    } catch {
      toast.error("Ocurrió un error al aceptar los pedidos masivamente.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAction = async (id: string, status: string) => {
    setIsProcessing(true);
    try {
      await updateWholesaleOrderStatus(id, status as any);
      toast.success(`Pedido actualizado a ${status} con éxito.`);
      router.refresh();
    } catch (e) {
      toast.error("Error al cambiar el estado del pedido. Intentá de nuevo.");
    } finally {
      setIsProcessing(false);
    }
  };

  const { openConversation } = useMessengerStore();

  const handleOpenChat = async (order: Order) => {
    setIsProcessing(true);
    const res = await startConversation(order.retailer.id, 'ORDER_SUPPORT', order.id);
    if (res.success) openConversation(res.conversationId!);
    setIsProcessing(false);
  };

  const handleNegotiate = (order: Order) => {
    setNegotiateOrder(order);
    setNegotiateAmount(order.totalAmount.toString());
  };

  const handleSendNegotiation = async () => {
    if (!negotiateOrder) return;
    const amount = parseFloat(negotiateAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Monto no válido");
      return;
    }

    const order = negotiateOrder;
    setNegotiateOrder(null);
    setIsProcessing(true);

    try {
      const convRes = await startConversation(order.retailer.id, 'NEGOTIATION', order.id);
      if (convRes.success) {
        await proposePriceOffer(convRes.conversationId!, order.id, amount, "Oferta personalizada de distribuidor.");
        openConversation(convRes.conversationId!);
        toast.success("Propuesta de negociación enviada correctamente.");
      } else {
        toast.error(convRes.error || "No se pudo iniciar la negociación.");
      }
    } catch {
      toast.error("Error de conexión al negociar el precio.");
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const configs: Record<string, string> = {
      'PENDING': 'bg-amber-50 text-amber-600 border-amber-100',
      'ACCEPTED': 'bg-[#F0F7FF] text-[#7CB9E8] border-[#7CB9E8]/20',
      'CONFIRMED': 'bg-[#00275B]/10 text-[#00275B] border-[#00275B]/20',
      'PREPARING': 'bg-violet-50 text-violet-600 border-violet-100',
      'SHIPPED': 'bg-purple-50 text-purple-600 border-purple-100',
      'COMPLETADO': 'bg-emerald-50 text-emerald-600 border-emerald-100',
      'CANCELLED': 'bg-rose-50 text-rose-600 border-rose-100'
    };
    return (
      <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${configs[status] || 'bg-slate-50 text-slate-500'}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-10 space-y-6 md:space-y-8 antialiased">
        
        {/* Botón Volver */}
        <button 
          onClick={goBack} 
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver
        </button>

        {/* HEADER */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
           <div>
              <h1 className="text-2xl md:text-3xl lg:text-4xl font-black text-slate-900 tracking-tighter italic uppercase">Gestión de <span className="text-[#7CB9E8]">Pedidos</span></h1>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-1 flex items-center gap-2">
                 Control Operativo MiLocal.Ar
              </p>
           </div>
           
             <div className="flex gap-3 w-full sm:w-auto">
                 <button 
                  onClick={exportCsv}
                  className="bg-white border border-slate-200 hover:border-[#7CB9E8] text-slate-400 hover:text-[#7CB9E8] px-6 py-3.5 min-h-[44px] rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-2 flex-1 sm:flex-initial"
                 >
                    <Download className="w-4 h-4" /> CSV
                 </button>
                 {selectedIds.length > 0 && activeTab === 'PENDING' && (
                   <button 
                     onClick={handleBulkAccept}
                     disabled={isProcessing}
                     className="bg-[#7CB9E8] hover:bg-slate-900 text-[#00275B] font-black px-8 py-3.5 min-h-[44px] rounded-2xl shadow-xl transition-all active:scale-95 text-[10px] uppercase tracking-widest disabled:opacity-50 flex-1 sm:flex-initial"
                   >
                      ACEPTAR ({selectedIds.length})
                   </button>
                 )}
              </div>
        </header>



        {/* TABS Y BUSCADOR */}
        <div className="flex flex-col lg:flex-row justify-between items-center gap-4 bg-white p-4 rounded-[2rem] md:rounded-[2.5rem] border border-slate-100 shadow-sm w-full">
           <div className="flex gap-2 overflow-x-auto scrollbar-hide w-full lg:w-auto pb-2 lg:pb-0 whitespace-nowrap">
              {[
                { id: 'PENDING', label: 'Pendientes', count: pendingOrders.length },
                { id: 'ACCEPTED', label: 'En Espera', count: acceptedOrders.length },
                { id: 'PROCESSING', label: 'Operativo', count: processingOrders.length },
                { id: 'HISTORY', label: 'Historial', count: historyOrders.length }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-5 py-3 min-h-[44px] rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex-shrink-0 flex items-center justify-center ${activeTab === tab.id ? 'bg-[#7CB9E8] text-[#00275B] shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
           </div>
            <input 
               type="text"
               placeholder="Buscar por cliente o ID..."
               value={localSearch}
               onChange={(e) => setLocalSearch(e.target.value)}
               className="bg-slate-50 border-none rounded-2xl px-6 py-3.5 min-h-[44px] text-xs font-bold w-full lg:w-64 focus:ring-2 focus:ring-[#7CB9E8] outline-none"
            />
        </div>        {/* LISTADO DE PEDIDOS */}
        <div className="grid grid-cols-1 gap-4">
            {displayedOrders.length === 0 ? (
               <div className="bg-white border-2 border-dashed border-slate-100 rounded-[2rem] md:rounded-[3rem] p-10 md:p-20 text-center text-slate-300 font-black uppercase text-xs tracking-widest">
                  No hay pedidos para mostrar en esta sección
               </div>
            ) : (
               displayedOrders.map((order) => (
                <div 
                  key={order.id} 
                  className={`bg-white border rounded-[2rem] md:rounded-[3rem] p-5 md:p-8 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 md:gap-6 transition-all ${selectedIds.includes(order.id) ? 'border-[#7CB9E8] bg-[#F0F7FF]' : 'border-slate-100'} w-full`}
                >
                   {activeTab === 'PENDING' && (
                     <div 
                        onClick={() => toggleOrder(order.id)}
                        className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border-2 flex items-center justify-center cursor-pointer transition-all ${selectedIds.includes(order.id) ? 'bg-[#7CB9E8] border-[#7CB9E8] text-white' : 'border-slate-100'}`}
                     >
                        {selectedIds.includes(order.id) && 'ño"'}
                     </div>
                   )}

                   <div className="flex-1 min-w-0 w-full">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                         <h2 className="text-lg md:text-xl font-black text-slate-900 uppercase tracking-tight truncate max-w-full">{order.retailer.storeName}</h2>
                         {getStatusBadge(order.status)}
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">#{order.id.slice(-8)} �?� {new Date(order.createdAt).toLocaleDateString()}</p>
                      {/* Vista móvil del total de ítems */}
                      <div className="xl:hidden mt-2 pt-2 border-t border-slate-50 flex justify-between items-center text-xs text-slate-600 font-bold">
                         <span>{order.items.length} prod.</span>
                         <span>${order.totalAmount.toLocaleString()}</span>
                      </div>
                   </div>

                   <div className="hidden xl:block px-6 border-l border-slate-100">
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Items</p>
                      <p className="text-sm font-bold text-slate-700">{order.items.length} productos �?� ${order.totalAmount.toLocaleString()}</p>
                   </div>

                   <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-50 lg:border-none">
                      {/* BOTONES DE TRANSICI�"N SEG�sN ESTADO */}
                      {order.status === 'PENDING' && (
                        <>
                          <button onClick={() => handleAction(order.id, 'ACCEPTED')} className="bg-emerald-600 text-white px-5 py-3.5 min-h-[44px] rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 flex-1 lg:flex-none justify-center items-center flex">ACEPTAR</button>
                          <button onClick={() => handleAction(order.id, 'CANCELLED')} className="bg-rose-50 text-rose-600 px-5 py-3.5 min-h-[44px] rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 flex-1 lg:flex-none justify-center items-center flex">RECHAZAR</button>
                        </>
                      )}
                      {order.status === 'ACCEPTED' && (
                        <button onClick={() => handleAction(order.id, 'CONFIRMED')} className="bg-[#7CB9E8] text-[#00275B] px-5 py-3.5 min-h-[44px] rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 w-full lg:w-auto justify-center items-center flex">CONFIRMAR PAGO</button>
                      )}
                      {order.status === 'CONFIRMED' && (
                        <button onClick={() => handleAction(order.id, 'PREPARING')} className="bg-violet-600 text-white px-5 py-3.5 min-h-[44px] rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 w-full lg:w-auto justify-center items-center flex">PREPARAR BULTOS</button>
                      )}
                      {order.status === 'PREPARING' && (
                        <button onClick={() => handleAction(order.id, 'SHIPPED')} className="bg-purple-600 text-white px-5 py-3.5 min-h-[44px] rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 w-full lg:w-auto justify-center items-center flex">DESPACHAR</button>
                      )}
                      {order.status === 'SHIPPED' && (
                        <button onClick={() => handleAction(order.id, 'COMPLETADO')} className="bg-emerald-600 text-white px-5 py-3.5 min-h-[44px] rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 w-full lg:w-auto justify-center items-center flex">MARCAR ENTREGADO</button>
                      )}

                      <div className="flex gap-2 w-full lg:w-auto justify-end">
                        <div className="relative">
                          <OrderChatDialog 
                             orderId={order.id}
                             senderId={session?.user?.id || ''}
                             wholesalerName={order.retailer.storeName}
                             userRole={session?.user?.role}
                          />
                          {((order.orderChat?.messages?.length) || 0) > 0 && (
                            <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white text-[8px] font-black flex items-center justify-center rounded-full border-2 border-white animate-bounce shadow-sm">
                              !
                            </span>
                          )}
                        </div>
                        
                        {order.status === 'PENDING' && (
                          <button 
                             onClick={() => handleNegotiate(order)}
                             title="Proponer Descuento/Negociación"
                             className="bg-[#F0F7FF] text-[#7CB9E8] p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-[#7CB9E8] hover:text-white transition-all active:scale-95"
                          >
                             �Y'�
                          </button>
                        )}
                        
                        <a 
                          href={getWhatsAppLink(order.retailer.whatsappNumber, `Hola ${order.retailer.storeName}, gestionamos tu pedido MiLocal.Ar #${order.id.slice(-8)}`)}
                          target="_blank"
                          className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-100 transition-colors"
                        >
                           <MessageCircle className="w-5 h-5" />
                        </a>
                      </div>
                   </div>
                </div>
              ))
           )}
        </div>

        {/* COMPONENTE DE PAGINACI�"N */}
        <Pagination 
          currentPage={currentPage} 
          totalPages={totalPages} 
          onPageChange={(p) => setPageStr(String(p))} 
        />

        <MayoristaReviewModal
          orderId={reviewOrderId || ''}
          retailerName={reviewRetailerName}
          isOpen={!!reviewOrderId}
          onClose={() => setReviewOrderId(null)}
          onSubmitted={() => router.refresh()}
        />

        {/* MODAL INLINE PARA PROPUESTA DE NEGOCIACI�"N DE PRECIO (9.2) */}
        {negotiateOrder && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
                <h3 className="font-black text-sm uppercase tracking-wider">Proponer Descuento</h3>
                <button 
                  onClick={() => setNegotiateOrder(null)}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  �-
                </button>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                  Proponer nuevo total para el pedido <strong className="text-slate-800">#{negotiateOrder.id.slice(-8)}</strong> de <strong className="text-slate-800">{negotiateOrder.retailer.storeName}</strong>.
                </p>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex justify-between items-center text-xs font-bold text-slate-600">
                  <span>Total Actual:</span>
                  <span className="text-sm font-black text-slate-800">${negotiateOrder.totalAmount.toLocaleString('es-AR')}</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Monto Propuesto ($)</label>
                  <input
                    type="number"
                    placeholder="Ej. 15000"
                    value={negotiateAmount}
                    onChange={(e) => setNegotiateAmount(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-extrabold text-slate-800 focus:ring-2 focus:ring-[#7CB9E8] outline-none"
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setNegotiateOrder(null)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-3 rounded-xl transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleSendNegotiation}
                    className="flex-1 bg-[#00275B] hover:bg-slate-900 text-white font-bold text-xs py-3 rounded-xl transition-all"
                  >
                    Enviar propuesta
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
  );
}

