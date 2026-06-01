'use server';

import { logger } from '@/lib/logger';

import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/dal/catalog";
import { serialize } from "@/lib/serialize";

/**
 * Obtiene analíticas regionales para una fábrica específica.
 * [S1] FIX: Implementación estricta de seguridad IDOR.
 */
export async function getFactoryRegionAnalytics() {
  // 1. Autenticación obligatoria
  const session = await requireAuth();

  const factoryId = session.user.id;


  try {
    // 4. Query con ownership verificado vía factoryId
    const orders = await prisma.factoryOrder.findMany({
      where: {
        factoryId: session.user.id, // Forzamos el ID de la sesión para mayor seguridad
        status: { not: 'CANCELLED' }
      },
      include: {
        buyer: {
          include: {
            province: true,
            cityRelation: true
          }
        }
      },
      take: 500,
    });

    // 5. Obtener Vistas e Inquiries (Interés previo)
    const analytics = await prisma.analyticsEvent.findMany({
      where: {
        entityType: 'PRODUCT',
        product: { factoryId: session.user.id },
        eventType: { in: ['VIEW', 'INQUIRY'] }
      },
      include: {
        user: {
          include: {
            province: true,
            cityRelation: true
          }
        }
      }
    });

    // 6. Procesar datos combinados
    const provinceMap: Record<string, { 
      name: string, 
      views: number, 
      inquiries: number, 
      purchases: number,
      totalAmount: number 
    }> = {};

    const cityMap: Record<string, { 
      name: string, 
      views: number, 
      inquiries: number, 
      purchases: number,
      totalAmount: number 
    }> = {};

    // Procesar Analytics (Vistas/Preguntas)
    analytics.forEach(event => {
      const province = event.user?.province;
      const city = event.user?.cityRelation;
      
      if (province) {
        if (!provinceMap[province.id]) {
          provinceMap[province.id] = { name: province.name, views: 0, inquiries: 0, purchases: 0, totalAmount: 0 };
        }
        if (event.eventType === 'VIEW') provinceMap[province.id].views++;
        if (event.eventType === 'INQUIRY') provinceMap[province.id].inquiries++;
      }

      if (city) {
        if (!cityMap[city.id]) {
          cityMap[city.id] = { name: city.name, views: 0, inquiries: 0, purchases: 0, totalAmount: 0 };
        }
        if (event.eventType === 'VIEW') cityMap[city.id].views++;
        if (event.eventType === 'INQUIRY') cityMap[city.id].inquiries++;
      }
    });

    // Procesar Pedidos (Compras)
    orders.forEach(order => {
      const province = order.buyer.province;
      const city = order.buyer.cityRelation;
      const amount = Number(order.totalAmount);

      if (province) {
        if (!provinceMap[province.id]) {
          provinceMap[province.id] = { name: province.name, views: 0, inquiries: 0, purchases: 0, totalAmount: 0 };
        }
        provinceMap[province.id].purchases++;
        provinceMap[province.id].totalAmount += amount;
      }

      if (city) {
        if (!cityMap[city.id]) {
          cityMap[city.id] = { name: city.name, views: 0, inquiries: 0, purchases: 0, totalAmount: 0 };
        }
        cityMap[city.id].purchases++;
        cityMap[city.id].totalAmount += amount;
      }
    });

    return {
      success: true,
      data: {
        provinces: Object.values(provinceMap).sort((a, b) => b.totalAmount - a.totalAmount),
        cities: Object.values(cityMap).sort((a, b) => b.totalAmount - a.totalAmount).slice(0, 10)
      }
    };
  } catch (error) {
    logger.error("Error fetching factory region analytics:", error);
    return { success: false, error: "Error al cargar analíticas regionales" };
  }
}



