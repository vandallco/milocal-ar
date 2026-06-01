'use server';

import { prisma } from "@/lib/dal/catalog";

export async function getPublicStoreData(wholesalerId: string) {
  try {
    // 1. Buscar el perfil del mayorista
    const store = await prisma.userProfile.findFirst({
      where: {
        id: wholesalerId,
        role: 'MAYORISTA'
      },
      select: {
        id: true,
        storeName: true,
        storefrontImageUrl: true,
        address: true,
        city: true,
        whatsappNumber: true
      }
    });

    if (!store) {
      return { success: false, error: "Tienda no encontrada" };
    }

    // 2. Obtener las ofertas activas de este mayorista
    const offers = await prisma.offer.findMany({
      where: {
        wholesalerId: store.id,
        isActive: true
      },
      include: {
        product: true
      }
    });

    // 3. Mapear al formato esperado por el catálogo público
    const products = offers.map(o => ({
      id: o.product.id,
      name: o.product.name,
      brand: o.product.brand || 'Genérico',
      image: o.product.images?.[0] ?? null,
      unit: o.product.unitOfMeasure ?? 'unidad',
      price: Number(o.wholesalePrice)
    }));

    return {
      success: true,
      store,
      products
    };

  } catch (error) {
    console.error("Error en getPublicStoreData:", error);
    return { success: false, error: "Error interno del servidor" };
  }
}

