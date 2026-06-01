import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> | { slug: string } }
) {
  try {
    // Soportar params as�ncronos para compatibilidad con Next.js 15+
    const resolvedParams = 'then' in params ? await params : params;
    const slug = resolvedParams.slug;

    if (!slug) {
      return NextResponse.json({ error: "Slug de tienda no provisto" }, { status: 400 });
    }

    const page = await prisma.mayoristaPage.findFirst({
      where: { 
        slug,
        isActive: true 
      },
      include: {
        user: {
          select: {
            id: true,
            storeName: true,
            whatsappNumber: true,
            city: true,
            address: true,
            cuit: true,
            storefrontImageUrl: true,
            latitude: true,
            longitude: true,
            deliveryCost: true,
            offersDelivery: true,
            defaultDeliveryRadius: true,
          }
        }
      }
    });

    if (!page) {
      return NextResponse.json({ error: "Tienda no encontrada o inactiva" }, { status: 404 });
    }

    // Buscar todas las ofertas activas asociadas a este mayorista
    const offers = await prisma.offer.findMany({
      where: {
        wholesalerId: page.userId,
        isActive: true,
      },
      include: {
        product: {
          include: {
            category: true
          }
        }
      },
      orderBy: [
        { isFeatured: 'desc' },
        { createdAt: 'desc' }
      ]
    });

    const mappedOffers = offers.map(o => ({
      id: o.id,
      wholesalePrice: Number(o.wholesalePrice),
      stockQty: o.stockQty,
      isFeatured: o.isFeatured,
      product: {
        id: o.product.id,
        name: o.product.name,
        description: o.product.description,
        imageUrl: o.product.images?.[0] || null,
        category: o.product.category.name,
        sku: o.product.sku,
        unitType: o.product.unitOfMeasure || 'unidad',
        packSize: o.product.unitsPerBulk || 1,
      }
    }));

    return NextResponse.json({
      success: true,
      page,
      offers: mappedOffers
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Error interno del servidor" }, { status: 500 });
  }
}
