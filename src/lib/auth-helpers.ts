import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";


/**
 * FIX-45: Helper reutilizable �?" exige sesión autenticada.
 * Redirige a /login si no hay sesión activa (default: para Server Actions y páginas).
 *
 * D-01: Soporte dual:
 * - Sin opciones (default): redirige a /login �?" para Server Actions y page components
 * - { redirectOnError: false }: lanza Error('No autenticado') �?" para API routes que retornan JSON
 */
export async function requireAuth(options?: { redirectOnError?: boolean }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    if (options?.redirectOnError === false) {
      throw new Error('No autenticado'); // Para API routes: retorna 401
    }
    redirect('/login'); // Para page actions (default)
  }
  return session;
}

/**
 * FIX-45: Helper reutilizable �?" exige sesión con rol específico.
 * @param roles Lista de roles permitidos (ej. ['ADMIN', 'MAYORISTA'])
 * @param options { redirectOnError: false } para lanzar Error en lugar de redirect
 */
export async function requireRole(roles: string | string[], options?: { redirectOnError?: boolean }) {
  const session = await getServerSession(authOptions);
  const roleArray = Array.isArray(roles) ? roles : [roles];
  if (!session?.user?.id) {
    if (options?.redirectOnError === false) throw new Error('No autenticado');
    redirect('/login');
  }
  if (!roleArray.includes(session.user.role)) {
    if (options?.redirectOnError === false) throw new Error('No autorizado');
    redirect('/login');
  }
  return session;
}

/**
 * FIX-45: Verifica que el userId del recurso pertenece al usuario autenticado.
 * Lanza un error si no es propietario ni ADMIN.
 */
export function verifyOwnership(
  session: { user: { id: string; role: string } },
  ownerId: string
) {
  if (session.user.id !== ownerId && session.user.role !== 'ADMIN') {
    throw new Error('No autorizado: no eres el propietario de este recurso.');
  }
}

