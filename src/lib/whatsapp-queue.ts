// src/lib/whatsapp-queue.ts
import { prisma } from '@/lib/dal/catalog';

export type WhatsAppMessagePriority = 1 | 2 | 3 | 5 | 10;
export type WhatsAppMessageType = 'text' | 'buttons' | 'template';

interface EnqueueOptions {
  to: string;
  messageBody: string;
  messageType?: WhatsAppMessageType;
  payload?: any;
  priority?: WhatsAppMessagePriority;
  scheduledAt?: Date;
}

/**
 * Encolar un mensaje de WhatsApp para envío diferido.
 * Retorna el ID (UUID string) del registro en la cola.
 */
export async function enqueueWhatsAppMessage(options: EnqueueOptions): Promise<string> {
  const record = await prisma.whatsAppMessageQueue.create({
    data: {
      to: options.to,
      body: options.messageBody,
      type: options.messageType || 'text',
      metadata: options.payload ? JSON.parse(JSON.stringify(options.payload)) : null,
      priority: options.priority || 5,
      status: 'pending',
    },
  });
  return record.id;
}

/**
 * Encolar múltiples mensajes (bulk). Retorna los IDs.
 */
export async function enqueueWhatsAppMessages(
  messages: EnqueueOptions[]
): Promise<string[]> {
  const data = messages.map(m => ({
    to: m.to,
    body: m.messageBody,
    type: m.messageType || 'text',
    metadata: m.payload ? JSON.parse(JSON.stringify(m.payload)) : null,
    priority: m.priority || 5,
    status: 'pending',
  }));

  await prisma.whatsAppMessageQueue.createMany({
    data,
  });

  // Obtener los últimos mensajes encolados
  const pending = await prisma.whatsAppMessageQueue.findMany({
    where: { status: 'pending' },
    orderBy: { createdAt: 'desc' },
    take: messages.length,
    select: { id: true },
  });
  return pending.map(r => r.id);
}

/**
 * Tomar los próximos N mensajes pendientes para enviar.
 * Lock implícito: se marcan como 'sending' para evitar concurrencia.
 */
export async function dequeueWhatsAppMessages(batchSize: number = 20): Promise<Array<{
  id: string;
  to: string;
  messageBody: string;
  messageType: string;
  payload: any;
  retryCount: number;
  maxRetries: number;
}>> {
  // Buscar IDs elegibles
  const pending = await prisma.whatsAppMessageQueue.findMany({
    where: {
      status: 'pending',
      OR: [
        { lastAttempt: null },
        { lastAttempt: { lte: new Date() } }
      ]
    },
    orderBy: [
      { priority: 'asc' },
      { createdAt: 'asc' }
    ],
    take: batchSize,
    select: { id: true }
  });

  if (pending.length === 0) return [];
  const ids = pending.map(p => p.id);

  // Marcar como 'sending'
  await prisma.whatsAppMessageQueue.updateMany({
    where: { id: { in: ids } },
    data: { status: 'sending' }
  });

  // Recuperar los registros
  const messages = await prisma.whatsAppMessageQueue.findMany({
    where: { id: { in: ids } },
    orderBy: [
      { priority: 'asc' },
      { createdAt: 'asc' }
    ]
  });

  return messages.map(m => ({
    id: m.id,
    to: m.to,
    messageBody: m.body,
    messageType: m.type,
    payload: m.metadata,
    retryCount: m.attempts,
    maxRetries: m.maxAttempts,
  }));
}

/**
 * Marcar mensaje como enviado exitosamente.
 */
export async function markWhatsAppSent(queueId: string): Promise<void> {
  await prisma.whatsAppMessageQueue.update({
    where: { id: queueId },
    data: { status: 'sent', lastAttempt: new Date() },
  });
}

/**
 * Marcar mensaje como fallido. Si aún hay reintentos, vuelve a 'pending'.
 * Si agotó reintentos, queda en 'failed'.
 */
export async function markWhatsAppFailed(queueId: string, error: string): Promise<void> {
  const msg = await prisma.whatsAppMessageQueue.findUnique({ where: { id: queueId } });

  if (!msg) return;

  if (msg.attempts < msg.maxAttempts) {
    // Reintentar con backoff exponencial
    const backoffSeconds = 30 * Math.pow(2, msg.attempts); // 30s, 60s, 120s
    const nextAttempt = new Date(Date.now() + backoffSeconds * 1000);

    await prisma.whatsAppMessageQueue.update({
      where: { id: queueId },
      data: {
        status: 'pending',
        attempts: { increment: 1 },
        error: error.substring(0, 500),
        lastAttempt: nextAttempt,
      },
    });
  } else {
    // Agotó reintentos
    await prisma.whatsAppMessageQueue.update({
      where: { id: queueId },
      data: {
        status: 'failed',
        attempts: { increment: 1 },
        error: error.substring(0, 500),
      },
    });
  }
}

/**
 * Cancelar mensajes pendientes.
 */
export async function cancelPendingWhatsAppMessages(to: string, reason?: string): Promise<number> {
  const result = await prisma.whatsAppMessageQueue.updateMany({
    where: { to, status: 'pending' },
    data: { status: 'cancelled', error: reason || 'Cancelado por sistema' },
  });
  return result.count;
}

/**
 * Obtener estadísticas de la cola.
 */
export async function getWhatsAppQueueStats(): Promise<{
  pending: number;
  sending: number;
  sent: number;
  failed: number;
  cancelled: number;
  oldestPending: Date | null;
}> {
  const [pending, sending, sent, failed, cancelled, oldest] = await Promise.all([
    prisma.whatsAppMessageQueue.count({ where: { status: 'pending' } }),
    prisma.whatsAppMessageQueue.count({ where: { status: 'sending' } }),
    prisma.whatsAppMessageQueue.count({ where: { status: 'sent' } }),
    prisma.whatsAppMessageQueue.count({ where: { status: 'failed' } }),
    prisma.whatsAppMessageQueue.count({ where: { status: 'cancelled' } }),
    prisma.whatsAppMessageQueue.findFirst({
      where: { status: 'pending' },
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true },
    }),
  ]);

  return {
    pending,
    sending,
    sent,
    failed,
    cancelled,
    oldestPending: oldest?.createdAt || null,
  };
}

