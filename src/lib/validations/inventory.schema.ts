import { z } from 'zod';

export const bulkUpdateInventorySchema = z.object({
  updates: z.array(z.object({
    id: z.string().min(1),
    stockQty: z.number().int().min(0, 'Stock no puede ser negativo'),
    price: z.number().positive('El precio debe ser positivo').optional(),
    version: z.number().int().nonnegative().optional(), // opcional para optimistic locking
  })).min(1).max(200, 'Máximo 200 items por operación'),
});

export const singleStockUpdateSchema = z.object({
  productId: z.string().min(1),
  newStock: z.number().int().min(0),
  version: z.number().int().nonnegative().optional(),
});

export type BulkUpdateInput = z.infer<typeof bulkUpdateInventorySchema>;
export type SingleStockUpdateInput = z.infer<typeof singleStockUpdateSchema>;

