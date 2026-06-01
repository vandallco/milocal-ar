'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import { LABEL_CLASS, BRAND, CHART_COLORS } from '@/lib/design-tokens';
import { DashboardSkeleton } from '@/components/shared/skeleton';

type Period = '7d' | '30d' | '90d' | '1y';

const COLORS = Object.values(CHART_COLORS);

interface KPIs {
  totalOrders: number;
  completedOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
  revenue: number;
  avgTicket: number;
  totalOrdersAllTime: number;
  revenueGrowth: number;
  conversionRate: number;
  period: string;
}

interface SalesData {
  date: string;
  revenue: number;
  orders: number;
  completed: number;
}

interface TopProduct {
  sku: string;
  name: string;
  totalQty: number;
  totalRevenue: number;
  avgPrice: number;
}

interface CategoryData {
  name: string;
  value: number;
}

interface GeoData {
  province: string;
  count: number;
}

interface TopClient {
  buyerId: string;
  name: string;
  city: string;
  totalSpent: number;
  orderCount: number;
  avgTicket: number;
}

interface Activity {
  id: string;
  type: 'order' | 'movement';
  title: string;
  description: string;
  party: string;
  amount: number;
  status: string;
  timestamp: string;
}

interface WalletStats {
  currentBalance: number;
  totalTopups: number;
  totalPayments: number;
  totalWithdrawals: number;
  topupCount: number;
  paymentCount: number;
  withdrawalCount: number;
  balanceHistory: Array<{ date: string; balance: number }>;
}

export default function AnalyticsView() {
  const [period, setPeriod] = useState<Period>('30d');
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<KPIs | null>(null);
  const [salesData, setSalesData] = useState<SalesData[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryData[]>([]);
  const [geoData, setGeoData] = useState<GeoData[]>([]);
  const [statusData, setStatusData] = useState<{ label: string; count: number; color: string }[]>([]);
  const [topClients, setTopClients] = useState<TopClient[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [walletStats, setWalletStats] = useState<WalletStats | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const actions = [
        { fn: 'getGeneralKPIs', args: { period } },
        { fn: 'getSalesChart', args: { period } },
        { fn: 'getTopProducts', args: {} },
        { fn: 'getCategoryDistribution', args: {} },
        { fn: 'getGeographicDistribution', args: {} },
        { fn: 'getOrderStatusDistribution', args: { period } },
        { fn: 'getTopClients', args: {} },
        { fn: 'getRecentActivity', args: {} },
        { fn: 'getWalletAnalytics', args: {} },
      ];

      const results = await Promise.allSettled(
        actions.map(a =>
          fetch('/api/analytics', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: a.fn, args: a.args }),
          }).then(r => r.json())
        )
      );

      results.forEach((res, idx) => {
        if (res.status === 'fulfilled' && res.value.success) {
          const data = res.value;
          switch (idx) {
            case 0: setKpis(data.kpis); break;
            case 1: setSalesData(data.chartData || []); break;
            case 2: setTopProducts(data.products || []); break;
            case 3: setCategoryData(data.distribution || []); break;
            case 4: setGeoData(data.distribution || []); break;
            case 5: setStatusData(data.distribution || []); break;
            case 6: setTopClients(data.clients || []); break;
            case 7: setActivity(data.activity || []); break;
            case 8: setWalletStats(data.walletStats); break;
          }
        } else {
          if (process.env.NODE_ENV === 'development') {
            console.warn(`Error loading analytics component ${idx}:`, res.status === 'rejected' ? res.reason : 'API failed');
          }
        }
      });
    } catch (e) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error loading analytics:', e);
      }
    }
    setLoading(false);
  }, [period]);

  useEffect(() => { 
    loadAll(); 
  }, [loadAll]);

  const periodLabel: Record<Period, string> = { '7d': '7 días', '30d': '30 días', '90d': '90 días', '1y': '1 año' };

  const tooltipStyle = { background: BRAND.navy, border: '1px solid #1e293b', borderRadius: '12px', fontSize: '12px', color: '#fff' };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-slate-900 text-2xl md:text-3xl font-black tracking-tight">Estadísticas</h1>
          <p className="text-slate-500 text-sm mt-1">Panel de análisis de tu negocio</p>
        </div>
        <div className="flex bg-slate-100 rounded-xl p-1 gap-1">
          {(['7d', '30d', '90d', '1y'] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-xl text-xs font-bold tracking-widest transition-all ${
                period === p
                  ? 'bg-[#7CB9E8] text-white shadow-lg'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-white'
              }`}
              aria-label={`Ver estadísticas de ${periodLabel[p]}`}
            >
              {periodLabel[p]}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      {kpis && <KPIGrid kpis={kpis} />}

      {/* Gráficos principales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ventas */}
        <div className="bg-white rounded-modal p-6 shadow-sm border border-slate-100">
          <h3 className="text-slate-900 font-black text-lg tracking-tight mb-4">Ventas por período</h3>
          {salesData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={salesData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={BRAND.sky} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={BRAND.sky} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 10 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`$${v.toLocaleString('es-AR')}`, 'Ingresos']} />
                <Area type="monotone" dataKey="revenue" stroke={BRAND.sky} fill="url(#colorRevenue)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : <EmptyState msg="Sin datos de ventas en este período" />}
        </div>

        {/* Estado de pedidos */}
        <div className="bg-white rounded-modal p-6 shadow-sm border border-slate-100">
          <h3 className="text-slate-900 font-black text-lg tracking-tight mb-4">Estado de pedidos</h3>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="count" nameKey="label">
                  {statusData.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <EmptyState msg="Sin datos de pedidos" />}
        </div>

        {/* Categorías */}
        <div className="bg-white rounded-modal p-6 shadow-sm border border-slate-100">
          <h3 className="text-slate-900 font-black text-lg tracking-tight mb-4">Distribución por categoría</h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" outerRadius={100} dataKey="value" nameKey="name"
                  label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {categoryData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`$${v.toLocaleString('es-AR')}`, 'Ventas']} />
              </PieChart>
            </ResponsiveContainer>
          ) : <EmptyState msg="Sin datos de categorías" />}
        </div>

         {/* Top Productos */}
        <div className="bg-white rounded-modal p-6 shadow-sm border border-slate-100">
          <h3 className="text-slate-900 font-black text-lg tracking-tight mb-4">Top Productos</h3>
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
            {topProducts.length > 0 ? (topProducts as TopProduct[]).slice(0, 8).map((p, idx) => (
              <div key={p.sku} className="flex items-center gap-3 bg-slate-50 rounded-2xl p-3">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black ${idx < 3 ? 'bg-[#7CB9E8] text-white' : 'bg-slate-200 text-slate-600'}`}>
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-slate-900 text-sm font-bold truncate">{p.name}</div>
                  <div className="text-slate-400 text-[10px]">{p.totalQty} unidades</div>
                </div>
                <div className="text-emerald-600 text-sm font-black">${p.totalRevenue.toLocaleString('es-AR')}</div>
              </div>
            )) : <EmptyState msg="Sin datos de productos" />}
          </div>
        </div>

        {/* Distribución geográfica */}
        <div className="bg-white rounded-modal p-6 shadow-sm border border-slate-100">
          <h3 className="text-slate-900 font-black text-lg tracking-tight mb-4">Distribución geográfica</h3>
          {geoData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={geoData.slice(0, 10)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="province" stroke="#94a3b8" tick={{ fontSize: 10 }} width={100} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" fill={BRAND.sky} radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyState msg="Sin datos geográficos" />}
        </div>

        {/* Pedidos por día */}
        <div className="bg-white rounded-modal p-6 shadow-sm border border-slate-100">
          <h3 className="text-slate-900 font-black text-lg tracking-tight mb-4">Pedidos por día</h3>
          {salesData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={salesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="orders" fill="#10b981" radius={[6, 6, 0, 0]} name="Total" />
                <Bar dataKey="completed" fill={BRAND.sky} radius={[6, 6, 0, 0]} name="Completados" />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyState msg="Sin datos de pedidos" />}
        </div>
      </div>

      {/* Top Clientes */}
      {topClients.length > 0 && (
        <div className="bg-white rounded-modal p-6 shadow-sm border border-slate-100">
          <h3 className="text-slate-900 font-black text-lg tracking-tight mb-4">Top Clientes</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left text-[10px] font-bold tracking-widest text-slate-400 pb-3 pl-3">#</th>
                  <th className="text-left text-[10px] font-bold tracking-widest text-slate-400 pb-3">Cliente</th>
                  <th className="text-left text-[10px] font-bold tracking-widest text-slate-400 pb-3">Ciudad</th>
                  <th className="text-right text-[10px] font-bold tracking-widest text-slate-400 pb-3">Pedidos</th>
                  <th className="text-right text-[10px] font-bold tracking-widest text-slate-400 pb-3">Total</th>
                  <th className={`text-left ${LABEL_CLASS} text-slate-400 pb-3 pr-3`}>Ticket Prom.</th>
                </tr>
              </thead>
              <tbody>
                {(topClients as TopClient[]).map((c, idx) => (
                  <tr key={c.buyerId} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                    <td className="py-3 pl-3">
                      <span className={`w-7 h-7 rounded-lg inline-flex items-center justify-center text-xs font-black ${idx < 3 ? 'bg-[#7CB9E8] text-white' : 'bg-slate-100 text-slate-500'}`}>
                        {idx + 1}
                      </span>
                    </td>
                    <td className="py-3 text-slate-900 font-bold text-sm">{c.name}</td>
                    <td className="py-3 text-slate-400 text-sm">{c.city}</td>
                    <td className="py-3 text-right text-slate-900 font-bold text-sm">{c.orderCount}</td>
                    <td className="py-3 text-right text-emerald-600 font-black text-sm">${c.totalSpent.toLocaleString('es-AR')}</td>
                    <td className="py-3 pr-3 text-right text-[#7CB9E8] font-bold text-sm">${c.avgTicket.toLocaleString('es-AR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Wallet Analytics */}
      {walletStats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-modal p-6 shadow-sm border border-slate-100">
            <h3 className="text-slate-900 font-black text-lg tracking-tight mb-4">Billetera �?" Resumen</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 rounded-2xl p-4">
                <div className="text-[10px] font-bold tracking-widest text-slate-400 mb-1">BALANCE ACTUAL</div>
                <div className="text-2xl font-black text-slate-900">${walletStats.currentBalance.toLocaleString('es-AR')}</div>
              </div>
              <div className="bg-emerald-50 rounded-2xl p-4">
                <div className={`${LABEL_CLASS} text-emerald-600 mb-1`}>CARGAS</div>
                <div className="text-lg font-black text-emerald-600">${walletStats.totalTopups.toLocaleString('es-AR')}</div>
                <div className="text-[10px] text-slate-400">{walletStats.topupCount} ops</div>
              </div>
              <div className="bg-[#F0F7FF] rounded-2xl p-4">
                <div className={`${LABEL_CLASS} text-[#7CB9E8] mb-1`}>PAGOS</div>
                <div className="text-lg font-black text-[#7CB9E8]">${walletStats.totalPayments.toLocaleString('es-AR')}</div>
                <div className="text-[10px] text-slate-400">{walletStats.paymentCount} ops</div>
              </div>
              <div className="bg-amber-50 rounded-2xl p-4">
                <div className={`${LABEL_CLASS} text-amber-600 mb-1`}>RETIROS</div>
                <div className="text-lg font-black text-amber-600">${walletStats.totalWithdrawals.toLocaleString('es-AR')}</div>
                <div className="text-[10px] text-slate-400">{walletStats.withdrawalCount} ops</div>
              </div>
            </div>
          </div>

          {walletStats.balanceHistory && walletStats.balanceHistory.length > 0 && (
            <div className="bg-white rounded-modal p-6 shadow-sm border border-slate-100">
              <h3 className="text-slate-900 font-black text-lg tracking-tight mb-4">Evolución del balance</h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={walletStats.balanceHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 10 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`$${v.toLocaleString('es-AR')}`, 'Balance']} />
                  <Line type="monotone" dataKey="balance" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Actividad Reciente */}
      <div className="bg-white rounded-modal p-6 shadow-sm border border-slate-100">
        <h3 className="text-slate-900 font-black text-lg tracking-tight mb-4">Actividad reciente</h3>
        <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
          {activity.length > 0 ? (activity as Activity[]).map(a => (
            <div key={a.id} className="flex items-center gap-4 bg-slate-50 rounded-2xl p-4 hover:bg-slate-100 transition-colors">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${
                a.status === 'COMPLETADO' ? 'bg-emerald-100' :
                a.status === 'CANCELLED' ? 'bg-red-100' :
                a.status === 'SHIPPED' ? 'bg-[#F0F7FF]' :
                'bg-amber-100'
              }`}>
                {a.status === 'COMPLETADO' ? 'ño.' : a.status === 'CANCELLED' ? 'ÑO' : a.status === 'SHIPPED' ? '�Y"�' : '⏳'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-slate-900 text-sm font-bold">{a.title}</div>
                <div className="text-slate-400 text-xs truncate">{a.description} �?" {a.party}</div>
              </div>
              <div className="text-right">
                <div className="text-slate-900 font-black text-sm">${a.amount.toLocaleString('es-AR')}</div>
                <div className="text-slate-400 text-[10px]">{new Date(a.timestamp).toLocaleDateString('es-AR')}</div>
              </div>
            </div>
          )) : <EmptyState msg="Sin actividad reciente" />}
        </div>
      </div>
    </div>
  );
}

/* ==========================================
   KPI GRID
   ========================================== */
function KPIGrid({ kpis }: { kpis: KPIs }) {
  const cards = [
    { label: 'Ingresos', value: `$${kpis.revenue.toLocaleString('es-AR')}`, sub: `${kpis.revenueGrowth >= 0 ? '+' : ''}${kpis.revenueGrowth}% vs anterior`, color: kpis.revenueGrowth >= 0 ? 'emerald' : 'red', icon: '💰' },
    { label: 'Pedidos', value: kpis.totalOrders.toLocaleString(), sub: `${kpis.completedOrders} completados`, color: 'sky', icon: '📦' },
    { label: 'Ticket Prom.', value: `$${kpis.avgTicket.toLocaleString('es-AR')}`, sub: `${kpis.totalOrdersAllTime} pedidos total`, color: 'violet', icon: '🏷️' },
    { label: 'Conversión', value: `${kpis.conversionRate}%`, sub: `${kpis.pendingOrders} pend · ${kpis.cancelledOrders} canc`, color: 'amber', icon: '📊' },
  ];

  const colorMap: Record<string, { bg: string; text: string; sub: string }> = {
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-700', sub: 'text-emerald-500' },
    red: { bg: 'bg-red-50', text: 'text-red-700', sub: 'text-red-500' },
    sky: { bg: 'bg-[#F0F7FF]', text: 'text-[#00275B]', sub: 'text-[#7CB9E8]' },
    violet: { bg: 'bg-violet-50', text: 'text-violet-700', sub: 'text-violet-500' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-700', sub: 'text-amber-500' },
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map((card) => {
        const colors = colorMap[card.color];
        return (
          <div key={card.label} className={`${colors.bg} rounded-modal p-5 border border-white`}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">{card.icon}</span>
              <span className={`${LABEL_CLASS} text-slate-500`}>{card.label}</span>
            </div>
            <div className={`text-2xl font-black tracking-tight ${colors.text}`}>{card.value}</div>
            <div className={`text-xs mt-1 ${colors.sub}`}>{card.sub}</div>
          </div>
        );
      })}
    </div>
  );
}

/* ==========================================
   EMPTY STATE
   ========================================== */
function EmptyState({ msg }: { msg: string }) {
  return (
    <div className="flex items-center justify-center h-[200px]">
      <div className="text-center">
        <div className="text-3xl mb-2">�Y"S</div>
        <p className="text-slate-400 text-sm">{msg}</p>
        <p className="text-slate-300 text-xs mt-1">Los datos aparecerán cuando haya actividad</p>
      </div>
    </div>
  );
}

