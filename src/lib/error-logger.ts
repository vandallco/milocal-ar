import { prisma } from "@/lib/dal/catalog";
import { logger } from "./logger";

/**
 * Persiste un error crítico en la base de datos para auditoría administrativa.
 */
export async function logSystemError(error: any, context: { path?: string; userId?: string } = {}) {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : null;

  try {
    // 1. Log estructurado (consola/Vercel Logs)
    logger.error({ ...context, stack }, `[SystemError] ${message}`);

    // 2. Persistencia en DB (Mesa de Control Admin)
    await prisma.systemError.create({
      data: {
        message,
        stack,
        path: context.path,
        userId: context.userId
      }
    });
  } catch (e) {
    // Si falla la DB, al menos tenemos el log de consola
    console.error("Failed to log system error to DB:", e);
  }
}

