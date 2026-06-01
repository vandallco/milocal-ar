import { logSystemError } from "./error-logger";
import { serialize } from "./serialize";

// Nota: No usamos los imports de Next.js para evitar errores de versión en el build
const isRedirectError = (error: any) => error?.digest?.startsWith('NEXT_REDIRECT');
const isNotFoundError = (error: any) => error?.digest?.startsWith('NEXT_NOT_FOUND');

/**
 * Encapsula la ejecución de un Server Component para garantizar resiliencia total.
 * Si algo falla, registra el error y devuelve un estado por defecto seguro.
 * 
 * @param fetchFn Función asíncrona que obtiene los datos
 * @param fallbackData Datos a devolver en caso de error
 * @param context Contexto para el log (ej: { path: '/minorista' })
 */
export async function safeServerDataFetch<T>(
  fetchFn: () => Promise<T>,
  fallbackData: T,
  context: { path: string; userId?: string }
): Promise<T> {
  try {
    const data = await fetchFn();
    return serialize(data);
  } catch (error: any) {
    // IMPORTANTE: No capturar errores de redirect o not-found de Next.js
    if (isRedirectError(error) || isNotFoundError(error)) {
      throw error;
    }

    // Registrar el error para auditoría administrativa
    await logSystemError(error, context);
    
    console.error(`[Resilience] Error en ${context.path}:`, error);
    
    // Devolver datos seguros para evitar el colapso del renderizado (Digest Error)
    return serialize(fallbackData);
  }
}

