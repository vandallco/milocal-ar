import { UserProfile } from "@prisma/client";

/**
 * FIX-21d: Motor de Reputación MiLocal.Ar
 * Calcula badges y niveles de confianza basados en métricas de ventas y ratings.
 */

export type ReputationBadge = {
  id: string;
  label: string;
  color: string;
  icon: string;
};

export function getVendorReputation(vendor: UserProfile): ReputationBadge[] {
  const badges: ReputationBadge[] = [];

  // Badge: Top Seller (Volumen de ventas)
  if (vendor.totalSales >= 50) {
    badges.push({
      id: 'TOP_SELLER',
      label: 'Top Seller',
      color: 'bg-amber-500',
      icon: '�Y�?'
    });
  } else if (vendor.totalSales >= 10) {
    badges.push({
      id: 'RELIABLE',
      label: 'Confiable',
      color: 'bg-blue-500',
      icon: '�Y>�️'
    });
  }

  // Badge: High Rating (Calidad)
  if (vendor.avgRating >= 4.8 && vendor.avgRatingCount >= 5) {
    badges.push({
      id: 'ELITE_QUALITY',
      label: 'Calidad �?lite',
      color: 'bg-emerald-500',
      icon: '⭐'
    });
  }

  // Badge: Fast Shipper (Logística)
  if (vendor.avgDeliveryHours && vendor.avgDeliveryHours <= 24) {
    badges.push({
      id: 'FAST_SHIPPER',
      label: 'Envío Veloz',
      color: 'bg-violet-500',
      icon: '�s�'
    });
  }

  // Badge: Newcomer
  if (vendor.totalSales < 3 && vendor.avgRatingCount === 0) {
    badges.push({
      id: 'NEWCOMER',
      label: 'Nuevo Miembro',
      color: 'bg-slate-400',
      icon: '�YO�'
    });
  }

  return badges;
}

export function getReputationScore(data: { 
  avgRating: number; 
  totalSales: number; 
  avgDeliveryHours?: number | null 
}): number {
  // Score de 0 a 100
  let score = 0;
  
  // Rating aporta hasta 60 puntos (12 pts por cada estrella)
  score += (data.avgRating / 5) * 60;
  
  // Ventas aporta hasta 20 puntos (cap en 100 ventas)
  score += Math.min((data.totalSales / 100) * 20, 20);
  
  // Delivery aporta hasta 20 puntos
  if (data.avgDeliveryHours) {
    const deliveryScore = Math.max(0, 20 - (data.avgDeliveryHours / 24) * 5);
    score += deliveryScore;
  } else {
    score += 15; // Default alto para incentivar buen comienzo
  }

  return Math.min(100, Math.round(score));
}

