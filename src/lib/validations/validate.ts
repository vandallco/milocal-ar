import { ZodSchema, ZodError } from 'zod';

export function validateInput<T>(schema: ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const firstError = result.error.issues[0]?.message || 'Datos inválidos';
    throw new ValidationError(firstError, result.error.issues);
  }
  return result.data;
}

export class ValidationError extends Error {
  issues: ZodError['issues'];
  constructor(message: string, issues: ZodError['issues']) {
    super(message);
    this.name = 'ValidationError';
    this.issues = issues;
  }
}

