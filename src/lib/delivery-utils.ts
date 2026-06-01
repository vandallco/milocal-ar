/**
 * Utilidades para calcular promesas de entrega dinámicas con soporte Zonal.
 */

export interface DeliveryRule {
  zone: string; // Nombre de Ciudad o Provincia
  cutoffHour: number;
  deliveryDays: number[];
}

export interface WholesalerDeliveryConfig {
  cutoffHour?: number;
  deliveryDays?: number[];
  zonalRules?: DeliveryRule[];
}

const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export function getDeliveryPromise(metadata: any, buyerContext?: { city?: string, province?: string }, referenceDate?: Date): string {
  // 1. Normalizar fecha a Argentina (GMT-3)
  const now = referenceDate || new Date();
  const argTime = new Date(now.toLocaleString("en-US", { timeZone: "America/Argentina/Buenos_Aires" }));
  
  const currentDay = argTime.getDay();
  const currentHour = argTime.getHours();

  // 2. Extraer configuración base
  let cutoffHour = metadata?.cutoffHour ?? 11;
  let deliveryDays = metadata?.deliveryDays ?? [1, 2, 3, 4, 5];
  const zonalRules: DeliveryRule[] = metadata?.zonalRules ?? [];

  // 3. Aplicar Reglas Zonales (Precedencia: Ciudad > Provincia)
  if (buyerContext) {
    const cityRule = zonalRules.find(r => r.zone.toLowerCase() === buyerContext.city?.toLowerCase());
    const provRule = zonalRules.find(r => r.zone.toLowerCase() === buyerContext.province?.toLowerCase());
    
    const matchedRule = cityRule || provRule;
    if (matchedRule) {
      cutoffHour = matchedRule.cutoffHour;
      deliveryDays = matchedRule.deliveryDays;
    }
  }

  if (!deliveryDays || deliveryDays.length === 0) {
    return "Solo Retiro";
  }

  // 4. ¿El próximo envío es HOY?
  if (deliveryDays.includes(currentDay) && currentHour < cutoffHour) {
    return "Recibí HOY";
  }

  // 5. Buscar el próximo día disponible
  let nextDate = new Date(argTime);
  let found = false;
  
  for (let i = 1; i <= 7; i++) {
    nextDate.setDate(argTime.getDate() + i);
    const dayToTest = nextDate.getDay();
    if (deliveryDays.includes(dayToTest)) {
      found = true;
      break;
    }
  }

  if (!found) return "Solo Retiro";

  // 6. Formatear respuesta amigable
  const diffDays = Math.floor((nextDate.getTime() - argTime.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return "Recibí MA�'ANA";
  
  return `Recibí el ${DAY_NAMES[nextDate.getDay()]}`;
}

