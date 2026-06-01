import { z } from 'zod';

/**
 * Esquema de validación para los datos de los clientes (minoristas).
 */
export const ClientSchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres").max(100),
  phone: z.string().regex(/^\+?[0-9]{7,15}$/, "Número de teléfono inválido").optional().nullable(),
  email: z.string().email("Email inválido").optional().nullable(),
  address: z.string().max(200).optional().nullable(),
});

export type ClientInput = z.infer<typeof ClientSchema>;

