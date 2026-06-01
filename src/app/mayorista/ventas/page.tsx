import { requireRole } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import UniversalHeader from '@/components/shared/UniversalHeader';
import { 
  TrendingUp, 
  DollarSign, 
  ShoppingBag, 
  Clock, 
  Award, 
  BarChart2, 
  Calendar 
} from 'lucide-react';

async function getSalesData(wholesalerId: string) {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // 1. KPIs
  const [totalOrders, totalRevenueAgg, avgTicketAgg, pendingOrders] = await Promise.all([
    prisma.order.count({
      where: { 
        wholesalerId, 
        status: { in: ['PAID', 'CONFIRMED', 'IN_TRANSIT', 'COMPLETADO', 'COMPLETADO'] },
        isSubOrder: false // evitar duplicados si hay órdenes padre/hijo, o procesar sólo subórdenes
      },
    }),
    prisma.order.aggregate({
      where: { 
        wholesalerId, 
        status: { in: ['PAID', 'CONFIRMED', 'IN_TRANSIT', 'COMPLETADO', 'COMPLETADO'] } 
      },
      _sum: { totalAmount: true },
    }),
    prisma.order.aggregate({
      where: { 
        wholesalerId, 
        status: { in: ['PAID', 'CONFIRMED', 'IN_TRANSIT', 'COMPLETADO', 'COMPLETADO'] } 
      },
      _avg: { totalAmount: true },
    }),
    prisma.order.count({
      where: { 
        wholesalerId, 
        status: { in: ['PAID', 'CONFIRMED'] } 
      },
    }),
  ]);

  const totalRevenue = Number(totalRevenueAgg._sum?.totalAmount ?? 0);
  const avgTicket = Number(avgTicketAgg._avg?.totalAmount ?? 0);

  // 2. Ventas por día (últimos 30 días) en memoria para robustez
  const salesHistory = await prisma.order.findMany({
    where: {
      wholesalerId,
      status: { in: ['PAID', 'CONFIRMED', 'IN_TRANSIT', 'COMPLETADO', 'COMPLETADO'] },
      createdAt: { gte: thirtyDaysAgo },
    },
    select: {
      createdAt: true,
      totalAmount: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  const salesMap: Record<string, number> = {};
  // Inicializar mapa de últimos 30 días
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = d.toISOString().split('T')[0];
    salesMap[dateStr] = 0;
  }

  // Agrupar órdenes
  salesHistory.forEach(order => {
    const dateStr = new Date(order.createdAt).toISOString().split('T')[0];
    if (salesMap[dateStr] !== undefined) {
      salesMap[dateStr] += Number(order.totalAmount);
    }
  });

  const salesByDay = Object.entries(salesMap).map(([date, revenue]) => {
    const [,, day] = date.split('-');
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const monthIndex = new Date(date).getMonth();
    return {
      label: `${day} ${months[monthIndex]}`,
      revenue,
    };
  });

  // 3. Productos más vendidos
  const topProductsRaw = await prisma.orderItem.groupBy({
    by: ['productId'],
    where: {
      order: {
        wholesalerId,
        status: { in: ['PAID', 'CONFIRMED', 'IN_TRANSIT', 'COMPLETADO', 'COMPLETADO'] },
      },
    },
    _sum: {
      quantity: true,
    },
    orderBy: {
      _sum: {
        quantity: 'desc',
      },
    },
    take: 5,
  });

  const topProducts = await Promise.all(
    topProductsRaw.map(async (item) => {
      const product = await prisma.masterProduct.findUnique({
        where: { id: item.productId },
        select: { name: true, brand: true },
      });
      return {
        name: product?.name || 'Producto Especial',
        brand: product?.brand || 'Sin Marca',
        quantitySold: item._sum?.quantity ?? 0,
      };
    })
  );

  return {
    kpis: {
      totalOrders,
      totalRevenue,
      avgTicket,
      pendingOrders,
    },
    salesByDay,
    topProducts,
  };
}

export default async function VentasPage() {
  // Asegurar rol mayorista
  const session = await requireRole(['MAYORISTA']);
  const data = await getSalesData(session.user.id);

  // Calcular la facturación diaria máxima para escalar gráfico de barras
  const maxRevenue = Math.max(...data.salesByDay.map(d => d.revenue), 1);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <UniversalHeader role="MAYORISTA" userName={session.user.name ?? 'Usuario'} />
      <div className="flex-1 max-w-6xl w-full mx-auto py-8 px-4 space-y-8">
        
        {/* Encabezado */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Panel de Ventas</h1>
            <p className="text-sm text-slate-500 mt-1">
              Monitoreá el rendimiento de tu negocio y la facturación de tus ofertas.
            </p>
          </div>
          <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm flex items-center gap-2 text-xs font-semibold text-slate-600 self-start">
            <Calendar className="w-4 h-4 text-[#FF5C39]" />
            �sltimos 30 Días
          </div>
        </div>

        {/* Tarjetas KPI */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI Facturación */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center flex-shrink-0">
              <DollarSign className="w-6 h-6 text-[#FF5C39]" />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-400 block uppercase tracking-wider">Facturación</span>
              <span className="text-xl font-bold text-slate-800 block mt-0.5">
                ${data.kpis.totalRevenue.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
              </span>
            </div>
          </div>

          {/* KPI Pedidos */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
              <ShoppingBag className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-400 block uppercase tracking-wider">Pedidos</span>
              <span className="text-xl font-bold text-slate-800 block mt-0.5">
                {data.kpis.totalOrders}
              </span>
            </div>
          </div>

          {/* KPI Ticket Promedio */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-6 h-6 text-emerald-500" />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-400 block uppercase tracking-wider">Ticket Promedio</span>
              <span className="text-xl font-bold text-slate-800 block mt-0.5">
                ${data.kpis.avgTicket.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
              </span>
            </div>
          </div>

          {/* KPI Pedidos Pendientes */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
              <Clock className="w-6 h-6 text-amber-500" />
            </div>
            <div>
              <span className="text-xs font-medium text-slate-400 block uppercase tracking-wider">Pendientes de Envío</span>
              <span className="text-xl font-bold text-slate-800 block mt-0.5">
                {data.kpis.pendingOrders}
              </span>
            </div>
          </div>
        </div>

        {/* Gráfico de Barras CSS Seguro para SSR */}
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-[#FF5C39]" />
            <h3 className="font-bold text-slate-800">Facturación Diaria (�sltimos 30 Días)</h3>
          </div>

          <div className="h-64 flex items-end gap-1.5 md:gap-3 pt-6 border-b border-l border-slate-100 px-2 overflow-x-auto select-none">
            {data.salesByDay.map((day, idx) => {
              const pct = (day.revenue / maxRevenue) * 100;
              return (
                <div 
                  key={idx} 
                  className="flex-1 flex flex-col items-center min-w-[20px] group relative"
                >
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 bg-slate-800 text-white text-[10px] font-bold px-2 py-1 rounded shadow-md opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none whitespace-nowrap">
                    ${day.revenue.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                  </div>
                  
                  {/* Barra */}
                  <div 
                    style={{ height: `${Math.max(pct, 2)}%` }}
                    className={`w-full rounded-t-sm transition-all duration-500 ${
                      day.revenue > 0 
                        ? 'bg-gradient-to-t from-[#FF5C39] to-[#FF8C42] hover:opacity-90' 
                        : 'bg-slate-100'
                    }`}
                  />
                  
                  {/* Etiqueta vertical/abreviada */}
                  <span className="text-[9px] text-slate-400 mt-2 font-medium overflow-hidden text-ellipsis whitespace-nowrap w-full text-center">
                    {day.label.split(' ')[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Productos */}
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#FF5C39]" />
            <h3 className="font-bold text-slate-800">Productos Más Vendidos</h3>
          </div>

          {data.topProducts.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              Aún no registrás ventas de productos en los últimos pedidos.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-slate-400 text-xs font-semibold uppercase">
                  <tr>
                    <th className="py-3 px-4 rounded-l-xl">Producto</th>
                    <th className="py-3 px-4">Marca</th>
                    <th className="py-3 px-4 text-right rounded-r-xl">Cantidad Vendida</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.topProducts.map((p, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/55 transition-colors">
                      <td className="py-4 px-4 font-bold text-slate-800">{p.name}</td>
                      <td className="py-4 px-4">{p.brand}</td>
                      <td className="py-4 px-4 text-right font-semibold text-slate-800">
                        {p.quantitySold} unidades
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

