// src/app/api/reservations/create/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { requireAuth } from '@/lib/auth-helpers';
import { Role } from '@prisma/client';
import { checkRateLimit, reservationsCreateLimit } from '@/lib/ratelimit';

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth({ redirectOnError: false });
    
    // Rate Limiting (0.7)
    const rateResult = await checkRateLimit(`reservations:create:${session.user.id}`, reservationsCreateLimit);
    if (!rateResult.success) {
      return NextResponse.json({ success: false, error: rateResult.error || 'Demasiadas solicitudes' }, { status: 429 });
    }

    if (session.user.role !== Role.MINORISTA) {
      return NextResponse.json({ success: false, error: 'Solo minoristas pueden realizar reservas.' }, { status: 403 });
    }

    const { offerId, quantity } = await request.json();

    if (!offerId || !quantity || quantity <= 0) {
      return NextResponse.json({ success: false, error: 'Parámetros offerId y quantity válidos son requeridos.' }, { status: 400 });
    }

    const order = await prisma.$transaction(async (tx) => {
      const offer = await tx.offer.findUnique({
        where: { id: offerId, isActive: true },
        include: { product: true, wholesaler: true },
      });

      if (!offer) {
        throw new Error('La oferta no existe o ha sido desactivada.');
      }

      if (offer.stockQty < quantity) {
        throw new Error('Stock insuficiente.');
      }

      const minQty = offer.product?.minimumOrderQty || 1;
      if (quantity < minQty) {
        throw new Error(`Cantidad mínima de pedido: ${minQty}.`);
      }

      // Evitar reservas duplicadas (0.3)
      const existing = await tx.order.findFirst({
        where: {
          retailerId: session.user.id,
          offerId,
          status: { in: ['pending_minorista', 'pending_mayorista', 'confirmed'] }
        }
      });
      if (existing) {
        throw new Error('Ya tienes una reserva pendiente o activa para esta oferta.');
      }

      // Decrementar stock
      await tx.offer.update({
        where: { id: offerId },
        data: { stockQty: { decrement: quantity } }
      });

      const totalAmount = Number(offer.wholesalePrice) * quantity;

      // Crear orden en estado pending_mayorista
      return await tx.order.create({
        data: {
          retailerId: session.user.id,
          wholesalerId: offer.wholesalerId,
          offerId: offer.id,
          status: 'pending_mayorista',
          totalAmount,
          integrityHash: `web_res_${Date.now()}_${session.user.id.slice(0, 4)}`,
          items: {
            create: [
              {
                productId: offer.productId,
                quantity,
                unitPrice: offer.wholesalePrice,
              },
            ],
          },
        },
      });
    });

    // Enviar WhatsApp al mayorista notificándole de la nueva reserva si corresponde
    const offer = await prisma.offer.findUnique({
      where: { id: offerId },
      include: { product: true, wholesaler: true },
    });
    if (offer?.wholesaler.whatsappNumber) {
      const { sendWhatsAppText } = await import('@/lib/whatsapp');
      const totalAmount = Number(offer.wholesalePrice) * quantity;
      const msg = `�Y"" *Nueva Reserva Recibida (Web)* �Y""\n\n` +
        `El comercio *${session.user.name || 'Kiosco'}* ha reservado:\n` +
        `�?� ${offer.product.name} x ${quantity} unidades.\n` +
        `Total: *$${totalAmount.toLocaleString('es-AR')}*\n\n` +
        `Gestioná este pedido en tu panel: https://milocal.ar/mayorista/pedidos`;
      
      await sendWhatsAppText(offer.wholesaler.whatsappNumber, msg).catch((err) => {
        console.error('Error al enviar WhatsApp al mayorista:', err);
      });
    }

    return NextResponse.json({ success: true, orderId: order.id });
  } catch (error: any) {
    const isClientError = error.message.includes('desactivada') ||
                         error.message.includes('insuficiente') ||
                         error.message.includes('mínima') ||
                         error.message.includes('reserva pendiente');
    const status = error.message === 'No autenticado' ? 401 : (isClientError ? 400 : 500);
    return NextResponse.json({ success: false, error: error.message }, { status });
  }
}

