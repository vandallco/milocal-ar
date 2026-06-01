'use server';

import { requireAuth } from '@/lib/auth-helpers';
import { prisma, getMyProducts as getMyProductsDAL } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";
import { checkProvinceActive } from "@/lib/guards/province-guard";
import { ProductSchema } from "@/lib/validations/product.schema";
import { logger } from "@/lib/logger";
import { eventBus, AppEvents } from "@/lib/events/event-bus";
import { headers } from "next/headers";
import { validateProductContent } from "@/lib/moderation-validation";


/**
 * Sesión válida para Fabrica o Mayorista
 */
async function getSellerSession() {
  const session = await requireAuth();
  if (session.user.role === "FABRICA" || session.user.role === "MAYORISTA") return session;
  throw new Error('No autenticado o rol insuficiente');
}

/**
 * Datos del formulario completo de producto (P6)
 */
export interface ProductFormData {
  id?: string;
  name: string;
  brand: string;
  description: string;
  categoryId: string;
  sku?: string;
  factoryCostPrice?: number;    // Para fábricas: precio de costo/mayorista
  suggestedRetailPrice?: number; // Precio sugerido al público
  bulkPrice?: number;            // Precio por bulto
  bulkQuantity?: number;         // Unidades por bulto
  stockQty: number;
  lowStockAlert?: number;
  minOrderQty: number;
  maxOrderQty?: number;
  deliveryDays: number;
  isActive: boolean;             // false = Borrador
  allowedRoles?: string[];
  images?: string[];             // URLs de imágenes ya subidas
}

/**
 * Obtiene la lista de categorías para el selector del formulario
 */
export async function getCategories() {
  const categories = await prisma.category.findMany({
      take: 25,
    orderBy: { name: "asc" },
    select: { id: true, name: true }
  });
  return categories;
}

/**
 * Crea o actualiza un producto (P6 âñ,��?� formulario completo)
 * Compatible con Fábrica y Mayorista
 */
export async function saveProduct(data: ProductFormData) {
  const reqHeaders = await headers();
  const requestId = reqHeaders.get("x-request-id");
  const logCtx = { requestId, action: 'saveProduct', productId: data.id };

  try {
    const session = await getSellerSession();
    const userId = session.user.id;
    const role = session.user.role;

    // Guard de provincia
    const provinceCheck = await checkProvinceActive(userId);
    if (!provinceCheck.active) {
      return {
        success: false,
        error: `Operación bloqueada: La provincia ${provinceCheck.provinceName} está temporalmente desactivada para nuevas publicaciones.`
      };
    }

    const validated = ProductSchema.safeParse(data);
    if (!validated.success) {
      return { success: false, error: validated.error.issues[0].message };
    }

    const validatedData = validated.data;


    // Generar SKU si no hay
    let sku = data.sku?.trim();
    if (!sku) {
      const catPrefix = data.categoryId.substring(0, 3).toUpperCase();
      const count = await prisma.masterProduct.count();
      sku = `P6-${catPrefix}-${String(count + 1).padStart(5, "0")}`;
    }

    // Verificar SKU único
    if (sku && !data.id) {
      const existing = await prisma.masterProduct.findUnique({ where: { sku } });
      if (existing) {
        return { success: false, error: `El código SKU "${sku}" ya está en uso. Usá otro.` };
      }
    }

    const productData: any = {
      name: validatedData.name.trim(),
      brand: validatedData.brand.trim(),
      description: validatedData.description.trim(),
      categoryId: validatedData.categoryId,
      sku,
      factoryCostPrice: validatedData.factoryCostPrice ?? null,
      suggestedRetailPrice: validatedData.suggestedRetailPrice ?? null,
      bulkPrice: validatedData.bulkPrice ?? null,
      bulkQuantity: validatedData.bulkQuantity ?? null,
      stockQty: validatedData.stockQty,
      lowStockAlert: validatedData.lowStockAlert ?? null,
      minOrderQty: validatedData.minOrderQty || 1,
      maxOrderQty: validatedData.maxOrderQty ?? null,
      deliveryDays: validatedData.deliveryDays || 3,
      isActive: validatedData.isActive,
      allowedRoles: (validatedData.allowedRoles as any[]) ?? ["MINORISTA", "MAYORISTA"],
      images: validatedData.images ?? [],
    };


    // Solo las fábricas son dueñas directas del producto
    if (role === "FABRICA") {
      productData.factoryId = userId;
    }

    let product;
    if (data.id) {
      product = await prisma.masterProduct.update({
        where: { id: data.id },
        data: productData
      });
    } else {
      product = await prisma.masterProduct.create({ data: productData });
    }

    // FIX-26a: Validación automática de contenido
    const moderationResult = await validateProductContent(product.id);
    const moderationWarning = moderationResult.success ? "" : ` (ADVERTENCIA: ${moderationResult.issues?.join(", ")})`;

    revalidatePath("/fabrica/catalogo");
    revalidatePath("/mayorista/inventario");

    // EDA: Emitir evento
    if (data.id) {
      eventBus.emit(AppEvents.PRODUCT_UPDATED, { productId: product.id, categoryId: data.categoryId, userId: session.user.id });
    } else {
      eventBus.emit(AppEvents.PRODUCT_CREATED, { productId: product.id, userId: session.user.id });
    }

    return { success: true, data: product, warning: moderationWarning };
  } catch (error: any) { if (error.message === "redirected") throw error;
    logger.error('Error en saveProduct', { ...logCtx, error: error.message });
    return { success: false, error: error.message || "No se pudo guardar el producto." };
  }
}

/**
 * Obtiene los productos del vendedor actual con soporte para paginación por cursor.
 */
export async function getMyProducts(cursor?: string, take: number = 25) {
  try {
    const session = await getSellerSession();
    const result = await getMyProductsDAL({
      userId: session.user.id,
      role: session.user.role,
      cursor,
      take
    });

    return {
      success: true,
      products: result.data,
      nextCursor: result.nextCursor,
      hasMore: result.hasMore
    };
  } catch (error: any) { if (error.message === "redirected") throw error;
    logger.error('Error en getMyProducts Action:', error);
    return { success: false, error: error.message, products: [] };
  }
}

/**
 * Activa o desactiva (borrador) un producto
 */
export async function toggleProductStatus(id: string, isActive: boolean) {
  try {
    const session = await getSellerSession();
    const userId = session.user.id;

    const existing = await prisma.masterProduct.findUnique({ where: { id } });
    if (!existing || existing.factoryId !== userId) {
      throw new Error("No autorizado para modificar este producto.");
    }

    await prisma.masterProduct.update({
      where: { id },
      data: { isActive }
    });
    revalidatePath("/fabrica/catalogo");
    revalidatePath("/mayorista/inventario");
    return { success: true };
  } catch (error: any) { if (error.message === "redirected") throw error;
    return { success: false, error: error.message };
  }
}

/**
 * Elimina un producto (solo si no tiene pedidos asociados)
 */
export async function deleteProduct(id: string) {
  try {
    const session = await getSellerSession();
    const userId = session.user.id;

    const existing = await prisma.masterProduct.findUnique({ where: { id } });
    if (!existing || existing.factoryId !== userId) {
      throw new Error("No autorizado para eliminar este producto.");
    }

    const orderItems = await prisma.orderItem.count({ where: { productId: id } });
    if (orderItems > 0) {
      return {
        success: false,
        error: "No se puede eliminar un producto con pedidos asociados. Marcalo como borrador en su lugar."
      };
    }
    // El middleware de soft delete interceptará esto automáticamente
    await prisma.masterProduct.delete({ where: { id } });
    
    logger.info('Producto eliminado (Soft Delete)', { productId: id });
    revalidatePath("/fabrica/catalogo");
    return { success: true };
  } catch (error: any) { if (error.message === "redirected") throw error;
    logger.error('Error en deleteProduct', { productId: id, error: error.message });
    return { success: false, error: error.message };
  }
}

