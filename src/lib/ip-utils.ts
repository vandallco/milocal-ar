import { headers } from 'next/headers';

/**
 * Obtiene el identificador único del cliente (su dirección IP).
 * 
 * @returns La dirección IP del cliente o 'unknown-ip' en caso de error o entorno estático.
 */
export async function getClientIdentifier(): Promise<string> {
  try {
    const headersList = await headers();
    const ip = headersList.get('x-forwarded-for')?.split(',')[0].trim()
      || headersList.get('x-real-ip')
      || 'unknown-ip';
    return ip;
  } catch (e) {
    // Retorna fallback en contextos donde headers() no está disponible (ej. build estático)
    return 'unknown-ip';
  }
}

