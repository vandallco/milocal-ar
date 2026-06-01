import { headers } from 'next/headers';
import { logger } from './logger';

/**
 * D-06: Validación de origen (CSRF) para defense-in-depth en acciones críticas.
 * Verifica que el header 'origin' coincida con dominios permitidos.
 */
export async function validateOrigin(): Promise<boolean> {
  const headersList = await headers();
  const origin = headersList.get('origin');
  
  // Si no hay origin, podría ser del mismo sitio sin header o una llamada interna.
  // Next.js Server Actions suelen enviar este header.
  if (!origin) return true;

  const allowedOrigins = [
    process.env.NEXT_PUBLIC_APP_URL,
    'https://milocal.ar',
    'https://www.milocal.ar',
    'http://localhost:3000'
  ].filter(Boolean) as string[];

  const isValid = allowedOrigins.some(allowed => origin.startsWith(allowed));
  
  if (!isValid) {
    logger.warn('CSRF Warning: Origen no permitido', { origin });
  }

  return isValid;
}

