'use server';

import { requireAuth, requireRole } from '@/lib/auth-helpers';
import { prisma } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";

import { serialize } from "@/lib/serialize";

async function getRetailSession() {
  const session = await requireAuth();
  if (session.user.role === 'MINORISTA') return serialize(session);
  throw new Error('No autenticado o rol inválido');
}

/**
 * Registra una venta en el POS del minorista y descuenta el stock.
 */
export async function recordRetailSale(items: { productId: string; quantity: number; unitPrice: number }[], customerId?: string) {
  const session = await getRetailSession();
  const retailerId = session.user.id;

  return await prisma.$transaction(async (tx) => {
    let totalAmount = 0;
    let totalProfit = 0;
    const saleItems = [];

    for (const item of items) {
      // 1. Buscar el stock actual
      const stockEntry = await tx.retailStock.findUnique({
        where: {
          retailerId_productId: { retailerId, productId: item.productId }
        }
      });

      if (!stockEntry || stockEntry.currentStock < item.quantity) {
        throw new Error(`Stock insuficiente para el producto ${item.productId}`);
      }

      // Validación de precio del lado del servidor
      const expectedPrice = Number(stockEntry.localPrice || 0);
      if (item.unitPrice < expectedPrice) {
         throw new Error(`Precio inválido para el producto ${item.productId}. El mínimo es ${expectedPrice}`);
      }

      const unitCost = stockEntry.averageCost ? Number(stockEntry.averageCost) : 0;
      const profit = (item.unitPrice - unitCost) * item.quantity;
      
      totalAmount += item.unitPrice * item.quantity;
      totalProfit += profit;

      // 2. Descontar stock
      await tx.retailStock.update({
        where: { id: stockEntry.id },
        data: { currentStock: { decrement: item.quantity } }
      });

      saleItems.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        unitCost: unitCost
      });
    }

    // 3. Crear la venta (vinculando cliente si existe)
    const sale = await tx.retailSale.create({
      data: {
        retailerId,
        customerId: customerId || undefined,
        totalAmount,
        totalProfit,
        items: {
          create: saleItems
        }
      }
    });

    revalidatePath("/minorista/pos");
    revalidatePath("/minorista/inventario");
    
    return { success: true, saleId: sale.id };
  });
}

/**
 * Actualiza el stock manual de un producto.
 */
export async function updateRetailStock(productId: string, currentStock: number, localPrice: number, minStock: number) {
  const session = await requireRole('MINORISTA');
  const retailerId = session.user.id;

  const stock = await prisma.retailStock.upsert({
    where: {
      retailerId_productId: {
        retailerId,
        productId
      }
    },
    update: {
      currentStock,
      localPrice,
      minStock
    },
    create: {
      retailerId,
      productId,
      currentStock,
      localPrice,
      minStock
    }
  });

  revalidatePath("/minorista/inventario");
  return { success: true, stockId: stock.id };
}

/**
 * Obtiene el inventario propio del minorista con detalles de los productos.
 */
export async function getRetailInventory() {
  const session = await requireRole('MINORISTA');
  const retailerId = session.user.id;

  return await prisma.retailStock.findMany({
      take: 25,
    where: { retailerId },
    include: {
      product: {
        select: {
          name: true,
          brand: true,
          categoryId: true,
          category: { select: { name: true } }
        }
      }
    },
    orderBy: {
      product: { name: 'asc' }
    }
  });
}

/**
 * Agrega un producto manualmente al inventario del minorista.
 * Si el producto no existe en MasterProduct, lo crea.
 */
export async function addRetailerProduct(data: {
  name: string;
  category: string;
  cost: number;
  price: number;
  initialStock: number;
  barcode?: string;
}) {
  const session = await requireRole('MINORISTA');
  const retailerId = session.user.id;

  return await prisma.$transaction(async (tx) => {
    // 1. Buscar o Crear MasterProduct
    let sku = data.barcode || `K${Date.now()}`;
    let masterProd = await tx.masterProduct.findUnique({ where: { sku } });

    if (!masterProd) {
      let categoryRecord = await tx.category.findFirst({ where: { name: { contains: data.category, mode: 'insensitive' } } });
      if (!categoryRecord) {
        categoryRecord = await tx.category.create({
          data: { name: data.category }
        });
      }

      masterProd = await tx.masterProduct.create({
        data: {
          name: data.name,
          brand: 'Genérica',
          sku: sku,
          categoryId: categoryRecord.id,
          suggestedRetailPrice: data.price
        }
      });
    }

    // 2. Crear o Actualizar RetailStock
    const stock = await tx.retailStock.upsert({
      where: {
        retailerId_productId: {
          retailerId,
          productId: masterProd.id
        }
      },
      update: {
        currentStock: { increment: data.initialStock },
        localPrice: data.price,
        averageCost: data.cost
      },
      create: {
        retailerId,
        productId: masterProd.id,
        currentStock: data.initialStock,
        localPrice: data.price,
        averageCost: data.cost,
        minStock: 5
      }
    });

    revalidatePath("/minorista/inventario");
    revalidatePath("/minorista/pos");
    return { success: true, stockId: stock.id };
  });
}

/**
 * Obtiene metadata de logística para una lista de mayoristas (costos de envío, umbral gratis, etc).
 */
export async function getWholesalersMeta(wholesalerIds: string[]) {
  if (!wholesalerIds.length) return {};
  
  const wholesalers = await prisma.userProfile.findMany({
      take: 25,
    where: { 
      id: { in: wholesalerIds },
      role: 'MAYORISTA'
    },
    select: {
      id: true,
      storeName: true,
      city: true,
      offersDelivery: true,
      deliveryCost: true,
      metadata: true,
      reputationScore: true
    }
  });

  const metaMap: Record<string, any> = {};
  wholesalers.forEach(w => {
    metaMap[w.id] = serialize(w);
  });
  
  return metaMap;
}

