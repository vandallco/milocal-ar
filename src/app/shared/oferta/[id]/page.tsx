import { prisma } from '@/lib/dal/catalog';
import { notFound } from 'next/navigation';
import FlashOfferClientView from './FlashOfferClientView';
import { serialize } from '@/lib/serialize';

export default async function FlashOfferPage({ params }: { params: { id: string } }) {
  // 1. Obtener la oferta principal con todos sus detalles
  const offer = await prisma.inventory.findUnique({
    where: { id: params.id },
    include: {
      product: true,
      wholesaler: {
        select: {
          id: true,
          storeName: true,
          reputationScore: true,
          offersDelivery: true,
          deliveryCost: true,
          metadata: true
        }
      }
    }
  });

  if (!offer) return notFound();

  // 2. Obtener otros productos del MISMO proveedor (Cross-selling)
  const otherProducts = await prisma.inventory.findMany({
    where: {
      wholesalerId: offer.wholesalerId,
      id: { not: offer.id }, // Excluir la oferta actual
      stockQty: { gt: 0 }
    },
    include: {
      product: true
    },
    take: 6
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <FlashOfferClientView 
        offer={serialize(offer)} 
        otherProducts={serialize(otherProducts)} 
      />
    </div>
  );
}
