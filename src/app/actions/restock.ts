'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireAuth } from '@/lib/auth-helpers';
import { logger } from "@/lib/logger";

export async function getSmartRestockPlan() {
  try {
    const session = await requireAuth();

    const userId = session.user.id;

    // 1. Obtener datos del usuario (especialmente la provincia para filtrar precios)
    const user = await prisma.userProfile.findUnique({
      where: { id: userId },
      select: { provinceId: true }
    });

    if (!user?.provinceId) return { success: false, error: "Provincia no configurada" };

    // 2. Buscar productos con stock bajo
    const lowStockItems = await prisma.retailStock.findMany({
      where: {
        retailerId: userId,
        currentStock: { lte: prisma.retailStock.fields.minStock }
      },
      include: {
        product: true
      }
    });

    if (lowStockItems.length === 0) return { success: true, plan: [] };

    const plan = [];

    // 3. Para cada producto bajo, buscar la mejor oferta mayorista en la zona
    for (const item of lowStockItems) {
      const bestDeal = await prisma.inventory.findFirst({
        where: {
          productId: item.productId,
          targetProvinces: {
            some: { id: user.provinceId }
          },
          wholesaler: {
            isActive: true
          }
        },
        orderBy: {
          wholesalePrice: 'asc'
        },
        include: {
          wholesaler: {
            select: {
              storeName: true,
              loyaltyPoints: true,
              reputationScore: true
            }
          }
        }
      });

      if (bestDeal) {
        plan.push({
          productId: item.productId,
          productName: item.product.name,
          currentStock: item.currentStock,
          minStock: item.minStock,
          bestPrice: Number(bestDeal.wholesalePrice),
          wholesalerId: bestDeal.wholesalerId,
          wholesalerName: bestDeal.wholesaler.storeName,
          potentialSaving: item.product.suggestedRetailPrice 
            ? Number(item.product.suggestedRetailPrice) - Number(bestDeal.wholesalePrice)
            : 0
        });
      }
    }

    // 4. Agrupar por mayorista para el UI
    const groupedByWholesaler = plan.reduce((acc: any, curr) => {
      if (!acc[curr.wholesalerId]) {
        acc[curr.wholesalerId] = {
          name: curr.wholesalerName,
          items: [],
          total: 0
        };
      }
      acc[curr.wholesalerId].items.push(curr);
      acc[curr.wholesalerId].total += curr.bestPrice;
      return acc;
    }, {});

    return { 
      success: true, 
      plan: Object.entries(groupedByWholesaler).map(([id, data]: [string, any]) => ({
        wholesalerId: id,
        ...data
      }))
    };

  } catch (error) {
    logger.error("[Restock] Error generating plan", { error });
    return { success: false, error: "Error al generar el plan" };
  }
}

