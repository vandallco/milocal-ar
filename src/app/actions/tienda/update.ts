// src/app/actions/tienda/update.ts
'use server';

import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import { revalidatePath } from 'next/cache';
import { uploadImage } from '@/lib/supabaseStorage';

// Generar un slug único e higienizado a partir del nombre comercial
async function generateUniqueSlug(storeName: string): Promise<string> {
  let baseSlug = storeName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // eliminar tildes
    .trim()
    .replace(/[^a-z0-9]+/g, "-") // reemplazar caracteres no alfanuméricos por guiones
    .replace(/(^-|-$)/g, ""); // quitar guiones sobrantes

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

export async function updateStorefrontAction(formData: FormData) {
  try {
    const session = await requireRole('MAYORISTA');
    const userId = session.user.id;

    // Obtener campos de texto y numéricos
    const descripcion = formData.get("descripcion") as string | null;
    const pedidoMinimoRaw = formData.get("pedidoMinimo");
    const costoEnvioRaw = formData.get("costoEnvio");
    const envioGratisDesdeRaw = formData.get("envioGratisDesde");
    const tiempoEntrega = formData.get("tiempoEntrega") as string | null;
    const mediosPagoRaw = formData.get("mediosPago") as string | null;
    const coloresRaw = formData.get("colores") as string | null;
    const redesSocialesRaw = formData.get("redesSociales") as string | null;
    const isActive = formData.get("isActive") !== "false";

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

    let colores: any = { primario: "#7BB3D9", secundario: "#00275B" };
    if (coloresRaw) {
      try {
        colores = JSON.parse(coloresRaw);
      } catch (e) {
        // Fallback
      }
    }

    let redesSociales: any = {};
    if (redesSocialesRaw) {
      try {
        redesSociales = JSON.parse(redesSocialesRaw);
      } catch (e) {
        // Fallback
      }
    }

    // Buscar página del mayorista para conservar imágenes antiguas
    const page = await prisma.mayoristaPage.findUnique({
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

    // �"?�"? UPSERT MEDIANTE SQL CRUDO PARAMETRIZADO �"?�"?
    // Evita inyección de SQL y garantiza control total sobre la base física
    await prisma.$executeRaw`
      INSERT INTO "mayorista_pages" (
        "userId", "slug", "descripcion", "pedidoMinimo", "costoEnvio", 
        "envioGratisDesde", "tiempoEntrega", "mediosPago", "colores", 
        "redesSociales", "slugChangesThisMonth", "isActive", "visitCount", "logoUrl", "coverUrl", "createdAt", "updatedAt"
      )
      VALUES (
        ${userId}, 
        ${slug}, 
        ${descripcion}, 
        ${pedidoMinimo}, 
        ${costoEnvio}, 
        ${envioGratisDesde}, 
        ${tiempoEntrega}, 
        ${mediosPago}, 
        ${colores}, 
        ${redesSociales}, 
        ${page?.slugChangesThisMonth ?? 0}, 
        ${isActive}, 
        ${page?.visitCount ?? 0}, 
        ${logoUrl}, 
        ${coverUrl}, 
        COALESCE(${page?.createdAt}, NOW()), 
        NOW()
      )
      ON CONFLICT ("userId") DO UPDATE SET
        "slug" = COALESCE(EXCLUDED."slug", "mayorista_pages"."slug"),
        "descripcion" = EXCLUDED."descripcion",
        "pedidoMinimo" = EXCLUDED."pedidoMinimo",
        "costoEnvio" = EXCLUDED."costoEnvio",
        "envioGratisDesde" = EXCLUDED."envioGratisDesde",
        "tiempoEntrega" = EXCLUDED."tiempoEntrega",
        "mediosPago" = EXCLUDED."mediosPago",
        "colores" = EXCLUDED."colores",
        "redesSociales" = EXCLUDED."redesSociales",
        "isActive" = EXCLUDED."isActive",
        "logoUrl" = EXCLUDED."logoUrl",
        "coverUrl" = EXCLUDED."coverUrl",
        "updatedAt" = NOW()
    `;

    // Obtener la página recién guardada para retornarla
    const savedPage = await prisma.mayoristaPage.findUnique({
      where: { userId }
    });

    // Asociar ofertas existentes del mayorista a esta nueva página si corresponde
    if (savedPage) {
      await prisma.offer.updateMany({
        where: { wholesalerId: userId, mayoristaPageId: null },
        data: { mayoristaPageId: savedPage.id }
      });
      
      revalidatePath(`/mayorista/tienda/${savedPage.slug}`);
    }

    revalidatePath("/minorista/mayoristas");
    revalidatePath("/mayorista");

    return { success: true, page: savedPage };
  } catch (error: any) {
    console.error("[updateStorefrontAction] Error:", error);
    return { success: false, error: error.message };
  }
}

