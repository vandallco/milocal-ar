'use client';

import { useState, useEffect } from 'react';

interface AfipStatus {
  configured: boolean;
  mode: 'SIMULADO' | 'REAL';
  cuit: string;
  puntoVenta: number;
  environment: string;
  certExists: boolean;
  keyExists: boolean;
}

interface AfipStats {
  total: number;
  approved: number;
  pending: number;
  simulated: number;
  real: number;
  totalAmount: number;
}

export default function AfipStatusWidget() {
  const [status, setStatus] = useState<AfipStatus | null>(null);
  const [stats, setStats] = useState<AfipStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [statusRes, statsRes] = await Promise.all([
        fetch('/api/afip/status'),
        fetch('/api/afip/stats'),
      ]);
      const statusData = await statusRes.json();
      const statsData = await statsRes.json();
      if (statusData.success) setStatus(statusData.status);
      if (statsData.success) setStats(statsData.stats);
    } catch {}
    setLoading(false);
  }

  if (loading) {
    return (
      <div className="bg-slate-900 rounded-[2.5rem] p-6 animate-pulse border border-slate-800">
        <div className="h-6 bg-slate-700 rounded-2xl w-48 mb-4" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-16 bg-slate-800 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const isReal = status?.mode === 'REAL';
  const modeColor = isReal ? 'emerald' : 'amber';
  const modeBg = isReal ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30';
  const modeText = isReal ? 'text-emerald-400' : 'text-amber-400';
  const modeLabel = isReal ? 'PRODUCCI�"N' : 'SIMULADO';
  const modeIcon = isReal ? 'ño.' : '�Y"o';

  return (
    <div className={`rounded-[2.5rem] p-6 border ${modeBg} transition-colors shadow-2xl shadow-black/20`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl ${
            isReal ? 'bg-emerald-500/20' : 'bg-amber-500/20'
          }`}>
            {modeIcon}
          </div>
          <div>
            <h3 className="text-white font-black text-lg tracking-tight uppercase italic">Estado AFIP</h3>
            <div className={`text-[10px] font-black tracking-[0.3em] ${modeText}`}>
              MODO {modeLabel}
            </div>
          </div>
        </div>

        <div className={`px-5 py-2 rounded-full text-[10px] font-black tracking-widest border uppercase ${
          isReal
            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
            : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
        }`}>
          {isReal ? 'CAE REAL ACTIVO' : 'MODO DEMO ACTIVO'}
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="bg-black/40 rounded-2xl p-4 border border-white/5">
          <div className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-1">CUIT Emisor</div>
          <div className="text-white font-black text-sm tracking-tighter">
            {status?.cuit && status.cuit !== 'No configurado'
              ? `${status.cuit.slice(0,2)}-${status.cuit.slice(2,10)}-${status.cuit.slice(10)}`
              : '00-00000000-0'}
          </div>
        </div>
        <div className="bg-black/40 rounded-2xl p-4 border border-white/5">
          <div className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-1">Punto Venta</div>
          <div className="text-white font-black text-sm tracking-widest">#{String(status?.puntoVenta || 0).padStart(4, '0')}</div>
        </div>
        <div className="bg-black/40 rounded-2xl p-4 border border-white/5">
          <div className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-1">Servidor</div>
          <div className="text-white font-black text-sm uppercase italic">{status?.environment || 'DESCONECTADO'}</div>
        </div>
        <div className="bg-black/40 rounded-2xl p-4 border border-white/5">
          <div className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-1">Credenciales</div>
          <div className={`font-black text-sm uppercase ${status?.certExists ? 'text-emerald-400' : 'text-rose-500'}`}>
            {status?.certExists ? 'Verificadas' : 'No encontradas'}
          </div>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          <div className="bg-slate-900/60 rounded-2xl p-4 text-center border border-white/5">
            <div className="text-slate-500 text-[9px] font-black uppercase tracking-widest mb-1">TOTAL</div>
            <div className="text-white font-black text-xl tracking-tighter">{stats.total}</div>
          </div>
          <div className="bg-slate-900/60 rounded-2xl p-4 text-center border border-white/5">
            <div className="text-emerald-500 text-[9px] font-black uppercase tracking-widest mb-1">APROBADAS</div>
            <div className="text-white font-black text-xl tracking-tighter">{stats.approved}</div>
          </div>
          <div className="bg-slate-900/60 rounded-2xl p-4 text-center border border-white/5">
            <div className="text-amber-500 text-[9px] font-black uppercase tracking-widest mb-1">PENDIENTES</div>
            <div className="text-white font-black text-xl tracking-tighter">{stats.pending}</div>
          </div>
          <div className="bg-slate-900/60 rounded-2xl p-4 text-center border border-white/5">
            <div className="text-[#7CB9E8] text-[9px] font-black uppercase tracking-widest mb-1">SIMULADAS</div>
            <div className="text-white font-black text-xl tracking-tighter">{stats.simulated}</div>
          </div>
          <div className="bg-slate-900/60 rounded-2xl p-4 text-center border border-white/5">
            <div className="text-emerald-400 text-[9px] font-black uppercase tracking-widest mb-1">REALES</div>
            <div className="text-white font-black text-xl tracking-tighter">{stats.real}</div>
          </div>
          <div className="bg-slate-950 rounded-2xl p-4 text-center border border-emerald-500/20">
            <div className="text-slate-500 text-[9px] font-black uppercase tracking-widest mb-1 italic">MONTO TOTAL</div>
            <div className="text-emerald-400 font-black text-xl tracking-tighter">${stats.totalAmount.toLocaleString('es-AR')}</div>
          </div>
        </div>
      )}

      {/* Warning si modo simulado */}
      {!isReal && (
        <div className="mt-6 bg-amber-500/5 border border-amber-500/20 rounded-3xl p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 flex items-center justify-center text-xl shrink-0">�s�️</div>
          <div>
            <p className="text-amber-400 text-xs font-black uppercase tracking-widest">Atención: Modo Simulado</p>
            <p className="text-amber-400/60 text-[11px] mt-1 leading-relaxed font-medium">
              El entorno no detectó credenciales oficiales de AFIP. Se están generando **Comprobantes No Fiscales** con CAE determinístico para pruebas. Para operar en producción, cargue su certificado en <code className="bg-black/30 px-2 py-0.5 rounded">AFIP_CERT_PATH</code>.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

