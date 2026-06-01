'use server';

import { requireAuth } from '@/lib/auth-helpers';
import { prisma } from '@/lib/dal/catalog';
import { paginate } from '@/lib/dal/pagination';
import { Prisma, OrderStatus } from '@prisma/client';
import { getCache, setCache } from "@/lib/redis";


// ==========================================
// KPIs GENERALES
// ==========================================

export async function getGeneralKPIs(period: '7d' | '30d' | '90d' | '1y' = '30d') {
  try {
    const session = await requireAuth();
    if (!session?.user?.id) return { success: false, error: 'Sesión no válida' };
    
    const { startDate } = getDateRange(period);
    const userId = session.user.id;
    const role = session.user.role;

    // Construir where según rol
    const orderWhere: Prisma.OrderWhereInput = {};
    if (role === 'MAYORISTA') orderWhere.wholesalerId = userId;
    if (role === 'MINORISTA') orderWhere.retailerId = userId;
    if (role === 'FABRICA') orderWhere.wholesalerId = userId;

    const timeFiltered = { ...orderWhere, createdAt: { gte: startDate } };

    const [
      totalOrders,
      completedOrders,
      pendingOrders,
      cancelledOrders,
      revenueResult,
      avgTicketResult,
      totalOrdersAllTime,
    ] = await Promise.all([
      prisma.order.count({ where: timeFiltered }),
      prisma.order.count({ where: { ...timeFiltered, status: 'COMPLETADO' } }),
      prisma.order.count({ where: { ...timeFiltered, status: { in: ['PENDING', 'ACCEPTED', 'SENADO', 'EN_CAMINO', 'EN_LOCAL'] } } }),
      prisma.order.count({ where: { ...timeFiltered, status: 'CANCELLED' } }),
      prisma.order.aggregate({
        where: { ...timeFiltered, status: { in: ['ACCEPTED', 'EN_CAMINO', 'EN_LOCAL', 'COMPLETADO', 'COMPLETADO'] } },
        _sum: { totalAmount: true },
      }),
      prisma.order.aggregate({
        where: { ...timeFiltered, status: 'COMPLETADO' },
        _avg: { totalAmount: true },
      }),
      prisma.order.count({ where: orderWhere }),
    ]);

    // Crecimiento vs período anterior
    const { startDate: prevStart } = getPreviousPeriod(period);
    const prevRevenue = await prisma.order.aggregate({
      where: {
        ...orderWhere,
        status: { in: ['ACCEPTED', 'EN_CAMINO', 'EN_LOCAL', 'COMPLETADO', 'COMPLETADO'] },
        createdAt: { gte: prevStart, lt: startDate },
      },
      _sum: { totalAmount: true },
    });

    const currentRevenue = Number(revenueResult._sum.totalAmount || 0);
    const previousRevenue = Number(prevRevenue._sum.totalAmount || 0);
    const revenueGrowth = previousRevenue > 0
      ? Math.round(((currentRevenue - previousRevenue) / previousRevenue) * 100)
      : 0;

    // Tasa de conversión
    const conversionRate = totalOrders > 0
      ? Math.round((completedOrders / totalOrders) * 100)
      : 0;

    return {
      success: true,
      kpis: {
        totalOrders,
        completedOrders,
        pendingOrders,
        cancelledOrders,
        revenue: currentRevenue,
        avgTicket: Number(avgTicketResult._avg?.totalAmount || 0),
        totalOrdersAllTime,
        revenueGrowth,
        conversionRate,
        period,
      },
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ==========================================
// GR�f FICO DE VENTAS POR D�f A (últimos N días)
// ==========================================

export async function getSalesChart(period: '7d' | '30d' | '90d' | '1y' = '30d', cursor?: string, take: number = 365) {
  try {
    const session = await requireAuth();
    if (!session || !session.user) return { success: false, error: 'Sesión no válida' };
    
    const { startDate } = getDateRange(period);
    const userId = session.user.id;
    const role = session.user.role;

    const orderWhere: Prisma.OrderWhereInput = {
      createdAt: { gte: startDate },
      status: { in: ['ACCEPTED', 'EN_CAMINO', 'EN_LOCAL', 'COMPLETADO', 'COMPLETADO'] },
    };
    if (role === 'MAYORISTA' || role === 'FABRICA') orderWhere.wholesalerId = userId;
    if (role === 'MINORISTA') orderWhere.retailerId = userId;

    const { data: orders, nextCursor, hasMore } = await paginate<any>(
      prisma.order,
      {
        where: orderWhere,
        take,
        select: {
          totalAmount: true,
          createdAt: true,
          status: true,
          id: true,
        },
        orderBy: { id: 'asc' },
      },
      cursor
    );

    // Agrupar por período
    const grouped: Record<string, { date: string; revenue: number; orders: number; completed: number }> = {};

    orders.forEach(order => {
      const key = formatDateKey(order.createdAt, period);
      if (!grouped[key]) {
        grouped[key] = { date: key, revenue: 0, orders: 0, completed: 0 };
      }
      grouped[key].revenue += Number(order.totalAmount || 0);
      grouped[key].orders += 1;
      if (order.status === 'COMPLETADO') grouped[key].completed += 1;
    });

    const chartData = Object.values(grouped).map(item => ({
      ...item,
      revenue: Math.round(item.revenue * 100) / 100,
    }));

    return { success: true, chartData, nextCursor, hasMore };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ==========================================
// TOP PRODUCTOS M�f S VENDIDOS
// ==========================================

export async function getTopProducts(limit: number = 10, cursor?: string, take: number = 100) {
  try {
    const session = await requireAuth();
    if (!session || !session.user) return { success: false, error: 'Sesión no válida' };
    
    const userId = session.user.id;
    const cacheKey = `top_products:${userId}:${limit}:${cursor || 'none'}:${take}`;
    const cached = await getCache<any>(cacheKey);
    if (cached) return cached;

    const role = session.user.role;

    const orderWhere: Prisma.OrderWhereInput = {};
    if (role === 'MAYORISTA' || role === 'FABRICA') orderWhere.wholesalerId = userId;
    if (role === 'MINORISTA') orderWhere.retailerId = userId;

    const { data: items, nextCursor, hasMore } = await paginate<any>(
      prisma.orderItem,
      {
        where: {
          order: {
            ...orderWhere,
            status: { in: ['ACCEPTED', 'EN_CAMINO', 'EN_LOCAL', 'COMPLETADO', 'COMPLETADO'] },
          },
        },
        take,
        include: { product: true },
        orderBy: { id: 'asc' }
      },
      cursor
    );

    // Agrupar por producto
    const productMap: Record<string, { name: string; sku: string; totalQty: number; totalRevenue: number }> = {};

    items.forEach(item => {
      const key = item.product.sku || item.product.name || 'unknown';
      if (!productMap[key]) {
        productMap[key] = {
          name: item.product.name || 'Sin nombre',
          sku: key,
          totalQty: 0,
          totalRevenue: 0,
        };
      }
      productMap[key].totalQty += item.quantity;
      productMap[key].totalRevenue += Number(item.unitPrice) * item.quantity;
    });

    const sorted = Object.values(productMap)
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, limit)
      .map(p => ({
        ...p,
        totalRevenue: Math.round(p.totalRevenue * 100) / 100,
        avgPrice: Math.round((p.totalRevenue / (p.totalQty || 1)) * 100) / 100,
      }));

    const result = { success: true, products: sorted, nextCursor, hasMore };
    await setCache(cacheKey, result, 3600); // 1 hora
    return result;
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ==========================================
// DISTRIBUCI�"N POR CATEGOR�f A
// ==========================================

export async function getCategoryDistribution(cursor?: string, take: number = 100) {
  try {
    const session = await requireAuth();
    if (!session || !session.user) return { success: false, error: 'Sesión no válida' };

    const userId = session.user.id;
    const role = session.user.role;

    const orderWhere: Prisma.OrderWhereInput = {};
    if (role === 'MAYORISTA' || role === 'FABRICA') orderWhere.wholesalerId = userId;
    if (role === 'MINORISTA') orderWhere.retailerId = userId;

    const { data: items, nextCursor, hasMore } = await paginate<any>(
      prisma.orderItem,
      {
        where: {
          order: {
            ...orderWhere,
            status: { in: ['ACCEPTED', 'EN_CAMINO', 'EN_LOCAL', 'COMPLETADO', 'COMPLETADO'] },
          },
        },
        take,
        include: {
          product: {
            include: { category: true }
          }
        },
        orderBy: { id: 'asc' }
      },
      cursor
    );

    const categoryMap: Record<string, number> = {};
    items.forEach(item => {
      const category = item.product.category?.name || 'Otros';
      categoryMap[category] = (categoryMap[category] || 0) + (item.quantity * Number(item.unitPrice));
    });

    const distribution = Object.entries(categoryMap)
      .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);

    return { success: true, distribution, nextCursor, hasMore };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ==========================================
// DISTRIBUCI�"N GEOGR�f FICA
// ==========================================

export async function getGeographicDistribution() {
  try {
    const session = await requireAuth();
    if (!session || !session.user) return { success: false, error: 'Sesión no válida' };

    const userId = session.user.id;
    const role = session.user.role;

    let profiles: any[];
    if (role === 'MAYORISTA' || role === 'FABRICA') {
      const orders = await prisma.order.findMany({
        where: { wholesalerId: userId, status: 'COMPLETADO' },
        select: { retailerId: true },
        distinct: ['retailerId'],
      });
      const buyerIds = orders.map(o => o.retailerId).filter((id): id is string => id !== null);
      profiles = await prisma.userProfile.findMany({
        where: { id: { in: buyerIds } },
        include: { province: true },
      });
    } else {
      const orders = await prisma.order.findMany({
        where: { retailerId: userId, status: 'COMPLETADO' },
        select: { wholesalerId: true },
        distinct: ['wholesalerId'],
      });
      const sellerIds = orders.map(o => o.wholesalerId).filter((id): id is string => id !== null);
      profiles = await prisma.userProfile.findMany({
        where: { id: { in: sellerIds } },
        include: { province: true },
      });
    }

    const provinceMap: Record<string, number> = {};
    profiles.forEach(p => {
      const prov = (p.province as any)?.name || 'Sin provincia';
      provinceMap[prov] = (provinceMap[prov] || 0) + 1;
    });

    const distribution = Object.entries(provinceMap)
      .map(([province, count]) => ({ province, count }))
      .sort((a, b) => b.count - a.count);

    return { success: true, distribution };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ==========================================
// DISTRIBUCI�"N DE ESTADOS DE PEDIDOS
// ==========================================

export async function getOrderStatusDistribution(period: '7d' | '30d' | '90d' | '1y' = '30d') {
  try {
    const session = await requireAuth();
    if (!session || !session.user) return { success: false, error: 'Sesión no válida' };

    const { startDate } = getDateRange(period);
    const userId = session.user.id;
    const role = session.user.role;

    const orderWhere: Prisma.OrderWhereInput = {
      createdAt: { gte: startDate },
    };
    if (role === 'MAYORISTA' || role === 'FABRICA') orderWhere.wholesalerId = userId;
    if (role === 'MINORISTA') orderWhere.retailerId = userId;

    const statusCounts = await prisma.order.groupBy({
      by: ['status'],
      where: orderWhere,
      _count: { id: true },
    });

    const colors: Record<string, string> = {
      PENDING: '#f59e0b',
      ACCEPTED: '#3b82f6',
      SENADO: '#6366f1',
      EN_CAMINO: '#8b5cf6',
      EN_LOCAL: '#a855f7',
      COMPLETADO: '#10b981',
      DELIVERED: '#059669',
      CANCELLED: '#ef4444',
    };

    const distribution = statusCounts.map(s => ({
      status: s.status,
      count: s._count.id,
      color: colors[s.status] || '#64748b',
      label: statusLabel(s.status),
    }));

    return { success: true, distribution };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ==========================================
// TOP CLIENTES / PROVEEDORES
// ==========================================

export async function getTopClients(limit: number = 10, cursor?: string, take: number = 100) {
  try {
    const session = await requireAuth();
    if (!session || !session.user) return { success: false, error: 'Sesión no válida' };

    const userId = session.user.id;
    const role = session.user.role;

    if (role !== 'MAYORISTA' && role !== 'FABRICA') {
      return { success: false, error: 'Solo disponible para mayoristas y fábricas' };
    }

    const { data: orders, nextCursor, hasMore } = await paginate<any>(
      prisma.order,
      {
        where: {
          wholesalerId: userId,
          status: 'COMPLETADO',
        },
        take,
        select: {
          retailerId: true,
          totalAmount: true,
          id: true,
        },
        orderBy: { id: 'asc' },
      },
      cursor
    );

    const clientMap: Record<string, { buyerId: string; totalSpent: number; orderCount: number }> = {};

    orders.forEach(o => {
      if (!clientMap[o.retailerId]) {
        clientMap[o.retailerId] = { buyerId: o.retailerId, totalSpent: 0, orderCount: 0 };
      }
      clientMap[o.retailerId].totalSpent += Number(o.totalAmount || 0);
      clientMap[o.retailerId].orderCount += 1;
    });

    const clientIds = Object.keys(clientMap);
    const profiles = await prisma.userProfile.findMany({
      take: 100,
      where: { id: { in: clientIds } },
      select: { id: true, storeName: true, city: true },
    });

    const profileMap = Object.fromEntries(profiles.map(p => [p.id, p]));

    const sorted = Object.values(clientMap)
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, limit)
      .map(c => {
        const profile = profileMap[c.buyerId];
        return {
          buyerId: c.buyerId,
          name: profile?.storeName || 'Sin nombre',
          city: profile?.city || '-',
          totalSpent: Math.round(c.totalSpent * 100) / 100,
          orderCount: c.orderCount,
          avgTicket: Math.round((c.totalSpent / c.orderCount) * 100) / 100,
        };
      });

    return { success: true, clients: sorted, nextCursor, hasMore };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ==========================================
// ACTIVIDAD RECIENTE
// ==========================================

export async function getRecentActivity(limit: number = 20, cursor?: string) {
  try {
    const session = await requireAuth();
    if (!session || !session.user) return { success: false, error: 'Sesión no válida' };

    const userId = session.user.id;
    const role = session.user.role;

    const orderWhere: Prisma.OrderWhereInput = {};
    if (role === 'MAYORISTA' || role === 'FABRICA') orderWhere.wholesalerId = userId;
    if (role === 'MINORISTA') orderWhere.retailerId = userId;

    const { data: recentOrders, nextCursor, hasMore } = await paginate<any>(
      prisma.order,
      {
        where: orderWhere,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          retailer: true,
          wholesaler: true,
          items: { include: { product: true } }
        }
      },
      cursor
    );

    const activity = recentOrders.map(o => {
      const otherParty = role === 'MINORISTA' ? o.wholesaler : o.retailer;
      return {
        id: o.id,
        type: 'order' as const,
        title: `Pedido #${o.id.slice(0, 8)}`,
        description: `${o.items?.[0]?.product?.name || 'Producto'}${o.items && o.items.length > 1 ? ` +${o.items.length - 1}` : ''}`,
        party: otherParty?.storeName || '-',
        amount: Number(o.totalAmount || 0),
        status: o.status,
        timestamp: o.createdAt.toISOString(),
      };
    });

    return { success: true, activity, nextCursor, hasMore };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ==========================================
// WALLET STATS
// ==========================================

export async function getWalletAnalytics() {
  try {
    const session = await requireAuth();
    if (!session || !session.user) return { success: false, error: 'Sesión no válida' };

    const userId = session.user.id;

    const wallet = await prisma.wallet.findUnique({
      where: { wholesalerId: userId },
    });

    if (!wallet) return { success: true, walletStats: null };

    const [topups, payments, withdrawals] = await Promise.all([
      prisma.walletMovement.aggregate({
        where: { walletId: wallet.id, type: 'TOPUP' },
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.walletMovement.aggregate({
        where: { walletId: wallet.id, type: 'ORDER_PAYMENT' },
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.walletMovement.aggregate({
        where: { walletId: wallet.id, type: 'WITHDRAWAL' },
        _sum: { amount: true },
        _count: { id: true },
      }),
    ]);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentMovements = await prisma.walletMovement.findMany({
      take: 100,
      where: {
        walletId: wallet.id,
        createdAt: { gte: thirtyDaysAgo },
      },
      select: {
        amount: true,
        type: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const balanceHistory: Array<{ date: string; balance: number }> = [];
    let runningBalance = Number(wallet.balanceArg || 0);
    
    const olderMovements = await prisma.walletMovement.aggregate({
      where: {
        walletId: wallet.id,
        createdAt: { lt: thirtyDaysAgo },
      },
      _sum: { amount: true },
    });
    runningBalance = Number(wallet.balanceArg || 0) - Number(olderMovements._sum.amount || 0);

    recentMovements.forEach(m => {
      const dateKey = m.createdAt.toISOString().slice(0, 10);
      runningBalance += Number(m.amount || 0);
      balanceHistory.push({ date: dateKey, balance: Math.round(runningBalance * 100) / 100 });
    });

    return {
      success: true,
      walletStats: {
        currentBalance: Number(wallet.balanceArg || 0),
        totalTopups: Number(topups._sum.amount || 0),
        totalPayments: Number(payments._sum.amount || 0),
        totalWithdrawals: Number(withdrawals._sum.amount || 0),
        topupCount: topups._count.id,
        paymentCount: payments._count.id,
        withdrawalCount: withdrawals._count.id,
        balanceHistory,
      },
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ==========================================
// HELPERS
// ==========================================

function getDateRange(period: '7d' | '30d' | '90d' | '1y') {
  const now = new Date();
  const startDate = new Date();
  
  switch (period) {
    case '7d': startDate.setDate(startDate.getDate() - 7); break;
    case '30d': startDate.setDate(startDate.getDate() - 30); break;
    case '90d': startDate.setDate(startDate.getDate() - 90); break;
    case '1y': startDate.setFullYear(startDate.getFullYear() - 1); break;
  }

  return { startDate, endDate: now, groupByFormat: period === '1y' ? 'month' : 'day' };
}

function getPreviousPeriod(period: '7d' | '30d' | '90d' | '1y') {
  const { startDate } = getDateRange(period);
  const prevStart = new Date(startDate);
  
  switch (period) {
    case '7d': prevStart.setDate(prevStart.getDate() - 7); break;
    case '30d': prevStart.setDate(prevStart.getDate() - 30); break;
    case '90d': prevStart.setDate(prevStart.getDate() - 90); break;
    case '1y': prevStart.setFullYear(prevStart.getFullYear() - 1); break;
  }

  return { startDate: prevStart };
}

function formatDateKey(date: Date, period: '7d' | '30d' | '90d' | '1y'): string {
  if (period === '1y') {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }
  return date.toISOString().slice(0, 10);
}

function statusLabel(status: OrderStatus): string {
  const labels: Record<OrderStatus, string> = {
    // Estados originales
    PENDING: 'Pendiente',
    ACCEPTED: 'Aceptado',
    SENADO: 'Seña Pagada',
    EN_CAMINO: 'En Camino',
    EN_LOCAL: 'En Local',
    DELIVERED: 'Completado',
    COMPLETADO: 'Completado',
    CANCELLED: 'Cancelado',
    DISPUTED: 'En Disputa',
    pending_minorista: 'Pendiente (Minorista)',
    pending_mayorista: 'Pendiente (Mayorista)',
    confirmed: 'Confirmado',
    rejected: 'Rechazado',
    rated: 'Calificado',
    // Estados Fase 12 (flujo de pagos MP)
    PENDING_PAYMENT: 'Esperando Pago',
    PAYMENT_PROCESSING: 'Procesando Pago',
    PAID: 'Pagado',
    CONFIRMED: 'Confirmado por Vendedor',
    IN_TRANSIT: 'En Tránsito',
    PAYMENT_FAILED: 'Pago Rechazado',
    REFUND_REQUESTED: 'Reembolso Solicitado',
    REFUNDED: 'Reembolsado',
  };
  return labels[status] || status;
}


