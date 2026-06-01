'use server';

import { logger } from '@/lib/logger';

import { prisma } from '@/lib/dal/catalog';
import { calcDistanceKm } from '@/lib/geo';
import { revalidatePath } from 'next/cache';
import { createNotification } from './notifications';
import { getDeliveryPromise } from '@/lib/delivery-utils';
import { requireAuth, verifyOwnership } from '@/lib/auth-helpers';
import { cachedQuery, cacheKey, CACHE_TTL } from '@/lib/cache-strategy';

/**
 * P21: Obtener productos para el Marketplace Público
 */
export async function getPublicMarketplace(categoryName?: string) {
  try {
    const products = await prisma.masterProduct.findMany({
      where: {
        isActive: true,
        category: categoryName ? { name: categoryName } : undefined
      },
      include: {
        category: true,
        factory: {
          select: { storeName: true }
        }
      },
      take: 20,
      orderBy: { id: 'desc' }
    });
    return { success: true, products };
  } catch (error: any) {
    return { success: false, error: 'Error al cargar marketplace' };
  }
}

/**
 * P22: Descubrimiento Regional (Ofertas Cercanas) con Logística Zonal.
 */
export async function getRegionalDiscovery(userLat: number, userLng: number, buyerId?: string, searchTerm?: string, maxKm: number = 30) {
  try {
    const DEG_PER_KM = 1 / 111;
    const offset = maxKm * DEG_PER_KM;

    // 0. Obtener contexto del comprador si existe
    let buyerContext = undefined;
    if (buyerId) {
      const buyer = await prisma.userProfile.findUnique({
        where: { id: buyerId },
        select: { city: true, province: { select: { name: true } } }
      });
      if (buyer) {
        buyerContext = { city: buyer.city, province: buyer.province?.name };
      }
    }

    // 1. Buscamos mayoristas cercanos
    const wholesalers = await prisma.userProfile.findMany({
      where: {
        role: 'MAYORISTA',
        isActive: true,
        latitude: { gte: userLat - offset, lte: userLat + offset },
        longitude: { gte: userLng - offset, lte: userLng + offset }
      },
      select: { id: true, storeName: true, latitude: true, longitude: true, reputationScore: true, metadata: true }
    });

    // 2. Filtramos por distancia exacta (Haversine)
    const validWholesalerIds = wholesalers
      .map(w => ({ ...w, distance: calcDistanceKm(userLat, userLng, w.latitude!, w.longitude!) }))
      .filter(w => w.distance <= maxKm)
      .map(w => w.id);

    if (validWholesalerIds.length === 0) {
      return { success: true, sellers: [] };
    }

    // 3. Obtenemos ofertas destacadas, aplicando el buscador si existe
    const offers = await prisma.inventory.findMany({
      where: {
        wholesalerId: { in: validWholesalerIds },
        wholesaler: { isActive: true },
        OR: searchTerm ? [
          { product: { name: { contains: searchTerm, mode: 'insensitive' } } },
          { product: { brand: { contains: searchTerm, mode: 'insensitive' } } }
        ] : undefined
      },
      include: {
        product: true,
        wholesaler: {
          select: { storeName: true, reputationScore: true, offersDelivery: true, metadata: true }
        }
      },
      take: 25,
      orderBy: [
        { isSponsored: 'desc' },
        { id: 'desc' }
      ]
    });

    // 4. Mapeamos a una estructura orientada a Producto
    const nearbyOffers = offers.map(off => {
      const deliveryTimeframe = getDeliveryPromise(off.wholesaler.metadata, buyerContext);

      return {
        id: off.id,
        productId: off.productId,
        wholesalerId: off.wholesalerId,
        name: off.product.name,
        brand: off.product.brand,
        price: Number(off.wholesalePrice),
        oldPrice: off.product.suggestedRetailPrice ? Number(off.product.suggestedRetailPrice) : null,
        wholesalerName: off.wholesaler.storeName,
        reputation: off.wholesaler.reputationScore,
        offersDelivery: off.wholesaler.offersDelivery,
        deliveryTimeframe,
        image: off.product.images?.[0] || null,
        isAppExclusive: true,
        isSponsored: off.isSponsored // Enviamos el flag al frontend
      };
    });

    return { success: true, sellers: nearbyOffers };
  } catch (error: any) {
    logger.error('[Geo] Error:', error);
    return { success: false, error: 'Error en geolocalización' };
  }
}

/**
 * P23: Explorador de Ofertas con Filtros Avanzados
 */
export async function getExplorerOffers(params: {
  userLat: number;
  userLng: number;
  maxKm: number;
  category?: string;
  onlyDelivery?: boolean;
  searchTerm?: string;
  buyerId?: string;
}) {
  const { userLat, userLng, maxKm, category, onlyDelivery, searchTerm, buyerId } = params;
  
  const key = cacheKey(
    'search',
    userLat,
    userLng,
    maxKm,
    category || 'all',
    onlyDelivery ? 'delivery' : 'any',
    searchTerm || 'none',
    buyerId || 'anon'
  );

  return cachedQuery(
    key,
    CACHE_TTL.SEARCH_RESULTS,
    async () => {
      try {
        const DEG_PER_KM = 1 / 111;
        const offset = maxKm * DEG_PER_KM;

        // 1. Buscamos mayoristas cercanos con filtro de entrega si aplica
        const wholesalers = await prisma.userProfile.findMany({
          where: {
            role: 'MAYORISTA',
            isActive: true,
            offersDelivery: onlyDelivery ? true : undefined,
            latitude: { gte: userLat - offset, lte: userLat + offset },
            longitude: { gte: userLng - offset, lte: userLng + offset }
          },
          select: { id: true, storeName: true, latitude: true, longitude: true, reputationScore: true, metadata: true, offersDelivery: true }
        });

        // 2. Filtramos por distancia exacta
        const validWholesalers = wholesalers
          .map(w => ({ ...w, distance: calcDistanceKm(userLat, userLng, w.latitude!, w.longitude!) }))
          .filter(w => w.distance <= maxKm);

        const validIds = validWholesalers.map(w => w.id);

        if (validIds.length === 0) return { success: true, offers: [] };

        // 3. Buscamos ofertas
        const offers = await prisma.inventory.findMany({
          where: {
            wholesalerId: { in: validIds },
            wholesaler: { isActive: true },
            product: {
              category: category ? { name: { contains: category, mode: 'insensitive' } } : undefined,
              OR: searchTerm ? [
                { name: { contains: searchTerm, mode: 'insensitive' } },
                { brand: { contains: searchTerm, mode: 'insensitive' } }
              ] : undefined
            }
          },
          include: {
            product: { include: { category: true } },
            wholesaler: {
              select: { storeName: true, reputationScore: true, offersDelivery: true, metadata: true }
            }
          },
          take: 50,
          orderBy: { id: 'desc' }
        });

        const mapped = offers.map(off => {
          const wInfo = validWholesalers.find(v => v.id === off.wholesalerId);
          return {
            id: off.id,
            productId: off.productId,
            wholesalerId: off.wholesalerId,
            name: off.product.name,
            brand: off.product.brand,
            price: Number(off.wholesalePrice),
            oldPrice: off.product.suggestedRetailPrice ? Number(off.product.suggestedRetailPrice) : null,
            wholesalerName: off.wholesaler.storeName,
            reputation: off.wholesaler.reputationScore,
            offersDelivery: off.wholesaler.offersDelivery,
            distance: wInfo?.distance || 0,
            image: off.product.images?.[0] || null,
            category: off.product.category?.name
          };
        });

        return { success: true, offers: mapped };
      } catch (error: any) {
        logger.error('[Explorer] Error:', error);
        return { success: false, error: 'Error al explorar ofertas' };
      }
    }
  );
}

/**
 * P24: Enviar Reseña de Pedido B2B
 */
export async function submitOrderReview(data: {
  orderId: string;
  reviewerId: string;
  reviewedId: string;
  rating: number;
  comment?: string;
  deliveryOnTime: boolean;
  conditionOk: boolean;
}) {
  try {
    const session = await requireAuth();
    verifyOwnership(session, data.reviewerId);

    // Verificar que el pedido existe y el reviewer es el comprador
    const order = await prisma.order.findUnique({
      where: { id: data.orderId },
      select: { retailerId: true, wholesalerId: true }
    });

    if (!order) throw new Error("Pedido no encontrado");
    if (order.retailerId !== data.reviewerId) throw new Error("No autorizado para reseñar este pedido");
    if (order.wholesalerId !== data.reviewedId) throw new Error("El mayorista no coincide con el pedido");

    const review = await prisma.review.create({
      data: {
        orderId: data.orderId,
        reviewerId: data.reviewerId,
        reviewedId: data.reviewedId,
        rating: data.rating,
        comment: data.comment,
        deliveryOnTime: data.deliveryOnTime,
        conditionOk: data.conditionOk
      }
    });

    // Actualizar reputación del vendedor (simplificado)
    const allReviews = await prisma.review.findMany({
      take: 25,
      where: { reviewedId: data.reviewedId },
      select: { rating: true }
    });
    
    const avgRating = allReviews.reduce((acc, curr) => acc + curr.rating, 0) / allReviews.length;
    const newReputation = Math.round((avgRating / 5) * 100);

    await prisma.userProfile.update({
      where: { id: data.reviewedId },
      data: { reputationScore: newReputation }
    });

    // Notificar al vendedor
    await createNotification({
      userId: data.reviewedId,
      type: 'NEW_REVIEW',
      title: '⭐ Nueva Reseña Recibida',
      message: `Has recibido una calificación de ${data.rating} estrellas por el pedido #${data.orderId.slice(0,8)}.`,
      actionUrl: '/shared/profile'
    });

    revalidatePath('/shared/profile');
    return { success: true, review };
  } catch (error: any) {
    return { success: false, error: 'No se pudo guardar la reseña' };
  }
}

/**
 * P25: Obtener ofertas de un mayorista específico (Upselling en Carrito)
 */
export async function getWholesalerOffers(wholesalerId: string) {
  try {
    const offers = await prisma.inventory.findMany({
      where: {
        wholesalerId,
        wholesaler: { isActive: true },
        stockQty: { gt: 0 }
      },
      include: {
        product: true
      },
      take: 50,
      orderBy: { id: 'desc' }
    });

    const mapped = offers.map(off => ({
      id: off.id,
      productId: off.productId,
      wholesalerId: off.wholesalerId,
      name: off.product.name,
      brand: off.product.brand,
      price: Number(off.wholesalePrice),
      image: off.product.images?.[0] || null,
    }));

    return { success: true, offers: mapped };
  } catch (error: any) {
    return { success: false, error: 'Error al cargar ofertas del proveedor' };
  }
}

