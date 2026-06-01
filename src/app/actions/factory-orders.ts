'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireAuth } from '@/lib/auth-helpers';
import { FactoryOrderStatus } from "@prisma/client";
import { notifyFactoryOrderEvent } from "@/lib/notification-engine";

/**
 * MiLocal.Ar �?" Factory Orders Actions
 * v12.0: Limpieza de dead code, remoción de BOM y corrección de encoding.
 */

async function getSession() {
  return await requireAuth();
}

/**
 * Crear un nuevo pedido de mayorista a fábrica.
 */
export async function createFactoryOrder(data: {
  factoryId: string;
  items: { productId: string; productName: string; quantity: number; unitPrice: number }[];
  notes?: string;
  paymentType: string;
}) {
  const session = await getSession();
  const buyerId = session.user.id;

  if (session.user.role !== 'MAYORISTA') {
    return { success: false, error: "Solo los mayoristas pueden realizar pedidos a fábrica." };
  }

  if (buyerId === data.factoryId) {
    return { success: false, error: "No puedes realizar un pedido a tu propia fábrica." };
  }

  try {
    const factoryProfile = await prisma.userProfile.findUnique({
      where: { id: data.factoryId }
    });
    if (!factoryProfile || factoryProfile.role !== 'FABRICA') {
      return { success: false, error: "El proveedor debe ser una fábrica registrada." };
    }

    // 1. Obtener precios reales de la DB (Validación de Precios)
    const productIds = data.items.map(i => i.productId);
    const dbProducts = await prisma.masterProduct.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, factoryCostPrice: true }
    });

    const validatedItems = data.items.map(item => {
      const p = dbProducts.find(dbP => dbP.id === item.productId);
      if (!p) throw new Error(`Producto ${item.productId} no encontrado.`);
      const price = Number(p.factoryCostPrice || 0);
      return {
        productId: item.productId,
        productName: p.name,
        quantity: item.quantity,
        unitPrice: price
      };
    });

    const totalAmount = validatedItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.factoryOrder.create({
        data: {
          factoryId: data.factoryId,
          buyerId: buyerId,
          totalAmount: totalAmount,
          paymentType: data.paymentType,
          notes: data.notes,
          status: 'PENDING',
          items: {
            create: validatedItems
          }
        },
        include: { items: true }
      });
      return newOrder;
    });

    return { success: true, order: JSON.parse(JSON.stringify(order)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Cambiar el estado de una orden de fábrica.
 */
export async function updateFactoryOrderStatus(factoryOrderId: string, newStatus: FactoryOrderStatus) {
  const session = await getSession();
  const userId = session.user.id;

  try {
    const order = await prisma.factoryOrder.findUnique({
      where: { id: factoryOrderId }
    });

    if (!order) return { success: false, error: "Orden no encontrada." };

    const isFactory = order.factoryId === userId;
    const isBuyer = order.buyerId === userId;

    if (!isFactory && !isBuyer) {
      return { success: false, error: "No tienes permisos sobre esta orden." };
    }

    if (newStatus === 'ACCEPTED' || newStatus === 'IN_PRODUCTION' || newStatus === 'SHIPPED' || newStatus === 'DELIVERED') {
      if (!isFactory) return { success: false, error: "Solo la fábrica puede actualizar el progreso de la orden." };
    }

    if (newStatus === 'CANCELLED') {
      if (order.status !== 'PENDING' && !isFactory) {
        return { success: false, error: "No se puede cancelar una orden que ya ha sido aceptada por la fábrica." };
      }
    }

    const updatedOrder = await prisma.factoryOrder.update({
      where: { id: factoryOrderId },
      data: { status: newStatus }
    });

    await notifyFactoryOrderEvent(
      factoryOrderId,
      newStatus,
      order.factoryId,
      order.buyerId,
      userId
    );

    return { success: true, order: JSON.parse(JSON.stringify(updatedOrder)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Obtener órdenes de fábrica del usuario actual.
 */
export async function getFactoryOrders(role: 'factory' | 'buyer', cursor?: string, take: number = 25) {
  const session = await getSession();
  const userId = session.user.id;

  const where = role === 'factory' ? { factoryId: userId } : { buyerId: userId };

  const orders = await prisma.factoryOrder.findMany({
    where,
    take: take + 1,
    cursor: cursor ? { id: cursor } : undefined,
    skip: cursor ? 1 : 0,
    include: {
      factory: { select: { storeName: true, city: true } },
      buyer: { select: { storeName: true, city: true } },
      items: true
    },
    orderBy: { createdAt: 'desc' }
  });

  const hasMore = orders.length > take;
  const data = hasMore ? orders.slice(0, take) : orders;
  const nextCursor = hasMore ? data[data.length - 1].id : null;

  return {
    data: JSON.parse(JSON.stringify(data)),
    nextCursor,
    hasMore
  };
}

/**
 * Detalle completo de una orden de fábrica.
 */
export async function getFactoryOrderDetail(factoryOrderId: string) {
  const session = await getSession();
  const userId = session.user.id;

  const order = await prisma.factoryOrder.findFirst({
    where: { 
      id: factoryOrderId,
      OR: [
        { factoryId: userId },
        { buyerId: userId }
      ]
    },
    include: {
      factory: { select: { storeName: true, cuit: true, city: true, address: true } },
      buyer: { select: { storeName: true, cuit: true, city: true, address: true } },
      items: true,
      review: {
        include: {
          reviewer: { select: { storeName: true, role: true } }
        }
      }
    }
  });

  if (!order) return null;

  return JSON.parse(JSON.stringify(order));
}

/**
 * Crear una review de fábrica.
 */
export async function createFactoryReview(data: {
  factoryOrderId: string;
  rating: number;
  comment?: string;
  deliveryOnTime?: boolean;
  conditionOk?: boolean;
}) {
  const session = await getSession();
  const userId = session.user.id;
  const userName = session.user.name || 'Usuario';

  try {
    const order = await prisma.factoryOrder.findUnique({
      where: { id: data.factoryOrderId },
      include: { factory: true, buyer: true }
    });

    if (!order) return { success: false, error: "Orden no encontrada." };
    if (order.status !== 'DELIVERED') return { success: false, error: "Solo se pueden calificar pedidos entregados." };

    const isFactory = order.factoryId === userId;
    const isBuyer = order.buyerId === userId;

    if (!isFactory && !isBuyer) return { success: false, error: "No autorizado." };

    const existingReview = await prisma.factoryReview.findFirst({
      where: { factoryOrderId: data.factoryOrderId, reviewerId: userId }
    });
    if (existingReview) return { success: false, error: "Ya has calificado este pedido." };

    const reviewedId = isBuyer ? order.factoryId : order.buyerId;

    const review = await prisma.factoryReview.create({
      data: {
        factoryOrderId: data.factoryOrderId,
        reviewerId: userId,
        reviewedId: reviewedId,
        rating: data.rating,
        comment: data.comment,
        deliveryOnTime: data.deliveryOnTime ?? true,
        conditionOk: data.conditionOk ?? true
      }
    });

    // Recalcular reputación
    const stats = await prisma.factoryReview.aggregate({
      where: { reviewedId: reviewedId },
      _avg: { rating: true },
      _count: { _all: true }
    });

    const avgRating = stats._avg.rating ? Number(stats._avg.rating) : 0;
    const newReputationScore = stats._count._all > 0 ? Math.round(avgRating * 20) : 100;

    await prisma.userProfile.update({
      where: { id: reviewedId },
      data: { reputationScore: newReputationScore }
    });

    await prisma.notification.create({
      data: {
        userId: reviewedId,
        type: 'NEW_REVIEW' as any,
        title: 'Nueva Calificación ⭐',
        message: `${userName} te calificó con ${data.rating} estrellas por el pedido #${data.factoryOrderId.slice(0,8)}.`,
        actionUrl: '/shared/profile',
        metadata: { factoryOrderId: data.factoryOrderId, rating: data.rating }
      }
    });

    return { success: true, review: JSON.parse(JSON.stringify(review)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Obtener reviews de fábrica de un usuario.
 */
export async function getFactoryReviews(userId?: string, cursor?: string, take: number = 25) {
  const session = await getSession();
  const idTarget = userId || session.user.id;

  const [reviews, statsRaw, countAll] = await Promise.all([
    prisma.factoryReview.findMany({
      where: { reviewedId: idTarget },
      take: take + 1,
      cursor: cursor ? { id: cursor } : undefined,
      skip: cursor ? 1 : 0,
      include: {
        reviewer: { select: { storeName: true, role: true } },
        factoryOrder: { select: { id: true, createdAt: true, totalAmount: true } }
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.factoryReview.groupBy({
      by: ['rating'],
      where: { reviewedId: idTarget },
      _count: true
    }),
    prisma.factoryReview.count({
      where: { reviewedId: idTarget }
    })
  ]);

  const hasMore = reviews.length > take;
  const data = hasMore ? reviews.slice(0, take) : reviews;
  const nextCursor = hasMore ? data[data.length - 1].id : null;

  let totalPoints = 0;
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  
  statsRaw.forEach(s => {
    const r = s.rating as keyof typeof distribution;
    distribution[r] = s._count;
    totalPoints += (Number(r) * s._count);
  });

  const avgRating = countAll > 0 ? (totalPoints / countAll) : 0;
  
  return { 
    data: JSON.parse(JSON.stringify(data)), 
    nextCursor,
    hasMore,
    stats: { total: countAll, avgRating, distribution } 
  };
}

