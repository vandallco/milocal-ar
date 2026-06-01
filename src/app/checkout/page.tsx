import { requireAuth } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import CheckoutClient from './CheckoutClient';
import UniversalHeader from '@/components/shared/UniversalHeader';

interface PageProps {
  searchParams: Promise<{ offerId?: string; quantity?: string }>;
}

export default async function CheckoutPage({ searchParams }: PageProps) {
  // En Next.js 16, searchParams es una promesa que debe ser resuelta asíncronamente
  const resolvedParams = await searchParams;
  const offerId = resolvedParams.offerId;
  const quantity = resolvedParams.quantity ? parseInt(resolvedParams.quantity, 10) : 1;

  if (!offerId || isNaN(quantity) || quantity < 1) {
    redirect('/minorista');
  }

  // 1. Identidad
  const session = await requireAuth();
  if (session.user.role !== 'MINORISTA' && session.user.role !== 'MAYORISTA') {
    redirect('/');
  }

  // 2. Buscar dirección por defecto del usuario
  const buyerProfile = await prisma.userProfile.findUnique({
    where: { id: session.user.id },
    select: { address: true },
  });

  // 3. Buscar datos de la oferta con el producto y mayorista
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: {
      product: {
        select: {
          name: true,
          brand: true,
          images: true,
        },
      },
      wholesaler: {
        select: {
          id: true,
          storeName: true,
          offersDelivery: true,
          deliveryCost: true,
          address: true,
        },
      },
    },
  });

  if (!offer || !offer.isActive) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <UniversalHeader role={session.user.role as 'MINORISTA' | 'MAYORISTA'} userName={session.user.name ?? 'Usuario'} />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm max-w-md">
            <h2 className="text-xl font-bold text-slate-800">Oferta no disponible</h2>
            <p className="text-sm text-slate-500 mt-2">
              La oferta que estás intentando comprar ya no está disponible o ha sido pausada.
            </p>
            <a 
              href="/minorista" 
              className="mt-6 inline-block w-full py-3 px-4 bg-[#FF5C39] text-white font-bold rounded-xl shadow-md hover:bg-opacity-95 transition-colors"
            >
              Volver al Catálogo
            </a>
          </div>
        </div>
      </div>
    );
  }

  // Serialización segura de decimales para evitar warnings en Client Components
  const serializedOffer = {
    id: offer.id,
    wholesalePrice: Number(offer.wholesalePrice),
    flashDealEnabled: offer.flashDealEnabled,
    flashDealPrice: offer.flashDealPrice ? Number(offer.flashDealPrice) : null,
    wholesaler: {
      id: offer.wholesaler.id,
      storeName: offer.wholesaler.storeName,
      offersDelivery: offer.wholesaler.offersDelivery,
      deliveryCost: offer.wholesaler.deliveryCost ? Number(offer.wholesaler.deliveryCost) : null,
      address: offer.wholesaler.address,
    },
    product: {
      name: offer.product.name,
      brand: offer.product.brand,
      images: offer.product.images,
    },
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <UniversalHeader role={session.user.role as 'MINORISTA' | 'MAYORISTA'} userName={session.user.name ?? 'Usuario'} />
      <div className="flex-1 py-8">
        <div className="max-w-6xl mx-auto px-4 mb-4">
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Finalizar Compra</h1>
          <p className="text-sm text-slate-500 mt-1">
            Completá los detalles de la entrega para procesar tu pago de forma segura.
          </p>
        </div>
        <CheckoutClient 
          offer={serializedOffer} 
          quantity={quantity} 
          userAddress={buyerProfile?.address || ''} 
        />
      </div>
    </div>
  );
}

