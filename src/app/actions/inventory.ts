'use server';

import { prisma } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth-helpers";
import { z } from "zod";
import { checkProvinceActive } from "@/lib/guards/province-guard";
import { bulkUpdateInventorySchema } from "@/lib/validations/inventory.schema";
import { validateInput } from "@/lib/validations/validate";
import { logAction } from "@/lib/audit";
import { withErrorHandling } from "@/lib/server-action-wrapper";
import { withRetry } from "@/lib/retry";

const IdSchema = z.string().min(1);
const GeographySchema = z.object({
  inventoryId: z.string().min(1).optional(),
  radius: z.number().min(0).max(5000).nullable().optional(),
  provinceIds: z.array(z.string().min(1)).optional(),
  cityIds: z.array(z.string().min(1)).optional(),
  roles: z.array(z.string()).optional()
});

/**
 * Actualiza la geografía específica de un ítem de inventario.
 */
export async function updateInventoryGeography(params: {
  inventoryId: string;
  radius?: number | null;
  provinceIds?: string[];
  cityIds?: string[];
  roles?: any[];
}) {
  const session = await requireAuth();

  try {
    const validParams = GeographySchema.parse(params);
    const { inventoryId, radius, provinceIds, cityIds, roles } = validParams;

    if (!inventoryId) throw new Error("Falta inventoryId");

    const inv = await prisma.inventory.findUnique({
       where: { id: inventoryId }
    });
    
    if (!inv) throw new Error("Item no encontrado");

    if (inv.wholesalerId !== session.user.id && session.user.role !== 'ADMIN') {
      throw new Error("No tienes permiso sobre este item");
    }

    await prisma.inventory.update({
      where: { id: inventoryId },
      data: {
        deliveryRadius: radius,
        targetRoles: roles as any[],
        targetProvinces: {
          set: (provinceIds || []).map(id => ({ id }))
        },
        targetCities: {
          set: (cityIds || []).map(id => ({ id }))
        }
      }
    });

    revalidatePath("/mayorista");
    revalidatePath("/fabrica");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: "Error interno" };
  }
}

/**
 * Actualiza la configuración de logística global de un perfil.
 */
export async function updateProfileLogistics(params: {
  radius?: number | null;
  provinceIds?: string[];
  cityIds?: string[];
  roles?: any[];
}) {
  const session = await requireAuth();

  try {
    const provinceCheck = await checkProvinceActive(session.user.id);
    if (!provinceCheck.active && session.user.role !== 'ADMIN') {
      return {
        success: false,
        error: `Operación bloqueada: La provincia ${provinceCheck.provinceName} está temporalmente desactivada.`
      };
    }

    const validParams = GeographySchema.parse(params);
    const { radius, provinceIds, cityIds, roles } = validParams;
    const userId = session.user.id;

    await prisma.userProfile.update({
      where: { id: userId },
      data: {
        defaultDeliveryRadius: radius,
        targetRoles: roles as any[],
        targetProvinces: {
          set: (provinceIds || []).map(id => ({ id }))
        },
        targetCities: {
          set: (cityIds || []).map(id => ({ id }))
        }
      }
    });

    revalidatePath("/mayorista");
    revalidatePath("/fabrica");
    revalidatePath("/shared/profile");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: "Error interno" };
  }
}

async function bulkUpdateInventoryInternal(rawUpdates: any): Promise<{ success: boolean; count?: number; error?: string }> {
  const session = await requireAuth();
  const userId = session.user.id;

  // Validar y sanitizar con Zod
  const data = validateInput(bulkUpdateInventorySchema, { updates: rawUpdates });

  // Envolver la transacción en reintentos ante desconexión
  await withRetry(() =>
    prisma.$transaction(async (tx) => {
      for (const update of data.updates) {
        // Optimistic Locking mediante updateMany filtrando por version
        const result = await tx.inventory.updateMany({
          where: {
            id: update.id,
            wholesalerId: userId,
            ...(update.version !== undefined ? { version: update.version } : {})
          },
          data: {
            wholesalePrice: update.price,
            stockQty: update.stockQty,
            version: { increment: 1 }
          }
        });

        if (result.count === 0) {
          throw new Error('STALE_VERSION');
        }
      }
    })
  );

  // Registro de Auditoría
  await logAction({
    userId,
    userRole: session.user.role,
    action: 'BULK_UPDATE_STOCK',
    resourceType: 'Inventory',
    metadata: { itemsCount: data.updates.length },
  });

  revalidatePath("/mayorista/inventario");
  revalidatePath("/fabrica/inventario");
  return { success: true, count: data.updates.length };
}

export const bulkUpdateInventory = withErrorHandling(bulkUpdateInventoryInternal, {
  actionName: 'bulkUpdateInventory'
});


