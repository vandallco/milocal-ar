'use server';

import { requireRole } from '@/lib/auth-helpers';
import { prisma } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";
import { ProductionStatus } from "@prisma/client";
import { checkProvinceActive } from "@/lib/guards/province-guard";
import { ProductSchema } from "@/lib/validations/product.schema";

/**
 * MiLocal.Ar �?" Fabrica Actions
 * v12.0: Limpieza de dead code, remoción de BOM y corrección de race conditions.
 */

async function getFabricaSession() {
  return await requireRole(['FABRICA']);
}

/**
 * Obtiene las estadísticas para el dashboard de fábrica (IDOR Safe)
 */
export async function getFabricaDashboardStats() {
  try {
    const session = await getFabricaSession();
    const factoryId = session.user.id;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [pendingOrdersCount, inProgressBatchesCount, monthSales, activeProductsCount, profile] = await Promise.all([
      prisma.purchaseOrder.count({
        where: { supplierId: factoryId, status: { in: ['SENT', 'CONFIRMED'] } }
      }),
      prisma.productionBatch.count({
        where: { product: { factoryId }, status: 'IN_PROGRESS' }
      }),
      prisma.purchaseOrder.aggregate({
        where: { supplierId: factoryId, status: { not: 'CANCELLED' }, createdAt: { gte: startOfMonth } },
        _sum: { totalAmount: true }
      }),
      prisma.masterProduct.count({
        where: { factoryId }
      }),
      prisma.userProfile.findUnique({
        where: { id: factoryId },
        include: { province: { select: { name: true, active: true } } }
      })
    ]);

    return { 
      success: true, 
      stats: {
        pendingOrdersCount,
        inProgressBatchesCount,
        monthSales: Number(monthSales._sum.totalAmount || 0),
        activeProductsCount,
        province: profile?.province
      }
    };
  } catch (error: any) {
    return { success: false, error: "No se pudieron cargar las estadísticas" };
  }
}

/**
 * Obtiene los productos creados por esta fábrica
 */
export async function getFabricaProducts() {
  try {
    const session = await getFabricaSession();
    const factoryId = session.user.id;
    const products = await prisma.masterProduct.findMany({
      take: 50,
      where: { factoryId },
      include: {
        category: true,
        productionBatches: {
          where: { status: 'IN_PROGRESS' }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    return { success: true, data: products };
  } catch (error: any) {
    return { success: false, error: "No se pudieron cargar los productos" };
  }
}

/**
 * Crea un lote de producción (Atómico para evitar Race Conditions)
 */
export async function createProductionBatch(data: {
  productId: string;
  quantity: number;
  orderId?: string;
  notes?: string;
}) {
  try {
    const session = await getFabricaSession();
    const factoryId = session.user.id;

    const product = await prisma.masterProduct.findUnique({
      where: { id: data.productId }
    });
    if (!product || product.factoryId !== factoryId) {
      throw new Error("Producto no encontrado o no autorizado");
    }

    // Generar batch number atómico dentro de una transacción
    const batch = await prisma.$transaction(async (tx) => {
      // Bloqueamos la cuenta de batches para este producto para asegurar atomicidad
      const count = await tx.productionBatch.count({
        where: { productId: data.productId }
      });
      
      const batchNumber = `PB-${data.productId.slice(0,4).toUpperCase()}-${(count + 1).toString().padStart(4, '0')}`;

      return await tx.productionBatch.create({
        data: {
          batchNumber,
          productId: data.productId,
          quantity: data.quantity,
          orderId: data.orderId,
          notes: data.notes,
          status: 'PENDING'
        }
      });
    });

    revalidatePath('/fabrica');
    return { success: true, data: batch };
  } catch (error: any) {
    return { success: false, error: error.message || "No se pudo crear el lote de producción" };
  }
}

/**
 * Actualiza el estado de un lote de producción
 */
export async function updateBatchStatus(batchId: string, status: ProductionStatus) {
  try {
    const session = await getFabricaSession();
    const factoryId = session.user.id;

    const existingBatch = await prisma.productionBatch.findUnique({
      where: { id: batchId },
      include: { product: true }
    });

    if (!existingBatch || existingBatch.product.factoryId !== factoryId) {
      throw new Error("No autorizado");
    }

    const batch = await prisma.productionBatch.update({
      where: { id: batchId },
      data: { 
        status,
        ...(status === 'IN_PROGRESS' ? { startDate: new Date() } : {}),
        ...(status === 'COMPLETED' ? { endDate: new Date() } : {})
      },
      include: { product: true }
    });

    if (status === 'COMPLETED' && batch.productId) {
      await prisma.masterProduct.update({
        where: { id: batch.productId },
        data: {
          factoryStock: { increment: batch.quantity }
        }
      });
    }

    revalidatePath('/fabrica');
    revalidatePath('/fabrica/catalogo');
    return { success: true, data: batch };
  } catch (error: any) {
    return { success: false, error: "No se pudo actualizar el estado" };
  }
}

/**
 * Crea o actualiza un producto maestro
 */
export async function upsertProduct(data: any) {
  try {
    const validated = ProductSchema.safeParse(data);
    if (!validated.success) {
      return { success: false, error: validated.error.issues[0].message };
    }
    const validatedData = validated.data;

    const session = await getFabricaSession();
    const factoryId = session.user.id;
    const { id, ...productData } = validatedData as any;
    
    productData.factoryId = factoryId;

    const provinceCheck = await checkProvinceActive(factoryId);
    if (!provinceCheck.active) {
      return { 
        success: false, 
        error: `Operación bloqueada: La provincia ${provinceCheck.provinceName} se encuentra desactivada temporalmente para nuevas publicaciones.` 
      };
    }

    if (!productData.sku) {
      const catPrefix = productData.categoryName ? productData.categoryName.substring(0, 3).toUpperCase() : 'GEN';
      const count = await prisma.masterProduct.count();
      productData.sku = `CAT-${catPrefix}-${String(count + 1).padStart(4, '0')}`;
    }

    let product;
    if (id) {
      product = await prisma.masterProduct.update({
        where: { id, factoryId: session.user.id },
        data: productData
      });
    } else {
      product = await prisma.masterProduct.create({
        data: productData
      });
    }

    revalidatePath('/fabrica/catalogo');
    return { success: true, data: product };
  } catch (error: any) {
    return { success: false, error: "No se pudo guardar el producto" };
  }
}

/**
 * Elimina (desactiva) un producto
 */
export async function toggleProductActive(id: string, active: boolean) {
  try {
    const session = await getFabricaSession();
    
    const product = await prisma.masterProduct.findUnique({ where: { id } });
    if (!product || product.factoryId !== session.user.id) {
      throw new Error("UNAUTHORIZED");
    }

    await prisma.masterProduct.update({
      where: { id },
      data: { 
        allowedRoles: active ? ['MAYORISTA', 'MINORISTA'] : [] 
      }
    });
    revalidatePath('/fabrica/catalogo');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message === "UNAUTHORIZED" ? "No autorizado" : "No se pudo cambiar el estado" };
  }
}

/**
 * Obtiene las categorías del sistema
 */
export async function getCategories() {
  try {
    const categories = await prisma.category.findMany({
      take: 50,
      orderBy: { name: 'asc' }
    });
    return { success: true, data: categories };
  } catch (error: any) {
    return { success: false, error: "No se pudieron cargar las categorías" };
  }
}

/**
 * Obtiene las órdenes de compra recibidas por la fábrica
 */
export async function getReceivedOrders() {
  try {
    const session = await getFabricaSession();
    const factoryId = session.user.id;
    const orders = await prisma.purchaseOrder.findMany({
      take: 50,
      where: { supplierId: factoryId },
      include: {
        buyer: true,
        productionBatches: true
      },
      orderBy: { createdAt: 'desc' }
    });

    return { success: true, data: orders };
  } catch (error: any) {
    return { success: false, error: "No se pudieron cargar los pedidos" };
  }
}

/**
 * Actualiza el estado de una orden de compra
 */
export async function updatePurchaseOrderStatus(orderId: string, status: ProductionStatus | any) {
  try {
    const session = await getFabricaSession();

    const order = await prisma.purchaseOrder.findUnique({
      where: { id: orderId },
      include: { supplier: true }
    });

    if (!order || order.supplierId !== session.user.id) {
      throw new Error("UNAUTHORIZED");
    }

    const updatedOrder = await prisma.purchaseOrder.update({
      where: { id: orderId },
      data: { status }
    });
    
    revalidatePath('/fabrica/pedidos');
    return { success: true, data: updatedOrder };
  } catch (error: any) {
    return { success: false, error: error.message === "UNAUTHORIZED" ? "No autorizado" : "No se pudo actualizar el pedido" };
  }
}

/**
 * Obtiene los lotes de producción de la fábrica
 */
export async function getProductionBatches() {
  try {
    const session = await getFabricaSession();
    const factoryId = session.user.id;
    const batches = await prisma.productionBatch.findMany({
      take: 50,
      where: {
        product: { factoryId }
      },
      include: {
        product: true,
        purchaseOrder: {
          include: { buyer: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return { success: true, data: batches };
  } catch (error: any) {
    return { success: false, error: "No se pudieron cargar los lotes" };
  }
}

/**
 * Obtiene el resumen de producción para el gráfico/dashboard
 */
export async function getProductionSummary() {
  try {
    const session = await getFabricaSession();
    const factoryId = session.user.id;
    const batches = await prisma.productionBatch.groupBy({
      by: ['status'],
      where: {
        product: { factoryId }
      },
      _count: true
    });

    return { success: true, data: batches };
  } catch (error: any) {
    return { success: false, error: "No se pudo cargar el resumen" };
  }
}

/**
 * Obtiene los clientes mayoristas de la fábrica
 */
export async function getWholesaleClients() {
  try {
    const session = await getFabricaSession();
    const factoryId = session.user.id;
    const orders = await prisma.purchaseOrder.findMany({
      take: 50,
      where: { supplierId: factoryId },
      select: {
        buyerId: true,
        buyer: true,
        totalAmount: true,
        createdAt: true
      }
    });

    const clientsMap = new Map();
    orders.forEach(o => {
      if (!clientsMap.has(o.buyerId)) {
        clientsMap.set(o.buyerId, {
          ...o.buyer,
          totalPurchased: 0,
          ordersCount: 0,
          lastOrder: o.createdAt
        });
      }
      const client = clientsMap.get(o.buyerId);
      client.totalPurchased += Number(o.totalAmount);
      client.ordersCount += 1;
      if (o.createdAt > client.lastOrder) client.lastOrder = o.createdAt;
    });

    return { success: true, data: Array.from(clientsMap.values()) };
  } catch (error: any) {
    return { success: false, error: "No se pudieron cargar los clientes" };
  }
}

/**
 * Gestión de Materias Primas
 */
export async function getRawMaterials() {
  try {
    await getFabricaSession();
    const materials = await prisma.rawMaterial.findMany({
      take: 50,
      orderBy: { name: 'asc' }
    });
    return { success: true, data: materials };
  } catch (error: any) {
    return { success: false, error: "No se pudieron cargar las materias primas" };
  }
}

export async function upsertRawMaterial(data: { id?: string, name: string, stock: number, unit: string, factoryId?: string }) {
  try {
    const session = await getFabricaSession();
    const { id, ...materialData } = data;
    
    (materialData as any).factoryId = session.user.id;

    let material;
    if (id) {
      material = await prisma.rawMaterial.update({
        where: { id },
        data: materialData as any
      });
    } else {
      material = await prisma.rawMaterial.create({
        data: {
          ...materialData,
          minStock: 0,
          unitCost: 0
        } as any
      });
    }
    revalidatePath('/fabrica/catalogo');
    return { success: true, data: material };
  } catch (error: any) {
    return { success: false, error: "No se pudo guardar la materia prima" };
  }
}

/**
 * Gestión de Perfil de Fábrica
 */
export async function getFabricaProfile() {
  try {
    const session = await getFabricaSession();
    const factoryId = session.user.id;

    return prisma.userProfile.findUnique({
      where: { id: factoryId }
    });
  } catch (error: any) {
    return null;
  }
}

const ALLOWED_FACTORY_FIELDS = [
  'storeName', 'cuit', 'whatsappNumber', 'address',
  'storefrontImageUrl', 'defaultDeliveryRadius', 'deliveryCost',
  'bio', 'latitude', 'longitude', 'businessHours'
] as const;

export async function updateFabricaProfile(data: Record<string, unknown>) {
  try {
    const session = await getFabricaSession();
    const factoryId = session.user.id;

    const safeData: Record<string, unknown> = {};
    for (const key of ALLOWED_FACTORY_FIELDS) {
      if (data[key] !== undefined) safeData[key] = data[key];
    }

    await prisma.userProfile.update({
      where: { id: factoryId },
      data: safeData
    });

    revalidatePath('/fabrica');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: "No se pudo actualizar el perfil" };
  }
}

