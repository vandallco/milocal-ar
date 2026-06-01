import { prisma } from "@/lib/dal/catalog";

/**
 * FIX-36: Motor de Cotización de Envío por Zonas (MVP)
 */
export async function calculateShippingCost(wholesalerId: string, provinceId: string, subtotal: number) {
  try {
    // 1. Buscar zonas activas del vendedor que incluyan la provincia del comprador
    const zones = await prisma.shippingZone.findMany({
      where: {
        sellerId: wholesalerId,
        isActive: true,
        provinces: { has: provinceId }
      }
    });

    if (zones.length === 0) {
      // Si no hay zona específica, devolvemos el costo base del perfil (si existe)
      const seller = await prisma.userProfile.findUnique({
        where: { id: wholesalerId },
        select: { deliveryCost: true }
      });
      return Number(seller?.deliveryCost || 0);
    }

    // 2. Aplicar lógica de Envío Gratis
    const zone = zones[0]; // Tomamos la primera coincidencia
    if (zone.freeFrom && subtotal >= Number(zone.freeFrom)) {
      return 0;
    }

    return Number(zone.price);
  } catch (error) {
    console.error("[SHIPPING-ENGINE] Error calculating cost:", error);
    return 0;
  }
}

