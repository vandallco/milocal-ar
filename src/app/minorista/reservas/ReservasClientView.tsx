// src/app/minorista/reservas/ReservasClientView.tsx
'use client';

import * as React from 'react';
import { cancelReservationAction } from '@/app/actions/reservations/cancel';
import { getWhatsAppLink } from '@/lib/whatsapp-utils';
import { getCategoryEmoji } from '@/lib/category-utils';
import { RCButton, RCCard, RCBadge, RCHeader, RCEmptyState } from '@/components/ui/racing-club';
import ReservationTimeline from '@/components/shared/reservation-timeline';
import { Calendar, MessageCircle, AlertCircle, RefreshCw, XCircle, ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import Link from 'next/link';
import { useBackNavigation } from '@/hooks/use-back-navigation';
import { useUrlState } from '@/hooks/use-url-state';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

interface ReservasClientViewProps {
  initialOrders: any[];
}

type TabType = 'pendientes' | 'confirmadas' | 'historial';

export default function ReservasClientView({ initialOrders }: ReservasClientViewProps) {
  const { goBack } = useBackNavigation('/minorista/pedidos');
  const [orders, setOrders] = React.useState<any[]>(initialOrders);
  const [urlTab, setUrlTab] = useUrlState<string>('tab', 'pendientes');
  const activeTab = (urlTab === 'confirmadas' || urlTab === 'historial' || urlTab === 'pendientes') ? urlTab : 'pendientes';
  const setActiveTab = (tab: TabType) => {
    setUrlTab(tab);
  };
  const [expandedOrderId, setExpandedOrderId] = React.useState<string | null>(null);
  const [isCancelling, setIsCancelling] = React.useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [cancelReservationId, setCancelReservationId] = React.useState<string | null>(null);

  // Filtrar pedidos según pestaña
  const pendingOrders = orders.filter(
    (o) => o.status === 'pending_mayorista' || o.status === 'PENDING'
  );
  const confirmedOrders = orders.filter(
    (o) => o.status === 'confirmed' || o.status === 'ACCEPTED'
  );
  const historyOrders = orders.filter(
    (o) => !['pending_mayorista', 'PENDING', 'confirmed', 'ACCEPTED'].includes(o.status)
  );

  const getActiveOrders = () => {
    if (activeTab === 'pendientes') return pendingOrders;
    if (activeTab === 'confirmadas') return confirmedOrders;
    return historyOrders;
  };

  const activeOrders = getActiveOrders();

  // Cancelar reserva
  const handleCancel = async (orderId: string) => {
    setIsCancelling(orderId);
    try {
      const res = await cancelReservationAction(orderId);
      if (res.success) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'CANCELLED' } : o)));
        toast.success('Reserva cancelada con éxito.');
      } else {
        toast.error(res.error || 'No se pudo cancelar la reserva.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Error de conexión al cancelar la reserva.');
    } finally {
      setIsCancelling(null);
      setCancelReservationId(null);
    }
  };

  // Refrescar datos
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch('/api/reservations/list'); // Fallback o recargar página completa
      window.location.reload();
    } catch {
      setIsRefreshing(false);
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending_mayorista':
      case 'PENDING':
        return { text: 'Pendiente', variant: 'warning' as const };
      case 'confirmed':
      case 'ACCEPTED':
        return { text: 'Confirmado', variant: 'success' as const };
      case 'COMPLETADO':
      case 'COMPLETADO':
      case 'COMPLETADO':
        return { text: 'Entregado', variant: 'info' as const };
      case 'rejected':
        return { text: 'Rechazado', variant: 'danger' as const };
      case 'cancelled':
        return { text: 'Cancelado', variant: 'danger' as const };
      default:
        return { text: status, variant: 'primary' as const };
    }
  };

  return (
    <div className="max-w-md mx-auto bg-slate-50 min-h-screen pb-32 pt-4 px-4 font-sans text-slate-800 relative">
      {/* Header Fijo */}
      <RCHeader
        title="Mis Reservas B2B"
        leftAction={
          <button onClick={goBack} className="p-1 hover:bg-slate-100 rounded-lg block cursor-pointer">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
        }
        rightAction={
          <button 
            onClick={handleRefresh}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 active:scale-95 transition-all"
            disabled={isRefreshing}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-primary' : ''}`} />
          </button>
        }
      />

      {/* Tabs Selector */}
      <div className="flex bg-white rounded-xl border border-slate-100 p-1.5 mt-5 shadow-sm">
        {(['pendientes', 'confirmadas', 'historial'] as TabType[]).map((tab) => {
          const counts = {
            pendientes: pendingOrders.length,
            confirmadas: confirmedOrders.length,
            historial: historyOrders.length,
          };
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2.5 min-h-[44px] flex items-center justify-center text-center text-xs font-black uppercase tracking-wider rounded-lg transition-all ${
                isActive 
                  ? 'bg-primary text-white shadow-md shadow-primary/10' 
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {tab} ({counts[tab]})
            </button>
          );
        })}
      </div>

      {/* Lista de Pedidos */}
      <div className="mt-5 space-y-4">
        {activeOrders.length === 0 ? (
          <RCEmptyState
            icon={<Calendar className="w-8 h-8" />}
            title="Sin reservas"
            description={`No tenés reservas en la pestaña de ${activeTab} actualmente.`}
            action={
              <Link href="/minorista" className="inline-flex">
                <RCButton variant="outline" className="text-xs font-bold px-5">
                  Explorar Ofertas
                </RCButton>
              </Link>
            }
          />
        ) : (
          activeOrders.map((order) => {
            const isExpanded = expandedOrderId === order.id;
            const statusInfo = getStatusLabel(order.status);
            const item = order.items?.[0]; // En flash deal suele haber 1 item principal
            const categoryName = item?.product?.category?.name || 'Otros';
            const emoji = getCategoryEmoji(categoryName.toLowerCase());
            const qty = item?.quantity || 1;
            const price = item?.unitPrice || 0;

            const handleWhatsAppChat = () => {
              if (!order.wholesaler?.whatsappNumber) return;
              const msg = `Hola ${order.wholesaler.storeName}, te escribo por mi reserva #${order.id.slice(0, 8).toUpperCase()} de ${item?.product?.name}.`;
              window.open(getWhatsAppLink(order.wholesaler.whatsappNumber, msg), '_blank');
            };

            return (
              <RCCard key={order.id} className="p-4 flex flex-col gap-3">
                {/* Cabecera Tarjeta */}
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                      Reserva #{order.id.slice(0, 8).toUpperCase()}
                    </span>
                    <h4 className="text-xs font-black text-slate-800 mt-0.5">
                      {order.wholesaler?.storeName || 'Distribuidora'}
                    </h4>
                  </div>
                  <RCBadge variant={statusInfo.variant} className="text-[9px] py-0.5">
                    {statusInfo.text}
                  </RCBadge>
                </div>

                {/* Detalle Producto */}
                <div className="flex gap-3 items-center bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                  <div className="text-2xl bg-white w-10 h-10 rounded-lg flex items-center justify-center border border-slate-100 shadow-sm shrink-0">
                    {emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {item?.product?.name || 'Producto Flash'}
                    </p>
                    <p className="text-[10px] text-slate-400 font-bold">
                      {qty} unidades x ${Number(price).toLocaleString('es-AR')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-black text-slate-800">
                      ${Number(order.totalAmount).toLocaleString('es-AR')}
                    </p>
                  </div>
                </div>

                {/* Acciones e Indicadores */}
                <div className="flex items-center justify-between gap-2 mt-1">
                  <button
                    onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                    className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors min-h-[44px]"
                  >
                    {isExpanded ? (
                      <>Ocultar Seguimiento <ChevronUp className="w-3.5 h-3.5" /></>
                    ) : (
                      <>Ver Seguimiento <ChevronDown className="w-3.5 h-3.5" /></>
                    )}
                  </button>

                  <div className="flex items-center gap-2">
                    {/* Botón WhatsApp */}
                    {order.wholesaler?.whatsappNumber && (
                      <RCButton
                        variant="light"
                        onClick={handleWhatsAppChat}
                        className="text-[10px] font-black py-2.5 px-3 min-h-[44px] rounded-lg flex items-center gap-1 bg-[#D6EBF7] text-[#4A90B8] border border-[#7BB3D9]/20"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> Chat
                      </RCButton>
                    )}

                    {/* Botón Cancelar */}
                    {(order.status === 'pending_mayorista' || order.status === 'PENDING') && (
                      <RCButton
                        variant="danger"
                        onClick={() => setCancelReservationId(order.id)}
                        loading={isCancelling === order.id}
                        className="text-[10px] font-black py-2.5 px-3 min-h-[44px] rounded-lg"
                      >
                        Cancelar
                      </RCButton>
                    )}
                  </div>
                </div>

                {/* Timeline Expandible */}
                {isExpanded && (
                  <div className="mt-2 border-t border-slate-100 pt-3">
                    <ReservationTimeline
                      currentStatus={order.status}
                      createdAt={order.createdAt}
                      updatedAt={order.updatedAt}
                      rejectReason={
                        order.notes && order.notes.includes('[RECHAZO]:')
                          ? order.notes.split('[RECHAZO]:')[1]?.trim()
                          : undefined
                      }
                    />
                  </div>
                )}
              </RCCard>
            );
          })
        )}
      </div>
      <ConfirmDialog
        isOpen={!!cancelReservationId}
        title="Cancelar Reserva"
        description="¿Estás seguro de que querés cancelar esta reserva? Esta acción no se puede deshacer."
        confirmText="Sí, cancelar"
        cancelText="No, volver"
        variant="danger"
        onConfirm={() => {
          if (cancelReservationId) handleCancel(cancelReservationId);
        }}
        onCancel={() => setCancelReservationId(null)}
      />
    </div>
  );
}

