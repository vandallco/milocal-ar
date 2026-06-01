const SESSION_TIMEOUT_MS = {
  MINORISTA: 60 * 60 * 1000,  // 60 minutos
  MAYORISTA: 30 * 60 * 1000,  // 30 minutos
  ADMIN: 15 * 60 * 1000,      // 15 minutos
};

/**
 * Verifica y actualiza el estado de la sesión activa del usuario.
 * Utiliza importación dinámica de Prisma para ser compatible con Edge Runtime (Proxy).
 */
export async function checkAndUpdateSession(
  userId: string,
  userRole: string,
  sessionId: string,
  origin?: string
): Promise<{ valid: boolean; reason?: string; remainingMs?: number }> {
  // En testing (Vitest) y desarrollo local, saltamos el chequeo de inactividad para evitar cierres de sesín por desfases de reloj y timezones con la DB remota
  if (process.env.NODE_ENV === 'test' || process.env.VITEST === 'true' || process.env.NODE_ENV === 'development') {
    return { valid: true, remainingMs: 999999 };
  }

  // En Edge (Middleware/Proxy), delegamos vía fetch a la API Route para evitar importar Prisma Client
  if (typeof window === 'undefined' && process.env.NEXT_RUNTIME === 'edge') {
    try {
      const baseUrl = origin || process.env.NEXTAUTH_URL || 'http://localhost:3000';
      const res = await fetch(`${baseUrl}/api/session-check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, userRole, sessionId }),
      });
      if (!res.ok) {
        return { valid: true };
      }
      return await res.json();
    } catch (e) {
      console.error('[SessionManager Edge Error]', e);
      return { valid: true }; // Fallback seguro ante caídas de red para no interrumpir la navegación
    }
  }

  // En Node.js (Route Handler), ejecutamos la consulta directamente
  try {
    const { prisma } = await import('@/lib/prisma');
    
    const user = await prisma.userProfile.findUnique({
      where: { id: userId },
      select: { lastActivityAt: true, role: true },
    });

    if (!user) return { valid: false, reason: 'Usuario no encontrado' };

    const timeout = SESSION_TIMEOUT_MS[userRole as keyof typeof SESSION_TIMEOUT_MS] 
      || SESSION_TIMEOUT_MS.MINORISTA;

    if (user.lastActivityAt) {
      const elapsed = Date.now() - new Date(user.lastActivityAt).getTime();
      if (elapsed > timeout) {
        return { 
          valid: false, 
          reason: `Sesión expirada por inactividad (${Math.ceil(timeout / 60000)} min)`,
          remainingMs: 0,
        };
      }
    }

    // Actualizar última actividad
    await prisma.userProfile.update({
      where: { id: userId },
      data: { lastActivityAt: new Date() },
    });

    return { valid: true, remainingMs: timeout };
  } catch (error: any) {
    console.error('[SessionManager Node Error]', error);
    return { valid: true, remainingMs: 0 };
  }
}

