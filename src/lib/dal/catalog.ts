import { PrismaClient, Role, MasterProduct, Order, Inventory, OrderItem } from '@prisma/client';
import { getCache, setCache } from "@/lib/redis";
import { paginate } from './pagination';

// Singleton para Next.js (evita agotar las conexiones en desarrollo)
const globalForPrisma = global as unknown as { prisma: PrismaClient };
import { softDeleteMiddleware } from './prisma-middleware';

export const prisma = globalForPrisma.prisma || new PrismaClient();
prisma.$use(softDeleteMiddleware);

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

/**
 * =========================================================================
 * DATA ACCESS LAYER (DAL) - REGLA DE ORO #3: PRIVACIDAD EXTREMA
 * =========================================================================
 * Todas las peticiones de precios desde la UI deben pasar OBLIGATORIAMENTE 
 * por este archivo. Así garantizamos a nivel de servidor que los datos
 * prohibidos (Costos de Fábrica, Listas de otros Kioscos) JAMÁS viajan 
 * por la red de internet (evitando hackers del panel Network).
 */

// v8.0 - Lógica consolidada de geosegmentación
export async function getWholesaleCatalogForRetailer(retailerId: string, params?: { take?: number; skip?: number; cursor?: string }) {
  const take = params?.take || 25;
  const skip = params?.skip || 0;
  
  const { getCache, setCache } = await import("@/lib/redis");
  const cacheKey = `catalog:retailer:v8:${retailerId}:take:${take}:skip:${skip}:cursor:${params?.cursor || 'none'}`;
  const cached = await getCache<any>(cacheKey);
  if (cached) return cached;

  const retailer = await prisma.userProfile.findUnique({
    where: { id: retailerId },
    select: { id: true, role: true, provinceId: true, cityId: true, latitude: true, longitude: true }
  });

  if (!retailer || retailer.role !== Role.MINORISTA) {
    throw new Error('ACCESO DENEGADO: El usuario no es un Minorista Válido.');
  }

  // 1. Consultamos el nuevo modelo de Ofertas v8.0
  const { data: rawOffers, nextCursor, hasMore } = await paginate<any>(
    prisma.offer,
    {
      where: {
        isActive: true,
        stockQty: { gt: 0 },
        wholesaler: {
          isActive: true,
          subscriptionActive: true
        }
      },
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        wholesaler: {
          select: {
            id: true,
            storeName: true,
            city: true,
            provinceId: true,
            latitude: true,
            longitude: true,
            reputationScore: true,
            offersDelivery: true,
            deliveryCost: true,
            metadata: true
          }
        },
        product: {
          include: {
            category: { select: { name: true } }
          }
        }
      }
    },
    params?.cursor
  );

  // 2. Motor de Filtrado Geográfico v8.0
  const filteredOffers = rawOffers.filter(offer => {
    // Si no hay datos de ubicación del retailer, solo permitimos ofertas de alcance nacional (si existieran en Offer)
    // Pero Offer v8.0 es RADIUS/PROVINCE/BOTH
    
    if (offer.reachType === 'PROVINCE') {
      return retailer.provinceId === offer.reachProvinceId;
    }

    if (offer.reachType === 'RADIUS') {
      if (!retailer.latitude || !retailer.longitude || !offer.originLat || !offer.originLng) return false;
      const dist = calculateDistanceJS(offer.originLat, offer.originLng, retailer.latitude, retailer.longitude);
      return dist <= (offer.reachRadiusKm || 0);
    }

    if (offer.reachType === 'BOTH') {
      const inProvince = retailer.provinceId === offer.reachProvinceId;
      let inRadius = false;
      if (retailer.latitude && retailer.longitude && offer.originLat && offer.originLng) {
        const dist = calculateDistanceJS(offer.originLat, offer.originLng, retailer.latitude, retailer.longitude);
        inRadius = dist <= (offer.reachRadiusKm || 0);
      }
      return inProvince || inRadius;
    }

    return false;
  });

  // 3. Mapeo para UI
  const mappedItems = filteredOffers.map(offer => ({
    id: offer.id,
    stockQty: offer.stockQty,
    wholesalePrice: Number(offer.wholesalePrice),
    channels: offer.channels || [],
    featuredEnabled: offer.featuredEnabled || false,
    flashDealEnabled: offer.flashDealEnabled || false,
    flashDealPrice: offer.flashDealPrice ? Number(offer.flashDealPrice) : null,
    flashDealStartAt: offer.flashDealStartAt,
    flashDealDurationMinutes: offer.flashDealDurationMinutes,
    originLat: offer.originLat,
    originLng: offer.originLng,
    product: {
      id: offer.product.id,
      name: offer.product.name,
      brand: offer.product.brand,
      suggestedRetailPrice: Number(offer.product.suggestedRetailPrice || 0),
      category: offer.product.category
    },
    wholesaler: {
      id: offer.wholesaler.id,
      storeName: offer.wholesaler.storeName,
      city: offer.wholesaler.city,
      reputationScore: offer.wholesaler.reputationScore || 100,
      offersDelivery: offer.wholesaler.offersDelivery,
      deliveryCost: Number(offer.wholesaler.deliveryCost || 0),
      metadata: offer.wholesaler.metadata
    },
    reachInfo: {
      type: offer.reachType,
      radius: offer.reachRadiusKm
    }
  }));

  const result = {
    data: mappedItems,
    nextCursor,
    hasMore
  };

  await setCache(cacheKey, result, 300);
  return result;
}

// Replicamos el helper para evitar dependencias circulares rápidas
function calculateDistanceJS(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * Catálogo para Mayoristas: Ve ofertas de Fábricas y de otros Mayoristas
 */
export async function getSupplierCatalogForWholesaler(wholesalerId: string) {
  const currentWholesaler = await prisma.userProfile.findUnique({
    where: { id: wholesalerId }
  });

  if (!currentWholesaler || currentWholesaler.role !== Role.MAYORISTA) {
    throw new Error('Solo los mayoristas pueden acceder a este catálogo de proveedores.');
  }

  // Obtenemos productos de Fábricas
  const factoryProducts = await prisma.masterProduct.findMany({
    where: {
      factory: { 
        isActive: true,
        province: { active: true }
      },
      allowedRoles: { has: Role.MAYORISTA }
    },
    take: 50,
    include: {
      factory: { select: { storeName: true, city: true } },
      category: { select: { name: true } }
    }
  });

  // Obtenemos ofertas de otros Mayoristas (B2B Wholesale)
  const peerWholesaleOffers = await prisma.inventory.findMany({
    where: {
      wholesalerId: { not: wholesalerId },
      wholesaler: { 
        role: Role.MAYORISTA, 
        isActive: true,
        province: { active: true }
      },
      stockQty: { gt: 0 }
    },
    take: 50,
    include: {
      product: { include: { category: { select: { name: true } } } },
      wholesaler: { select: { storeName: true, city: true } }
    }
  });

  return {
    factoryProducts: factoryProducts.map(p => ({
      ...p,
      factoryCostPrice: Number(p.factoryCostPrice || 0),
      suggestedRetailPrice: Number(p.suggestedRetailPrice || 0)
    })),
    peerWholesaleOffers: peerWholesaleOffers.map(o => ({
      ...o,
      wholesalePrice: Number(o.wholesalePrice)
    }))
  };
}

export async function getActiveFlashDeals(userId: string, cursor?: string, take: number = 20) {
  const cacheKey = `flash_deals:${userId}:c:${cursor || 'none'}:t:${take}`;
  const cached = await getCache<any>(cacheKey);
  if (cached) return cached;

  const user = await prisma.userProfile.findUnique({
    where: { id: userId },
    include: {
      province: true,
      cityRelation: true
    }
  });
  if (!user) throw new Error('Usuario inexistente.');

  const now = new Date();

  // 1. Obtener todas las ofertas activas usando paginate
  const { data: allDeals, nextCursor, hasMore } = await paginate<any>(
    prisma.flashDeal,
    {
      where: {
        startsAt: { lte: now },
        expiresAt: { gte: now },
        stockLimit: { gt: 0 },
        wholesaler: {
          isActive: true,
          province: { active: true }
        }
      },
      take,
      orderBy: [
        { isPremium: 'desc' },
        { displayPriority: 'desc' },
        { id: 'asc' }
      ],
      include: {
        product: { select: { id: true, name: true, brand: true, suggestedRetailPrice: true } },
        wholesaler: { select: { id: true, storeName: true, city: true, latitude: true, longitude: true } },
        targetProvinces: true,
        targetCities: true
      }
    },
    cursor
  );

  // 2. Filtrar por segmentación (MiLocal.AR Engine)
  const activeDeals = allDeals.filter((deal: any) => {
    if (deal.targetRoles.length > 0 && !deal.targetRoles.includes(user.role)) return false;
    if (deal.deliveryRadius && deal.wholesaler.latitude && deal.wholesaler.longitude && user.latitude && user.longitude) {
      const distance = calculateDistanceInKm(
        Number(deal.wholesaler.latitude), Number(deal.wholesaler.longitude),
        Number(user.latitude), Number(user.longitude)
      );
      if (distance > deal.deliveryRadius) return false;
    }
    if (deal.targetProvinces.length > 0 || deal.targetCities.length > 0) {
      const provinceMatch = deal.targetProvinces.some((p: any) => p.id === user.provinceId);
      const cityMatch = deal.targetCities.some((c: any) => c.id === user.cityId);
      if (!provinceMatch && !cityMatch) return false;
    }
    return true;
  });

  const result = {
    data: activeDeals.map((d: any) => ({
      ...d,
      promoPrice: Number(d.promoPrice),
      isPremium: d.isPremium,
      isAutomated: d.isAutomated,
      displayPriority: d.displayPriority,
      product: {
        ...d.product,
        suggestedRetailPrice: Number(d.product.suggestedRetailPrice || 0)
      }
    })),
    nextCursor,
    hasMore,
    nextDealAt: null
  };

  await setCache(cacheKey, result, 300);
  return result;
}

/**
 * Obtiene productos filtrados por categoryId (UUID)
 * P24: Optimización de Catálogo
 */
export async function getProductsByCategory(categoryId: string, cursor?: string, take: number = 20) {
  const cacheKey = `products_cat:${categoryId}:c:${cursor || 'none'}:t:${take}`;
  const cached = await getCache<any>(cacheKey);
  if (cached) return cached;

  const result = await paginate<MasterProduct>(
    prisma.masterProduct,
    {
      where: { categoryId, isActive: true },
      take,
      orderBy: { name: 'asc' },
      include: { category: { select: { name: true } } }
    },
    cursor
  );

  const serialized = {
    ...result,
    data: result.data.map((p: any) => ({
      ...p,
      // factoryCostPrice: Number(p.factoryCostPrice || 0), // P16: Ocultar costo de fábrica
      suggestedRetailPrice: Number(p.suggestedRetailPrice || 0)
    }))
  };

  await setCache(cacheKey, serialized, 600);
  return serialized;
}

/**
 * Búsqueda de productos con paginación por cursor
 */
export async function searchProducts(query: string, cursor?: string, take: number = 20) {
  const where: any = { isActive: true };
  
  if (query && query.trim() !== "") {
    where.OR = [
      { name: { contains: query, mode: 'insensitive' } },
      { brand: { contains: query, mode: 'insensitive' } },
    ];
  }

  const result = await paginate<MasterProduct>(
    prisma.masterProduct,
    {
      where,
      take,
      orderBy: { name: 'asc' },
      include: { category: { select: { name: true } } }
    },
    cursor
  );

  return {
    ...result,
    data: result.data.map((p: any) => ({
      ...p,
      // factoryCostPrice: Number(p.factoryCostPrice || 0), // P16: Ocultar costo de fábrica
      suggestedRetailPrice: Number(p.suggestedRetailPrice || 0)
    }))
  };
}

/**
 * Cálculo de Haversine para distancias geoespaciales
 */
function calculateDistanceInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radio de la Tierra en km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * =========================================================================
 * VISTA PRIVADA FÁBRICAS (Monitoreo & Market Share)
 * =========================================================================
 */
export async function getFactoryDashboardData(factoryId: string) {
   const factory = await prisma.userProfile.findUnique({
    where: { id: factoryId, role: Role.FABRICA },
    include: {
      targetProvinces: true,
      targetCities: true
    }
  });
  
  if (!factory) throw new Error('ZONA RESTRINGIDA SOLO FÁBRICAS');

  // 1. Obtener mis productos (Serializados)
  const myProducts = await prisma.masterProduct.findMany({
      take: 50,
     where: { factoryId },
     select: {
       id: true,
       name: true,
       brand: true,
       inventory: {
          take: 20,
          select: {
             wholesalePrice: true,
             wholesaler: { select: { storeName: true, city: true, cuit: true } }
          }
       }
     }
  });

  const serializedProducts = myProducts.map((p: any) => ({
    ...p,
    inventory: p.inventory.map((inv: any) => ({
      ...inv,
      wholesalePrice: Number(inv.wholesalePrice)
    }))
  }));

  // 2. Analítica de Ventas (�"rdenes de Mis Productos)
  const salesData = await prisma.orderItem.findMany({
      take: 50,
     where: { 
        product: { factoryId } 
     },
     include: {
        product: {
          include: {
            inventory: {
              take: 20,
              include: {
                wholesaler: {
                  select: { storeName: true, city: true, cuit: true }
                }
              }
            }
          }
        },
        order: {
           include: {
              retailer: { select: { city: true, storeName: true, cuit: true } }
           }
        }
     }
  });

  // 3. Procesar Mapa de Calor y Desglose Comercial (Ventas por Ciudad y Mayorista)
  const cityStats: Record<string, { units: number, orders: number }> = {};
  const wholesaleStats: Record<string, { units: number, wholesaler: string, city: string, cuit: string | null }> = {};

  salesData.forEach((item) => {
     const city = item.order.retailer.city;
     const wholesalerInfo = item.product.inventory[0]?.wholesaler || { storeName: "Desconocido", cuit: null };
     const wholesalerName = wholesalerInfo.storeName;
     const cuit = wholesalerInfo.cuit;
     const wholesaleKey = `${city}-${wholesalerName}`;

     // Agrupación Geográfica
     if (!cityStats[city]) cityStats[city] = { units: 0, orders: 0 };
     cityStats[city].units += item.quantity;
     cityStats[city].orders += 1;

     // Agrupación Comercial (Lo que el usuario pidió: Ver AMBOS)
     if (!wholesaleStats[wholesaleKey]) {
        wholesaleStats[wholesaleKey] = { units: 0, wholesaler: wholesalerName, city: city, cuit: cuit };
     }
     wholesaleStats[wholesaleKey].units += item.quantity;
  });

  const heatmap = Object.entries(cityStats).map(([city, stats]) => ({
     city,
     ...stats
  })).sort((a,b) => b.units - a.units);

  const wholesaleBreakdown = Object.values(wholesaleStats).sort((a,b) => b.units - a.units);

  // 3. KPI AUDITORÍA (Cumplimiento de Precios)
  const myAudit = await getFactoryPriceAudit(factoryId);
  const complianceScore = myAudit.complianceScore;

  return {
    profile: { 
      id: factory.id,
      storeName: factory.storeName,
      loyaltyPoints: (factory as { loyaltyPoints?: number }).loyaltyPoints || 0,
      reputationScore: (factory as { reputationScore?: number }).reputationScore || 100,
      defaultTargetProvinces: factory.targetProvinces.map(p => p.id),
      defaultTargetCities: factory.targetCities.map(c => c.id),
      targetRoles: factory.targetRoles
    },
    products: serializedProducts,
    heatmap,
    wholesaleBreakdown,
    complianceScore,
    totalUnitsSold: salesData.reduce((acc: number, curr: { quantity: number }) => acc + curr.quantity, 0)
  };
}

/**
 * =========================================================================
 * AUDITORÍA DE MERCADO PARA FÁBRICAS (Market Intelligence)
 * =========================================================================
 */
export async function getFactoryPriceAudit(factoryId: string) {
  // 1. Verificación de Perfil
  const factory = await prisma.userProfile.findUnique({
    where: { id: factoryId, role: Role.FABRICA }
  });

  if (!factory) throw new Error('ACCESO DENEGADO');

  // 2. Buscar mis productos y sus precios en los mayoristas
  const products = await prisma.masterProduct.findMany({
      take: 50,
    where: { factoryId },
    include: {
      category: { select: { name: true } },
      inventory: {
        take: 20,
        include: {
          wholesaler: { select: { storeName: true, city: true } }
        }
      }
    }
  });

  // 3. Procesamiento y cálculo de Inteligencia de Mercado
  const auditData = products.map(product => {
    const prices = product.inventory.map(inv => Number(inv.wholesalePrice));
    const avgPrice = prices.length > 0 ? prices.reduce((a, b) => Number(a) + Number(b), 0) / prices.length : 0;
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
    const suggested = Number(product.suggestedRetailPrice || 0);

    // Identificar desviaciones significativas (>10%)
    const wholesalersWithDiscrepancy = product.inventory.filter(inv => {
      const price = Number(inv.wholesalePrice);
      if (suggested === 0) return false;
      return price > suggested * 1.1 || price < suggested * 0.9;
    });

    return {
      id: product.id,
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      category: product.category.name,
      suggestedPrice: suggested,
      marketStats: {
        avg: avgPrice,
        min: minPrice,
        max: maxPrice,
        count: prices.length
      },
      discrepancies: wholesalersWithDiscrepancy.map(inv => ({
        wholesaler: inv.wholesaler.storeName,
        city: inv.wholesaler.city,
        price: Number(inv.wholesalePrice)
      }))
    };
  });

  // KPI Global de Cumplimiento
  const complianceScore = auditData.length > 0
    ? (auditData.filter(p => p.discrepancies.length === 0).length / auditData.length) * 100
    : 100;

  return { products: auditData, complianceScore };
}


/**
 * =========================================================================
 * VISTA PRIVADA MAYORISTA (Gestión de �"rdenes)
 * =========================================================================
 */
export async function getWholesaleDashboardData(wholesalerId: string) {
  // 1. Verificación de Perfil
  const wholesaler = await prisma.userProfile.findUnique({
    where: { id: wholesalerId, role: Role.MAYORISTA }
  });

  if (!wholesaler) throw new Error('ACCESO DENEGADO: El usuario no es un Mayorista Válido.');

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  // 2. Queries paralelas para performance
  const [orders, pendingCount, totalTodayAgg, inventory, debtors, ordersLast7Raw, wallet] = await Promise.all([
    // �sltimas 50 órdenes con detalle de retailer e ítems
    prisma.order.findMany({
      where: { wholesalerId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        retailer: { select: { id: true, storeName: true, city: true, cuit: true, loyaltyPoints: true } },
        items: { take: 20, include: { product: { select: { name: true, brand: true } } } }
      }
    }),
    // Pedidos pendientes
    prisma.order.count({ where: { wholesalerId, status: 'PENDING' } }),
    // Facturación de hoy
    prisma.order.aggregate({
      where: { wholesalerId, status: { in: ['ACCEPTED', 'COMPLETADO'] }, createdAt: { gte: startOfDay } },
      _sum: { totalAmount: true }
    }),
    // Inventario propio
    prisma.inventory.findMany({
      take: 50,
      where: { wholesalerId },
      include: { product: { select: { id: true, name: true, brand: true } } }
    }),
    // Deudores (FIADO eliminado en FIX-01)
    Promise.resolve([] as any[]),
    // Datos para gráfico de los últimos 7 días
    prisma.order.findMany({
      take: 100,
      where: { 
        wholesalerId, 
        status: { in: ['ACCEPTED' as any, 'COMPLETADO' as any] },
        createdAt: { gte: sevenDaysAgo }
      },
      select: { createdAt: true, totalAmount: true }
    }),
    // Wallet del mayorista
    prisma.wallet.findUnique({
      where: { wholesalerId },
      select: { balanceArg: true }
    })
  ]);

  // 3. Construir gráfico 7 días real
  const salesByDay: Record<string, number> = {};
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    salesByDay[key] = 0;
  }
  ordersLast7Raw.forEach((o: any) => {
    const key = new Date(o.createdAt).toISOString().slice(0, 10);
    if (salesByDay[key] !== undefined) {
      salesByDay[key] += Number(o.totalAmount || 0);
    }
  });
  const maxVal = Math.max(...Object.values(salesByDay), 1);
  const salesLast7DaysFormatted = Object.entries(salesByDay).map(([date, total]) => ({
    date,
    label: new Date(date + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'short' }),
    total,
    heightPct: Math.round((total / maxVal) * 100)
  }));

  // 4. Obtener Ofertas B2B Recibidas (MiLocal.AR)
  const b2bDeals = await getActiveFlashDeals(wholesalerId);
  const b2bInventory = await getSupplierCatalogForWholesaler(wholesalerId);

  return {
    profile: {
      id: wholesaler.id,
      storeName: wholesaler.storeName,
      city: wholesaler.city,
      latitude: wholesaler.latitude,
      longitude: wholesaler.longitude,
      reputationScore: wholesaler.reputationScore,
      loyaltyPoints: wholesaler.loyaltyPoints,
      subscriptionActive: wholesaler.subscriptionActive,
      defaultDeliveryRadius: (wholesaler as any).defaultDeliveryRadius || 1,
      walletBalance: wallet ? Number(wallet.balanceArg) : 0,
    },
    orders,
    pendingCount,
    totalToday: Number(totalTodayAgg._sum.totalAmount || 0),
    inventory: inventory.map(i => ({
       id: i.id,
       productId: i.productId,
       productName: i.product.name,
       productBrand: i.product.brand,
       wholesalePrice: Number(i.wholesalePrice),
       stockQty: i.stockQty
    })),
    salesLast7Days: salesLast7DaysFormatted,
    b2bDeals: b2bDeals.activeDeals,
    b2bInventory
  };
}

/**
 * =========================================================================
 * LOGÍSTICA PARA MAYORISTA (Hoja de Ruta)
 * =========================================================================
 */
export async function getOrdersForLogistics(wholesalerId: string) {
  // 1. Verificación de Perfil
  const wholesaler = await prisma.userProfile.findUnique({
    where: { id: wholesalerId, role: Role.MAYORISTA }
  });

  if (!wholesaler) throw new Error('ACCESO DENEGADO');

  // 2. Extraer pedidos aceptados con datos de geolocalización del minorista
  const orders = await prisma.order.findMany({
      take: 50,
    where: { 
      wholesalerId,
      status: 'ACCEPTED' // Solo los que están listos para entregarse
    },
    include: {
      retailer: {
        select: {
          storeName: true,
          city: true,
          address: true,
          latitude: true,
          longitude: true,
          whatsappNumber: true
        }
      },
      items: {
        take: 20,
        include: {
          product: { select: { name: true } }
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  return orders.map(order => ({
    ...order,
    totalAmount: Number(order.totalAmount),
    createdAt: order.createdAt.toISOString()
  }));
}


/**
 * =========================================================================
 * VISTA SUPREMA ADMINISTRADOR (War Room �?" Centro de Comando Real)
 * =========================================================================
 */
export async function getAdminDashboardData() {

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  // �"?�"? FINANCIERO �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
  const [statsHoy, totalHistorico, ordersLast7Raw] = await Promise.all([
    prisma.order.aggregate({
      where: { createdAt: { gte: startOfDay }, status: { not: 'CANCELLED' } },
      _sum: { platformCpaFee: true, totalAmount: true },
      _count: { id: true }
    }),
    prisma.order.aggregate({
      where: { status: { not: 'CANCELLED' } },
      _sum: { platformCpaFee: true, totalAmount: true },
      _count: { id: true }
    }),
    prisma.order.findMany({
      take: 100,
      where: { createdAt: { gte: sevenDaysAgo }, status: { not: 'CANCELLED' } },
      select: { createdAt: true, platformCpaFee: true, totalAmount: true }
    })
  ]);

  // Agrupar ventas por día (últimos 7 días)
  const salesByDay: Record<string, { cpa: number; total: number; orders: number }> = {};
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    salesByDay[key] = { cpa: 0, total: 0, orders: 0 };
  }
  ordersLast7Raw.forEach((o: { createdAt: Date, platformCpaFee: import('@prisma/client').Prisma.Decimal | null, totalAmount: import('@prisma/client').Prisma.Decimal }) => {
    const key = new Date(o.createdAt).toISOString().slice(0, 10);
    if (salesByDay[key]) {
      salesByDay[key].cpa += Number(o.platformCpaFee || 0);
      salesByDay[key].total += Number(o.totalAmount || 0);
      salesByDay[key].orders += 1;
    }
  });
  const salesLast7Days = Object.entries(salesByDay).map(([date, v]) => ({ date, ...v }));

  // MRR estimado: mayoristas con suscripción activa �- precio de plan
  const planPrices: Record<string, number> = {
    BRONCE: 15000, PLATA: 35000, ORO: 75000, DEFAULT: 15000
  };
  const activeSubs = await prisma.userProfile.findMany({
      take: 500,
    where: { role: Role.MAYORISTA, subscriptionActive: true },
    select: { subscriptionType: true }
  });
  const mrr = activeSubs.reduce((acc: number, u: { subscriptionType: string | null }) => {
    const plan = (u.subscriptionType || 'DEFAULT').toUpperCase();
    return acc + (planPrices[plan] || planPrices.DEFAULT);
  }, 0);

  // �"?�"? USUARIOS �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
  const [usersByRole, recentUsers, totalUsers] = await Promise.all([
    prisma.userProfile.groupBy({
      by: ['role'],
      _count: { id: true }
    }),
    prisma.userProfile.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true, storeName: true, role: true, city: true,
        isActive: true, subscriptionActive: true, createdAt: true, whatsappNumber: true
      }
    }),
    prisma.userProfile.count()
  ]);

  // �"?�"? RED / TOP CIUDADES �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
  const ordersByCity = await prisma.order.findMany({
      take: 500,
    include: { retailer: { select: { city: true } } }
  });
  const cityDist: Record<string, number> = {};
  ordersByCity.forEach((o) => {
    const city = o.retailer?.city || 'Desconocido';
    cityDist[city] = (cityDist[city] || 0) + 1;
  });
  const topCities = Object.entries(cityDist)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([city, count]) => ({ city, count }));

  // Top productos de la red
  const topProductsRaw = await prisma.orderItem.groupBy({
    by: ['productId'],
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: 'desc' } },
    take: 5
  });
  const topProductIds = topProductsRaw.map((p: any) => p.productId);
  const topProductDetails = await prisma.masterProduct.findMany({
      take: 100,
    where: { id: { in: topProductIds } },
    select: { id: true, name: true, brand: true }
  });
  const topProducts = topProductsRaw.map((p: any) => {
    const detail = topProductDetails.find((d: any) => d.id === p.productId);
    return { name: detail?.name || '?', brand: detail?.brand || '', units: p._sum.quantity || 0 };
  });

  // Top mayoristas por volumen de facturación
  const topWholesalersRaw = await prisma.order.groupBy({
    by: ['wholesalerId'],
    where: { status: { not: 'CANCELLED' } },
    _sum: { totalAmount: true },
    _count: { id: true },
    orderBy: { _sum: { totalAmount: 'desc' } },
    take: 5
  });
  const wsIds = topWholesalersRaw.map((w: any) => w.wholesalerId);
  const wsDetails = await prisma.userProfile.findMany({
      take: 100,
    where: { id: { in: wsIds } },
    select: { id: true, storeName: true, city: true }
  });
  const topWholesalers = topWholesalersRaw.map((w: any) => {
    const d = wsDetails.find((x: any) => x.id === w.wholesalerId);
    return { name: d?.storeName || '?', city: d?.city || '', total: Number(w._sum.totalAmount || 0), orders: w._count.id };
  });

  // �"?�"? ALERTAS �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
  const results = await Promise.all([
    prisma.userProfile.findMany({
      where: { role: Role.MAYORISTA, subscriptionActive: false },
      select: { id: true, storeName: true, city: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 100
    }),
    prisma.dispute.findMany({
      where: { status: 'OPEN' },
      include: {
        reporter: { select: { storeName: true, city: true } },
        reported: { select: { storeName: true, role: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    }),
    prisma.wallet.findMany({
      where: { balanceArg: { lt: 100000 } },
      include: { user: { select: { storeName: true, city: true } } },
      orderBy: { balanceArg: 'asc' },
      take: 50
    }),
    // MESADE ENTRADAS
    prisma.userProfile.findMany({
      where: { verificationStatus: 'PENDING', role: { in: ['MAYORISTA', 'FABRICA'] } },
      select: { id: true, storeName: true, role: true, cuit: true, createdAt: true, city: true },
      take: 500
    }),
    // CATÁLOGO GLOBAL
    prisma.category.findMany({
      take: 500,
      include: { _count: { select: { products: true } } }
    }),

    // CONFIGURACIONES GLOBALES (NUEVO)
    prisma.systemConfig.findMany({ take: 500 }),

    // LOGS RECIENTES (NUEVO)
    prisma.activityLog.findMany({
      take: 100,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { storeName: true, role: true } } }
    }),
    // PROVINCIAS (NUEVO)
    prisma.province.findMany({
      take: 100,
      include: {
        _count: { select: { users: true } },
        users: { select: { role: true } },
        cities: {
          orderBy: { name: 'asc' }
        }
      },
      orderBy: { name: 'asc' }
    }),
    // ERRORES DE SISTEMA (P27)
    prisma.systemError.count({
      where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }
    })
  ]);

  const configMap = (results[5] || []).reduce((acc: any, curr: any) => {
    acc[curr.key] = curr.value;
    return acc;
  }, {});

  return {
    // Financiero
    revenueToday: Number(statsHoy._sum.platformCpaFee || 0),
    totalSalesToday: Number(statsHoy._sum.totalAmount || 0),
    ordersToday: statsHoy._count.id,
    historicalRevenue: Number(totalHistorico._sum.platformCpaFee || 0),
    historicalGMV: Number(totalHistorico._sum.totalAmount || 0),
    totalOrdersAllTime: totalHistorico._count.id,
    mrr,
    salesLast7Days,
    // Usuarios
    usersByRole: usersByRole.map((r: any) => ({ role: r.role, count: r._count.id })),
    recentUsers,
    totalUsers,
    // Red
    topCities,
    topProducts,
    topWholesalers,
    // Provincias
    provinces: (results[7] || []).map((p: any) => ({
      id: p.id,
      name: p.name,
      active: p.active,
      announcement: p.announcement,
      userCount: p._count.users,
      sellerCount: p.users.filter((u: any) => u.role === 'MAYORISTA').length,
      factoryCount: p.users.filter((u: any) => u.role === 'FABRICA').length,
      retailerCount: p.users.filter((u: any) => u.role === 'MINORISTA').length,
      cities: p.cities.map((c: any) => ({
        id: c.id,
        name: c.name,
        active: c.active,
        announcement: c.announcement
      }))
    })),
    // Alertas
    inactiveWholesalers: results[0],
    openDisputes: results[1],
    lowWallets: results[2],
    openDisputesCount: results[1].length,
    inactiveWholesalersCount: results[0].length,
    // Nuevas secciones
    pendingVerifications: results[3],
    pendingVerificationsCount: results[3].length,
    globalCategories: results[4],
    globalConfigs: configMap,
    recentLogs: results[6],
    systemErrorsCount: results[8] || 0
  };
}

/**
 * Obtiene los productos de un vendedor (Fábrica o Mayorista) con paginación por cursor.
 */
export async function getMyProducts(params: { userId: string, role: string, cursor?: string, take?: number }) {
  const take = params.take || 25;
  const where: any = params.role === "FABRICA" ? { factoryId: params.userId } : {};

  const { data: products, nextCursor, hasMore } = await paginate<any>(
    prisma.masterProduct,
    {
      where,
      take,
      orderBy: { updatedAt: "desc" },
      include: { category: { select: { name: true } } }
    },
    params.cursor
  );

  return {
    data: products.map((p: any) => ({
      ...p,
      factoryCostPrice: p.factoryCostPrice ? Number(p.factoryCostPrice) : null,
      suggestedRetailPrice: p.suggestedRetailPrice ? Number(p.suggestedRetailPrice) : null,
      bulkPrice: p.bulkPrice ? Number(p.bulkPrice) : null,
    })),
    nextCursor,
    hasMore
  };
}

/**
 * Obtiene el inventario de un mayorista con paginación por cursor.
 */
export async function getWholesalerInventory(wholesalerId: string, cursor?: string, take: number = 25) {
  const { data: inventoryItems, nextCursor, hasMore } = await paginate<any>(
    prisma.inventory,
    {
      where: { wholesalerId: wholesalerId },
      take,
      orderBy: { updatedAt: "desc" },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            brand: true,
            factoryCostPrice: true,
            suggestedRetailPrice: true,
            bulkPrice: true,
            category: { select: { name: true } }
          }
        }
      }
    },
    cursor
  );

  return {
    data: inventoryItems.map((item: any) => ({
      ...item,
      quantity: Number(item.quantity || 0),
      product: {
        ...item.product,
        factoryCostPrice: Number(item.product.factoryCostPrice || 0),
        suggestedRetailPrice: Number(item.product.suggestedRetailPrice || 0),
        bulkPrice: Number(item.product.bulkPrice || 0)
      }
    })),
    nextCursor,
    hasMore
  };
}




