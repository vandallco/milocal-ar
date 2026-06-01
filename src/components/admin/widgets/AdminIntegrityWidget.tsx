"use client";

import React, { useState, useEffect } from 'react';
import { checkDataIntegrity } from '@/app/actions/admin-action';

/**
 * FIX-24b: Widget de Monitor de Integridad de Datos (Prisma Check)
 */
export default function AdminIntegrityWidget() {
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runCheck = async () => {
    setLoading(true);
    const res = await checkDataIntegrity();
    if (res.success) {
      setReport(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    runCheck();
  }, []);

  return (
    <div className="bg-white border-2 border-slate-100 p-8 rounded-[3rem] shadow-sm animate-in fade-in">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h3 className="text-xl font-black text-slate-900 uppercase">Monitor de Integridad</h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Escaneo profundo de Prisma</p>
        </div>
        <button 
          onClick={runCheck}
          disabled={loading}
          className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${loading ? 'bg-slate-100 text-slate-300' : 'bg-slate-900 text-white hover:bg-[#7CB9E8]'}`}
        >
          {loading ? 'Escaneando...' : 'Re-Escanear'}
        </button>
      </div>

      {report ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div className={`w-3 h-3 rounded-full ${report.status === 'HEALTHY' ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-rose-500 animate-pulse'}`}></div>
            <p className="text-xs font-black uppercase text-slate-600">
              Estado: <span className={report.status === 'HEALTHY' ? 'text-emerald-600' : 'text-rose-600'}>{report.status}</span>
            </p>
            <p className="text-[9px] font-bold text-slate-400 ml-auto uppercase">{new Date(report.timestamp).toLocaleString()}</p>
          </div>

          {report.issues.length > 0 ? (
            <div className="space-y-3">
              {report.issues.map((issue: any, i: number) => (
                <div key={i} className={`p-4 rounded-xl border flex items-center gap-4 ${issue.level === 'CRITICAL' ? 'bg-rose-50 border-rose-100 text-rose-700' : 'bg-amber-50 border-amber-100 text-amber-700'}`}>
                  <span className="text-xl">{issue.level === 'CRITICAL' ? '�Ys�' : '�s�️'}</span>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest mb-1">{issue.level}</p>
                    <p className="text-xs font-bold leading-relaxed">{issue.message}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center">
              <p className="text-slate-300 font-black italic uppercase text-[10px]">No se detectaron inconsistencias estructurales ño"</p>
            </div>
          )}
        </div>
      ) : (
        <div className="py-20 text-center text-slate-300 font-black animate-pulse uppercase">Iniciando diagnóstico...</div>
      )}
    </div>
  );
}

