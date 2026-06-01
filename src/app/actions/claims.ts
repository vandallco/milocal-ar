"use server";

import { prisma } from "@/lib/dal/catalog";
import { requireAuth } from "@/lib/auth-helpers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getPlatformConfig } from "@/lib/platform-config";


const ClaimDealSchema = z.object({
  dealId: z.string().uuid(),
});

export async function claimFlashDeal(dealId: string) {
  // ño. FIX: Auth real, SIN fallback de demo
  const session = await requireAuth();

  if (session.user.role !== "MINORISTA") {
    throw new Error("Solo los minoristas pueden reclamar ofertas flash.");
  }

  // Validar input
  const validated = ClaimDealSchema.safeParse({ dealId });
  if (!validated.success) {
    throw new Error("ID de oferta inválido.");
  }

  const retailerId = session.user.id;

  return await prisma.$transaction(async (tx) => {
    // 1. Obtener datos de la oferta
    const deal = await tx.flashDeal.findUnique({
      where: { id: dealId },
      include: {
        product: { select: { id: true, name: true } },
        wholesaler: { select: { id: true, storeName: true } }
      }
    });

    if (!deal) throw new Error("La oferta ya no existe.");
    if (deal.stockLimit <= 0) throw new Error("¡Oferta agotada!");
    if (deal.startsAt > new Date()) throw new Error("La oferta aún no comenzó.");
    if (deal.expiresAt < new Date()) throw new Error("La oferta expiró.");

    // 2. Descontar stock de la oferta (condicional para evitar race condition)
    const result = await tx.flashDeal.updateMany({
      where: { id: dealId, stockLimit: { gt: 0 } },
      data: { stockLimit: { decrement: 1 } }
    });

    if (result.count === 0) {
      throw new Error("¡Oferta agotada! Otro usuario la reclamó primero.");
    }

    // 3. Verificar que el minorista no haya reclamado ya esta oferta
    const existingOrder = await tx.order.findFirst({
      where: {
        retailerId,
        wholesalerId: deal.wholesalerId,
        isFlash: true,
        items: { some: { productId: deal.productId } },
        createdAt: { gte: deal.startsAt }
      }
    });

    if (existingOrder) {
      // Restaurar stock
      await tx.flashDeal.update({
        where: { id: dealId },
        data: { stockLimit: { increment: 1 } }
      });
      throw new Error("Ya reclamaste esta oferta.");
    }

    // 4. Crear la Orden de Seguimiento (FIX-12)
    const PLATFORM_FEE = await getPlatformConfig('COMMISSION_RATE');
    const newOrder = await tx.order.create({
      data: {
        retailerId,
        wholesalerId: deal.wholesalerId,
        status: "PENDING",
        totalAmount: Number(deal.promoPrice),
        isFlash: true,
        platformCpaFee: Number(deal.promoPrice) * PLATFORM_FEE,
        items: {
          create: [{
            productId: deal.productId,
            quantity: 1,
            unitPrice: Number(deal.promoPrice)
          }]
        }
      }
    });

    revalidatePath('/minorista');
    revalidatePath('/minorista/pedidos');

    return {
      success: true,
      orderId: newOrder.id,
      message: `¡Oferta de ${deal.product.name} reservada! Coordiná con ${deal.wholesaler.storeName}.`
    };
  });
}

