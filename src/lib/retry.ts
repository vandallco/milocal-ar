export interface RetryOptions {
  maxAttempts?: number;     // default: 3
  baseDelay?: number;      // default: 1000ms
  maxDelay?: number;       // default: 10000ms
  shouldRetry?: (error: any) => boolean;
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  optionsOrAttempts?: RetryOptions | number,
  baseDelayLegacy?: number
): Promise<T> {
  let maxAttempts = 3;
  let baseDelay = 1000;
  let maxDelay = 10000;
  let shouldRetry = (err: any) => {
    // Por defecto, no reintentar errores lógicos o de validación conocidos
    const msg = err?.message || '';
    if (err?.name === 'ValidationError') return false;
    if (err?.code === 'P2002') return false; // Registro duplicado
    if (err?.code === 'P2025') return false; // Registro no encontrado
    if (msg.includes('STALE_VERSION')) return false; // Conflicto de versión
    if (msg.includes('Operación bloqueada')) return false;
    return true;
  };

  if (typeof optionsOrAttempts === 'number') {
    maxAttempts = optionsOrAttempts;
    if (typeof baseDelayLegacy === 'number') {
      baseDelay = baseDelayLegacy;
    }
  } else if (optionsOrAttempts) {
    if (optionsOrAttempts.maxAttempts !== undefined) maxAttempts = optionsOrAttempts.maxAttempts;
    if (optionsOrAttempts.baseDelay !== undefined) baseDelay = optionsOrAttempts.baseDelay;
    if (optionsOrAttempts.maxDelay !== undefined) maxDelay = optionsOrAttempts.maxDelay;
    if (optionsOrAttempts.shouldRetry !== undefined) shouldRetry = optionsOrAttempts.shouldRetry;
  }

  let lastError: any;
  
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (attempt === maxAttempts - 1 || !shouldRetry(error)) {
        throw error;
      }
      
      const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
}

