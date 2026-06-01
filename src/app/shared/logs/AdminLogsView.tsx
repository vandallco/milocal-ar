'use client';

import { useState, useEffect, useCallback } from 'react';
const Shield = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>;
const Search = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>;
const Filter = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>;
const Download = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const ChevronDown = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="6 9 12 15 18 9"/></svg>;
const ChevronUp = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="18 15 12 9 6 15"/></svg>;
const Activity = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>;
const Users = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
const ShoppingCart = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>;
const Clock = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const Calendar = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
const RefreshCw = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>;
const ChevronLeft = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="15 18 9 12 15 6"/></svg>;
const ChevronRight = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="9 18 15 12 9 6"/></svg>;
const FileText = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9h8"/><path d="M10 13h8"/><path d="M10 17h8"/></svg>;
import { getActivityLogs, exportActivityLogsCsv, getActivityStats, type ActivityLogEntry } from '@/app/actions/activity-logs';

const ACTION_LABELS: Record<string, { label: string; color: string; icon: any }> = {
  LOGIN: { label: 'Login', color: 'text-[#7CB9E8] bg-[#F0F7FF]', icon: Shield },
  REGISTER: { label: 'Registro', color: 'text-emerald-500 bg-emerald-50', icon: Users },
  ORDER_CREATED: { label: 'Pedido Creado', color: 'text-[#7CB9E8] bg-[#F0F7FF]', icon: ShoppingCart },
  ORDER_ACCEPTED: { label: 'Pedido Aceptado', color: 'text-green-500 bg-green-50', icon: ShoppingCart },
  ORDER_COMPLETADO: { label: 'Pedido Entregado', color: 'text-green-600 bg-green-50', icon: ShoppingCart },
  ORDER_CANCELLED: { label: 'Pedido Cancelado', color: 'text-red-500 bg-red-50', icon: ShoppingCart },
  ORDER_STATUS_CHANGE: { label: 'Cambio Estado', color: 'text-amber-500 bg-amber-50', icon: RefreshCw },
  COUPON_CREATED: { label: 'Cupon Creado', color: 'text-purple-500 bg-purple-50', icon: FileText },
  COUPON_USED: { label: 'Cupon Usado', color: 'text-purple-400 bg-purple-50', icon: FileText },
  PROFILE_UPDATED: { label: 'Perfil Actualizado', color: 'text-slate-500 bg-slate-50', icon: Users },
  ROLE_CHANGED: { label: 'Rol Cambiado', color: 'text-red-600 bg-red-50', icon: Shield },
  USER_DEACTIVATED: { label: 'Usuario Desactivado', color: 'text-red-500 bg-red-50', icon: Shield },
  USER_REACTIVATED: { label: 'Usuario Reactivado', color: 'text-green-500 bg-green-50', icon: Shield },
  FLASH_DEAL_CREATED: { label: 'Oferta Creada', color: 'text-orange-500 bg-orange-50', icon: ShoppingCart },
  REVIEW_SUBMITTED: { label: 'Resena Enviada', color: 'text-yellow-500 bg-yellow-50', icon: FileText },
  INVENTORY_UPDATED: { label: 'Stock Actualizado', color: 'text-[#7CB9E8] bg-[#F0F7FF]', icon: ShoppingCart },
};


const ROLE_COLORS: Record<string, string> = {
  ADMIN: 'bg-red-100 text-red-700',
  FABRICA: 'bg-amber-100 text-amber-700',
  MAYORISTA: 'bg-[#F0F7FF] text-[#7CB9E8]',
  MINORISTA: 'bg-emerald-100 text-emerald-700',
};

interface Stats {
  totalLogs: number;
  todayLogs: number;
  weekLogs: number;
  monthLogs: number;
  actionsByType: Array<{ action: string; count: number }>;
  actionsByRole: Array<{ role: string; count: number }>;
  recentActions: Array<{ action: string; userName: string; createdAt: string }>;
}

interface Props {
  initialStats: Stats;
}

export default function AdminLogsView({ initialStats }: Props) {
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [stats, setStats] = useState<Stats>(initialStats);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    action: '',
    entity: '',
    search: '',
    dateFrom: '',
    dateTo: '',
  });

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getActivityLogs({ page, limit: 25, ...filters });
      setLogs(result.logs);
      setTotalPages(result.totalPages);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { loadLogs(); }, [loadLogs]);

  const handleRefresh = async () => {
    const newStats = await getActivityStats();
    setStats(newStats);
    loadLogs();
  };

  const handleExport = async () => {
    try {
      const csv = await exportActivityLogsCsv(filters);
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `activity-logs-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
    }
  };

  const formatAction = (action: string) => {
    const mapped = ACTION_LABELS[action];
    if (mapped) {
      const Icon = mapped.icon;
      return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${mapped.color}`}>
          <Icon className="w-3 h-3" />
          {mapped.label}
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest bg-slate-100 text-slate-500">
        {action}
      </span>
    );
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="p-6 md:p-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Activity Logs</h1>
          <p className="text-sm text-slate-500">Registro de acciones del sistema</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleRefresh} className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-[10px] font-black uppercase tracking-widest hover:border-primary/30 transition-all cursor-pointer" aria-label="Actualizar">
            <RefreshCw className="w-3.5 h-3.5" />
            Actualizar
          </button>
          <button onClick={handleExport} className="flex items-center gap-1.5 bg-slate-950 text-white rounded-2xl px-4 py-2.5 text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all cursor-pointer" aria-label="Exportar CSV">
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: stats.totalLogs, icon: Activity, color: 'text-slate-500 bg-slate-50' },
          { label: 'Hoy', value: stats.todayLogs, icon: Clock, color: 'text-[#7CB9E8] bg-[#F0F7FF]' },
          { label: 'Esta Semana', value: stats.weekLogs, icon: Calendar, color: 'text-emerald-500 bg-emerald-50' },
          { label: 'Este Mes', value: stats.monthLogs, icon: Activity, color: 'text-purple-500 bg-purple-50' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-card p-5 border border-slate-100 space-y-2">
            <div className={`w-10 h-10 ${color.split(' ')[1]} rounded-xl flex items-center justify-center`}>
              <Icon className={`w-5 h-5 ${color.split(' ')[0]}`} />
            </div>
            <p className="text-2xl font-black text-slate-900">{value.toLocaleString('es-AR')}</p>
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">{label}</p>
          </div>
        ))}
      </div>

      {/* Actions by Type & Role */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* By Type */}
        <div className="bg-white rounded-card p-6 border border-slate-100 space-y-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Acciones mas frecuentes</p>
          <div className="space-y-2">
            {stats.actionsByType.slice(0, 6).map(({ action, count }) => {
              const max = stats.actionsByType[0]?.count || 1;
              const pct = Math.round((count / max) * 100);
              return (
                <div key={action} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-600">{formatAction(action)}</span>
                    <span className="text-[10px] font-black text-slate-400">{count}</span>
                  </div>
                  <div className="h-1.5 bg-slate-50 rounded-full overflow-hidden">
                    <div className="h-full bg-[#7CB9E8]/20 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* By Role */}
        <div className="bg-white rounded-card p-6 border border-slate-100 space-y-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Actividad por rol</p>
          <div className="space-y-2">
            {stats.actionsByRole.map(({ role, count }) => {
              const max = Math.max(...stats.actionsByRole.map(r => r.count));
              const pct = Math.round((count / max) * 100);
              return (
                <div key={role} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${ROLE_COLORS[role] || 'bg-slate-100 text-slate-500'}`}>
                      {role}
                    </span>
                    <span className="text-[10px] font-black text-slate-400">{count.toLocaleString('es-AR')}</span>
                  </div>
                  <div className="h-1.5 bg-slate-50 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500/20 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-card border border-slate-100 overflow-hidden">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="w-full flex items-center justify-between p-5 hover:bg-slate-50 transition-colors cursor-pointer"
          aria-label="Mostrar filtros"
        >
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Filtros</span>
            {(filters.action || filters.search || filters.dateFrom || filters.dateTo) && (
              <span className="bg-[#7CB9E8] text-white text-[8px] font-black px-1.5 py-0.5 rounded-full">ACTIVOS</span>
            )}
          </div>
          {showFilters ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {showFilters && (
          <div className="px-5 pb-5 border-t border-slate-50 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-300" />
                <input
                  type="text"
                  placeholder="Buscar usuario o accion..."
                  value={filters.search}
                  onChange={(e) => setFilters(f => ({ ...f, search: e.target.value }))}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#7CB9E8]/20"
                />
              </div>
              <select
                value={filters.action}
                onChange={(e) => setFilters(f => ({ ...f, action: e.target.value }))}
                className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7CB9E8]/20 cursor-pointer"
              >
                <option value="">Todas las acciones</option>
                {Object.entries(ACTION_LABELS).map(([key, { label }]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilters(f => ({ ...f, dateFrom: e.target.value }))}
                className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7CB9E8]/20"
                placeholder="Desde"
              />
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilters(f => ({ ...f, dateTo: e.target.value }))}
                className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7CB9E8]/20"
                placeholder="Hasta"
              />
            </div>
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={() => { setFilters({ action: '', entity: '', search: '', dateFrom: '', dateTo: '' }); setPage(1); }}
                className="text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
              >
                Limpiar filtros
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-card border border-slate-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="text-left px-5 py-3 text-[9px] font-black uppercase tracking-widest text-slate-400">Fecha</th>
                <th className="text-left px-5 py-3 text-[9px] font-black uppercase tracking-widest text-slate-400">Usuario</th>
                <th className="text-left px-5 py-3 text-[9px] font-black uppercase tracking-widest text-slate-400">Rol</th>
                <th className="text-left px-5 py-3 text-[9px] font-black uppercase tracking-widest text-slate-400">Accion</th>
                <th className="text-left px-5 py-3 text-[9px] font-black uppercase tracking-widest text-slate-400">Entidad</th>
                <th className="text-left px-5 py-3 text-[9px] font-black uppercase tracking-widest text-slate-400">Detalles</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <div className="animate-pulse flex flex-col items-center gap-2">
                       <RefreshCw className="w-6 h-6 text-slate-200 animate-spin" />
                       <span className="text-slate-300 text-xs font-bold uppercase tracking-widest">Cargando registros...</span>
                    </div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <p className="text-sm text-slate-400">No se encontraron registros</p>
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-3">
                      <span className="text-[11px] text-slate-500 font-medium">{formatDate(log.createdAt)}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs font-black text-slate-900">{log.userName}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-lg text-[8px] font-black uppercase tracking-widest ${ROLE_COLORS[log.userRole] || 'bg-slate-100 text-slate-500'}`}>
                        {log.userRole}
                      </span>
                    </td>
                    <td className="px-5 py-3">{formatAction(log.action)}</td>
                    <td className="px-5 py-3">
                      {log.entity && (
                        <span className="text-[10px] text-slate-400 font-mono">{log.entity}{log.entityId ? ` #${log.entityId.slice(0, 8)}` : ''}</span>
                      )}
                    </td>
                    <td className="px-5 py-3 max-w-[200px]">
                      {log.details && (
                        <span className="text-[10px] text-slate-400 truncate block" title={log.details}>
                          {log.details.slice(0, 60)}{log.details.length > 60 ? '...' : ''}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100 bg-slate-50/20">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
              Pagina {page} de {totalPages}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-100 hover:bg-slate-50 disabled:opacity-30 transition-all cursor-pointer"
                aria-label="Pagina anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum: number;
                if (totalPages <= 5) {
                   pageNum = i + 1;
                } else if (page <= 3) {
                   pageNum = i + 1;
                } else if (page >= totalPages - 2) {
                   pageNum = totalPages - 4 + i;
                } else {
                   pageNum = page - 2 + i;
                }
                
                if (pageNum > totalPages || pageNum < 1) return null;
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                      page === pageNum
                        ? 'bg-slate-950 text-white shadow-md'
                        : 'bg-white border border-slate-100 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-100 hover:bg-slate-50 disabled:opacity-30 transition-all cursor-pointer"
                aria-label="Pagina siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

