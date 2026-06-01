import { z } from 'zod';

/**
 * Esquema de validación para la verificación de cuentas por parte de un administrador.
 */
export const VerificationSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['APPROVED', 'REJECTED', 'PENDING']),
  notes: z.string().max(500).optional(),
});

/**
 * Esquema de validación para la configuración general del sistema.
 */
export const SystemConfigSchema = z.object({
  key: z.string().min(1),
  value: z.string().min(1),
});

/**
 * Esquema de validación para las evidencias presentadas en disputas.
 */
export const DisputeEvidenceSchema = z.object({
  disputeId: z.string().min(1),
  evidence: z.string().min(10, "La evidencia debe tener al menos 10 caracteres").max(2000),
});

/**
 * Esquema de validación para la resolución de disputas de escrow.
 */
export const DisputeResolutionSchema = z.object({
  disputeId: z.string().min(1),
  winner: z.enum(['COMPRADOR', 'VENDOR']),
  resolution: z.string().min(10).max(2000),
});

/**
 * Esquema de validación para coordenadas geográficas en transacciones.
 */
export const TransactionCoordinateSchema = z.object({
  transactionId: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

/**
 * Esquema de validación para configurar límites geográficos de registro/operación.
 */
export const GeoLimitSchema = z.object({
  type: z.enum(['PROVINCE', 'CITY']),
  id: z.string().min(1),
  limit: z.number().min(0).max(10000).nullable(),
});

/**
 * Esquema de validación para anuncios administrativos por zona/ciudad.
 */
export const AnnouncementSchema = z.object({
  type: z.enum(['PROVINCE', 'CITY']),
  id: z.string().min(1),
  message: z.string().max(500).nullable(),
});

export type VerificationInput = z.infer<typeof VerificationSchema>;
export type SystemConfigInput = z.infer<typeof SystemConfigSchema>;
export type DisputeEvidenceInput = z.infer<typeof DisputeEvidenceSchema>;
export type DisputeResolutionInput = z.infer<typeof DisputeResolutionSchema>;
export type TransactionCoordinateInput = z.infer<typeof TransactionCoordinateSchema>;
export type GeoLimitInput = z.infer<typeof GeoLimitSchema>;
export type AnnouncementInput = z.infer<typeof AnnouncementSchema>;

