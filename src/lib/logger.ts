import pino from 'pino';

/**
 * MiLocal.Ar Structured Logging System (Pino)
 * - JSON in production
 * - Pretty printing in development
 * - Request traceability via requestId
 */

const isDev = process.env.NODE_ENV !== 'production';

const baseLogger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: isDev
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          ignore: 'pid,hostname',
          translateTime: 'SYS:standard',
        },
      }
    : undefined,
  base: {
    env: process.env.NODE_ENV,
    version: process.env.npm_package_version || 'unknown',
  },
  formatters: {
    level: (label) => {
      return { level: label.toUpperCase() };
    },
  },
});

// === LOG SHIM (P30) ===
// Pino 9+ prefiere (obj, msg). Nuestra base de código usa (msg, obj).
// Este Proxy intercepta las llamadas e invierte los argumentos si es necesario.
const loggerHandler: ProxyHandler<any> = {
  get(target, prop) {
    const value = target[prop];
    if (typeof value === 'function') {
      if (['info', 'warn', 'error', 'debug', 'trace', 'fatal'].includes(prop as string)) {
        return (arg1: any, arg2: any, ...args: any[]) => {
          // Si el primer arg es string y el segundo es objeto, invertirlos.
          if (typeof arg1 === 'string' && typeof arg2 === 'object' && arg2 !== null) {
            return value.call(target, arg2, arg1, ...args);
          }
          return value.call(target, arg1, arg2, ...args);
        };
      }
      if (prop === 'child') {
        return (...args: any[]) => new Proxy(value.apply(target, args), loggerHandler);
      }
      return value.bind(target);
    }
    return value;
  }
};

export const logger = new Proxy(baseLogger, loggerHandler);
export default logger;

