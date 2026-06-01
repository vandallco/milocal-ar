import { z } from 'zod';
import { ANTI_LEAK_REGEX } from '@/lib/moderation-validation';

/**
 * Esquema de validación para actualización de perfil de usuario.
 */
export const ProfileUpdateSchema = z.object({
  description: z.string().max(500).optional().refine(val => {
    if (!val) return true;
    const isSuspicious = ANTI_LEAK_REGEX.some(regex => {
      const match = regex.test(val);
      regex.lastIndex = 0; // Reiniciar estado de la regex
      return match;
    });
    return !isSuspicious;
  }, { message: "No se permite compartir datos de contacto en la descripción del perfil" }),
  storeName: z.string().min(2).max(100).optional(),
  address: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  whatsappNumber: z.string().regex(/^\+?[0-9]{7,15}$/, "Número inválido").optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  cuit: z.string().regex(/^[0-9]{11}$/, "CUIT debe tener 11 números").optional(),
  cityId: z.string().uuid().optional(),
  provinceId: z.string().uuid().optional(),
  deliveryCost: z.number().min(0).optional(),
  defaultDeliveryRadius: z.number().min(0).optional(),
  offersDelivery: z.boolean().optional(),
  street: z.string().max(100).optional(),
  streetNumber: z.string().max(20).optional(),
  block: z.string().max(10).optional(),
  apartment: z.string().max(10).optional(),
  storefrontImageUrl: z.string().url().optional(),
});

export type ProfileUpdateInput = z.infer<typeof ProfileUpdateSchema>;

