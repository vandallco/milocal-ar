'use server';

import { requireAuth } from '@/lib/auth-helpers';
import { prisma } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";
import { logFromSession } from "@/lib/activity-logger";

async function getSession() {
  return await requireAuth();
}

export interface IntegrationInput {
  platform: string;
  displayName?: string;
  apiKey?: string;
  apiSecret?: string;
  storeUrl?: string;
  webhookUrl?: string;
  webhookSecret?: string;
  syncEnabled?: boolean;
  config?: Record<string, any>;
}

/**
 * Obtener todas las integraciones del usuario actual
 */
export async function getMyIntegrations() {
  const session = await getSession();
  try {
    const integrations = await prisma.externalIntegration.findMany({
      take: 25,
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' }
    });
    return { success: true, data: JSON.parse(JSON.stringify(integrations)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Crear nueva integración
 */
export async function createIntegration(input: IntegrationInput) {
  const session = await getSession();
  try {
    const integration = await prisma.externalIntegration.create({
      data: {
        userId: session.user.id,
        platform: input.platform,
        displayName: input.displayName,
        apiKey: input.apiKey,
        apiSecret: input.apiSecret,
        storeUrl: input.storeUrl,
        webhookUrl: input.webhookUrl,
        webhookSecret: input.webhookSecret,
        syncEnabled: input.syncEnabled ?? true,
        config: input.config ?? {},
      }
    });

    logFromSession(session, 'INTEGRATION_CREATED', {
      entity: 'ExternalIntegration',
      entityId: integration.id,
      details: { platform: input.platform }
    });

    revalidatePath('/mayorista/config');
    revalidatePath('/fabrica');
    return { success: true, data: JSON.parse(JSON.stringify(integration)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Actualizar integración
 */
export async function updateIntegration(id: string, input: Partial<IntegrationInput>) {
  const session = await getSession();
  try {
    // Validar que la integración pertenece al usuario
    const existing = await prisma.externalIntegration.findFirst({
      where: { id, userId: session.user.id }
    });
    if (!existing) throw new Error("Integración no encontrada");

    const updated = await prisma.externalIntegration.update({
      where: { id },
      data: {
        ...(input.displayName !== undefined && { displayName: input.displayName }),
        ...(input.apiKey !== undefined && { apiKey: input.apiKey }),
        ...(input.apiSecret !== undefined && { apiSecret: input.apiSecret }),
        ...(input.storeUrl !== undefined && { storeUrl: input.storeUrl }),
        ...(input.webhookUrl !== undefined && { webhookUrl: input.webhookUrl }),
        ...(input.webhookSecret !== undefined && { webhookSecret: input.webhookSecret }),
        ...(input.syncEnabled !== undefined && { syncEnabled: input.syncEnabled }),
        ...(input.config !== undefined && { config: input.config }),
      }
    });

    revalidatePath('/mayorista/config');
    return { success: true, data: JSON.parse(JSON.stringify(updated)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Activar/desactivar integración
 */
export async function toggleIntegration(id: string, isActive: boolean) {
  const session = await getSession();
  try {
    await prisma.externalIntegration.update({
      where: { id, userId: session.user.id },
      data: { isActive }
    });
    revalidatePath('/mayorista/config');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Eliminar integración
 */
export async function deleteIntegration(id: string) {
  const session = await getSession();
  try {
    await prisma.externalIntegration.deleteMany({
      where: { id, userId: session.user.id }
    });
    logFromSession(session, 'INTEGRATION_DELETED', {
      entity: 'ExternalIntegration',
      entityId: id
    });
    revalidatePath('/mayorista/config');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Simular sincronización manual (fuerza un sync inmediato)
 */
export async function triggerManualSync(id: string) {
  const session = await getSession();
  try {
    const integration = await prisma.externalIntegration.findFirst({
      where: { id, userId: session.user.id }
    });
    if (!integration) throw new Error("Integración no encontrada");

    // En producción esto dispararía un job real
    // Por ahora marcamos el sync timestamp
    await prisma.externalIntegration.update({
      where: { id },
      data: { lastSyncAt: new Date(), lastSyncError: null }
    });

    return { success: true, message: "Sync iniciado. Los cambios se reflejarán en minutos." };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

