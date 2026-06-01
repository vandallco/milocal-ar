import { z } from 'zod';

/**
 * Esquema de validación para los productos.
 */
export const ProductSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres").max(100),
  brand: z.string().min(1, "La marca es requerida").max(50),
  description: z.string().min(10, "La descripción debe tener al menos 10 caracteres").max(1000),
  categoryId: z.string().uuid("Categoría inválida"),
  sku: z.string().optional(),
  factoryCostPrice: z.number().min(0).optional().nullable(),
  suggestedRetailPrice: z.number().min(0).optional().nullable(),
  bulkPrice: z.number().min(0).optional().nullable(),
  bulkQuantity: z.number().int().min(1).optional().nullable(),
  stockQty: z.number().int().min(0, "El stock no puede ser negativo"),
  lowStockAlert: z.number().int().min(0).optional().nullable(),
  minOrderQty: z.number().int().min(1, "La cantidad mínima debe ser al menos 1"),
  maxOrderQty: z.number().int().min(1).optional().nullable(),
  deliveryDays: z.number().int().min(0).max(60),
  isActive: z.boolean().default(true),
  allowedRoles: z.array(z.string()).optional(),
  ivaRate: z.number().optional().default(21.00),
  images: z.array(z.string().url()).optional(),
});

export type ProductInput = z.infer<typeof ProductSchema>;

