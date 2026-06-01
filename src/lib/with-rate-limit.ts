import { checkRateLimit } from './ratelimit';
import { Ratelimit } from '@upstash/ratelimit';

/**
 * Wrapper para Server Actions que aplica rate limiting de manera imperativa.
 */
export function withRateLimit<T>(
  fn: (...args: any[]) => Promise<T>,
  limiter: Ratelimit,
  userIdOrIp: string
): (...args: any[]) => Promise<T> {
  return async (...args) => {
    const { success, reset } = await checkRateLimit(userIdOrIp, limiter);
    
    if (!success) {
      const waitSeconds = Math.ceil((reset - Date.now()) / 1000);
      throw new Error(`Demasiados intentos. Esperá ${waitSeconds} segundo${waitSeconds > 1 ? 's' : ''}.`);
    }
    
    return fn(...args);
  };
}


