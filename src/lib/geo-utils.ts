// src/lib/geo-utils.ts
// Utilidades matemáticas de geolocalización puras (sin dependencias de base de datos / Prisma)
// Esto permite utilizarlas tanto en componentes de cliente (use client) como en el servidor.

/**
 * Calcula la distancia en kilómetros entre dos coordenadas usando la fórmula de Haversine.
 */
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radio de la Tierra en km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Calcula la distancia en km entre dos puntos geográficos (Haversine).
 */
export function calcDistanceKm(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  return calculateDistance(lat1, lng1, lat2, lng2);
}

