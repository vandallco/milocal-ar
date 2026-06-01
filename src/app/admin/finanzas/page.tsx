"use client";

import React, { useState, useEffect } from 'react';
import { getFinanceStats, settleCommissions } from '@/app/actions/finance';
import { Card } from '@/components/ui/card';

/**
 * FIX-32: Panel Financiero Maestro para el Administrador
 */
export default function AdminFinancePage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);

  const loadStats = async () => {
    setLoading(true);
    const res = await getFinanceStats();
    if (res.success) {
      setStats(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleSettle = async () => {
    if (selectedOrders.length === 0) return;
    if (!confirm(`¿Liquidar ${selectedOrders.length} comisiones?`)) return;

    const res = await settleCommissions(selectedOrders);
    if (res.success) {
      alert("Comisiones liquidadas");
      setSelectedOrders([]);
      loadStats();
    }
  };

  if (loading) return <div className="p-20 text-center font-black animate-pulse uppercase tracking-widest text-slate-300">Cargando Finanzas...</div>;

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-12 animate-in fade-in duration-700">
      
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic">Control <span className="text-[#7CB9E8]">Financiero</span></h1>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.3em] mt-2">Liquidación de Comisiones y GMV de Red</p>
        </div>
        <div className="bg-slate-900 text-white px-8 py-4 rounded-3xl text-right">
          <p className="text-[9px] font-black uppercase text-[#7CB9E8] mb-1">CPA Pendiente de Cobro</p>
          <p className="text-2xl font-black">${stats.pendingSettlement.toLocaleString('es-AR')}</p>
        </div>
      </header>

      {/* KPI GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white border-2 border-slate-100 p-10 rounded-[3rem] shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">GMV Acumulado (Red)</p>
          <p className="text-4xl font-black text-slate-900">${stats.totalGMV.toLocaleString('es-AR')}</p>
        </div>
        <div className="bg-white border-2 border-slate-100 p-10 rounded-[3rem] shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Comisiones Totales (CPA)</p>
          <p className="text-4xl font-black text-[#7CB9E8]">${stats.totalRevenue.toLocaleString('es-AR')}</p>
        </div>
        <div className="bg-[#7CB9E8] text-white p-10 rounded-[3rem] shadow-xl shadow-[#7CB9E8]/20">
          <p className="text-[10px] font-black text-white/60 uppercase tracking-widest mb-4">Liquidadas a Plataforma</p>
          <p className="text-4xl font-black">${stats.settledCommissions.toLocaleString('es-AR')}</p>
        </div>
      </div>

      {/* TABLA DE LIQUIDACI�"N */}
      <section className="bg-white border-2 border-slate-100 rounded-[3.5rem] overflow-hidden shadow-sm">
        <div className="p-10 border-b border-slate-50 flex justify-between items-center bg-slate-50/30">
          <div>
            <h2 className="text-xl font-black text-slate-900 uppercase">Mesa de Liquidación</h2>
            <p className="text-xs font-bold text-slate-400 uppercase mt-1">�"rdenes completadas pendientes de transferencia de fee</p>
          </div>
          <button 
            onClick={handleSettle}
            disabled={selectedOrders.length === 0}
            className={`px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${selectedOrders.length > 0 ? 'bg-slate-900 text-white shadow-xl hover:scale-105 active:scale-95' : 'bg-slate-100 text-slate-300 cursor-not-allowed'}`}
          >
            �Ys? LIQUIDAR {selectedOrders.length} �"RDENES
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
                <th className="px-10 py-6">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded border-slate-300"
                    onChange={(e) => {
                      if (e.target.checked) setSelectedOrders(stats.pendingOrders.map((o: any) => o.id));
                      else setSelectedOrders([]);
                    }}
                  />
                </th>
                <th className="px-10 py-6">Pedido / Fecha</th>
                <th className="px-10 py-6">Vendedor / Comprador</th>
                <th className="px-10 py-6 text-right">Monto</th>
                <th className="px-10 py-6 text-right">Comisión (CPA)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {stats.pendingOrders.map((order: any) => (
                <tr key={order.id} className={`hover:bg-slate-50/50 transition-colors ${selectedOrders.includes(order.id) ? 'bg-blue-50/30' : ''}`}>
                  <td className="px-10 py-6">
                    <input 
                      type="checkbox" 
                      checked={selectedOrders.includes(order.id)}
                      onChange={() => {
                        if (selectedOrders.includes(order.id)) setSelectedOrders(selectedOrders.filter(id => id !== order.id));
                        else setSelectedOrders([...selectedOrders, order.id]);
                      }}
                      className="w-4 h-4 rounded border-slate-300"
                    />
                  </td>
                  <td className="px-10 py-6">
                    <p className="font-black text-slate-900 text-xs">#{order.id.substring(0, 8)}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">{new Date(order.createdAt).toLocaleDateString()}</p>
                  </td>
                  <td className="px-10 py-6">
                    <p className="text-xs font-black text-slate-900">{order.wholesaler.storeName}</p>
                    <p className="text-[10px] text-[#7CB9E8] font-bold uppercase">�?' {order.retailer.storeName}</p>
                  </td>
                  <td className="px-10 py-6 text-right font-bold text-slate-600 text-sm">
                    ${Number(order.totalAmount).toLocaleString()}
                  </td>
                  <td className="px-10 py-6 text-right">
                    <span className="font-black text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl text-xs">
                      ${Number(order.platformCpaFee).toLocaleString()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {stats.pendingOrders.length === 0 && (
            <div className="p-20 text-center text-slate-300 font-black italic uppercase text-xs">
              Todas las comisiones están al día ño"
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

