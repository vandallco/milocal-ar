'use server';

import { requireRole } from '@/lib/auth-helpers';
import { prisma, getWholesalerInventory as getWholesalerInventoryDAL } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";
import { OrderStatus } from "@prisma/client";
import { getBalance } from '@/lib/credits';

/**
 * MiLocal.Ar �?" Mayorista Actions
 * v12.0: Limpieza de dead code, remoción de BOM y corrección de encoding.
 */

async function getWholesaleSession() {
  return await requireRole(['MAYORISTA']);
}

/**
 * Obtiene estadísticas críticas para el dashboard del Mayorista
 */
export async function getMayoristaDashboardStats() {
  const session = await getWholesaleSession();
  const wholesalerId = session.user.id;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [pendingOrders, totalToday, activeClientsCount, inventoryAlerts] = await Promise.all([
    prisma.order.count({
      where: { wholesalerId, status: 'PENDING' }
    }),
    prisma.order.aggregate({
      where: { wholesalerId, createdAt: { gte: today }, status: { not: 'CANCELLED' } },
      _sum: { totalAmount: true }
    }),
    prisma.order.groupBy({
      by: ['retailerId'],
      where: { wholesalerId },
    }).then(res => res.length),
    prisma.inventory.count({
      where: { 
        wholesalerId,
        stockQty: { lte: 10 } 
      }
    })
  ]);

  const inventoryItemsRaw = await prisma.inventory.findMany({
    where: { wholesalerId },
    include: { product: true },
    take: 12,
    orderBy: { stockQty: 'asc' }
  });

  const inventoryItems = inventoryItemsRaw.map(i => ({
    id: i.id,
    name: i.product.name,
    stock: i.stockQty,
    price: Number(i.wholesalePrice),
    isLowStock: i.stockQty <= (i.minStock || 10)
  }));

  const receivedOffersRaw = await prisma.inventory.findMany({
    where: {
      wholesalerId: { not: wholesalerId },
      targetRoles: { has: 'MAYORISTA' },
      wholesaler: { role: { in: ['FABRICA', 'MAYORISTA'] } }
    },
    include: { wholesaler: true },
    take: 6,
    orderBy: { id: 'desc' }
  });

  const receivedOffers = receivedOffersRaw.map(o => ({
    id: o.id,
    fromName: o.wholesaler.storeName,
    fromType: o.wholesaler.role as 'FABRICA' | 'MAYORISTA',
    productCount: 1,
    createdAt: new Date()
  }));

  const recentOrdersRaw = await prisma.order.findMany({
    where: { wholesalerId },
    include: { retailer: true },
    take: 5,
    orderBy: { createdAt: 'desc' }
  });

  const recentOrders = recentOrdersRaw.map(o => ({
    id: o.id,
    retailerName: o.retailer.storeName,
    itemCount: 0,
    totalAmount: Number(o.totalAmount),
    status: o.status,
    createdAt: o.createdAt
  }));

  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [totalPurchasesCount, totalViewsCount, activeOffersCount, reservedUnits, monthlyRevenueAgg, offersRaw, creditsBalance] = await Promise.all([
    prisma.order.count({ where: { wholesalerId, status: { not: 'CANCELLED' } } }),
    prisma.analyticsEvent.count({ 
      where: { 
        userId: wholesalerId,
        eventType: 'VIEW' 
      } 
    }),
    prisma.offer.count({
      where: { wholesalerId, isActive: true }
    }),
    prisma.dealReservation.aggregate({
      where: {
        deal: { wholesalerId },
        status: { in: ['PENDING', 'CONFIRMED'] }
      },
      _sum: { quantity: true }
    }).then(res => res._sum.quantity || 0),
    prisma.order.aggregate({
      where: {
        wholesalerId,
        createdAt: { gte: startOfMonth },
        status: { not: 'CANCELLED' }
      },
      _sum: { totalAmount: true }
    }),
    prisma.offer.findMany({
      where: { wholesalerId },
      include: { product: true },
      orderBy: { createdAt: 'desc' }
    }),
    getBalance(wholesalerId)
  ]);

  const monthlyRevenue = Number(monthlyRevenueAgg._sum.totalAmount || 0);
  const platformCommission = monthlyRevenue * 0.005;

  const offers = offersRaw.map(o => ({
    id: o.id,
    productId: o.productId,
    productName: o.product.name,
    wholesalePrice: Number(o.wholesalePrice),
    stockQty: o.stockQty,
    isActive: o.isActive,
    isFeatured: o.isFeatured,
    channels: o.channels,
    flashDealEnabled: o.flashDealEnabled
  }));

  const offerAnalytics = {
    totalViews: totalViewsCount || 0,
    totalClicks: null,
    totalPurchases: totalPurchasesCount || 0,
    monthlyRevenue: Number(totalToday._sum.totalAmount || 0),
    conversionRate: totalViewsCount > 0 ? Math.round((totalPurchasesCount / totalViewsCount) * 1000) / 10 : 0,
    bestOffer: null,
    bestOfferGrowth: null
  };

  const profile = await prisma.userProfile.findUnique({ 
    where: { id: wholesalerId },
    include: { province: { select: { name: true, active: true } } }
  });

  return {
    profile,
    pendingOrders,
    totalToday: Number(totalToday._sum.totalAmount || 0),
    activeClientsCount,
    inventoryAlerts,
    receivedOffers,
    recentOrders,
    inventoryItems,
    offerAnalytics,
    activeOffersCount,
    reservedUnits,
    monthlyRevenue,
    platformCommission,
    offers,
    creditsBalance
  };
}

/**
 * Gestión de estados de pedidos
 */
export async function updateOrderStatus(orderId: string, newStatus: OrderStatus) {
  const session = await getWholesaleSession();
  const wholesalerId = session.user.id;

  const order = await prisma.order.findUnique({
    where: { id: orderId, wholesalerId }
  });

  if (!order) throw new Error("Pedido no encontrado o no pertenece a su usuario");

  await prisma.order.update({
    where: { id: orderId },
    data: { status: newStatus }
  });

  // Enviar email transaccional si el pedido se confirma o paga (Fase 12)
  if (newStatus === 'CONFIRMED' || newStatus === 'PAID') {
    try {
      const { sendOrderEmails } = await import('@/lib/email');
      await sendOrderEmails(orderId);
    } catch (mailErr) {
      console.error('[updateOrderStatus] Error al enviar mails transaccionales:', mailErr);
    }
  }

  revalidatePath('/mayorista/pedidos');
  return { success: true };
}

/**
 * Gestión de Pedidos Recibidos
 */
export async function getMayoristaOrders(filters: { status?: OrderStatus, search?: string } = {}) {
  const session = await getWholesaleSession();
  const wholesalerId = session.user.id;

  return prisma.order.findMany({
    take: 50,
    where: {
      wholesalerId,
      status: filters.status || undefined,
      OR: filters.search ? [
        { id: { contains: filters.search } },
        { retailer: { storeName: { contains: filters.search, mode: 'insensitive' } } }
      ] : undefined
    },
    include: {
      retailer: true,
      items: { include: { product: true } }
    },
    orderBy: { createdAt: 'desc' }
  });
}

/**
 * Gestión de Pedidos a Fábricas
 */
export async function getPurchaseOrders() {
  const session = await getWholesaleSession();
  const mayoristaId = session.user.id;

  return prisma.purchaseOrder.findMany({
    take: 50,
    where: { buyerId: mayoristaId },
    include: { supplier: true },
    orderBy: { createdAt: 'desc' }
  });
}

export async function getFactories() {
  await requireRole(['MAYORISTA']);
  return prisma.userProfile.findMany({
    take: 100,
    where: { role: 'FABRICA' },
    select: {
      id: true,
      storeName: true,
      city: true,
      reputationScore: true
    }
  });
}

export async function createPurchaseOrder(data: { supplierId: string, items: any[], notes?: string }) {
  const session = await getWholesaleSession();
  const mayoristaId = session.user.id;

  try {
    const supplier = await prisma.userProfile.findUnique({
      where: { id: data.supplierId },
      select: { role: true }
    });
    if (supplier?.role !== 'FABRICA') {
      throw new Error("Operación bloqueada: Solo se pueden realizar pedidos directos a Fábricas registradas.");
    }

    const productIds = data.items.map((it: any) => it.productId || it.id);
    const dbProducts = await prisma.masterProduct.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, factoryCostPrice: true }
    });

    const validatedItems = data.items.map((item: any) => {
      const p = dbProducts.find(dbP => dbP.id === (item.productId || item.id));
      if (!p) throw new Error(`Producto ${item.productId || item.id} no encontrado.`);
      const price = Number(p.factoryCostPrice || 0);
      return {
        ...item,
        unitPrice: price,
        name: p.name
      };
    });

    const total = validatedItems.reduce((acc, it) => acc + (it.quantity * it.unitPrice), 0);

    const po = await prisma.$transaction(async (tx) => {
      const poCount = await tx.purchaseOrder.count();
      const poNumber = `PO-${(poCount + 1).toString().padStart(6, '0')}`;

      return await tx.purchaseOrder.create({
        data: {
          poNumber,
          buyerId: mayoristaId,
          supplierId: data.supplierId,
          items: validatedItems,
          totalAmount: total,
          notes: data.notes,
          status: 'SENT'
        }
      });
    });

    revalidatePath('/mayorista/pedidos-fabricas');
    return { success: true, po };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Gestión de Clientes
 */
export async function getWholesalerClients() {
  const session = await getWholesaleSession();
  const wholesalerId = session.user.id;

  return prisma.wholesalerClient.findMany({
    take: 50,
    where: { userId: wholesalerId },
    include: { client: true },
    orderBy: { createdAt: 'desc' }
  });
}

export async function addWholesalerClient(data: { name: string, city?: string, phone?: string, notes?: string, isProspect?: boolean }) {
  const session = await getWholesaleSession();
  const wholesalerId = session.user.id;

  const client = await prisma.wholesalerClient.create({
    data: {
      userId: wholesalerId,
      name: data.name,
      city: data.city,
      phone: data.phone,
      notes: data.notes,
      isProspect: data.isProspect ?? true
    }
  });

  revalidatePath('/mayorista/clientes');
  return { success: true, client };
}

export async function getWholesalerClientDetail(id: string) {
  const session = await getWholesaleSession();
  const wholesalerId = session.user.id;

  return prisma.wholesalerClient.findFirst({
    where: { id, userId: wholesalerId },
    include: { client: true }
  });
}

export async function getWholesalerInventory(cursor?: string, take: number = 25) {
  try {
    const session = await getWholesaleSession();
    return await getWholesalerInventoryDAL(session.user.id, cursor, take);
  } catch (error: any) {
    return { success: false, error: error.message, data: [] };
  }
}

export async function updateInventoryStock(inventoryId: string, data: { stockQty: number, minStock?: number }) {
  const session = await getWholesaleSession();
  const wholesalerId = session.user.id;

  const inventory = await prisma.inventory.findUnique({
    where: { id: inventoryId }
  });

  if (!inventory || inventory.wholesalerId !== wholesalerId) {
    throw new Error("Inventory item not found or unauthorized");
  }
  
  await prisma.inventory.update({
    where: { id: inventoryId },
    data: {
      stockQty: data.stockQty,
      minStock: data.minStock
    }
  });

  revalidatePath('/mayorista/inventario');
  return { success: true };
}

/**
 * Gestión de Listas de Precios
 */
export async function getPriceLists() {
  const session = await getWholesaleSession();
  const wholesalerId = session.user.id;

  return prisma.priceList.findMany({
    take: 50,
    where: { userId: wholesalerId },
    include: {
      items: {
        include: { product: true }
      }
    }
  });
}

/**
 * Facturación
 */
export async function getWholesalerInvoices() {
  const session = await getWholesaleSession();
  const wholesalerId = session.user.id;

  return prisma.invoice.findMany({
    take: 50,
    where: { issuerId: wholesalerId },
    include: { receiver: true, order: true },
    orderBy: { issuedAt: 'desc' }
  });
}

export async function createInvoiceFromOrder(orderId: string, type: 'FACTURA_A' | 'FACTURA_B' | 'FACTURA_C') {
  const session = await getWholesaleSession();
  const wholesalerId = session.user.id;

  const order = await prisma.order.findUnique({
    where: { id: orderId, wholesalerId },
    include: { items: { include: { product: true } } }
  });

  if (!order) throw new Error("Pedido no encontrado");

  const invoice = await prisma.$transaction(async (tx) => {
    const invoiceCount = await tx.$queryRaw<any[]>`
      SELECT COUNT(*)::int + 1 as next FROM "Invoice" WHERE "issuerId" = ${wholesalerId} FOR UPDATE
    `;
    const nextNumber = invoiceCount[0].next;

    return await tx.invoice.create({
      data: {
        number: nextNumber,
        invoiceType: type as any,
        status: 'PENDING',
        issuedAt: new Date(),
        netAmount: order.totalAmount,
        totalAmount: order.totalAmount,
        orderId: order.id,
        issuerId: wholesalerId,
        receiverId: order.retailerId,
        items: {
          create: order.items.map(item => ({
            productId: item.productId,
            name: item.product.name,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: Number(item.unitPrice) * item.quantity
          }))
        }
      }
    });
  });

  revalidatePath('/mayorista/facturacion');
  return { success: true, invoice };
}

export async function getWholesaleProfile() {
  const session = await getWholesaleSession();
  const wholesalerId = session.user.id;

  return prisma.userProfile.findUnique({
    where: { id: wholesalerId }
  });
}

const ALLOWED_WHOLESALE_FIELDS = [
  'storeName', 'bio', 'whatsappNumber', 'email',
  'city', 'provinceId', 'cityId', 'street', 'streetNumber',
  'apartment', 'block', 'address', 'deliveryRadius',
  'defaultDeliveryRadius', 'deliveryCost', 'offersDelivery',
  'image', 'latitude', 'longitude', 'businessHours',
  'acceptedPaymentMethods', 'minOrderAmount', 'freeDeliveryThreshold'
] as const;

export async function updateWholesaleProfile(data: Record<string, unknown>) {
  const session = await getWholesaleSession();
  const wholesalerId = session.user.id;

  const safeData: Record<string, unknown> = {};
  for (const key of ALLOWED_WHOLESALE_FIELDS) {
    if (data[key] !== undefined) safeData[key] = data[key];
  }

  await prisma.userProfile.update({
    where: { id: wholesalerId },
    data: safeData
  });

  revalidatePath('/mayorista/config');
  return { success: true };
}

