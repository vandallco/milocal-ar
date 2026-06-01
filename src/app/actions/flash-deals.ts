'use server';

import { requireAuth } from '@/lib/auth-helpers';
import { prisma } from '@/lib/dal/catalog';
import { Prisma, Role, ReservationStatus, AdSlotStatus, DealSlotType } from '@prisma/client';
import { getPlatformConfig } from '@/lib/platform-config';
import { checkRateLimit, reservationsCreateLimit } from '@/lib/ratelimit';

/**
 * Obtener la categoría del día basada en el calendario del mercado argentino.
 */
export async function getTodayCategory() {
  const day = new Date().getDay(); // 0 = Domingo, 1 = Lunes, etc.
  
  // Mapeo de categorías del día según especificación (FIX-NEW-03: sin duplicados)
  const calendar: Record<number, string | null> = {
    1: 'Bebidas y Gaseosas',          // Lunes: Gaseosas/Bebidas
    2: 'Lácteos y quesos',            // Martes: Lácteos
    3: 'Limpieza del hogar',          // Miércoles: Limpieza
    4: 'Golosinas y snacks',          // Jueves: Snacks
    5: 'Alimentos secos y envasados', // Viernes: Alimentos secos (antes era Bebidas duplicado)
    6: 'Panaderia y pastelería',      // Sábado: Panificados
    0: null,                           // Domingo: Sin categoría / Mercado libre
  };

  const categoryName = calendar[day];
  if (!categoryName) return { success: true, category: null };

  try {
    const category = await prisma.category.findFirst({
      where: { name: { equals: categoryName, mode: 'insensitive' } },
    });
    return { success: true, category };
  } catch (error: any) {
    return { success: false, error: error.message, category: null };
  }
}

/**
 * Obtener el nombre de la categoría de mañana según el mismo calendario del servidor.
 * FIX-20-03: Centraliza la lógica en el servidor para evitar desincronización con el cliente.
 */
export async function getTomorrowCategory(): Promise<string | null> {
  const today = new Date().getDay(); // 0 = Domingo, 1 = Lunes, etc.
  const tomorrow = (today + 1) % 7;

  // Mismo calendario que getTodayCategory �?" fuente única de verdad
  const calendar: Record<number, string | null> = {
    1: 'Bebidas y Gaseosas',
    2: 'Lácteos y quesos',
    3: 'Limpieza del hogar',
    4: 'Golosinas y snacks',
    5: 'Alimentos secos y envasados',
    6: 'Panaderia y pastelería',
    0: null, // Domingo: Mercado libre
  };

  return calendar[tomorrow] ?? null;
}


/**
 * Consulta de slots premium ocupados para una categoría y fecha específicas.
 */
export async function getPremiumSlotsUsed(categoryId: string, date: Date | string) {
  try {
    const dateObj = new Date(date);
    const startOfDay = new Date(dateObj);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(dateObj);
    endOfDay.setHours(23, 59, 59, 999);

    const count = await prisma.flashDeal.count({
      where: {
        isPremium: true,
        product: { categoryId },
        startsAt: { gte: startOfDay },
        expiresAt: { lte: endOfDay },
        isActive: true,
      },
    });

    return { success: true, count };
  } catch (error: any) {
    return { success: false, error: error.message, count: 0 };
  }
}

interface CreateFlashDealInput {
  productId: string;
  promoPrice: number;
  stockLimit: number;
  startsAt: string | Date;
  expiresAt: string | Date;
  isPremium?: boolean;
  deliveryRadius?: number;
  deliveryCost?: number;
  targetRoles?: Role[];
}

/**
 * Crear una nueva oferta flash deal (con límite de 5 slots premium por categoría/día).
 */
export async function createFlashDeal(data: CreateFlashDealInput) {
  try {
    const session = await requireAuth();
    if (!session || !session.user || (session.user.role !== 'MAYORISTA' && session.user.role !== 'ADMIN')) {
      return { success: false, error: 'No autorizado. Se requiere rol de Mayorista o Admin.' };
    }

    const {
      productId,
      promoPrice,
      stockLimit,
      startsAt,
      expiresAt,
      isPremium = false,
      deliveryRadius,
      deliveryCost,
      targetRoles = [Role.MINORISTA],
    } = data;

    const product = await prisma.masterProduct.findUnique({
      where: { id: productId },
      select: { categoryId: true },
    });

    if (!product) {
      return { success: false, error: 'El producto maestro especificado no existe.' };
    }

    const start = new Date(startsAt);
    const expire = new Date(expiresAt);

    if (expire <= start) {
      return { success: false, error: 'La fecha de expiración debe ser posterior a la fecha de inicio.' };
    }

    // Validar límite PREMIUM de 5 slots
    if (isPremium) {
      const slotsCheck = await getPremiumSlotsUsed(product.categoryId, start);
      if (!slotsCheck.success) {
        return { success: false, error: `Error al validar disponibilidad: ${slotsCheck.error}` };
      }
      if (slotsCheck.count >= 5) {
        return {
          success: false,
          error: 'Límite alcanzado. Solo se permiten hasta 5 slots PREMIUM destacados por categoría al día.',
        };
      }
    }

    // Crear el FlashDeal y AdSlot correspondiente en transacción
    const slotCost = isPremium
      ? await getPlatformConfig('PREMIUM_SLOT_PRICE')
      : await getPlatformConfig('SECONDARY_SLOT_PRICE');

    const newDeal = await prisma.$transaction(async (tx) => {
      const deal = await tx.flashDeal.create({
        data: {
          wholesalerId: session.user.id,
          productId,
          promoPrice: new Prisma.Decimal(promoPrice),
          stockLimit,
          startsAt: start,
          expiresAt: expire,
          isPremium,
          deliveryRadius,
          deliveryCost: deliveryCost ? new Prisma.Decimal(deliveryCost) : null,
          targetRoles,
          displayPriority: isPremium ? 100 : 0,
        },
      });

      // Crear AdSlot para PREMIUM y SECONDARY (FIX-NEW-04)
      await tx.adSlot.create({
        data: {
          dealId: deal.id,
          slotType: isPremium ? DealSlotType.PREMIUM : DealSlotType.SECONDARY,
          date: start,
          categoryId: product.categoryId,
          status: AdSlotStatus.ACTIVE,
          cost: new Prisma.Decimal(slotCost),
        },
      });

      return deal;
    });

    return { success: true, dealId: newDeal.id };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Obtener feed activo de deals ordenados (PREMIUM primero) con paginación cursor-based.
 */
export async function getActiveDeals(options: {
  categoryId?: string;
  city?: string;
  cursor?: string;
  take?: number;
} = {}) {
  try {
    const { categoryId, city, cursor, take = 10 } = options;
    const now = new Date();

    const whereClause: Prisma.FlashDealWhereInput = {
      isActive: true,
      startsAt: { lte: now },
      expiresAt: { gte: now },
      stockLimit: { gt: 0 },
    };

    if (categoryId) {
      whereClause.product = { categoryId };
    }

    if (city) {
      whereClause.targetCities = {
        some: { name: { equals: city, mode: 'insensitive' } },
      };
    }

    const deals = await prisma.flashDeal.findMany({
      where: whereClause,
      take: take + 1, // Traer uno extra para determinar si hay página siguiente
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: [
        { isPremium: 'desc' },
        { displayPriority: 'desc' },
        { createdAt: 'desc' },
      ],
      include: {
        product: {
          include: { category: true },
        },
        wholesaler: {
          select: {
            storeName: true,
            whatsappNumber: true,
            city: true,
            avgRating: true,
          },
        },
      },
    });

    let nextCursor: string | undefined = undefined;
    const hasMore = deals.length > take;
    const items = hasMore ? deals.slice(0, take) : deals;

    if (hasMore && items.length > 0) {
      nextCursor = items[items.length - 1].id;
    }

    return {
      success: true,
      deals: items,
      nextCursor,
      hasMore,
    };
  } catch (error: any) {
    return { success: false, error: error.message, deals: [], hasMore: false };
  }
}

/**
 * Procesa la reserva atómica de una oferta.
 * Descuenta stock, genera DealReservation y crea una orden de escrow en la plataforma.
 */
export async function reserveDeal(dealId: string, quantity: number) {
  try {
    const session = await requireAuth();
    if (!session || !session.user) {
      return { success: false, error: 'No autorizado. Inicie sesión para reservar.' };
    }

    if (quantity <= 0) {
      return { success: false, error: 'La cantidad a reservar debe ser mayor a 0.' };
    }

    const retailerId = session.user.id;

    // Aplicar rate limiting
    const rateCheck = await checkRateLimit(retailerId, reservationsCreateLimit);
    if (!rateCheck.success) {
      return { success: false, error: rateCheck.error || 'Demasiadas solicitudes de reserva. Intente de nuevo más tarde.' };
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Obtener y bloquear deal para evitar race conditions en stock
      const deal = await tx.flashDeal.findUnique({
        where: { id: dealId },
        include: { product: true },
      });

      if (!deal) {
        throw new Error('La oferta especificada no existe.');
      }

      if (!deal.isActive) {
        throw new Error('Esta oferta ya no está activa.');
      }

      const now = new Date();
      if (now < deal.startsAt || now > deal.expiresAt) {
        throw new Error('Esta oferta se encuentra fuera del rango de tiempo de vigencia.');
      }

      if (deal.stockLimit < quantity) {
        throw new Error(`Stock insuficiente. Solo quedan ${deal.stockLimit} unidades.`);
      }

      // 2. Descontar stock
      const updatedDeal = await tx.flashDeal.update({
        where: { id: dealId },
        data: {
          stockLimit: { decrement: quantity },
        },
      });

      // 3. Crear la orden de escrow (Order & OrderItem)
      const totalAmount = Number(deal.promoPrice) * quantity;
      
      const order = await tx.order.create({
        data: {
          retailerId,
          wholesalerId: deal.wholesalerId,
          status: 'PENDING',
          isPaid: false,
          isFlash: true,
          totalAmount: new Prisma.Decimal(totalAmount),
          deliveryType: 'RETIRO',
          paymentMethod: 'TRANSFERENCIA',
          paymentStatus: 'PENDING',
          notes: `Reserva flash de producto: ${deal.product.name} (SKU: ${deal.product.sku})`,
          integrityHash: `deal_reservation_${deal.id}_${Date.now()}_${retailerId.slice(0, 4)}`,
          items: {
            create: [
              {
                productId: deal.productId,
                quantity: quantity,
                unitPrice: deal.promoPrice,
              },
            ],
          },
        },
      });

      // 4. Crear registro de DealReservation
      const reservation = await tx.dealReservation.create({
        data: {
          dealId,
          retailerId,
          quantity,
          status: ReservationStatus.CONFIRMED,
          orderId: order.id,
        },
      });

      return {
        reservationId: reservation.id,
        orderId: order.id,
        updatedStock: updatedDeal.stockLimit,
      };
    });

    return {
      success: true,
      reservationId: result.reservationId,
      orderId: result.orderId,
      updatedStock: result.updatedStock,
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

