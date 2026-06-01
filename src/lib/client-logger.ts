export const logger = {
  info: (...args: unknown[]) => { if (typeof window !== 'undefined') console.info(...args) },
  error: (...args: unknown[]) => { if (typeof window !== 'undefined') console.error(...args) },
  warn: (...args: unknown[]) => { if (typeof window !== 'undefined') console.warn(...args) },
};

