'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireRole } from '@/lib/auth-helpers';
import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";
import { logFromSession } from '@/lib/activity-logger';

/**
 * Cambia el estado Activo/Suspendido de un usuario
 */
export async function toggleUserActive(userId: string, newStatus: boolean) {
  const session = await requireRole(['ADMIN']);

  try {
    await prisma.userProfile.update({
      where: { id: userId },
      data: { isActive: newStatus }
    });
    revalidatePath("/admin");

    logFromSession(session, newStatus ? 'USER_REACTIVATED' : 'USER_DEACTIVATED', {
      entity: 'UserProfile',
      entityId: userId,
      details: { previousState: !newStatus },
    });

    return { success: true };
  } catch (err) {
    return { success: false, error: "Error en la operación." };
  }
}

/**
 * Cambia el rol de un usuario (Promoción WAR ROOM)
 */
export async function promoteUserRole(userId: string, newRole: Role) {
  const session = await requireRole(['ADMIN']);

  try {
    await prisma.userProfile.update({
      where: { id: userId },
      data: { role: newRole }
    });
    revalidatePath("/admin");

    logFromSession(session, 'ROLE_CHANGED', {
      entity: 'UserProfile',
      entityId: userId,
      details: { newRole: newRole },
    });

    return { success: true };
  } catch (err) {
    return { success: false, error: "Error al cambiar rol." };
  }
}

/**
 * Reactivación manual de suscripción SaaS
 */
export async function reactivateSubscription(userId: string) {
  await requireRole(['ADMIN']);

  try {
    await prisma.userProfile.update({
      where: { id: userId },
      data: { subscriptionActive: true }
    });
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    return { success: false, error: "Error en reactivación." };
  }
}

/**
 * Resolución de conflictos en el Tribunal B2B
 */
export async function resolveDispute(disputeId: string, status: string) {
  const session = await requireRole(['ADMIN']);

  try {
    const dispute = await prisma.dispute.update({
      where: { id: disputeId },
      data: { status }
    });

    // Si se banea al reportado, lo desactivamos automáticamente
    if (status === 'RESOLVED_BANNED') {
      await prisma.userProfile.update({
        where: { id: dispute.reportedId },
        data: { isActive: false }
      });
    }

    revalidatePath("/admin");

    logFromSession(session, 'DISPUTE_RESOLVED', {
      entity: 'Dispute',
      entityId: disputeId,
      details: { resolution: status },
    });

    return { success: true };
  } catch (err) {
    return { success: false, error: "Error al resolver disputa." };
  }
}

