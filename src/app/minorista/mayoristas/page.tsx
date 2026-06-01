import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import MayoristasGridView from './MayoristasGridView';
import { calculateDistance } from '@/lib/geo-utils';
import { cachedQuery, cacheKey, CACHE_TTL } from '@/lib/cache-strategy';

export default async function MayoristasDirectorioPage() {
  // Exigir rol minorista
  const session = await requireRole('MINORISTA');
  const userId = session.user.id;

  // Obtener perfil del minorista para geolocalización
  const retailer = await prisma.userProfile.findUnique({
    where: { id: userId }
  });

  if (!retailer) {
    throw new Error("Perfil de minorista no encontrado.");
  }

  // Cargar las ciudades activas para los filtros
  const cities = await cachedQuery(
    cacheKey('provinces', 'cities-active'),
    CACHE_TTL.CATEGORIES, // Ciudades activas cambian muy poco
    async () => {
      return await prisma.city.findMany({
        where: { active: true },
        select: {
          id: true,
          name: true
        },
        orderBy: { name: 'asc' }
      });
    }
  );

  // Cargar la lista inicial de mayoristas activos
  const pages = await cachedQuery(
    cacheKey('mayoristas', userId),
    CACHE_TTL.MAYORISTAS_LIST,
    async () => {
      return await prisma.mayoristaPage.findMany({
        where: {
          isActive: true,
          user: {
            isActive: true,
            role: 'MAYORISTA'
          }
        },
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
    }
  );

  const lat1 = retailer.latitude;
  const lng1 = retailer.longitude;

  let initialItems = pages.map(page => {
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

  // Ordenar por cercanía (si tiene coords) o visitas (desc)
  if (lat1 !== null && lng1 !== null) {
    initialItems.sort((a, b) => {
      if (a.distance === null && b.distance === null) return b.visitCount - a.visitCount;
      if (a.distance === null) return 1;
      if (b.distance === null) return -1;
      return a.distance - b.distance;
    });
  } else {
    initialItems.sort((a, b) => b.visitCount - a.visitCount);
  }

  // Tomar los primeros 10 para la carga inicial
  const limit = 10;
  const initialItemsSliced = initialItems.slice(0, limit);
  const initialNextCursor = initialItems.length > limit
    ? String(initialItemsSliced[initialItemsSliced.length - 1].id)
    : null;

  return (
    <MayoristasGridView 
      initialItems={initialItemsSliced}
      initialNextCursor={initialNextCursor}
      cities={cities}
    />
  );
}

