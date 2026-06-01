'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireAuth } from "@/lib/auth-helpers";
import { differenceInDays, addDays } from "date-fns";

export interface PredictiveRestockItem {
  productId: string;
  name: string;
  brand: string;
  dailyVelocity: number;
  estimatedDaysLeft: number;
  nextStockoutDate: Date;
  suggestedQuantity: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
}

/**
 * FEATURE-08: Motor de Prediccín de Reposicín
 */
export async function getPredictiveRestock(): Promise<{ success: boolean; suggestions?: PredictiveRestockItem[]; error?: string }> {
  try {
    const session = await requireAuth();
    if (session.user.role !== 'MINORISTA') throw new Error('Solo accesible para minoristas');

    // 1. Obtener historial de pedidos del �ltimo año
    const history = await prisma.orderItem.findMany({
      where: {
        order: {
          retailerId: session.user.id,
          status: 'COMPLETADO',
          createdAt: { gte: addDays(new Date(), -365) }
        }
      },
      include: {
        product: { select: { id: true, name: true, brand: true, unitsPerBulk: true } }
      },
      orderBy: { createdAt: 'asc' }
    });

    if (history.length < 5) return { success: true, suggestions: [] }; // No hay data suficiente

    // 2. Agrupar por producto y calcular velocidad
    const productStats: Record<string, { 
      quantities: number[], 
      dates: Date[], 
      name: string, 
      brand: string,
      unitsPerBulk: number 
    }> = {};

    history.forEach(item => {
      const pid = item.productId;
      if (!productStats[pid]) {
        productStats[pid] = { 
          quantities: [], 
          dates: [], 
          name: item.product.name, 
          brand: item.product.brand,
          unitsPerBulk: item.product.unitsPerBulk || 1
        };
      }
      productStats[pid].quantities.push(item.quantity);
      productStats[pid].dates.push(item.createdAt);
    });

    const suggestions: PredictiveRestockItem[] = [];
    const now = new Date();

    for (const [pid, stats] of Object.entries(productStats)) {
      if (stats.dates.length < 2) continue; // Necesitamos al menos 2 puntos para tendencia

      const firstDate = stats.dates[0];
      const lastDate = stats.dates[stats.dates.length - 1];
      const totalDays = Math.max(1, differenceInDays(lastDate, firstDate));
      const totalQty = stats.quantities.reduce((a, b) => a + b, 0);
      
      const dailyVelocity = totalQty / totalDays;
      
      // Estimar stock actual basado en la �ltima compra
      // Simplificacín: Asumimos que lo �ltimo que compr� es lo que tiene
      const lastQty = stats.quantities[stats.quantities.length - 1];
      const daysSinceLastPurchase = differenceInDays(now, lastDate);
      
      const estimatedStock = Math.max(0, lastQty - (dailyVelocity * daysSinceLastPurchase));
      const daysLeft = estimatedStock / dailyVelocity;

      // Si le quedan menos de 5 d�as de stock, sugerir reposicín
      if (daysLeft < 5) {
        suggestions.push({
          productId: pid,
          name: stats.name,
          brand: stats.brand,
          dailyVelocity: Number(dailyVelocity.toFixed(2)),
          estimatedDaysLeft: Math.round(daysLeft),
          nextStockoutDate: addDays(now, Math.round(daysLeft)),
          suggestedQuantity: Math.max(1, Math.round(dailyVelocity * 7)), // Sugerir para 7 d�as
          confidence: stats.dates.length > 5 ? 'HIGH' : stats.dates.length > 2 ? 'MEDIUM' : 'LOW'
        });
      }
    }

    return { 
      success: true, 
      suggestions: suggestions.sort((a, b) => a.estimatedDaysLeft - b.estimatedDaysLeft) 
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

