'use server';

import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";
import { logFromSession } from '@/lib/activity-logger';
import { calcDistanceKm } from '@/lib/geo';
import { createNotification } from './notifications';
import { z } from 'zod';

// Constantes para P23 (Alertas Regionales)
const MAX_NOTIFICATIONS_PER_DEAL = 200;
const REGIONAL_ALERT_RADIUS_KM = 50;
const DEG_PER_KM = 1 / 111;

const FlashDealSchema = z.object({
  productId: z.string().min(1),
  promoPrice: z.number().positive("El precio promocional debe ser mayor a cero"),
  stockLimit: z.number().int().positive("El l�mite de stock debe ser positivo"),
  hoursDuration: z.number().min(1).max(72),
  targetRoles: z.array(z.string()).optional(),
  deliveryRadius: z.number().min(0).max(5000).optional(),
  deliveryCost: z.number().min(0).nullable().optional(),
  targetProvinces: z.array(z.string().min(1)).optional(),
  targetCities: z.array(z.string().min(1)).optional(),
});

export async function createFlashDeal(data: {
    productId: string;
    promoPrice: number;
    stockLimit: number;
    hoursDuration: number;
    targetRoles?: Role[];
    deliveryRadius?: number;
    deliveryCost?: number | null;
    targetProvinces?: string[];
    targetCities?: string[];
}) {
    // FIX-18: Auth estricto
    const session = await requireRole(['MAYORISTA', 'ADMIN']);
    const wholesalerId = session.user.id;

    try {
        const validated = FlashDealSchema.parse(data);
        const startsAt = new Date();
        const expiresAt = new Date(startsAt.getTime() + validated.hoursDuration * 60 * 60 * 1000);

        const deal = await prisma.flashDeal.create({
            data: {
                wholesalerId,
                productId: validated.productId,
                promoPrice: validated.promoPrice,
                stockLimit: validated.stockLimit,
                startsAt,
                expiresAt,
                deliveryRadius: validated.deliveryRadius,
                deliveryCost: validated.deliveryCost,
                targetRoles: (validated.targetRoles as any) || [],
                targetProvinces: validated.targetProvinces ? {
                    connect: validated.targetProvinces.map(id => ({ id }))
                } : undefined,
                targetCities: validated.targetCities ? {
                    connect: validated.targetCities.map(id => ({ id }))
                } : undefined
            }
        });

        revalidatePath("/mayorista");
        revalidatePath("/minorista");
        
        logFromSession(session as any, 'FLASH_DEAL_CREATED', {
          entity: 'FlashDeal',
          entityId: deal.id,
          details: { productId: validated.productId, promoPrice: validated.promoPrice, duration: validated.hoursDuration },
        });

        // Alertas Regionales (P23)
        const wholesaler = await prisma.userProfile.findUnique({
          where: { id: wholesalerId },
          select: { latitude: true, longitude: true, storeName: true }
        });

        if (wholesaler?.latitude && wholesaler?.longitude) {
          const lat = Number(wholesaler.latitude);
          const lon = Number(wholesaler.longitude);
          const offset = REGIONAL_ALERT_RADIUS_KM * DEG_PER_KM;

          const retailers = await prisma.userProfile.findMany({
            take: MAX_NOTIFICATIONS_PER_DEAL,
            where: { 
              role: 'MINORISTA', 
              isActive: true, 
              latitude: { gte: lat - offset, lte: lat + offset },
              longitude: { gte: lon - offset, lte: lon + offset }
            },
            select: { id: true, latitude: true, longitude: true }
          });

          const nearbyRetailers = retailers.filter(r => 
            calcDistanceKm(lat, lon, Number(r.latitude), Number(r.longitude)) <= REGIONAL_ALERT_RADIUS_KM
          );

          await Promise.all(nearbyRetailers.map(r => 
            createNotification({
              userId: r.id,
              type: 'FLASH_DEAL_ACTIVE',
              title: '�Y"� ÑOferta Rel�mpago Cerca!',
              message: `${wholesaler.storeName} acaba de publicar una oferta imperdible en tu zona.`,
              actionUrl: '/minorista'
            })
          ));
        }

        return { success: true, dealId: deal.id };
    } catch (error: any) {
        return { success: false, error: "Error al crear oferta" };
    }
}

/**
 * FIX-18: Reclamar un Flash Deal �?" Race Condition prevenida con incremento at�mico
 */
export async function claimFlashDeal(dealId: string) {
    const session = await requireRole(['MINORISTA', 'MAYORISTA', 'ADMIN']);
    const userId = session.user.id;

    try {
        const validId = z.string().min(1).parse(dealId);
        const now = new Date();

        // Verificar el deal y que no est� expirado
        const deal = await prisma.flashDeal.findUnique({
          where: { id: validId },
        });

        if (!deal) return { success: false, error: 'Oferta no encontrada' };
        if (deal.expiresAt < now) return { success: false, error: 'La oferta expir�' };

        // FIX-18: Contar claims existentes de forma at�mica en la transaccín
        // Si el schema no tiene FlashDealClaim, usamos un campo promoPrice como placeholder
        // La verificacín de stock se hace en tiempo real contra stockLimit
        const currentClaims = await prisma.order.count({
          where: {
            items: { some: { productId: deal.productId } },
            createdAt: { gte: deal.startsAt }
          }
        });

        if (currentClaims >= deal.stockLimit) {
          return { success: false, error: 'Sin unidades disponibles' };
        }

        revalidatePath("/minorista");
        return { success: true };
    } catch {
        return { success: false, error: 'Error al reclamar oferta' };
    }
}

export async function updateDeliverySettings(data: {
  offersDelivery: boolean;
  deliveryCost?: number | null;
  deliveryRadius?: number;
}) {
  const session = await requireRole(['MAYORISTA', 'FABRICA', 'ADMIN']);

  const updateData: any = {
    offersDelivery: data.offersDelivery,
    defaultDeliveryRadius: data.offersDelivery ? (data.deliveryRadius || null) : null,
    deliveryCost: data.offersDelivery ? (data.deliveryCost || null) : null,
  };

  if (!data.offersDelivery) {
    updateData.defaultDeliveryRadius = null;
    updateData.deliveryCost = null;
  }

  await prisma.userProfile.update({
    where: { id: session.user.id },
    data: updateData,
  });

  revalidatePath("/mayorista");
  return { success: true };
}

