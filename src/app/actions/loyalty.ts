'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireAuth } from "@/lib/auth-helpers";
import { startOfMonth } from "date-fns";
import { revalidatePath } from "next/cache";

/**
 * FEATURE-09: Actualizar el nivel de lealtad basado en actividad mensual
 */
export async function updateMyLoyaltyTier() {
  try {
    const session = await requireAuth();
    if (session.user.role !== 'MINORISTA') return { success: false };

    const firstOfCurrentMonth = startOfMonth(new Date());

    // Contar pedidos entregados este mes
    const monthlyOrders = await prisma.order.count({
      where: {
        retailerId: session.user.id,
        status: 'COMPLETADO',
        createdAt: { gte: firstOfCurrentMonth }
      }
    });

    let newTier = 'BRONCE';
    let multiplier = 1.0;

    if (monthlyOrders >= 25) {
      newTier = 'ORO';
      multiplier = 1.5;
    } else if (monthlyOrders >= 10) {
      newTier = 'PLATA';
      multiplier = 1.2;
    }

    await prisma.userProfile.update({
      where: { id: session.user.id },
      data: {
        loyaltyTier: newTier,
        pointsMultiplier: multiplier
      }
    });

    revalidatePath('/minorista');
    return { success: true, tier: newTier, monthlyOrders };
  } catch (error) {
    return { success: false };
  }
}

/**
 * FEATURE-09: Obtener info de lealtad
 */
export async function getLoyaltyInfo() {
  try {
    const session = await requireAuth();
    const profile = await prisma.userProfile.findUnique({
      where: { id: session.user.id },
      select: {
        loyaltyPoints: true,
        loyaltyTier: true,
        pointsMultiplier: true
      }
    });

    const firstOfCurrentMonth = startOfMonth(new Date());
    const monthlyOrders = await prisma.order.count({
      where: {
        retailerId: session.user.id,
        status: 'COMPLETADO',
        createdAt: { gte: firstOfCurrentMonth }
      }
    });

    return { success: true, ...profile, monthlyOrders };
  } catch (error) {
    return { success: false };
  }
}

