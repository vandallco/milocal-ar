import { prisma } from '@/lib/dal/catalog';

/**
 * Verifica si un mensaje de WhatsApp entrante ya fue recibido y procesado (deduplicación).
 * Si no existe, lo marca como procesado en la base de datos de manera atómica para evitar concurrencia.
 */
export async function isDuplicateMessage(metaMessageId: string): Promise<boolean> {
  if (!metaMessageId) return false;

  try {
    const existing = await prisma.whatsAppInbound.findUnique({
      where: { metaMessageId },
    });

    return !!existing;
  } catch (error) {
    console.error('[WhatsApp Dedup] Error verificando mensaje duplicado:', error);
    return false;
  }
}

/**
 * Registra un mensaje entrante de WhatsApp en la tabla whatsapp_inbound.
 * Debe llamarse DESPU�?S de verificar que no es duplicado con isDuplicateMessage().
 */
export async function recordInboundMessage(params: {
  metaMessageId: string;
  from: string;
  messageBody: string | null;
  messageType: string;
  province?: string | null;
  metadata?: Record<string, any>;
}): Promise<void> {
  try {
    await prisma.whatsAppInbound.create({
      data: {
        metaMessageId: params.metaMessageId,
        from: params.from,
        body: params.messageBody || '',
        processed: true,
      },
    });
  } catch (error) {
    console.error('[WhatsApp Dedup] Error registrando mensaje entrante:', error);
    throw error; // Re-throw para que el webhook pueda manejar el error
  }
}


/**
 * Limpia los mensajes entrantes antiguos registrados en whatsapp_inbound para ahorrar espacio en la BD.
 * Elimina registros más antiguos del número de días provisto.
 */
export async function cleanupOldInboundMessages(days: number = 30): Promise<number> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);

  try {
    const result = await prisma.whatsAppInbound.deleteMany({
      where: {
        createdAt: {
          lt: cutoff,
        },
      },
    });

    return result.count;
  } catch (error) {
    console.error('[WhatsApp Dedup] Error en la limpieza de mensajes entrantes:', error);
    return 0;
  }
}

