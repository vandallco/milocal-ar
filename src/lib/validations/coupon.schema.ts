import { z } from 'zod';

/**
 * Esquema de validación para cupones de descuento.
 */
export const CouponSchema = z.object({
  code: z.string().min(4).max(20).regex(/^[A-Z0-9]+$/, "El código solo debe contener letras mayúsculas y números"),
  description: z.string().max(200).optional(),
  type: z.enum(["PERCENTAGE", "FIXED_AMOUNT", "FREE_SHIPPING"]),
  value: z.number().positive("El valor debe ser positivo"),
  minOrderAmount: z.number().min(0).optional(),
  maxDiscount: z.number().min(0).optional(),
  maxUsesTotal: z.number().int().positive().optional(),
  maxUsesPerUser: z.number().int().positive().optional(),
  startsAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  targetRoles: z.array(z.string()).optional(),
});

export type CouponInput = z.infer<typeof CouponSchema>;

