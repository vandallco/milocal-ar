import { z } from "zod";

/**
 * 6.1: Validación de variables de entorno con Zod
 * Previene que la app inicie en producción si faltan configuraciones críticas.
 */
const envSchema = z.object({
  // Base de Datos
  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url().optional(),

  // Autenticación
  NEXTAUTH_SECRET: z.string().min(16),
  NEXTAUTH_URL: z.string().url().optional(),

  // MercadoPago
  MP_ACCESS_TOKEN: z.string().min(1),
  MP_WEBHOOK_SECRET: z.string().optional(),

  // Redis (Upstash)
  UPSTASH_REDIS_REST_URL: z.string().url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),

  // Infraestructura
  CRON_SECRET: z.string().min(16).optional(),
  
  // WhatsApp
  WHATSAPP_ACCESS_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  WHATSAPP_VERIFY_TOKEN: z.string().optional(),
  WHATSAPP_APP_SECRET: z.string().optional(),

  // Sentry
  NEXT_PUBLIC_SENTRY_DSN: z.string().optional(),
  SENTRY_AUTH_TOKEN: z.string().optional(),

  // Entorno
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error("ÑO Invalid environment variables:", JSON.stringify(_env.error.format(), null, 2));
  
  if (process.env.NODE_ENV === "production") {
    throw new Error("Invalid environment variables");
  }
}

export const env = _env.success ? _env.data : (process.env as any);

