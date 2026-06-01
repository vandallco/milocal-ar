import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/dal/catalog";
import { requireAuth } from "@/lib/auth-helpers";
import { logger } from "@/lib/logger";
import { checkRateLimit, genDescRateLimit } from "@/lib/ratelimit";

function generateFallbackDescription(name: string, brand: string, category: string, price?: number): string {
  const priceText = price ? ` a $${Number(price).toLocaleString("es-AR")}` : "";
  return `${name} de ${brand || "marca genérica"}, ideal para negocios de ${category || "almacén"}${priceText}. Producto de alta rotación con excelentes condiciones de compra al por mayor. Disponible para entrega inmediata. Consultá condiciones de volumen y descuentos por bulto.`;
}

export async function POST(req: NextRequest) {
  const session = await requireAuth({ redirectOnError: false });
  const userId = session.user.id;
  const role = session.user.role;

  if (!userId || (role !== "FABRICA" && role !== "MAYORISTA")) {
    return NextResponse.json({ error: "Acceso denegado. Solo vendedores pueden usar este servicio." }, { status: 403 });
  }

  const { success, remaining } = await checkRateLimit(`gen_desc:${userId}`, genDescRateLimit);
  if (!success) {
    return NextResponse.json(
      { error: "Llegaste al límite de 10 descripciones por hora. Intentá más tarde." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const { name, brand, category, price } = body;

  if (!name) {
    return NextResponse.json({ error: "El nombre del producto es requerido." }, { status: 400 });
  }

  try {
    const description = generateFallbackDescription(name, brand, category, price);

    await prisma.analyticsEvent.create({
      data: {
        eventType: "DESCRIPTION_GENERATED",
        userId: userId,
        metadata: { productName: name, brand, category, remaining },
      }
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      description,
      remaining,
      message: `Descripción generada. Te quedan ${remaining} generaciones en esta hora.`
    });

  } catch (error: any) {
    logger.error("[P8] Error generando descripción:", { error });
    return NextResponse.json(
      { error: "No se pudo generar la descripción. Intentá manualmente." },
      { status: 500 }
    );
  }
}


