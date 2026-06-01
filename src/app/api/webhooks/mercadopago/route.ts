import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { mpPayment } from '@/lib/mercadopago';
import { logAction } from '@/lib/audit';
import { OrderStatus } from '@prisma/client';

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    let payload: any;
    
    try {
      payload = JSON.parse(body);
    } catch (e) {
      console.error('[MP_WEBHOOK_PARSE_ERROR] Payload no es JSON válido', body);
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    // Mercado Pago envía notificaciones con el ID del pago en payload.data.id o payload.id
    // MP Webhook format: { action: "payment.created", data: { id: "12345" } }
    // Legacy format: { type: "payment", data: { id: "12345" } }
    const paymentId = payload?.data?.id || payload?.id;

    if (!paymentId || isNaN(Number(paymentId))) {
      // Retornar 200 para webhooks no relacionados con transacciones de pago específicas que queramos trackear
      console.log('[MP_WEBHOOK_INFO] Notificación recibida sin ID de pago válido:', payload);
      return NextResponse.json({ ok: true, message: 'Notification ignored' });
    }

    // Si no está configurada la API de Mercado Pago en local/desarrollo, permitimos simular webhook
    if (!mpPayment) {
      console.warn('[MP_WEBHOOK_WARN] Mercado Pago no configurado. Simulando webhook de pago para ID:', paymentId);
      
      // Intentar buscar orden por id o mock preference
      const order = await prisma.order.findFirst({
        where: {
          OR: [
            { id: paymentId.toString() },
            { mpPreferenceId: `mock-pref-${paymentId}` },
            { id: { startsWith: paymentId.toString().substring(0, 8) } }
          ]
        }
      });

      if (!order) {
        console.error(`[MP_WEBHOOK_SIMULATOR] Orden no encontrada para simulación con ID: ${paymentId}`);
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }

      // Simular pago exitoso
      await prisma.order.update({
        where: { id: order.id },
        data: {
          status: 'PAID' as OrderStatus,
          mpPaymentId: `sim-pay-${paymentId}`,
          mpPaymentStatus: 'approved',
          paidAt: new Date(),
          isPaid: true,
          paymentStatus: 'PAID'
        }
      });

      // Intentar enviar mails transaccionales (se implementará en 12.4)
      try {
        const { sendOrderEmails } = await import('@/lib/email');
        await sendOrderEmails(order.id);
      } catch (mailErr) {
        console.error('[MP_WEBHOOK_SIMULATOR] Error al enviar mails transaccionales:', mailErr);
      }

      return NextResponse.json({ ok: true, simulated: true, orderId: order.id, status: 'PAID' });
    }

    // Obtener detalles del pago desde la API oficial de Mercado Pago
    let payment: any;
    try {
      payment = await mpPayment.get({ id: Number(paymentId) });
    } catch (apiErr) {
      console.error(`[MP_WEBHOOK_API_ERROR] Error al buscar pago ${paymentId} en Mercado Pago:`, apiErr);
      return NextResponse.json({ error: 'Mercado Pago API error' }, { status: 500 });
    }

    if (!payment) {
      console.error(`[MP_WEBHOOK_ERROR] No se pudo recuperar el pago ${paymentId} desde Mercado Pago`);
      return NextResponse.json({ error: 'Payment not found in Mercado Pago' }, { status: 404 });
    }

    // Buscar la orden por external_reference o mpPreferenceId
    const externalReference = payment.external_reference;
    const preferenceId = payment.preference_id;

    const order = await prisma.order.findFirst({
      where: {
        OR: [
          { id: externalReference || 'non-existent-id' },
          { mpPreferenceId: preferenceId ? String(preferenceId) : 'non-existent-pref' }
        ]
      }
    });

    if (!order) {
      console.error(`[MP_WEBHOOK_ERROR] Orden no encontrada para pago ${paymentId}. Ref: ${externalReference}, Pref: ${preferenceId}`);
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Mapear el estado de Mercado Pago al OrderStatus de Prisma
    const statusMap: Record<string, OrderStatus> = {
      'approved': 'PAID',
      'pending': 'PAYMENT_PROCESSING',
      'in_process': 'PAYMENT_PROCESSING',
      'rejected': 'PAYMENT_FAILED',
      'cancelled': 'CANCELLED',
      'refunded': 'REFUNDED',
      'charged_back': 'REFUND_REQUESTED'
    };

    const newStatus = statusMap[payment.status as string];

    if (!newStatus) {
      console.warn(`[MP_WEBHOOK_WARN] Estado desconocido recibido desde MP: ${payment.status}`);
      return NextResponse.json({ error: `Unknown payment status: ${payment.status}` }, { status: 400 });
    }

    // Si el estado no cambió, no hacemos nada y retornamos 200
    if (order.status === newStatus) {
      return NextResponse.json({ ok: true, message: 'No status change' });
    }

    // Actualizar la orden en la base de datos
    const updateData: any = {
      status: newStatus,
      mpPaymentId: String(payment.id),
      mpPaymentStatus: payment.status,
      isPaid: newStatus === 'PAID'
    };

    if (newStatus === 'PAID') {
      updateData.paidAt = new Date(payment.date_approved || payment.date_last_updated || new Date());
      updateData.paymentStatus = 'PAID';
    } else if (newStatus === 'PAYMENT_FAILED') {
      updateData.paymentStatus = 'FAILED';
    }

    await prisma.order.update({
      where: { id: order.id },
      data: updateData
    });

    // Registrar en logs de auditoría
    await logAction({
      userId: order.retailerId,
      userRole: 'MINORISTA',
      action: 'PAYMENT_RECEIVED',
      resourceType: 'Order',
      resourceId: order.id,
      metadata: {
        mpPaymentId: payment.id,
        mpStatus: payment.status,
        amount: payment.transaction_amount,
        newStatus
      }
    });

    console.log(`[MP_WEBHOOK_SUCCESS] Orden ${order.id} actualizada a estado ${newStatus} (Pago ${paymentId})`);

    // Intentar enviar los emails transaccionales al comprador y vendedor
    try {
      const { sendOrderEmails } = await import('@/lib/email');
      await sendOrderEmails(order.id);
    } catch (mailErr) {
      console.error('[MP_WEBHOOK_MAIL_ERROR] Fallo al enviar emails transaccionales:', mailErr);
    }

    return NextResponse.json({ ok: true, orderId: order.id, status: newStatus });
  } catch (error) {
    console.error('[MP_WEBHOOK_FATAL_ERROR]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ status: 'ok', service: 'Mercado Pago Webhook API' });
}

