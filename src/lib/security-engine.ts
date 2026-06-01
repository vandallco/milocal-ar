import { prisma } from "@/lib/dal/catalog";
import { logger } from "@/lib/logger";

/**
 * FIX-27a: Motor de Seguridad y Detección de Anomalías
 * Protege la red contra fraude, picos de volumen sospechosos y bypass de geocercas.
 */
export async function runCheckoutSecurityCheck(retailerId: string, cartItems: any[]) {
  try {
    const retailer = await prisma.userProfile.findUnique({
      where: { id: retailerId },
      include: { addresses: true }
    });

    if (!retailer) return { success: false, error: "Usuario no encontrado" };

    const issues: string[] = [];

    // 1. Detección de Volumen Inusual (Anomalía de Gasto)
    // Buscamos si el monto total del carrito supera por mucho el promedio histórico del usuario
    const totalAmount = cartItems.reduce((sum, item) => sum + (Number(item.price || 0) * item.quantity), 0);
    
    const previousOrders = await prisma.order.findMany({
      where: { retailerId, status: 'COMPLETADO' },
      take: 10,
      orderBy: { createdAt: 'desc' }
    });

    if (previousOrders.length >= 5) {
      const avgAmount = previousOrders.reduce((sum, o) => sum + Number(o.totalAmount), 0) / previousOrders.length;
      if (totalAmount > avgAmount * 5) { // 5x el promedio es sospechoso
        issues.push(`Gasto inusual detectado: 5x mayor al promedio histórico.`);
      }
    }

    // 2. Geocerca y Anomalía de IP (Placeholder logic)
    // En una implementación real, compararíamos la IP del request con la ubicación registrada.
    // Por ahora, detectamos si el usuario no tiene dirección registrada pero intenta comprar mucho.
    if (totalAmount > 500000 && retailer.addresses.length === 0) {
      issues.push("Compra de alto valor sin domicilio de entrega registrado.");
    }

    // 3. Alerta de Seguridad (Log)
    if (issues.length > 0) {
      logger.error(`[SECURITY-ALERT] Anomalía detectada en checkout`, { 
        retailerId, 
        issues,
        totalAmount
      });

      // Crear alerta en DB para el Admin
      // Crear alerta en DB para el Admin (v2: FraudAlert)
      await prisma.fraudAlert.create({
        data: {
          userId: retailerId,
          type: 'CHECKOUT_ANOMALY',
          severity: 'HIGH',
          description: `Anomalía en checkout de ${retailer.storeName}: ${issues.join(", ")}`,
          metadata: { issues, totalAmount }
        }
      }).catch((e) => logger.error("Error creating FraudAlert", e));

      return { success: false, issues };
    }

    return { success: true };
  } catch (error: any) {
    logger.error("[SECURITY-ERROR] Error en chequeo de seguridad", { error: error.message });
    return { success: true }; // En caso de error técnico, dejamos pasar para no bloquear la venta, pero logueamos
  }
}

