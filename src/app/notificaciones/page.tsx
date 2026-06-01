"use client";

import React from 'react';
import { useNotifications } from '@/hooks/use-notifications';
import { formatTimeAgo } from '@/lib/time-ago';
import { RCBadge, RCButton, RCEmptyState } from '@/components/ui/racing-club';
import { Bell, Trash2, ExternalLink, CheckSquare, Calendar, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function NotificacionesPage() {
  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    refetch
  } = useNotifications(30000); // Polling de 30s

  const getIcon = (type: string) => {
    switch (type) {
      case 'ORDER_CREATED': return '📦';
      case 'ORDER_ACCEPTED': return '✅';
      case 'ORDER_COMPLETADO': return '🎉';
      case 'ORDER_CANCELLED': return '❌';
      case 'CREDITS_LOW': return '💳';
      case 'CREDITS_APPROVED': return '💰';
      case 'OFFER_LOW_STOCK': return '⚠️';
      default: return '🔔';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-8 animate-in fade-in duration-700 pb-24 md:pb-12">
      {/* HEADER */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight uppercase italic flex items-center gap-2">
            <Bell className="w-8 h-8 text-primary" /> Centro de <span className="text-accent">Alertas</span>
          </h1>
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
            Notificaciones y Actividad en tiempo real
          </p>
        </div>
        
        {unreadCount > 0 && (
          <RCButton 
            variant="outline"
            onClick={markAllAsRead}
            className="text-xs font-bold w-full sm:w-auto"
          >
            <CheckSquare className="w-4 h-4 mr-2" /> Marcar todo leído
          </RCButton>
        )}
      </header>

      {/* LISTA */}
      <div className="space-y-3">
        {loading ? (
          <div className="bg-white border border-slate-100 rounded-2xl p-16 text-center shadow-sm">
            <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
            <p className="font-bold text-slate-400 uppercase tracking-wider text-xs">Sincronizando alertas...</p>
          </div>
        ) : notifications.length === 0 ? (
          <RCEmptyState
            icon={<Bell className="w-8 h-8" />}
            title="Bandeja de entrada vacía"
            description="No tenés alertas pendientes ni mensajes sin leer por el momento. ¡Buen trabajo!"
            action={
              <Link href="/" className="inline-flex">
                <RCButton variant="primary" className="text-xs font-bold px-6">
                  Volver al Inicio
                </RCButton>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-3">
            {notifications.map((n) => (
              <div 
                key={n.id}
                className={`bg-white border rounded-2xl p-4 flex items-center gap-4 transition-all duration-300 ${
                  !n.isRead 
                    ? 'border-accent bg-light-racing/5 shadow-sm' 
                    : 'border-slate-100 hover:border-slate-200'
                }`}
              >
                {/* ICONO */}
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 ${
                  !n.isRead ? 'bg-[#D6EBF7]' : 'bg-slate-50 opacity-60'
                }`}>
                  {getIcon(n.type)}
                </div>

                {/* CONTENIDO */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <h3 className={`text-xs font-bold tracking-tight ${!n.isRead ? 'text-slate-800' : 'text-slate-500'}`}>
                      {n.title}
                    </h3>
                    {!n.isRead && (
                      <RCBadge variant="secondary" className="px-1.5 py-0 text-[8px]">Nuevo</RCBadge>
                    )}
                  </div>
                  <p className={`text-xs leading-relaxed ${!n.isRead ? 'text-slate-600 font-bold' : 'text-slate-400'}`}>
                    {n.message}
                  </p>
                  <span className="text-[9px] font-medium text-slate-400 flex items-center gap-1 mt-1">
                    <Calendar className="w-3 h-3 text-slate-300" /> {formatTimeAgo(n.createdAt)}
                  </span>
                </div>

                {/* ACCIONES */}
                <div className="flex items-center gap-1.5">
                  {n.actionUrl && (
                    <Link 
                      href={n.actionUrl}
                      onClick={() => markAsRead(n.id)}
                      className="bg-primary/10 text-primary p-2.5 rounded-xl hover:bg-primary hover:text-white transition-all active:scale-95 shadow-sm"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  )}
                  <button 
                    onClick={() => markAsRead(n.id)}
                    disabled={n.isRead}
                    className={`p-2.5 rounded-xl border transition-all active:scale-95 cursor-pointer ${
                      n.isRead 
                        ? 'border-slate-100 text-slate-200 cursor-not-allowed' 
                        : 'border-slate-200 text-slate-400 hover:border-accent hover:text-accent'
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AVISO */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 blur-2xl rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
        <p className="text-[10px] font-bold text-slate-400 leading-relaxed italic max-w-2xl relative z-10">
          �Y'� Las notificaciones se mantienen en el sistema durante 30 días para fines de control y auditoría. Podes configurar canales alternativos de alerta en los ajustes avanzados de tu cuenta.
        </p>
      </div>
    </div>
  );
}

