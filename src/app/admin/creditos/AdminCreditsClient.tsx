// src/app/admin/creditos/AdminCreditsClient.tsx
"use client";

import React, { useState, useMemo } from 'react';
import { grantCreditsAdmin } from '@/app/actions/admin/credits/grant';
import { grantCreditsByRole, grantCreditsByProvince } from '@/app/actions/admin/credits/grant-bulk';
import { updateCreditPackage } from '@/app/actions/admin/credits/update-prices';
import { CreditCard, Search, Plus, Check, Edit, Trash2, Download, ChevronLeft, ChevronRight, BarChart, Users, MapPin, User } from 'lucide-react';
import dynamic from 'next/dynamic';

const ResponsiveContainer = dynamic(() => import('recharts').then(mod => ({ default: mod.ResponsiveContainer as any })), { ssr: false }) as any;
const RechartsBarChart = dynamic(() => import('recharts').then(mod => ({ default: mod.BarChart as any })), { ssr: false }) as any;
const Bar = dynamic(() => import('recharts').then(mod => ({ default: mod.Bar as any })), { ssr: false }) as any;
const XAxis = dynamic(() => import('recharts').then(mod => ({ default: mod.XAxis as any })), { ssr: false }) as any;
const YAxis = dynamic(() => import('recharts').then(mod => ({ default: mod.YAxis as any })), { ssr: false }) as any;
const Tooltip = dynamic(() => import('recharts').then(mod => ({ default: mod.Tooltip as any })), { ssr: false }) as any;
const Cell = dynamic(() => import('recharts').then(mod => ({ default: mod.Cell as any })), { ssr: false }) as any;

import { RCButton, RCCard } from '@/components/ui/racing-club';

interface AdminCreditsClientProps {
  wholesalers: any[];
  transactions: any[];
  packages: any[];
  provinces: any[];
}

export default function AdminCreditsClient({ wholesalers, transactions, packages, provinces }: AdminCreditsClientProps) {
  // State Otorgar créditos
  const [selectedWholesalerId, setSelectedWholesalerId] = useState('');
  const [grantAmount, setGrantAmount] = useState(10);
  const [grantReason, setGrantReason] = useState('');
  const [grantError, setGrantError] = useState<string | null>(null);
  const [grantSuccess, setGrantSuccess] = useState<string | null>(null);
  const [grantLoading, setGrantLoading] = useState(false);

  // State Regalar por Rol
  const [grantRoleTarget, setGrantRoleTarget] = useState<'MAYORISTA' | 'MINORISTA' | 'FABRICA' | 'TODOS'>('MAYORISTA');
  const [grantRoleAmount, setGrantRoleAmount] = useState(10);
  const [grantRoleReason, setGrantRoleReason] = useState('');
  const [grantRoleError, setGrantRoleError] = useState<string | null>(null);
  const [grantRoleSuccess, setGrantRoleSuccess] = useState<string | null>(null);
  const [grantRoleLoading, setGrantRoleLoading] = useState(false);
  // Tab activo de otorgamiento
  const [activeGrantTab, setActiveGrantTab] = useState<'individual' | 'role' | 'province'>('individual');

  // State Regalar por Provincia
  const [grantProvinceTarget, setGrantProvinceTarget] = useState('');
  const [grantProvinceAmount, setGrantProvinceAmount] = useState(10);
  const [grantProvinceReason, setGrantProvinceReason] = useState('');
  const [grantProvinceError, setGrantProvinceError] = useState<string | null>(null);
  const [grantProvinceSuccess, setGrantProvinceSuccess] = useState<string | null>(null);
  const [grantProvinceLoading, setGrantProvinceLoading] = useState(false);

  // State Configurar paquetes
  const [editingPackageId, setEditingPackageId] = useState<number | null>(null);
  const [packageName, setPackageName] = useState('');
  const [packageCredits, setPackageCredits] = useState(100);
  const [packagePrice, setPackagePrice] = useState(1000);
  const [packageBonus, setPackageBonus] = useState(0);
  const [packageActive, setPackageActive] = useState(true);
  const [packageSort, setPackageSort] = useState(0);
  const [pkgError, setPkgError] = useState<string | null>(null);
  const [pkgSuccess, setPkgSuccess] = useState<string | null>(null);
  const [pkgLoading, setPkgLoading] = useState(false);

  // Filtros de Auditoría y Paginación
  const [filterSearch, setFilterSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleGrantCredits = async (e: React.FormEvent) => {
    e.preventDefault();
    setGrantLoading(true);
    setGrantError(null);
    setGrantSuccess(null);

    if (!selectedWholesalerId) {
      setGrantError('Por favor selecciona un mayorista.');
      setGrantLoading(false);
      return;
    }

    try {
      const res = await grantCreditsAdmin({
        wholesalerId: selectedWholesalerId,
        amount: grantAmount,
        reason: grantReason,
      });

      if (res.success) {
        setGrantSuccess(`¡�?xito! Nuevo saldo del mayorista: ${res.newBalance} créditos.`);
        setGrantReason('');
        // Recargar el saldo localmente
        const ws = wholesalers.find(w => w.id === selectedWholesalerId);
        if (ws) ws.balance = res.newBalance;
      } else {
        setGrantError(res.error || 'Error al otorgar créditos.');
      }
    } catch (err: any) {
      setGrantError(err.message || 'Error de conexión.');
    } finally {
      setGrantLoading(false);
    }
  };

  const handleGrantCreditsByProvince = async (e: React.FormEvent) => {
    e.preventDefault();
    setGrantProvinceLoading(true);
    setGrantProvinceError(null);
    setGrantProvinceSuccess(null);

    if (!grantProvinceTarget) {
      setGrantProvinceError('Por favor selecciona una provincia.');
      setGrantProvinceLoading(false);
      return;
    }

    try {
      const res = await grantCreditsByProvince({
        provinceId: grantProvinceTarget,
        amount: grantProvinceAmount,
        reason: grantProvinceReason,
      });

      if (res.success) {
        setGrantProvinceSuccess(`¡�?xito! Se acreditaron ${grantProvinceAmount} cr. a ${res.successCount} usuarios.`);
        setGrantProvinceReason('');
      } else {
        setGrantProvinceError(res.error || 'Error al regalar créditos.');
      }
    } catch (err: any) {
      setGrantProvinceError(err.message || 'Error de conexión.');
    } finally {
      setGrantProvinceLoading(false);
    }
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setPkgLoading(true);
    setPkgError(null);
    setPkgSuccess(null);

    try {
      const res = await updateCreditPackage({
        packageId: editingPackageId || undefined,
        name: packageName,
        credits: packageCredits,
        priceARS: packagePrice,
        bonusCredits: packageBonus || undefined,
        active: packageActive,
        sortOrder: packageSort,
      });

      if (res.success) {
        setPkgSuccess('Paquete guardado correctamente. Recargá la página para ver los cambios.');
        setEditingPackageId(null);
        setPackageName('');
        setPackageCredits(100);
        setPackagePrice(1000);
        setPackageBonus(0);
      } else {
        setPkgError(res.error || 'Error al guardar el paquete.');
      }
    } catch (err: any) {
      setPkgError(err.message || 'Error de conexión.');
    } finally {
      setPkgLoading(false);
    }
  };

  const startEditPackage = (pkg: any) => {
    setEditingPackageId(pkg.id);
    setPackageName(pkg.name);
    setPackageCredits(pkg.credits);
    setPackagePrice(pkg.priceARS);
    setPackageBonus(pkg.bonusCredits);
    setPackageActive(pkg.active);
    setPackageSort(pkg.sortOrder);
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const matchesSearch = t.storeName.toLowerCase().includes(filterSearch.toLowerCase()) ||
        t.description.toLowerCase().includes(filterSearch.toLowerCase());
      const matchesType = filterType === 'all' || t.type === filterType;
      return matchesSearch && matchesType;
    });
  }, [transactions, filterSearch, filterType]);

  // Restablecer a pág 1 cuando cambien filtros
  React.useEffect(() => {
    setCurrentPage(1);
  }, [filterSearch, filterType]);

  // Transacciones paginadas
  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredTransactions.slice(start, start + itemsPerPage);
  }, [filteredTransactions, currentPage]);

  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);

  // Calcular métricas para el gráfico de barras
  const chartData = useMemo(() => {
    const summary = { admin_grant: 0, purchase: 0, consumption: 0 };
    filteredTransactions.forEach(t => {
      const amt = Math.abs(t.amount);
      if (t.type === 'admin_grant' || t.type === 'welcome_bonus') summary.admin_grant += amt;
      else if (t.type === 'purchase') summary.purchase += amt;
      else if (t.type === 'consumption') summary.consumption += amt;
    });
    return [
      { name: 'Regalos / Bonos', valor: summary.admin_grant, color: '#D6EBF7' },
      { name: 'Compras Ventas', valor: summary.purchase, color: '#4A90B8' },
      { name: 'Consumidos B2B', valor: summary.consumption, color: '#F43F5E' }
    ];
  }, [filteredTransactions]);

  // Exportador a CSV
  const handleExportCSV = () => {
    const headers = ['Fecha', 'Mayorista', 'Monto', 'Saldo', 'Descripción', 'Tipo'];
    const rows = filteredTransactions.map(t => [
      new Date(t.createdAt).toLocaleDateString('es-AR'),
      `"${t.storeName.replace(/"/g, '""')}"`,
      t.amount,
      t.balanceAfter,
      `"${t.description.replace(/"/g, '""')}"`,
      t.type
    ]);
    const csvContent = "\uFEFF" + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `auditoria_creditos_${Date.now()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-8 bg-slate-50 min-h-screen text-slate-800">
      
      {/* Saludo y Título */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-black tracking-tight uppercase flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-primary" /> Auditoría de Créditos
          </h1>
          <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">Panel de Control del Administrador �?� MiLocal.ar</p>
        </div>
        <RCButton onClick={handleExportCSV} variant="outline" className="text-xs font-bold py-2 w-full sm:w-auto">
          <Download className="w-4 h-4 mr-2" /> Exportar CSV
        </RCButton>
      </header>

      {/* Métricas e Histograma Rápido */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Panel de Acreditación (Manual, por Rol y por Provincia) */}
        <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-6 lg:col-span-2 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-primary">Acreditación de Créditos</h3>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Otorgar créditos manual o masivamente</p>
          </div>

          {/* Sub-tabs de Otorgamiento */}
          <div className="flex border-b border-slate-100">
            <button
              onClick={() => setActiveGrantTab('individual')}
              className={`flex-1 py-3 text-[10px] font-black uppercase tracking-wider border-b-2 text-center transition-all ${
                activeGrantTab === 'individual'
                  ? 'border-primary text-primary bg-slate-50/50 font-black'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Individual
            </button>
            <button
              onClick={() => setActiveGrantTab('role')}
              className={`flex-1 py-3 text-[10px] font-black uppercase tracking-wider border-b-2 text-center transition-all ${
                activeGrantTab === 'role'
                  ? 'border-emerald-600 text-emerald-700 bg-slate-50/50 font-black'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Por Rol
            </button>
            <button
              onClick={() => setActiveGrantTab('province')}
              className={`flex-1 py-3 text-[10px] font-black uppercase tracking-wider border-b-2 text-center transition-all ${
                activeGrantTab === 'province'
                  ? 'border-amber-500 text-amber-600 bg-slate-50/50 font-black'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Por Provincia
            </button>
          </div>

          <div className="pt-2 flex-1">
            {/* FORMULARIO INDIVIDUAL */}
            {activeGrantTab === 'individual' && (
              <form onSubmit={handleGrantCredits} className="space-y-4">
                {grantSuccess && <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 text-[11px] p-3 rounded-xl">{grantSuccess}</div>}
                {grantError && <div className="bg-rose-50 border border-rose-100 text-rose-700 text-[11px] p-3 rounded-xl">{grantError}</div>}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400">Distribuidor (Mayorista)</label>
                    <select
                      value={selectedWholesalerId}
                      onChange={(e) => setSelectedWholesalerId(e.target.value)}
                      className="w-full text-xs font-bold py-2.5 px-3 bg-slate-50 border border-slate-200/60 rounded-xl outline-none"
                    >
                      <option value="">Buscar distribuidor...</option>
                      {wholesalers.map(w => (
                        <option key={w.id} value={w.id}>
                          {w.storeName} ({w.balance} cr)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400">Cantidad</label>
                    <input
                      type="number" min={1}
                      value={grantAmount}
                      onChange={(e) => setGrantAmount(Number(e.target.value))}
                      className="w-full text-xs font-bold py-2.5 px-3 bg-slate-50 border border-slate-200/60 rounded-xl outline-none"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400">Motivo</label>
                    <input
                      type="text"
                      value={grantReason}
                      onChange={(e) => setGrantReason(e.target.value)}
                      placeholder="Compensación, Bonus..."
                      className="w-full text-xs font-bold py-2.5 px-3 bg-slate-50 border border-slate-200/60 rounded-xl outline-none"
                      required
                    />
                  </div>
                </div>

                <RCButton type="submit" disabled={grantLoading} className="w-full text-xs font-bold py-2.5">
                  {grantLoading ? 'Acreditando...' : 'Confirmar Acreditación'}
                </RCButton>
              </form>
            )}

            {/* FORMULARIO POR ROL */}
            {activeGrantTab === 'role' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setGrantRoleLoading(true);
                  setGrantRoleError(null);
                  setGrantRoleSuccess(null);
                  try {
                    const res = await grantCreditsByRole({
                      role: grantRoleTarget,
                      amount: grantRoleAmount,
                      reason: grantRoleReason,
                    });
                    if (res.success) {
                      setGrantRoleSuccess(`¡�?xito! Se acreditaron ${grantRoleAmount} cr. a ${res.successCount} usuarios.`);
                      setGrantRoleReason('');
                    } else {
                      setGrantRoleError(res.error || 'Error al regalar créditos.');
                    }
                  } catch (err: any) {
                    setGrantRoleError(err.message || 'Error de conexión.');
                  } finally {
                    setGrantRoleLoading(false);
                  }
                }}
                className="space-y-4"
              >
                {grantRoleSuccess && <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 text-[11px] p-3 rounded-xl">{grantRoleSuccess}</div>}
                {grantRoleError && <div className="bg-rose-50 border border-rose-100 text-rose-700 text-[11px] p-3 rounded-xl">{grantRoleError}</div>}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400">Grupo de Rol</label>
                    <select
                      value={grantRoleTarget}
                      onChange={(e) => setGrantRoleTarget(e.target.value as any)}
                      className="w-full text-xs font-bold py-2.5 px-3 bg-slate-50 border border-slate-200/60 rounded-xl outline-none"
                    >
                      <option value="MAYORISTA">Mayoristas</option>
                      <option value="MINORISTA">Minoristas</option>
                      <option value="FABRICA">Fábricas</option>
                      <option value="TODOS">Todos los usuarios</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400">Cantidad</label>
                    <input
                      type="number" min={1}
                      value={grantRoleAmount}
                      onChange={(e) => setGrantRoleAmount(Number(e.target.value))}
                      className="w-full text-xs font-bold py-2.5 px-3 bg-slate-50 border border-slate-200/60 rounded-xl outline-none"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400">Motivo</label>
                    <input
                      type="text"
                      value={grantRoleReason}
                      onChange={(e) => setGrantRoleReason(e.target.value)}
                      placeholder="Bonus bienvenida, promoción..."
                      className="w-full text-xs font-bold py-2.5 px-3 bg-slate-50 border border-slate-200/60 rounded-xl outline-none"
                      required
                    />
                  </div>
                </div>

                <RCButton type="submit" disabled={grantRoleLoading} className="w-full text-xs font-bold py-2.5 bg-emerald-600 hover:bg-emerald-700">
                  {grantRoleLoading ? 'Regalando...' : `Regalar a todos los de Rol: ${grantRoleTarget}`}
                </RCButton>
              </form>
            )}

            {/* FORMULARIO POR PROVINCIA */}
            {activeGrantTab === 'province' && (
              <form onSubmit={handleGrantCreditsByProvince} className="space-y-4">
                {grantProvinceSuccess && <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 text-[11px] p-3 rounded-xl">{grantProvinceSuccess}</div>}
                {grantProvinceError && <div className="bg-rose-50 border border-rose-100 text-rose-700 text-[11px] p-3 rounded-xl">{grantProvinceError}</div>}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400">Provincia</label>
                    <select
                      value={grantProvinceTarget}
                      onChange={(e) => setGrantProvinceTarget(e.target.value)}
                      className="w-full text-xs font-bold py-2.5 px-3 bg-slate-50 border border-slate-200/60 rounded-xl outline-none"
                    >
                      <option value="">Seleccionar provincia...</option>
                      {provinces.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400">Cantidad</label>
                    <input
                      type="number" min={1}
                      value={grantProvinceAmount}
                      onChange={(e) => setGrantProvinceAmount(Number(e.target.value))}
                      className="w-full text-xs font-bold py-2.5 px-3 bg-slate-50 border border-slate-200/60 rounded-xl outline-none"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400">Motivo</label>
                    <input
                      type="text"
                      value={grantProvinceReason}
                      onChange={(e) => setGrantProvinceReason(e.target.value)}
                      placeholder="Promo regional, incentivo..."
                      className="w-full text-xs font-bold py-2.5 px-3 bg-slate-50 border border-slate-200/60 rounded-xl outline-none"
                      required
                    />
                  </div>
                </div>

                <RCButton type="submit" disabled={grantProvinceLoading} className="w-full text-xs font-bold py-2.5 bg-amber-500 hover:bg-amber-600 text-white border-none">
                  {grantProvinceLoading ? 'Regalando...' : 'Regalar a todos en la Provincia'}
                </RCButton>
              </form>
            )}
          </div>
        </section>

        {/* Flujo de Créditos (Gráfico) */}
        <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-primary">Flujo de Créditos</h3>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Volumen agregado del filtro actual</p>
          </div>
          
          <div className="h-44 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsBarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 700 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 9, fontWeight: 700 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: '8px' }} />
                <Bar dataKey="valor" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </RechartsBarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Configurar paquetes */}
        <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-4">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-primary">Configurar Paquetes</h3>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Gestión de precios de venta</p>
          </div>

          {pkgSuccess && <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 text-[11px] p-3.5 rounded-xl">{pkgSuccess}</div>}
          {pkgError && <div className="bg-rose-50 border border-rose-100 text-rose-700 text-[11px] p-3.5 rounded-xl">{pkgError}</div>}

          <form onSubmit={handleSavePackage} className="space-y-4 bg-slate-50/55 p-4 rounded-xl border border-slate-100">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              {editingPackageId ? 'ñ️ Editar Paquete' : '�z. Crear Paquete'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={packageName}
                onChange={(e) => setPackageName(e.target.value)}
                placeholder="Nombre"
                className="text-xs font-bold py-3 px-3.5 min-h-[44px] bg-white border border-slate-200 rounded-lg outline-none w-full"
                required
              />
              <input
                type="number"
                value={packageCredits || ''}
                onChange={(e) => setPackageCredits(Number(e.target.value))}
                placeholder="Créditos"
                className="text-xs font-bold py-3 px-3.5 min-h-[44px] bg-white border border-slate-200 rounded-lg outline-none w-full"
                required
              />
              <input
                type="number"
                value={packagePrice || ''}
                onChange={(e) => setPackagePrice(Number(e.target.value))}
                placeholder="Precio ARS"
                className="text-xs font-bold py-3 px-3.5 min-h-[44px] bg-white border border-slate-200 rounded-lg outline-none w-full"
                required
              />
              <input
                type="number"
                value={packageBonus || ''}
                onChange={(e) => setPackageBonus(Number(e.target.value))}
                placeholder="Bonus"
                className="text-xs font-bold py-3 px-3.5 min-h-[44px] bg-white border border-slate-200 rounded-lg outline-none w-full"
              />
            </div>

            <div className="flex justify-between items-center pt-2">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-500 cursor-pointer min-h-[44px] py-2 px-1">
                <input 
                  type="checkbox"
                  checked={packageActive}
                  onChange={(e) => setPackageActive(e.target.checked)}
                  className="rounded border-slate-300 text-primary focus:ring-primary/45 w-5 h-5"
                /> Activo
              </label>

              <button
                type="submit"
                disabled={pkgLoading}
                className="bg-primary hover:bg-primary/95 text-white font-black uppercase tracking-wider text-xs py-3 px-6 min-h-[44px] rounded-lg transition-all flex items-center justify-center"
              >
                Guardar
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Tabla de Auditoría con Paginación */}
      <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-primary">Auditoría de Transacciones</h3>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Detalle global histórico de movimientos</p>
          </div>

          {/* Filtros */}
          <div className="flex gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text"
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                placeholder="Buscar..."
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs font-bold w-36 focus:border-primary"
              />
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs font-bold"
            >
              <option value="all">Tipo...</option>
              <option value="purchase">Compras</option>
              <option value="consumption">Consumos</option>
              <option value="admin_grant">Manual / Admin</option>
              <option value="welcome_bonus">Bienvenida</option>
            </select>
          </div>
        </div>

        {/* Tabla (Desktop) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs font-bold text-slate-500">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400 text-left">
                <th className="pb-3">Fecha</th>
                <th className="pb-3">Mayorista</th>
                <th className="pb-3">Monto</th>
                <th className="pb-3">Saldo</th>
                <th className="pb-3">Descripción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedTransactions.map(t => (
                <tr key={t.id} className="hover:bg-slate-50/55 transition-colors">
                  <td className="py-3 text-[10px] font-bold text-slate-400">
                    {new Date(t.createdAt).toLocaleDateString('es-AR')}
                  </td>
                  <td className="py-3 text-slate-800 font-bold">{t.storeName}</td>
                  <td className={`py-3 font-black ${t.amount >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                    {t.amount >= 0 ? `+${t.amount}` : t.amount}
                  </td>
                  <td className="py-3 text-slate-700">{t.balanceAfter} cr</td>
                  <td className="py-3 text-slate-500 font-semibold">{t.description}</td>
                </tr>
              ))}
              {paginatedTransactions.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-300 font-bold uppercase tracking-wider">
                    Sin transacciones registradas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Tarjetas (Mobile) */}
        <div className="md:hidden space-y-3">
          {paginatedTransactions.map(t => (
            <div key={t.id} className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col gap-2 text-xs">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-slate-800">{t.storeName}</h4>
                  <p className="text-[10px] text-slate-400 font-bold">{new Date(t.createdAt).toLocaleDateString('es-AR')}</p>
                </div>
                <span className={`font-black ${t.amount >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                  {t.amount >= 0 ? `+${t.amount}` : t.amount} cr
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-semibold pt-2 border-t border-slate-200/60 flex justify-between items-center">
                <span className="truncate max-w-[70%]">{t.description}</span>
                <span className="text-slate-400 font-normal flex-shrink-0">Saldo: {t.balanceAfter} cr</span>
              </div>
            </div>
          ))}
          {paginatedTransactions.length === 0 && (
            <div className="text-center py-8 text-slate-300 font-bold uppercase tracking-wider text-xs">
              Sin transacciones registradas.
            </div>
          )}
        </div>

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="flex justify-between items-center pt-4 border-t border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Página {currentPage} de {totalPages} ({filteredTransactions.length} items)
            </span>
            <div className="flex gap-1">
              <RCButton
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="py-1 px-3 rounded-lg"
              >
                <ChevronLeft className="w-4 h-4" />
              </RCButton>
              <RCButton
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="py-1 px-3 rounded-lg"
              >
                <ChevronRight className="w-4 h-4" />
              </RCButton>
            </div>
          </div>
        )}
      </section>

      {/* Listado de Paquetes al final */}
      <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
        <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider mb-4">Paquetes Disponibles</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {packages.map(p => (
            <div key={p.id} className="border border-slate-100 p-4 rounded-xl flex justify-between items-center">
              <div>
                <span className="text-xs font-black text-slate-800 block">{p.name}</span>
                <span className="text-[10px] text-slate-400 font-bold block">{p.credits} créditos (+{p.bonusCredits || 0} bonus)</span>
                <span className="text-xs font-black text-primary mt-1 block">ARS ${p.priceARS.toLocaleString('es-AR')}</span>
              </div>
              <RCButton variant="light" onClick={() => startEditPackage(p)} className="p-2 rounded-lg">
                <Edit className="w-3.5 h-3.5" />
              </RCButton>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

