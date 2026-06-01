import { z } from 'zod';
import { sanitizeInput } from '@/lib/sanitize';

export const OrderItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1, "La cantidad debe ser al menos 1"),
  wholesalerId: z.string().uuid(),
  price: z.number().min(0),
});

export const CartItemSchema = z.object({
  id: z.string(), // productID
  quantity: z.number().int().min(1),
  wholesalerId: z.string(),
  isFlash: z.boolean().optional(),
  flashDealId: z.string().optional(),
  price: z.number().optional(),
});

export const createOrderSchema = z.object({
  offerId: z.string().min(1).optional(), // puede ser opcional si se compra desde inventario general
  items: z.array(z.object({
    id: z.string().min(1),
    quantity: z.number().int().min(1, 'Mínimo 1 unidad'),
    wholesalerId: z.string().min(1),
    price: z.number().nonnegative().optional(),
    isFlash: z.boolean().optional(),
    flashDealId: z.string().optional(),
  })).min(1, 'Debe incluir al menos un ítem'),
  deliveryType: z.enum(['DOMICILIO', 'RETIRO']).default('RETIRO'),
  paymentMethod: z.enum(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'QR']).default('EFECTIVO'),
  shippingAddress: z.string().min(5, 'Ingresá una dirección válida').max(300).transform(sanitizeInput).optional(),
  notes: z.string().max(500).transform(sanitizeInput).optional(),
});

export const cancelOrderSchema = z.object({
  orderId: z.string().min(1),
  reason: z.string().min(5).max(500).optional(),
});

export const checkoutSingleOfferSchema = z.object({
  offerId: z.string().min(1, 'El ID de la oferta es requerido'),
  quantity: z.number().int().min(1, 'Mínimo 1 unidad'),
  shippingAddress: z.string().min(5, 'Ingresá una dirección de entrega').max(300).transform(sanitizeInput).optional(),
  notes: z.string().max(500).transform(sanitizeInput).optional(),
  deliveryType: z.enum(['DOMICILIO', 'RETIRO']).default('RETIRO'),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
export type CheckoutSingleOfferInput = z.infer<typeof checkoutSingleOfferSchema>;

