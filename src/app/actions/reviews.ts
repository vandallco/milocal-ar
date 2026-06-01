'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireAuth } from '@/lib/auth-helpers';
import { notifyNewReview } from "@/lib/notification-engine";
import { logFromSession } from '@/lib/activity-logger';
import { getReputationScore } from "@/lib/reputation";

export async function createReview(data: {
  orderId: string;
  rating: number;
  comment?: string;
  deliveryOnTime?: boolean;
  conditionOk?: boolean;
}) {
  try {
    const session = await requireAuth();
    const userId = session.user.id;

    const order = await prisma.order.findUnique({
      where: { id: data.orderId },
      include: {
        reviews: true,
        retailer: { select: { id: true, storeName: true } },
        wholesaler: { select: { id: true, storeName: true } },
      },
    });

    if (!order) return { success: false, error: 'Pedido no encontrado.' };
    if (order.status !== 'COMPLETADO') return { success: false, error: 'Solo se pueden calificar pedidos entregados.' };

    let reviewedId: string;
    if (userId === order.retailerId) {
      reviewedId = order.wholesalerId!;
    } else if (userId === order.wholesalerId) {
      reviewedId = order.retailerId;
    } else {
      return { success: false, error: 'No perteneces a este pedido.' };
    }

    const existingReview = order.reviews.find(r => r.reviewerId === userId);
    if (existingReview) return { success: false, error: 'Ya calificaste este pedido.' };

    const rating = Math.min(5, Math.max(1, Math.round(data.rating || 5)));

    const review = await prisma.review.create({
      data: {
        orderId: data.orderId,
        reviewerId: userId,
        reviewedId,
        rating,
        comment: data.comment?.trim() || null,
        deliveryOnTime: data.deliveryOnTime !== false,
        conditionOk: data.conditionOk !== false,
      },
    });

    await updateReputationInternal(reviewedId);

    // Notificar a la contraparte
    const reviewerName = userId === order.retailerId ? order.retailer.storeName : order.wholesaler!.storeName;
    await notifyNewReview(reviewedId, reviewerName, rating);

    // Registrar Actividad
    logFromSession(session, 'REVIEW_SUBMITTED', {
      entity: 'Review',
      entityId: review.id,
      details: { rating, targetId: reviewedId },
    });

    return { success: true, review };
  } catch (error: any) {
    return { success: false, error: 'Error al guardar la calificación.' };
  }
}

export async function getOrderReviews(orderId: string) {
  try {
    const session = await requireAuth();

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { retailerId: true, wholesalerId: true }
    });

    if (!order) return [];

    if (order.retailerId !== session.user.id && 
        order.wholesalerId !== session.user.id && 
        session.user.role !== 'ADMIN') {
      return []; // FIX-09: Prevención de IDOR
    }

    const reviews = await prisma.review.findMany({
      take: 25,
      where: { orderId },
      include: {
        reviewer: { select: { storeName: true, role: true } },
        reviewed: { select: { storeName: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return reviews;
  } catch (error: any) {
    return [];
  }
}

export async function getUserReviews(userId?: string) {
  try {
    const session = await requireAuth();
    const targetId = userId || session.user.id;

    const reviews = await prisma.review.findMany({
      take: 25,
      where: { reviewedId: targetId },
      include: {
        reviewer: { select: { storeName: true, role: true } },
        order: {
          select: {
            id: true, totalAmount: true, createdAt: true,
            items: { select: { quantity: true, product: { select: { name: true } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const total = reviews.length;
    const avgRating = total > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1) : '0.0';
    const distribution = [1, 2, 3, 4, 5].map(star => reviews.filter(r => r.rating === star).length);

    return { reviews, stats: { total, avgRating, distribution } };
  } catch (error: any) {
    return { reviews: [], stats: { total: 0, avgRating: '0.0', distribution: [0, 0, 0, 0, 0] } };
  }
}

/**
 * FEATURE-01 (Fase 4): Calificaciones de Fábricas
 */
export async function createFactoryReview(data: {
  factoryOrderId: string;
  rating: number;
  comment?: string;
}) {
  try {
    const session = await requireAuth();
    const userId = session.user.id;

    const order = await prisma.factoryOrder.findUnique({
      where: { id: data.factoryOrderId },
      include: {
        review: true,
        factory: { select: { id: true, storeName: true } },
        buyer: { select: { id: true, storeName: true } },
      },
    });

    if (!order) return { success: false, error: 'Pedido de fábrica no encontrado.' };
    if (order.status !== 'DELIVERED') return { success: false, error: 'Solo se pueden calificar pedidos entregados.' };
    if (order.buyerId !== userId) return { success: false, error: 'No autorizado para calificar este pedido.' };
    if (order.review) return { success: false, error: 'Ya calificaste este pedido.' };

    const rating = Math.min(5, Math.max(1, Math.round(data.rating || 5)));

    const review = await prisma.factoryReview.create({
      data: {
        factoryOrderId: data.factoryOrderId,
        reviewerId: userId,
        reviewedId: order.factoryId,
        rating,
        comment: data.comment?.trim() || null,
      },
    });

    await updateReputationInternal(order.factoryId);

    // Notificar
    await notifyNewReview(order.factoryId, order.buyer.storeName, rating);

    return { success: true, review };
  } catch (error: any) {
    return { success: false, error: 'Error al calificar la fábrica.' };
  }
}

export async function getFactoryReviews(factoryId: string) {
  await requireAuth();
  try {
    const reviews = await prisma.factoryReview.findMany({
      take: 20,
      where: { reviewedId: factoryId },
      include: {
        reviewer: { select: { storeName: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const total = reviews.length;
    const avgRating = total > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1) : '0.0';

    return { success: true, reviews, stats: { total, avgRating } };
  } catch (error: any) {
    return { success: false, error: 'Error al obtener calificaciones.' };
  }
}


/**
 * Helper interno para centralizar la actualización de reputación (FIX-21)
 */
async function updateReputationInternal(userId: string) {
  const [reviews, factoryReviews, user] = await Promise.all([
    prisma.review.findMany({ where: { reviewedId: userId }, select: { rating: true } }),
    prisma.factoryReview.findMany({ where: { reviewedId: userId }, select: { rating: true } }),
    prisma.userProfile.findUnique({ 
      where: { id: userId }, 
      select: { totalSales: true, avgDeliveryHours: true } 
    })
  ]);

  if (!user) return;

  const allRatings = [...reviews, ...factoryReviews].map(r => r.rating);
  const count = allRatings.length;
  const avg = count > 0 ? allRatings.reduce((a, b) => a + b, 0) / count : 0;

  const newScore = getReputationScore({
    avgRating: avg,
    totalSales: user.totalSales,
    avgDeliveryHours: user.avgDeliveryHours
  });

  await prisma.userProfile.update({
    where: { id: userId },
    data: {
      avgRating: avg,
      avgRatingCount: count,
      reputationScore: newScore
    }
  });
}

