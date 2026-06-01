import { z } from 'zod';
import { sanitizeInput } from '@/lib/sanitize';

export const createOfferSchema = z.object({
  productId: z.string().min(1),
  productName: z.string().transform(sanitizeInput).optional(),
  categoryId: z.string().optional(),
  pricePerUnit: z.number().positive('El precio debe ser mayor a 0'),
  stock: z.number().int().nonnegative('El stock no puede ser negativo'),
  minQuantity: z.number().int().positive().default(1),
  channels: z.array(z.string()).default(['app_todas']),
  featuredEnabled: z.boolean().default(false),
  flashDealEnabled: z.boolean().default(false),
  flashDealPrice: z.number().positive().optional(),
  flashDealStartAt: z.string().optional(),
  flashDealDurationMinutes: z.number().int().min(60).max(240).default(120),
  description: z.string().max(200).transform(sanitizeInput).optional(),
});

export const updateOfferSchema = z.object({
  id: z.string().min(1),
  pricePerUnit: z.number().positive().optional(),
  stock: z.number().int().nonnegative().optional(),
  description: z.string().max(200).transform(sanitizeInput).optional(),
  isActive: z.boolean().optional(),
});

export type CreateOfferInput = z.infer<typeof createOfferSchema>;
export type UpdateOfferInput = z.infer<typeof updateOfferSchema>;

