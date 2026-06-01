import { notFound } from 'next/navigation';
import { prisma } from '@/lib/dal/catalog';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import TiendaPublicaView from './TiendaPublicaView';

export default async function TiendaPage({
  params
}: {
  params: Promise<{ slug: string }> | { slug: string }
}) {
  // Soportar params as�ncronos para compatibilidad con Next.js 15+
  const resolvedParams = 'then' in params ? await params : params;
  const { slug } = resolvedParams;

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
    notFound();
  }

  // Buscar ofertas activas
  const offers = await prisma.offer.findMany({
    where: {
      wholesalerId: page.userId,
      isActive: true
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

  // Buscar reseñas recibidas
  const reviews = await prisma.review.findMany({
    where: { reviewedId: page.userId },
    include: {
      reviewer: {
        select: {
          storeName: true,
          storefrontImageUrl: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  const session = await getServerSession(authOptions);
  let isFollowing = false;

  if (session?.user?.id) {
    const follow = await prisma.pageFollower.findUnique({
      where: {
        pageId_followerId: {
          pageId: page.id,
          followerId: session.user.id
        }
      }
    });
    isFollowing = !!follow;
  }

  return (
    <TiendaPublicaView 
      page={JSON.parse(JSON.stringify(page))}
      offers={JSON.parse(JSON.stringify(mappedOffers))}
      reviews={JSON.parse(JSON.stringify(reviews))}
      initialIsFollowing={isFollowing}
      currentUser={session?.user ? { id: session.user.id, role: session.user.role } : null}
    />
  );
}
