'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireAuth, requireRole } from '@/lib/auth-helpers';
import { Role } from "@prisma/client";

export async function getRoleAuditData() {
  const session = await requireAuth();
  const userId = session.user.id;
  const role = session.user.role;

  let eventFilter = {};
  let orderFilter = {};

  if (role === 'MINORISTA') {
    eventFilter = { userId };
    orderFilter = { retailerId: userId };
  } else if (role === 'MAYORISTA') {
    eventFilter = { product: { inventory: { some: { wholesalerId: userId } } } };
    orderFilter = { wholesalerId: userId };
  } else if (role === 'FABRICA') {
    eventFilter = { product: { factoryId: userId } };
    orderFilter = { items: { some: { product: { factoryId: userId } } } };
  } else if (role === 'ADMIN') {
    eventFilter = {};
    orderFilter = {};
  }

  const [events, orders] = await Promise.all([
    prisma.analyticsEvent.findMany({
      take: 25,
      where: eventFilter,
      orderBy: { createdAt: 'desc' },
      include: { product: true }
    }),
    prisma.order.findMany({
      take: 25,
      where: orderFilter,
      orderBy: { createdAt: 'desc' },
      include: {
        items: { include: { product: true } }
      }
    })
  ]);

  const views = events.filter(e => e.eventType === 'VIEW').length;
  const inquiries = events.filter(e => e.eventType === 'INQUIRY').length;
  const purchases = orders.length;

  const productStats: Record<string, { name: string, views: number, orders: number }> = {};

  events.filter(e => e.eventType === 'VIEW' && e.product && e.entityId).forEach(e => {
    const id = e.entityId!;
    if (!productStats[id]) productStats[id] = { name: e.product!.name, views: 0, orders: 0 };
    productStats[id].views++;
  });

  orders.forEach(o => {
    o.items.forEach(item => {
      const id = item.productId;
      if (!productStats[id]) {
        productStats[id] = { name: item.product?.name || 'Producto Desconocido', views: 0, orders: 0 };
      }
      productStats[id].orders++;
    });
  });

  const topProducts = Object.values(productStats)
    .map(p => ({
      name: p.name,
      views: p.views,
      effectiveness: p.views > 0 ? p.orders / p.views : 0
    }))
    .sort((a, b) => b.effectiveness - a.effectiveness)
    .slice(0, 10);

  const last7Days = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split('T')[0];
  });

  const dailyActivity = last7Days.map(date => {
    return {
      date: date.split('-').slice(1).join('/'),
      views: events.filter(e => e.eventType === 'VIEW' && e.createdAt.toISOString().startsWith(date)).length,
      orders: orders.filter(o => o.createdAt.toISOString().startsWith(date)).length
    };
  });

  return { views, inquiries, purchases, revenue: 0, topProducts, dailyActivity };
}

export async function trackOfferView(offerId: string) {
  const session = await requireAuth();
  return await prisma.analyticsEvent.create({
    data: {
      eventType: 'VIEW',
      entityType: 'PRODUCT',
      entityId: offerId,
      userId: session.user.id,
      userRole: session.user.role as Role,
    }
  });
}

export async function trackOfferInquiry(offerId: string) {
  const session = await requireAuth();
  return await prisma.analyticsEvent.create({
    data: {
      eventType: 'INQUIRY',
      entityType: 'PRODUCT',
      entityId: offerId,
      userId: session.user.id,
      userRole: session.user.role as Role,
    }
  });
}

export async function trackOfferPurchase(offerId: string, amount: number) {
  const session = await requireAuth();
  return await prisma.analyticsEvent.create({
    data: {
      eventType: 'PURCHASE',
      entityType: 'PRODUCT',
      entityId: offerId,
      userId: session.user.id,
      userRole: session.user.role as Role,
    }
  });
}

/**
 * P27: Algoritmo de TrustScore Avanzado
 * Evalúa dinámicamente la confianza de un comercio basándose en historial real.
 */
export async function calculateNodeTrust(nodeId: string) {
  await requireRole(['ADMIN']);
  try {
    const node = await prisma.userProfile.findUnique({
      where: { id: nodeId },
      include: {
        wholesaleOrders: { take: 100 },
        retailerOrders: { take: 100 }
      }
    });

    if (!node) return 0;

    const allOrders = [...node.wholesaleOrders, ...node.retailerOrders];
    const totalOrders = allOrders.length;
    const completedOrders = allOrders.filter(o => o.status === 'COMPLETADO').length;
    const efficiency = totalOrders > 0 ? (completedOrders / totalOrders) : 1;

    const socialScore = (node.reputationScore / 100);

    const daysActive = Math.floor((new Date().getTime() - node.createdAt.getTime()) / (1000 * 60 * 60 * 24));
    const stability = Math.min(1, daysActive / 90);

    const finalTrust = Math.round(
      (efficiency * 50) +
      (socialScore * 30) +
      (stability * 20)
    );

    await prisma.userProfile.update({
      where: { id: nodeId },
      data: { reputationScore: finalTrust }
    });

    return finalTrust;
  } catch (error: any) {
    return 0;
  }
}

