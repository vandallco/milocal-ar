import fs from 'fs';
import path from 'path';
import { logger } from '@/lib/logger';


/**
 * Lee el certificado AFIP (.crt). 
 * Retorna null si no existe o no se puede leer.
 * NOTA: Esta función es server-only.
 */
export function readAfipCert(certPath: string): string | null {
  try {
    const resolved = path.resolve(/* turbopackIgnore: true */ process.cwd(), certPath);
    if (!fs.existsSync(resolved)) return null;
    return fs.readFileSync(resolved, 'utf-8');
  } catch (error: any) {
    logger.warn('[AFIP] Error al leer el certificado:', certPath);
    return null;
  }
}

/**
 * Lee la clave privada AFIP (.key). 
 * Retorna null si no existe o no se puede leer.
 * NOTA: Esta función es server-only.
 */
export function readAfipPrivateKey(keyPath: string): string | null {
  try {
    const resolved = path.resolve(/* turbopackIgnore: true */ process.cwd(), keyPath);
    if (!fs.existsSync(resolved)) return null;
    return fs.readFileSync(resolved, 'utf-8');
  } catch (error: any) {
    logger.warn('[AFIP] Error al leer la clave privada:', keyPath);
    return null;
  }
}

