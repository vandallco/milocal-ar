'use server';

import { prisma } from "@/lib/dal/catalog";
import { Role } from "@prisma/client";
import { requireAuth, requireRole } from '@/lib/auth-helpers';

export async function getSystemErrors() {
  await requireRole("ADMIN");
  

  return await prisma.systemError.findMany({
    take: 50,
    orderBy: { createdAt: 'desc' }
  });
}

export async function clearSystemErrors() {
  await requireRole("ADMIN");
  

  await prisma.systemError.deleteMany({});
  return { success: true };
}
export async function triggerTestError() {
  const session = await requireRole("ADMIN");
  

  const { logSystemError } = await import("@/lib/error-logger");
  await logSystemError(new Error("ERROR DE PRUEBA: Simulación de fallo crítico para validación de alertas."), { path: "/admin/test-trigger", userId: session.user.id });
  return { success: true };
}

