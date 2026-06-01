// src/app/admin/monitoreo/MonitoreoClient.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { getMonitoreoStats } from '@/app/actions/admin/monitoreo';
import { clearSystemErrors, triggerTestError } from '@/app/actions/system-error-actions';
import { 
  Activity, 
  MessageSquare, 
  AlertOctagon, 
  Database, 
  RefreshCw, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ShieldAlert,
  Send,
  Trash2,
  Users,
  Tag,
  Package,
  MapPin
} from 'lucide-react';
import { RCButton, RCCard } from '@/components/ui/racing-club';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

export default function MonitoreoClient() {
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<any>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const fetchStats = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);

    try {
      const stats = await getMonitoreoStats();
      setData(stats);
    } catch (err: any) {
      console.error('Error al cargar métricas de monitoreo:', err);
      toast.error('No se pudieron cargar las estadísticas del sistema.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    fetchStats();
    // Auto-refresh cada 30 segundos
    const interval = setInterval(() => {
      fetchStats(true);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!mounted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <RefreshCw className="w-8 h-8 text-primary animate-spin" />
        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Iniciando Diagnósticos del Sistema...</p>
      </div>
    );
  }

  const handleClearErrors = () => {
    setShowClearConfirm(true);
  };

  const confirmClearErrors = async () => {
    setShowClearConfirm(false);
    try {
      await clearSystemErrors();
      toast.success('Logs de error eliminados correctamente.');
      fetchStats(true);
    } catch (err: any) {
      toast.error('Error al limpiar registros.');
    }
  };

  const handleTestError = async () => {
    try {
      await triggerTestError();
      toast.success('Error de prueba simulado. Se registrará en unos segundos.');
      setTimeout(() => fetchStats(true), 2000);
    } catch (err: any) {
      toast.error('Error al simular error.');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <RefreshCw className="w-8 h-8 text-primary animate-spin" />
        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Cargando Diagnósticos del Sistema...</p>
      </div>
    );
  }

  const { queue, errors, marketplace, routing, timestamp } = data || {};

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* HEADER PANEL */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight uppercase italic flex items-center gap-2">
            <Activity className="w-7 h-7 text-[#00275B]" /> Monitoreo & <span className="text-[#FF5C39]">Diagnósticos</span>
          </h1>
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">
            War Room del Administrador �?� Estado actual de la plataforma
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <RCButton
            onClick={() => fetchStats(true)}
            disabled={refreshing}
            variant="outline"
            className="text-xs font-bold py-2 min-h-[44px] w-full sm:w-auto flex items-center justify-center"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Actualizando...' : 'Recargar'}
          </RCButton>
          <div className="hidden md:flex bg-slate-100 text-slate-600 px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-wider items-center gap-1.5 border border-slate-200/50">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            Actualizado: {new Date(timestamp).toLocaleTimeString()}
          </div>
        </div>
      </header>

      {/* SECCI�"N 1: GENERAL SYSTEM & MARKETPLACE KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <RCCard className="p-5 border-l-4 border-l-[#7CB9E8]">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Usuarios Totales</span>
              <span className="text-3xl font-black text-slate-800 mt-1 block">{marketplace?.users || 0}</span>
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block mt-2">Registrados en la base de datos</span>
            </div>
            <div className="p-3 bg-blue-50 text-[#7CB9E8] rounded-xl">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </RCCard>

        <RCCard className="p-5 border-l-4 border-l-emerald-500">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Ofertas Activas</span>
              <span className="text-3xl font-black text-slate-800 mt-1 block">{marketplace?.activeOffers || 0}</span>
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block mt-2">Deals publicados actualmente</span>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <Tag className="w-6 h-6" />
            </div>
          </div>
        </RCCard>

        <RCCard className="p-5 border-l-4 border-l-purple-500">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Pedidos Históricos</span>
              <span className="text-3xl font-black text-slate-800 mt-1 block">{marketplace?.orders || 0}</span>
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block mt-2">Transacciones B2B totales</span>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
              <Package className="w-6 h-6" />
            </div>
          </div>
        </RCCard>
      </div>

      {/* SECCI�"N 2: COLA DE WHATSAPP */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Panel Izquierdo: KPIs de Cola */}
        <RCCard className="p-6 space-y-6 lg:col-span-1">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-emerald-500" /> Infraestructura WhatsApp
            </h3>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Estado de la cola persistente (Hoy)</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <span className="text-[9px] font-black text-slate-400 uppercase block">Pendientes</span>
              <span className="text-2xl font-black text-slate-800 block mt-1">{queue?.pending || 0}</span>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <span className="text-[9px] font-black text-slate-400 uppercase block">Enviando</span>
              <span className="text-2xl font-black text-slate-800 block mt-1">{queue?.sending || 0}</span>
            </div>
            <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100/50">
              <span className="text-[9px] font-black text-emerald-600 uppercase block">Enviados Hoy</span>
              <span className="text-2xl font-black text-emerald-700 block mt-1">{queue?.sentToday || 0}</span>
            </div>
            <div className="bg-rose-50/50 p-4 rounded-xl border border-rose-100/50">
              <span className="text-[9px] font-black text-rose-600 uppercase block">Fallidos Hoy</span>
              <span className="text-2xl font-black text-rose-700 block mt-1">{queue?.failedToday || 0}</span>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 text-xs font-bold text-slate-500 space-y-2">
            <div className="flex justify-between">
              <span>Total en cola:</span>
              <span className="font-black text-slate-800">{queue?.total || 0}</span>
            </div>
            <div className="flex justify-between">
              <span>Tasa de entrega hoy:</span>
              <span className="font-black text-emerald-600">
                {queue?.sentToday + queue?.failedToday > 0 
                  ? `${Math.round((queue.sentToday / (queue.sentToday + queue.failedToday)) * 100)}%`
                  : '100%'}
              </span>
            </div>
          </div>
        </RCCard>

        {/* Panel Derecho: Historial de la Cola */}
        <RCCard className="p-6 lg:col-span-2 space-y-4">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-primary">Cola Reciente</h3>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">�sltimos mensajes procesados o encolados</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs font-bold text-slate-500">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400 text-left">
                  <th className="pb-2">Fecha</th>
                  <th className="pb-2">Destino</th>
                  <th className="pb-2">Tipo</th>
                  <th className="pb-2">Intentos</th>
                  <th className="pb-2">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {queue?.recent?.map((msg: any) => (
                  <tr key={msg.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-2.5 text-[10px] font-bold text-slate-400">
                      {new Date(msg.createdAt).toLocaleTimeString()}
                    </td>
                    <td className="py-2.5 text-slate-800 font-mono text-[10px]">{msg.to}</td>
                    <td className="py-2.5 text-[9px] uppercase tracking-wider">{msg.type}</td>
                    <td className="py-2.5 text-center">{msg.attempts}</td>
                    <td className="py-2.5">
                      <span className={`inline-flex items-center gap-0.5 text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                        msg.status === 'sent' ? 'bg-emerald-50 text-emerald-700' :
                        msg.status === 'failed' ? 'bg-rose-50 text-rose-700' :
                        msg.status === 'sending' ? 'bg-blue-50 text-blue-700 animate-pulse' :
                        'bg-amber-50 text-amber-700'
                      }`}>
                        {msg.status === 'sent' && <CheckCircle2 className="w-2.5 h-2.5" />}
                        {msg.status === 'failed' && <XCircle className="w-2.5 h-2.5" />}
                        {msg.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {queue?.recent?.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-300 font-bold uppercase tracking-wider">
                      La cola está limpia.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </RCCard>
      </div>

      {/* SECCI�"N 3: ROUTING PROVINCIAL */}
      <RCCard className="p-6 space-y-4">
        <div>
          <h3 className="text-xs font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#FF5C39]" /> Enrutamiento por Provincia
          </h3>
          <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Líneas telefónicas activas y volumen de ruteo</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {routing && Object.keys(routing).map((provKey) => {
            const rInfo = routing[provKey];
            return (
              <div key={provKey} className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-black uppercase text-slate-800 tracking-tight">{provKey}</h4>
                  <span className="bg-emerald-100 text-emerald-800 text-[8px] font-black uppercase px-2 py-0.5 rounded">Activa</span>
                </div>
                <div className="text-[10px] font-bold text-slate-500 space-y-1">
                  <div className="flex justify-between">
                    <span>Número ID:</span>
                    <span className="font-mono text-slate-700">{rInfo.phoneId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Prefijos:</span>
                    <span className="text-slate-700">{rInfo.prefixes.join(', ')}</span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-slate-200/50">
                    <span>Mensajes enrutados:</span>
                    <span className="font-black text-slate-800">{rInfo.routedCount || 0}</span>
                  </div>
                </div>
              </div>
            );
          })}
          {(!routing || Object.keys(routing).length === 0) && (
            <div className="col-span-3 text-center py-6 text-slate-300 font-bold uppercase tracking-wider text-xs">
              No hay provincias enrutadas configuradas.
            </div>
          )}
        </div>
      </RCCard>

      {/* SECCI�"N 4: ERRORES DE SISTEMA */}
      <RCCard className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-500" /> Registro de Errores de Sistema
            </h3>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Métricas de estabilidad y logs críticos</p>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <RCButton
              onClick={handleTestError}
              variant="outline"
              className="text-xs font-bold py-2 min-h-[44px] flex-1 sm:flex-none flex items-center justify-center border-rose-200 text-rose-600 hover:bg-rose-50"
            >
              Simular Error
            </RCButton>
            <RCButton
              onClick={handleClearErrors}
              variant="outline"
              className="text-xs font-bold py-2 min-h-[44px] flex-1 sm:flex-none flex items-center justify-center border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Limpiar Logs
            </RCButton>
          </div>
        </div>

        {/* Listado de Errores */}
        <div className="space-y-4">
          {errors?.recent?.map((err: any) => (
            <div key={err.id} className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
              <div className="flex justify-between items-start">
                <span className="bg-rose-100 text-rose-800 text-[8px] font-black uppercase px-2 py-0.5 rounded">
                  ERROR CRÍTICO
                </span>
                <span className="text-[10px] text-slate-400 font-bold">
                  {new Date(err.createdAt).toLocaleString()}
                </span>
              </div>
              <h4 className="text-xs font-black text-slate-800 break-words">{err.message}</h4>
              {err.stack && (
                <pre className="text-[9px] bg-slate-900 text-slate-200 p-3 rounded-lg overflow-x-auto max-h-36 font-mono border border-slate-950">
                  {err.stack}
                </pre>
              )}
              {err.metadata && (
                <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                  Detalles: {typeof err.metadata === 'string' ? err.metadata : JSON.stringify(err.metadata)}
                </div>
              )}
            </div>
          ))}

          {errors?.recent?.length === 0 && (
            <div className="text-center py-10 flex flex-col items-center justify-center gap-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                ¡Excelente estabilidad! Cero errores registrados.
              </p>
            </div>
          )}
        </div>
      </RCCard>

      {showClearConfirm && (
        <ConfirmDialog
          isOpen={showClearConfirm}
          title="Limpiar Logs de Error"
          description="¿Estás seguro de eliminar todos los registros de error de sistema? Esta acción no se puede deshacer."
          confirmText="Sí, limpiar todo"
          cancelText="Cancelar"
          variant="danger"
          onConfirm={confirmClearErrors}
          onCancel={() => setShowClearConfirm(false)}
        />
      )}
    </div>
  );
}

