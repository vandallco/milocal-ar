'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireAuth, requireRole } from "@/lib/auth-helpers";
import { uploadImage } from "@/lib/supabaseStorage";
import { revalidatePath } from "next/cache";
import { consumeCredits } from "@/lib/credits";
import { invalidateOnMutation } from "@/lib/cache-strategy";

// Generar un slug único e higienizado a partir del nombre comercial del mayorista
async function generateUniqueSlug(storeName: string): Promise<string> {
  let baseSlug = storeName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // eliminar tildes y diacríticos
    .trim()
    .replace(/[^a-z0-9]+/g, "-") // reemplazar caracteres no alfanuméricos por guiones
    .replace(/(^-|-$)/g, ""); // quitar guiones sobrantes al inicio y final

  if (!baseSlug) {
    baseSlug = "tienda";
  }

  let slug = baseSlug;
  let counter = 1;

  while (true) {
    const existing = await prisma.mayoristaPage.findUnique({
      where: { slug }
    });
    if (!existing) {
      break;
    }
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return slug;
}

/**
 * Crea o actualiza la configuración básica de la página de un mayorista.
 */
export async function createOrUpdateMayoristaPage(data: {
  descripcion?: string;
  pedidoMinimo?: number;
  costoEnvio?: number;
  envioGratisDesde?: number;
  tiempoEntrega?: string;
  mediosPago?: string[];
  isActive?: boolean;
}) {
  try {
    const session = await requireRole('MAYORISTA');
    const userId = session.user.id;

    // Buscar si ya existe la página
    let page = await prisma.mayoristaPage.findUnique({
      where: { userId }
    });

    if (page) {
      // Actualizar datos existentes
      page = await prisma.mayoristaPage.update({
        where: { userId },
        data: {
          descripcion: data.descripcion,
          pedidoMinimo: data.pedidoMinimo !== undefined ? data.pedidoMinimo : undefined,
          costoEnvio: data.costoEnvio !== undefined ? data.costoEnvio : undefined,
          envioGratisDesde: data.envioGratisDesde !== undefined ? data.envioGratisDesde : undefined,
          tiempoEntrega: data.tiempoEntrega !== undefined ? data.tiempoEntrega : undefined,
          mediosPago: data.mediosPago !== undefined ? data.mediosPago : undefined,
          isActive: data.isActive !== undefined ? data.isActive : undefined,
        }
      });
    } else {
      // Obtener el storeName del perfil
      const profile = await prisma.userProfile.findUnique({
        where: { id: userId },
        select: { storeName: true }
      });
      if (!profile) {
        throw new Error("Perfil de usuario no encontrado.");
      }

      const slug = await generateUniqueSlug(profile.storeName);

      // Crear nueva página comercial
      page = await prisma.mayoristaPage.create({
        data: {
          userId,
          slug,
          descripcion: data.descripcion,
          pedidoMinimo: data.pedidoMinimo,
          costoEnvio: data.costoEnvio,
          envioGratisDesde: data.envioGratisDesde,
          tiempoEntrega: data.tiempoEntrega,
          mediosPago: data.mediosPago || [],
          isActive: data.isActive !== undefined ? data.isActive : true,
        }
      });

      // Asociar ofertas existentes del mayorista a esta nueva página
      await prisma.offer.updateMany({
        where: { wholesalerId: userId },
        data: { mayoristaPageId: page.id }
      });
    }

    revalidatePath(`/mayorista/tienda/${page.slug}`);
    revalidatePath("/minorista/mayoristas");

    invalidateOnMutation('tienda', userId);

    return { success: true, page };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Actualiza la apariencia e imágenes de logo/portada de la tienda mayorista.
 */
export async function updatePageAppearance(formData: FormData) {
  try {
    const session = await requireRole('MAYORISTA');
    const userId = session.user.id;

    // Obtener campos de texto y numéricos desde el FormData
    const descripcion = formData.get("descripcion") as string | null;
    const pedidoMinimoRaw = formData.get("pedidoMinimo");
    const costoEnvioRaw = formData.get("costoEnvio");
    const envioGratisDesdeRaw = formData.get("envioGratisDesde");
    const tiempoEntrega = formData.get("tiempoEntrega") as string | null;
    const mediosPagoRaw = formData.get("mediosPago") as string | null;

    const pedidoMinimo = pedidoMinimoRaw ? Number(pedidoMinimoRaw) : null;
    const costoEnvio = costoEnvioRaw ? Number(costoEnvioRaw) : null;
    const envioGratisDesde = envioGratisDesdeRaw ? Number(envioGratisDesdeRaw) : null;

    let mediosPago: string[] = [];
    if (mediosPagoRaw) {
      try {
        mediosPago = JSON.parse(mediosPagoRaw);
      } catch (e) {
        mediosPago = mediosPagoRaw.split(",").map(m => m.trim()).filter(Boolean);
      }
    }

    // Buscar página del mayorista
    let page = await prisma.mayoristaPage.findUnique({
      where: { userId }
    });

    let slug = page?.slug;
    if (!page) {
      const profile = await prisma.userProfile.findUnique({
        where: { id: userId },
        select: { storeName: true }
      });
      if (!profile) {
        throw new Error("Perfil de usuario no encontrado.");
      }
      slug = await generateUniqueSlug(profile.storeName);
    }

    // Manejar subidas a Supabase Storage bucket page-images
    let logoUrl = page?.logoUrl || null;
    let coverUrl = page?.coverUrl || null;

    const logoFile = formData.get("logoFile") as File | null;
    if (logoFile && logoFile.size > 0) {
      logoUrl = await uploadImage(logoFile, 'page-images');
    }

    const coverFile = formData.get("coverFile") as File | null;
    if (coverFile && coverFile.size > 0) {
      coverUrl = await uploadImage(coverFile, 'page-images');
    }

    if (page) {
      page = await prisma.mayoristaPage.update({
        where: { userId },
        data: {
          descripcion,
          pedidoMinimo,
          costoEnvio,
          envioGratisDesde,
          tiempoEntrega,
          mediosPago,
          logoUrl,
          coverUrl
        }
      });
    } else {
      page = await prisma.mayoristaPage.create({
        data: {
          userId,
          slug: slug!,
          descripcion,
          pedidoMinimo,
          costoEnvio,
          envioGratisDesde,
          tiempoEntrega,
          mediosPago,
          logoUrl,
          coverUrl,
          isActive: true
        }
      });

      // Asociar ofertas existentes del mayorista a esta nueva página
      await prisma.offer.updateMany({
        where: { wholesalerId: userId },
        data: { mayoristaPageId: page.id }
      });
    }

    revalidatePath(`/mayorista/tienda/${page.slug}`);
    revalidatePath("/minorista/mayoristas");

    invalidateOnMutation('tienda', userId);

    return { success: true, page };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Seguir o dejar de seguir una página comercial. Retorna el estado final.
 */
export async function toggleFollowPage(pageId: number) {
  try {
    const session = await requireAuth();
    const followerId = session.user.id;

    // Buscar si ya sigue a la página
    const existing = await prisma.pageFollower.findUnique({
      where: {
        pageId_followerId: {
          pageId,
          followerId
        }
      }
    });

    if (existing) {
      // Dejar de seguir (unfollow)
      await prisma.pageFollower.delete({
        where: {
          pageId_followerId: {
            pageId,
            followerId
          }
        }
      });

      return { success: true, following: false };
    } else {
      // Comenzar a seguir (follow)
      const followerRelation = await prisma.pageFollower.create({
        data: {
          pageId,
          followerId
        },
        include: {
          page: true,
          follower: true
        }
      });

      // Notificar al mayorista del nuevo seguidor
      await prisma.notification.create({
        data: {
          userId: followerRelation.page.userId,
          type: "NUEVO_SEGUIDOR",
          title: "�Y'� Nuevo Seguidor",
          message: `El minorista "${followerRelation.follower.storeName}" ha comenzado a seguir tu página comercial.`,
          priority: "LOW",
          sentVia: "in_app"
        }
      });

      return { success: true, following: true };
    }
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Comprobar si el minorista autenticado sigue al mayorista.
 */
export async function isFollowingPage(pageId: number): Promise<boolean> {
  try {
    const session = await requireAuth();
    const followerId = session.user.id;

    const follower = await prisma.pageFollower.findUnique({
      where: {
        pageId_followerId: {
          pageId,
          followerId
        }
      }
    });

    return !!follower;
  } catch {
    return false;
  }
}

/**
 * Retorna la cantidad total de seguidores de una página comercial.
 */
export async function getFollowersCount(pageId: number): Promise<number> {
  try {
    return await prisma.pageFollower.count({
      where: { pageId }
    });
  } catch {
    return 0;
  }
}

/**
 * Retorna todas las páginas de mayoristas seguidas por el usuario logueado.
 */
export async function getUserFollowedPages() {
  try {
    const session = await requireAuth();
    const followerId = session.user.id;

    const followed = await prisma.pageFollower.findMany({
      where: { followerId },
      include: {
        page: {
          include: {
            user: true
          }
        }
      }
    });

    return followed.map(f => f.page);
  } catch (error) {
    console.error("Error al obtener páginas seguidas:", error);
    return [];
  }
}

/**
 * Incrementa el contador de visitas de forma atómica.
 */
export async function registerPageVisit(pageId: number) {
  try {
    const updated = await prisma.mayoristaPage.update({
      where: { id: pageId },
      data: { visitCount: { increment: 1 } }
    });

    return { success: true, visitCount: updated.visitCount };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Permite al mayorista destacar o quitar de destacados una oferta.
 * Destacar consume 5 créditos mediante la regla 'destacar_producto'.
 */
export async function toggleFeaturedOffer(offerId: string) {
  try {
    const session = await requireRole('MAYORISTA');
    const userId = session.user.id;

    const offer = await prisma.offer.findUnique({
      where: { id: offerId },
      include: { mayoristaPage: true }
    });

    if (!offer) {
      throw new Error("Oferta no encontrada.");
    }

    if (offer.wholesalerId !== userId && session.user.role !== 'ADMIN') {
      throw new Error("No autorizado para modificar esta oferta.");
    }

    // Si ya está destacada, la quitamos de destacados de forma gratuita
    if (offer.isFeatured) {
      const updated = await prisma.offer.update({
        where: { id: offerId },
        data: {
          isFeatured: false,
          featuredAt: null
        }
      });

      if (offer.mayoristaPage?.slug) {
        revalidatePath(`/mayorista/tienda/${offer.mayoristaPage.slug}`);
      }

      return { success: true, isFeatured: false, queued: false };
    }

    // Si no está destacada, consumimos 5 créditos (regla 'destacar_producto')
    const result = await consumeCredits(userId, 'destacar_producto', { offerId });

    if (result.queued) {
      return {
        success: true,
        isFeatured: false,
        queued: true,
        message: "Se superó el tope diario de créditos. La solicitud ha sido encolada para mañana."
      };
    }

    // Activar destacado e identificar la página
    let mayoristaPageId = offer.mayoristaPageId;
    if (!mayoristaPageId) {
      const page = await prisma.mayoristaPage.findUnique({
        where: { userId }
      });
      if (page) {
        mayoristaPageId = page.id;
      }
    }

    const updated = await prisma.offer.update({
      where: { id: offerId },
      data: {
        isFeatured: true,
        featuredAt: new Date(),
        mayoristaPageId
      },
      include: {
        mayoristaPage: true
      }
    });

    if (updated.mayoristaPage?.slug) {
      revalidatePath(`/mayorista/tienda/${updated.mayoristaPage.slug}`);
    }

    return { success: true, isFeatured: true, queued: false };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Actualiza la apariencia completa de la tienda incluyendo slug, colores y redes sociales.
 * El slug tiene un límite de 2 cambios por mes.
 */
export async function updatePageSlugAndAppearance(data: {
  slug?: string;
  colores?: { primario: string; secundario: string };
  redesSociales?: { instagram?: string; facebook?: string; tiktok?: string; website?: string };
}) {
  try {
    const session = await requireRole('MAYORISTA');
    const userId = session.user.id;

    const page = await prisma.mayoristaPage.findUnique({ where: { userId } });
    if (!page) {
      return { success: false, error: 'No tenés página de tienda aún. Configurá la tienda primero.' };
    }

    const updateData: Record<string, any> = {};

    // �"?�"? Validar y aplicar cambio de slug �"?�"?
    if (data.slug && data.slug !== page.slug) {
      // Límite de 2 cambios por mes
      if (page.slugChangesThisMonth >= 2) {
        return { success: false, error: 'Alcanzaste el límite de 2 cambios de slug por mes.' };
      }

      // Validar formato
      const slugRegex = /^[a-z0-9-]+$/;
      if (!slugRegex.test(data.slug)) {
        return { success: false, error: 'El slug solo puede contener minúsculas, números y guiones.' };
      }

      // Verificar unicidad
      const existing = await prisma.mayoristaPage.findFirst({
        where: { slug: data.slug, NOT: { userId } },
      });
      if (existing) {
        return { success: false, error: 'Ese slug ya está en uso. Elegí otro.' };
      }

      updateData.slug = data.slug;
      updateData.slugChangesThisMonth = page.slugChangesThisMonth + 1;
    }

    // �"?�"? Colores �"?�"?
    if (data.colores) {
      updateData.colores = data.colores;
    }

    // �"?�"? Redes Sociales �"?�"?
    if (data.redesSociales) {
      updateData.redesSociales = data.redesSociales;
    }

    if (Object.keys(updateData).length === 0) {
      return { success: true, page, noChanges: true };
    }

    const updated = await prisma.mayoristaPage.update({
      where: { userId },
      data: updateData,
    });

    // Revalidar rutas antiguas y nuevas
    revalidatePath(`/mayorista/tienda/${page.slug}`);
    if (updateData.slug) {
      revalidatePath(`/mayorista/tienda/${updateData.slug}`);
    }
    revalidatePath('/minorista/mayoristas');

    invalidateOnMutation('tienda', userId);

    return { success: true, page: updated };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Retorna los seguidores recientes de la tienda del mayorista autenticado con paginación cursor-based.
 */
export async function getPageFollowers(cursor?: number) {
  try {
    const session = await requireRole('MAYORISTA');
    const userId = session.user.id;

    const page = await prisma.mayoristaPage.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!page) {
      return { followers: [], nextCursor: null, total: 0 };
    }

    const pageSize = 20;

    const [followers, total] = await Promise.all([
      prisma.pageFollower.findMany({
        where: { pageId: page.id },
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          follower: {
            select: {
              id: true,
              storeName: true,
              city: true,
              role: true,
              avgRating: true,
              totalSales: true,
            },
          },
        },
      }),
      prisma.pageFollower.count({ where: { pageId: page.id } }),
    ]);

    const nextCursor = followers.length === pageSize ? followers[followers.length - 1].id : null;

    return { followers, nextCursor, total };
  } catch (error: any) {
    console.error('[getPageFollowers] Error:', error);
    return { followers: [], nextCursor: null, total: 0 };
  }
}

