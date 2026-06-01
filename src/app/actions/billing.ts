'use server';

import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/dal/catalog";
import { mpPreference } from "@/lib/mercadopago";
import { z } from "zod";
import { getPlatformConfig } from "@/lib/platform-config";
import { logger } from "@/lib/logger";

export async function getPlans() {
  return {
    BRONCE: {
      name: "Plan Bronce (Básico)",
      price: await getPlatformConfig('PLAN_PRICE_BRONCE'),
      benefits: ["Visibilidad en Radio 5km", "Catálogo Digital", "Soporte Standard"],
      currency: "ARS"
    },
    PLATA: {
      name: "Plan Plata (Recomendado)",
      price: await getPlatformConfig('PLAN_PRICE_PLATA'),
      benefits: ["Visibilidad Regional", "Destacado en Buscador", "Puntos x2 en Lealtad"],
      currency: "ARS"
    },
    ORO: {
      name: "Plan Oro (Premium)",
      price: await getPlatformConfig('PLAN_PRICE_ORO'),
      benefits: ["Prioridad Nacional", "Auditoría de Mercado", "Publicidad Mensual"],
      currency: "ARS"
    }
  };
}

const PlanKeySchema = z.enum(['BRONCE', 'PLATA', 'ORO']);

export async function createBillingPreference(planKey: string) {
  const session = await requireAuth();
  const userId = session.user.id;

  try {
    const validPlanKey = PlanKeySchema.parse(planKey);
    const plans = await getPlans();
    const plan = (plans as any)[validPlanKey];

    // FIX-19/04: Validar que MP esté configurado correctamente
    if (!mpPreference) {
      return { success: false, error: "Servicio de pagos no configurado. Contacta al administrador." };
    }

    const response = await mpPreference.create({
      body: {
        items: [
          {
            id: validPlanKey,
            title: plan.name,
            quantity: 1,
            unit_price: plan.price,
            currency_id: plan.currency
          }
        ],
        back_urls: {
          success: `${process.env.NEXTAUTH_URL}/shared/billing?status=success`,
          failure: `${process.env.NEXTAUTH_URL}/shared/billing?status=failure`,
          pending: `${process.env.NEXTAUTH_URL}/shared/billing?status=pending`
        },
        notification_url: `${process.env.MP_WEBHOOK_URL}/api/webhooks/mercadopago`,
        external_reference: userId,
        auto_return: "approved",
      }
    });

    return { 
        success: true, 
        init_point: response.init_point,
        preference_id: response.id 
    };
  } catch {
    return { success: false, error: "Error al crear preferencia de pago" };
  }
}

/**
 * FIX-19: Simulador de pago �?" COMPLETAMENTE BLOQUEADO en Producción.
 * Solo disponible en desarrollo o cuando DEMO_MODE=true.
 */
export async function simulateSuccessPayment(planKey: string) {
  // FIX-19: Guardia de producción estricta
  const isProduction = process.env.NODE_ENV === 'production';
  const isDemoAllowed = process.env.DEMO_MODE === 'true';

  if (isProduction && !isDemoAllowed) {
    logger.warn("[SECURITY] Intento de usar simulateSuccessPayment en producción. Rechazado.");
    return { success: false, error: "Esta función no está disponible en producción." };
  }

  const session = await requireAuth();
  const userId = session.user.id;

  try {
    const validPlanKey = z.string().min(1).max(20).parse(planKey);

    await prisma.userProfile.update({
      where: { id: userId },
      data: {
        subscriptionActive: true,
        subscriptionType: validPlanKey,
        mpSubscriptionId: `DEMO-${Date.now()}`
      }
    });

    logger.info(`ðŸ�?TŽ MODO DEMO: Suscripción activada para ${userId} (Plan: ${validPlanKey})`);
    
    const { revalidatePath } = await import('next/cache');
    revalidatePath('/', 'layout');
    
    return { success: true };
  } catch {
    return { success: false, error: "Error al procesar el pago de prueba" };
  }
}

// Eliminado getPlans anterior ya que ahora es el centralizado arriba

