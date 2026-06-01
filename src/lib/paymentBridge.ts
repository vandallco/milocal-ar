import { createBillingPreference } from "@/app/actions/billing";
import { logger } from "@/lib/logger";


export type PaymentMode = 'DEMO' | 'PRODUCTION';

interface PaymentPayload {
  name: string;
  price: number;
}

/**
 * Motor Híbrido de Pagos B2B
 * Centraliza la decisión de usar el Simulador o MercadoPago Real
 */
export async function getPaymentInitiator(mode: PaymentMode, planKey: any) {
  if (mode === 'PRODUCTION') {
    try {
      // Intentamos crear la preferencia real en MercadoPago
      const result = await createBillingPreference(planKey);
      if (result.success && result.init_point) {
        return { type: 'REAL', url: result.init_point };
      }
      // Fallback a demo si falla la API
      logger.warn("MercadoPago API fail, falling back to DEMO");
      return { type: 'DEMO' };
    } catch (err) {
      logger.error("Payment Bridge Error:", err);
      return { type: 'DEMO' };
    }
  }

  // Por defecto, siempre retornamos DEMO
  return { type: 'DEMO' };
}

export const getAppPaymentMode = (): PaymentMode => {
  return (process.env.B2B_PAYMENT_MODE as PaymentMode) || 'DEMO';
};

