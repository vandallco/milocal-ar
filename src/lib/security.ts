import { timingSafeEqual } from 'crypto';

/**
 * Comparación de strings a tiempo constante �?" previene timing attacks.
 * Usar SIEMPRE para comparar secrets, tokens, HMACs y firmas.
 */
export function safeCompare(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, 'utf-8');
    const bufB = Buffer.from(b, 'utf-8');
    if (bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

