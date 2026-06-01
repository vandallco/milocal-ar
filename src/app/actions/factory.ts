'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireRole } from '@/lib/auth-helpers';
import { revalidatePath } from "next/cache";

/**
 * Server Action: Actualizar Precio Sugerido (SRP)
 */
export async function updateSuggestedPrice(productId: string, newPrice: number) {
  const session = await requireRole("FABRICA");

  try {
    // 1. Verificar propiedad del producto
    const product = await prisma.masterProduct.findUnique({
      where: { id: productId },
      select: { factoryId: true }
    });

    if (!product || product.factoryId !== session.user.id) {
       throw new Error("Producto no encontrado o no pertenece a tu fábrica.");
    }

    // 2. Actualizar el SRP
    await prisma.masterProduct.update({
      where: { id: productId },
      data: { suggestedRetailPrice: newPrice }
    });

    revalidatePath('/fabrica');
    return { success: true };
    
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

