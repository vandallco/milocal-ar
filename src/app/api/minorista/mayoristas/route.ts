import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { calculateDistance } from '@/lib/geo-utils';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const userId = session.user.id;

    // Obtener perfil del usuario minorista logueado para geolocalización
    const retailer = await prisma.userProfile.findUnique({
      where: { id: userId }
    });

    if (!retailer) {
      return NextResponse.json({ error: "Perfil de usuario minorista no encontrado" }, { status: 404 });
    }

    // Obtener parámetros de búsqueda y filtros
    const { searchParams } = request.nextUrl;
    const search = searchParams.get('search') || '';
    const cityId = searchParams.get('cityId') || '';
    const followedOnly = searchParams.get('followedOnly') === 'true';
    const limit = Number(searchParams.get('limit') || '10');
    const cursor = searchParams.get('cursor') || null;

    // Construir filtros de Prisma
    const whereClause: any = {
      isActive: true,
      user: {
        isActive: true,
        role: 'MAYORISTA'
      }
    };

    if (search) {
      whereClause.OR = [
        {
          descripcion: {
            contains: search,
            mode: 'insensitive'
          }
        },
        {
          user: {
            storeName: {
              contains: search,
              mode: 'insensitive'
            }
          }
        }
      ];
    }

    if (cityId) {
      whereClause.user.cityId = cityId;
    }

    // Traer todos los mayoristas que coinciden
    const pages = await prisma.mayoristaPage.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            storeName: true,
            whatsappNumber: true,
            city: true,
            address: true,
            storefrontImageUrl: true,
            latitude: true,
            longitude: true,
            cityId: true
          }
        },
        followers: {
          where: {
            followerId: userId
          }
        }
      }
    });

    // Calcular distancia y mapear estado de seguimiento
    const lat1 = retailer.latitude;
    const lng1 = retailer.longitude;

    let items = pages.map(page => {
      let distance = null;
      if (
        lat1 !== null && 
        lng1 !== null && 
        page.user.latitude !== null && 
        page.user.longitude !== null
      ) {
        distance = calculateDistance(lat1, lng1, page.user.latitude, page.user.longitude);
      }

      return {
        id: page.id,
        userId: page.userId,
        slug: page.slug,
        descripcion: page.descripcion,
        logoUrl: page.logoUrl,
        coverUrl: page.coverUrl,
        pedidoMinimo: page.pedidoMinimo,
        costoEnvio: page.costoEnvio,
        envioGratisDesde: page.envioGratisDesde,
        tiempoEntrega: page.tiempoEntrega,
        mediosPago: page.mediosPago,
        visitCount: page.visitCount,
        storeName: page.user.storeName,
        city: page.user.city,
        address: page.user.address,
        storefrontImageUrl: page.user.storefrontImageUrl,
        isFollowing: page.followers.length > 0,
        distance: distance !== null ? Math.round(distance * 10) / 10 : null
      };
    });

    // Filtrar por favoritos/seguidos si es necesario
    if (followedOnly) {
      items = items.filter(item => item.isFollowing);
    }

    // Ordenar: por distancia (de menor a mayor) si el minorista tiene coordenadas; si no, por visitas (descendente)
    if (lat1 !== null && lng1 !== null) {
      items.sort((a, b) => {
        if (a.distance === null && b.distance === null) return b.visitCount - a.visitCount;
        if (a.distance === null) return 1;
        if (b.distance === null) return -1;
        return a.distance - b.distance;
      });
    } else {
      items.sort((a, b) => b.visitCount - a.visitCount);
    }

    // Aplicar paginación basada en cursor (id del mayorista)
    let startIndex = 0;
    if (cursor) {
      const idx = items.findIndex(item => String(item.id) === cursor);
      if (idx !== -1) {
        startIndex = idx + 1;
      }
    }

    const paginatedItems = items.slice(startIndex, startIndex + limit);
    const nextCursor = (startIndex + paginatedItems.length < items.length) && paginatedItems.length > 0
      ? String(paginatedItems[paginatedItems.length - 1].id)
      : null;

    return NextResponse.json({
      success: true,
      items: paginatedItems,
      nextCursor
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Error interno del servidor" }, { status: 500 });
  }
}

