// src/app/api/webhooks/whatsapp/route.ts
// Webhook oficial de Meta WhatsApp Cloud API (con validación de firma y bot interactivo)

import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { logger } from '@/lib/logger';
import { safeCompare } from '@/lib/security';
import { processWhatsAppMessage, sendWhatsAppText } from '@/lib/whatsapp';
import { isDuplicateMessage, recordInboundMessage } from '@/lib/whatsapp-dedup';

/**
 * Función utilitaria para ofuscar números de teléfono y proteger PII (Ley 25.326)
 */
function obfuscatePhone(phone: string): string {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length <= 5) return '***';
  return `${cleaned.slice(0, 3)}...${cleaned.slice(-3)}`;
}

/**
 * GET �?" Verificación del webhook requerida por Meta al configurar.
 */
export async function GET(request: NextRequest) {
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
  const requestId = request.headers.get('x-request-id');
  const logCtx = { requestId, route: '/api/webhooks/whatsapp' };

  // FIX-22-12: Si no está configurado el token de verificación, denegar y retornar 500
  if (!verifyToken) {
    logger.error('[WhatsApp Webhook] VERIFY_TOKEN no está configurado en las variables de entorno', logCtx);
    return NextResponse.json({ error: 'Verify token not configured' }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token && safeCompare(token, verifyToken)) {
    logger.info('[WhatsApp Webhook] Verificado correctamente', logCtx);
    return new NextResponse(challenge, {
      status: 200,
      headers: { 'Content-Type': 'application/plain' },
    });
  }

  logger.warn('[WhatsApp Webhook] Verificación fallida', { ...logCtx, mode });
  return NextResponse.json({ error: 'Verification failed' }, { status: 403 });
}

/**
 * POST �?" Recepción y enrutamiento de mensajes entrantes de WhatsApp.
 */
export async function POST(request: NextRequest) {
  const requestId = request.headers.get('x-request-id');
  const logCtx = { requestId, route: '/api/webhooks/whatsapp', method: 'POST' };

  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-hub-signature-256');
    const appSecret = process.env.WHATSAPP_APP_SECRET;

    // FIX-22-02: Verificación estricta de firma digital
    if (appSecret) {
      if (!signature) {
        logger.error('[WhatsApp Webhook] Falta firma digital con app secret configurado', logCtx);
        return NextResponse.json({ error: 'Missing signature' }, { status: 401 });
      }
      const hmac = crypto.createHmac('sha256', appSecret);
      const digest = 'sha256=' + hmac.update(rawBody).digest('hex');

      if (!safeCompare(signature, digest)) {
        logger.error('[WhatsApp Webhook] Firma INVÁLIDA', logCtx);
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
      }
      logger.info('[WhatsApp Webhook] Firma verificada correctamente', logCtx);
    } else {
      if (process.env.NODE_ENV === 'production') {
        logger.error('[WhatsApp Webhook] WHATSAPP_APP_SECRET no configurado en producción', logCtx);
        return NextResponse.json({ error: 'Configuration Error' }, { status: 503 });
      }
      logger.warn('[WhatsApp Webhook] WHATSAPP_APP_SECRET no configurado �?" aceptando sin firma (solo dev)', logCtx);
    }

    const body = JSON.parse(rawBody);

    const receivedBy = body?.entry?.[0]?.changes?.[0]?.value?.metadata?.phone_number_id;
    if (receivedBy) {
      console.log(`[WhatsApp Webhook] Message received on phone number ID: ${receivedBy}`);
    }

    // FIX-22-03: Cambiar log a nivel debug y evitar registrar PII (números de teléfono crudos)
    logger.debug('[WhatsApp Webhook] Mensaje recibido', { ...logCtx });

    const entry = body.entry?.[0];
    if (!entry) {
      return NextResponse.json({ status: 'no_entry' });
    }

    const changes = entry.changes?.[0];
    if (!changes) {
      return NextResponse.json({ status: 'no_changes' });
    }

    const value = changes.value;
    const message = value.messages?.[0];

    if (message) {
      const from = message.from as string;
      const msgType = message.type as string;
      const messageId = message.id as string;
      let msgBody = '';

      if (msgType === 'text') {
        msgBody = message.text?.body || '';
      } else if (msgType === 'interactive') {
        msgBody = message.interactive?.button_reply?.id || message.interactive?.list_reply?.id || '';
      } else if (msgType === 'location') {
        const lat = message.location?.latitude;
        const lng = message.location?.longitude;
        msgBody = `gps:${lat},${lng}`;
      }

      // 1. Chequeo de duplicados (Idempotencia) �?" usando whatsapp-dedup.ts
      const isDup = await isDuplicateMessage(messageId);

      if (isDup) {
        logger.info(`[WhatsApp Webhook] Idempotency: Mensaje ya procesado con Meta ID: ${messageId}`, logCtx);
        return NextResponse.json({ status: 'received' });
      }

      // 2. Registrar el mensaje entrante en whatsapp_inbound
      await recordInboundMessage({
        metaMessageId: messageId,
        from: from,
        messageBody: msgBody || null,
        messageType: msgType,
        metadata: { phone_number_id: receivedBy },
      });

      // Ofuscar el teléfono en los logs de producción
      const ofuscado = obfuscatePhone(from);
      logger.info(`[WhatsApp Webhook] De: ${ofuscado} | Tipo: ${msgType} | Texto: ${msgBody?.slice(0, 100)}`, { ...logCtx, msgType });

      // FIX-22-01: Derivar procesamiento del bot de WhatsApp
      if (msgType === 'text' || msgType === 'interactive' || msgType === 'location') {
        processWhatsAppMessage(from, msgBody).catch((err) => {
          logger.error('[WhatsApp Webhook] Error procesando mensaje de WhatsApp:', { error: err.message, ...logCtx });
        });
      } else {
        // FIX-22-13: Mensajes que no son de texto (imagen, ubicación, audio) reciben respuesta de aviso automático
        const textAviso = "Por ahora solo acepto mensajes de texto o ubicaciones. Escribí 'ayuda' para ver los comandos disponibles.";
        sendWhatsAppText(from, textAviso).catch((err) => {
          logger.error('[WhatsApp Webhook] Error enviando aviso de no-texto:', { error: err.message, ...logCtx });
        });
      }
    }

    // Siempre retornar 200 de inmediato para Meta
    return NextResponse.json({ status: 'received' });
  } catch (error: any) {
    logger.error('[WhatsApp Webhook] Error procesando webhook', { ...logCtx, error: error.message });
    return NextResponse.json({ status: 'error' }, { status: 500 });
  }
}

