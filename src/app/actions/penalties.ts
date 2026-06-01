'use server';

import { prisma } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";
import { logger } from "@/lib/logger";
import { requireAuth } from "@/lib/auth-helpers";
import { redirect } from "next/navigation";
import { z } from "zod";

const IdSchema = z.string().min(1);

/**
 * 3.1: Aplicar penalidad a un usuario (Admin Only)
 */
export async function applyPenalty(userId: string, type: string, transactionId?: string) {
  const session = await requireAuth();
  if (session.user.role !== 'ADMIN') {
    throw new Error("Acceso denegado: Se requieren permisos de administrador.");
  }

  try {
    const validUserId = IdSchema.parse(userId);
    const user = await prisma.userProfile.findUnique({
      where: { id: validUserId },
      include: { penalties: true }
    });

    if (!user) throw new Error("Usuario no encontrado");

    // Calcular severidad basada en strikes previos
    const previousStrikes = user.penalties.filter(p => p.type === type).length;
    let severity = "WARNING";
    let strikeCount = 1;
    let suspensionDays = 0;
    let visibilityReduction = 0;

    if (previousStrikes === 1) {
      severity = "STRIKE_1";
      visibilityReduction = 0.10; // -10% visibilidad
    } else if (previousStrikes === 2) {
      severity = "STRIKE_2";
      suspensionDays = 3;
      visibilityReduction = 0.30; // -30% visibilidad
    } else if (previousStrikes >= 3) {
      severity = "STRIKE_3";
      suspensionDays = 7;
      visibilityReduction = 0.50; // -50% visibilidad
    }

    // Si es una falta grave o reiterada, banear
    if (previousStrikes > 5) {
      severity = "BAN";
    }

    const suspensionEnds = suspensionDays > 0 
      ? new Date(Date.now() + suspensionDays * 24 * 60 * 60 * 1000)
      : user.suspendedUntil;

    // FIX-05: Resolver crash de multiply. Si el perfil no tiene visibilidad, asumimos 1.0
    const currentFactor = typeof user.visibilityFactor === 'number' ? user.visibilityFactor : 1.0;
    const newFactor = Math.max(0.1, currentFactor * (1 - visibilityReduction)); // Nunca menor a 0.1 a menos que sea baneo

    // Crear la penalidad
    await prisma.penalty.create({
      data: {
        userId: validUserId,
        transactionId,
        type,
        severity,
        description: `Penalidad aplicada por ${type}. Reincidencia: ${previousStrikes}`,
        strikeCount: 1,
        suspensionEnds,
        visibilityFactor: 1 - visibilityReduction,
        isBanned: severity === "BAN"
      }
    });

    // Actualizar perfil del usuario
    await prisma.userProfile.update({
      where: { id: validUserId },
      data: {
        suspendedUntil: suspensionEnds,
        isBanned: severity === "BAN" || user.isBanned,
        visibilityFactor: severity === "BAN" ? 0 : newFactor
      }
    });

    logger.info(`âš�?"ï¸ Penalidad aplicada a ${userId}`, { severity, type, visibilityReduction });
    return { success: true, severity };
  } catch (error: any) {
    logger.error("Error al aplicar penalidad", { userId, error: error.message });
    return { success: false, error: "Error interno" };
  }
}

/**
 * 3.2: Reducir visibilidad manualmente (Admin)
 */
export async function setVisibilityFactor(userId: string, factor: number) {
  const session = await requireAuth();
  if (session.user.role !== 'ADMIN') throw new Error("No autorizado");

  try {
    const validUserId = IdSchema.parse(userId);
    const validFactor = z.number().min(0).max(1).parse(factor);

    await prisma.userProfile.update({
      where: { id: validUserId },
      data: { visibilityFactor: validFactor }
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: "Error interno" };
  }
}

