import { z } from 'zod';
import { sanitizeInput } from '@/lib/sanitize';

export const AuthRegisterSchema = z.object({
  storeName: z.string().min(2, "El nombre del negocio es muy corto"),
  email: z.string().email("Email inválido").optional(),
  whatsappNumber: z.string().min(8, "Número de WhatsApp inválido"),
  password: z.string()
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .regex(/[A-Z]/, "Debe contener al menos una mayúscula")
    .regex(/[0-9]/, "Debe contener al menos un número"),
  city: z.string().min(2, "Ciudad inválida"),
  role: z.enum(['MINORISTA', 'MAYORISTA', 'FABRICA']),
});

export const registerSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres')
    .regex(/[A-Z]/, 'Al menos una mayúscula')
    .regex(/[0-9]/, 'Al menos un número'),
  name: z.string().min(2).max(100).transform(sanitizeInput),
  businessName: z.string().min(2).max(200).transform(sanitizeInput).optional(),
  role: z.enum(['MAYORISTA', 'MINORISTA']),
  cuit: z.string().regex(/^\d{2}-\d{8}-\d{1}$/, 'CUIT inválido (XX-XXXXXXXX-X)').optional(),
  phone: z.string().min(10).max(15).optional(),
  address: z.string().max(300).transform(sanitizeInput).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

