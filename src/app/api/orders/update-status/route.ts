import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { requireAuth } from '@/lib/auth-helpers';
import { OrderStatus } from '@prisma/client';
import { checkRateLimit, ordersUpdateStatusLimit } from '@/lib/ratelimit';

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth({ redirectOnError: false });
    
    // Rate Limiting (0.7)
    const rateResult = await checkRateLimit(`orders:update-status:${session.user.id}`, ordersUpdateStatusLimit);
    if (!rateResult.success) {
      return NextResponse.json({ success: false, error: rateResult.error || 'Demasiadas solicitudes' }, { status: 429 });
    }

    const { orderId, status } = await request.json();

    if (!orderId || !status) {
      return NextResponse.json({ success: false, error: 'orderId y status son obligatorios' }, { status: 400 });
    }

    // Verificar que el estado es válido en OrderStatus
    const validStatuses = Object.keys(OrderStatus);
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ success: false, error: 'Estado de pedido inválido' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { retailer: true },
    });

    if (!order) {
      return NextResponse.json({ success: false, error: 'Pedido no encontrado' }, { status: 404 });
    }

    // El mayorista debe ser el dueño o el admin
    if (order.wholesalerId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'No autorizado para cambiar el estado de este pedido' }, { status: 403 });
    }

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: { status: status as OrderStatus },
    });

    // Enviar WhatsApp al minorista con el cambio de estado
    if (order.retailer.whatsappNumber) {
      const { sendWhatsAppText } = await import('@/lib/whatsapp');
      let msg = '';
      
      if (status === 'ACCEPTED') {
        msg = `ño. *¡Tu reserva #${order.id.slice(0, 8).toUpperCase()} ha sido aceptada!*\n\n` +
          `Ya podés pasar a retirar tu pedido por el depósito del mayorista.`;
      } else if (status === 'COMPLETADO') {
        msg = `�YZ? *¡Tu pedido #${order.id.slice(0, 8).toUpperCase()} ha sido completado!*\n\n` +
          `¡Gracias por confiar en MiLocal.ar!`;
      } else if (status === 'CANCELLED') {
        msg = `ÑO *Tu reserva #${order.id.slice(0, 8).toUpperCase()} ha sido rechazada/cancelada* por el mayorista.`;
      }

      if (msg) {
        await sendWhatsAppText(order.retailer.whatsappNumber, msg).catch((err) => {
          console.error('Error al enviar WhatsApp al minorista:', err);
        });
      }
    }

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: error.message === 'No autenticado' ? 401 : 500 });
  }
}

