// src/app/api/cron/process-whatsapp-queue/route.ts
import { NextResponse } from 'next/server';
import { dequeueWhatsAppMessages, markWhatsAppSent, markWhatsAppFailed } from '@/lib/whatsapp-queue';
import { canSendWhatsApp } from '@/lib/whatsapp-rate-limiter';
import { sendWhatsAppTextRaw, sendWhatsAppButtonsRaw, sendWhatsAppMessageRaw } from '@/lib/whatsapp';

const BATCH_SIZE = 20;

export async function GET() {
  try {
    const messages = await dequeueWhatsAppMessages(BATCH_SIZE);

    if (messages.length === 0) {
      return NextResponse.json({ processed: 0, message: 'No pending messages' });
    }

    let sent = 0;
    let failed = 0;

    for (const msg of messages) {
      try {
        // Verificar rate limit
        const rateCheck = await canSendWhatsApp(msg.to);
        if (!rateCheck.allowed) {
          // Si está limitado por rate limit, devolvemos a pending
          await markWhatsAppFailed(msg.id, `Rate limited, retry after ${rateCheck.retryAfterMs}ms`);
          failed++;
          continue;
        }

        let result: { success: boolean; error?: any };

        if (msg.messageType === 'buttons' && msg.payload) {
          result = await sendWhatsAppButtonsRaw(msg.to, msg.messageBody, msg.payload);
        } else if (msg.messageType === 'template' && msg.payload) {
          const { templateName, languageCode, components } = msg.payload;
          result = await sendWhatsAppMessageRaw(msg.to, templateName || '', languageCode || 'es_AR', components || []);
        } else {
          result = await sendWhatsAppTextRaw(msg.to, msg.messageBody);
        }

        if (result.success) {
          await markWhatsAppSent(msg.id);
          sent++;
        } else {
          await markWhatsAppFailed(msg.id, result.error || 'Unknown send error');
          failed++;
        }
      } catch (error: any) {
        await markWhatsAppFailed(msg.id, error?.message || 'Unexpected error');
        failed++;
      }
    }

    return NextResponse.json({
      processed: messages.length,
      sent,
      failed,
      message: `Processed ${messages.length} messages: ${sent} sent, ${failed} failed`,
    });
  } catch (error: any) {
    console.error('[WhatsApp Queue Worker] Error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

