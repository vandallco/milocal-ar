'use server';

import { logger } from '@/lib/logger';
import { prisma } from "@/lib/dal/catalog";
import { serialize } from "@/lib/serialize";
import { requireAuth } from "@/lib/auth-helpers";

export async function calculateRestockNeeds(wholesalerId: string) {
  try {
    const session = await requireAuth();
    if (session.user.id !== wholesalerId) {
      throw new Error("No tienes permisos para ver el planeador de stock de otro usuario.");
    }
    
    // 1. Obtener inventario del mayorista con umbrales de stock bajo
    const inventory = await prisma.inventory.findMany({
      where: {
        wholesalerId: session.user.id,
        stockQty: { lte: prisma.inventory.fields.minStock } // Stock <= Stock Mínimo
      },
      include: {
        product: {
          include: {
            factory: true
          }
        }
      }
    });

    // 2. Formatear items para el planeador
    const items = inventory.map(item => ({
      id: item.id,
      productId: item.productId,
      name: item.product.name,
      sku: item.product.sku,
      currentStock: item.stockQty,
      minStock: item.minStock,
      suggestedQty: Math.max(0, (item.minStock * 2) - item.stockQty), // Sugerencia simple
      factory: item.product.factory ? {
        id: item.product.factory.id,
        name: item.product.factory.storeName
      } : null,
      unitPrice: Number(item.product.factoryCostPrice || 0)
    }));

    return {
      success: true,
      data: items
    };
  } catch (error) {
    logger.error("Error calculating restock needs:", error);
    return { success: false, error: "Error al calcular necesidades de reabastecimiento" };
  }
}

