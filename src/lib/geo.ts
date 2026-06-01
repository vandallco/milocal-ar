// src/lib/geo.ts
import { prisma } from '@/lib/dal/catalog';
import { logger } from '@/lib/logger';

import { calculateDistance, calcDistanceKm } from './geo-utils';
export { calculateDistance, calcDistanceKm };

/**
 * Mapeo de prefijos telefónicos / códigos de área a nombres de ciudades para la Capa 3.
 */
const AREA_CODE_TO_CITY_NAME: Record<string, string> = {
  '387': 'Salta Capital',         // Salta y alrededores
  '3876': 'Rosario de la Frontera',
  '3878': 'San Ramón de la Nueva Orán',
  '388': 'San Salvador de Jujuy',
  '3884': 'San Pedro de Jujuy',
  '3877': 'Joaquín V. González',
};

/**
 * Resuelve la ciudad del usuario basándose en 3 capas de detección en orden de prioridad:
 * Capa 1: Coordenadas GPS provistas (e.g. desde WhatsApp)
 * Capa 2: Comando manual de ciudad
 * Capa 3: Código de área del teléfono del usuario
 * Fallback: Ciudad por defecto (Salta Capital)
 */
export async function resolveUserCity(
  userId: string,
  params?: {
    lat?: number;
    lng?: number;
    cityNameCommand?: string;
    areaCode?: string;
  }
) {
  const user = await prisma.userProfile.findUnique({
    where: { id: userId },
    select: { id: true, whatsappNumber: true, cityId: true, city: true },
  });

  if (!user) throw new Error('Usuario no encontrado');

  // Ciudad por defecto para Salta Capital
  const getDefaultCity = async () => {
    let defaultCity = await prisma.city.findFirst({
      where: { name: { contains: 'Salta', mode: 'insensitive' } },
    });
    if (!defaultCity) {
      defaultCity = await prisma.city.findFirst({
        where: { active: true },
      });
    }
    return defaultCity;
  };

  // CAPA 1: GPS compartido
  if (params?.lat && params?.lng) {
    const cities = await prisma.city.findMany({
      where: { active: true, latitude: { not: null }, longitude: { not: null } },
    });

    let closestCity = null;
    let minDistance = 40; // Radio máximo de 40 km

    for (const city of cities) {
      if (city.latitude && city.longitude) {
        const dist = calculateDistance(params.lat, params.lng, city.latitude, city.longitude);
        if (dist < minDistance) {
          minDistance = dist;
          closestCity = city;
        }
      }
    }

    if (closestCity) {
      // Guardar en UserLocation y actualizar perfil del usuario
      await prisma.$transaction([
        prisma.userLocation.create({
          data: {
            userId: user.id,
            cityId: closestCity.id,
            latitude: params.lat,
            longitude: params.lng,
            source: 'gps_whatsapp',
            active: true,
          },
        }),
        prisma.locationLog.create({
          data: {
            userId: user.id,
            cityId: closestCity.id,
            latitude: params.lat,
            longitude: params.lng,
            source: 'gps',
          },
        }),
        prisma.userProfile.update({
          where: { id: user.id },
          data: {
            cityId: closestCity.id,
            city: closestCity.name,
            latitude: params.lat,
            longitude: params.lng,
          },
        }),
      ]);

      return closestCity;
    }
  }

  // CAPA 2: Comando de ciudad
  if (params?.cityNameCommand) {
    const normalizedName = params.cityNameCommand.trim();
    const matchedCity = await prisma.city.findFirst({
      where: {
        name: { contains: normalizedName, mode: 'insensitive' },
        active: true,
      },
    });

    if (matchedCity) {
      await prisma.$transaction([
        prisma.userLocation.create({
          data: {
            userId: user.id,
            cityId: matchedCity.id,
            source: 'city_command',
            active: true,
          },
        }),
        prisma.locationLog.create({
          data: {
            userId: user.id,
            cityId: matchedCity.id,
            source: 'command',
          },
        }),
        prisma.userProfile.update({
          where: { id: user.id },
          data: {
            cityId: matchedCity.id,
            city: matchedCity.name,
          },
        }),
      ]);

      return matchedCity;
    }
  }

  // CAPA 3: Código de área del teléfono del usuario
  let searchAreaCode = params?.areaCode;
  if (!searchAreaCode && user.whatsappNumber) {
    // Limpiar número y extraer código
    const cleanPhone = user.whatsappNumber.replace(/[^\d]/g, ''); // ej: 5493874123456 o 3874123456
    let withoutPrefix = cleanPhone;
    if (cleanPhone.startsWith('549')) {
      withoutPrefix = cleanPhone.substring(3);
    } else if (cleanPhone.startsWith('54')) {
      withoutPrefix = cleanPhone.substring(2);
    }
    
    // Probar códigos de área típicos
    if (withoutPrefix.startsWith('3878')) searchAreaCode = '3878';
    else if (withoutPrefix.startsWith('3876')) searchAreaCode = '3876';
    else if (withoutPrefix.startsWith('3877')) searchAreaCode = '3877';
    else if (withoutPrefix.startsWith('3884')) searchAreaCode = '3884';
    else if (withoutPrefix.startsWith('387')) searchAreaCode = '387';
    else if (withoutPrefix.startsWith('388')) searchAreaCode = '388';
  }

  if (searchAreaCode && AREA_CODE_TO_CITY_NAME[searchAreaCode]) {
    const cityName = AREA_CODE_TO_CITY_NAME[searchAreaCode];
    const matchedCity = await prisma.city.findFirst({
      where: {
        name: { contains: cityName, mode: 'insensitive' },
        active: true,
      },
    });

    if (matchedCity) {
      await prisma.$transaction([
        prisma.userLocation.create({
          data: {
            userId: user.id,
            cityId: matchedCity.id,
            source: 'area_code',
            active: true,
          },
        }),
        prisma.locationLog.create({
          data: {
            userId: user.id,
            cityId: matchedCity.id,
            source: 'area_code',
          },
        }),
        prisma.userProfile.update({
          where: { id: user.id },
          data: {
            cityId: matchedCity.id,
            city: matchedCity.name,
          },
        }),
      ]);

      return matchedCity;
    }
  }

  // Fallback si no tiene ciudad asignada
  if (user.cityId) {
    const userCity = await prisma.city.findUnique({
      where: { id: user.cityId },
    });
    if (userCity) return userCity;
  }

  const defaultCity = await getDefaultCity();
  if (defaultCity && !user.cityId) {
    await prisma.userProfile.update({
      where: { id: user.id },
      data: {
        cityId: defaultCity.id,
        city: defaultCity.name,
      },
    });
  }
  
  return defaultCity;
}

/**
 * Retorna las ofertas personalizadas para el minorista basándose en geolocalización:
 * 1. Ofertas de la ciudad del usuario
 * 2. Ofertas de ciudades cercanas en la tabla NearbyCity (hasta 40km)
 * 3. Ofertas de mayoristas con zona de reparto (DeliveryZone) activa para la ciudad del usuario
 * Prioriza: Con reparto disponible en la zona > Cercanía por distancia > Más recientes
 */
export async function getOffersForUser(userId: string) {
  const user = await prisma.userProfile.findUnique({
    where: { id: userId },
    select: { id: true, cityId: true, latitude: true, longitude: true },
  });

  if (!user || !user.cityId) {
    return [];
  }

  // Obtener ciudades cercanas precalculadas
  const nearbyRelations = await prisma.nearbyCity.findMany({
    where: { cityId: user.cityId },
    select: { nearbyCityId: true, distanceKm: true },
  });
  
  const nearbyCityIds = nearbyRelations.map((r) => r.nearbyCityId);
  const distanceMap = new Map<string, number>();
  nearbyRelations.forEach((r) => distanceMap.set(r.nearbyCityId, r.distanceKm));
  distanceMap.set(user.cityId, 0); // Distancia a sí mismo es 0

  // Mayoristas con delivery zone activo para esta ciudad
  const deliveryZones = await prisma.deliveryZone.findMany({
    where: { cityId: user.cityId, active: true },
    select: { mayoristaId: true, deliveryFee: true },
  });
  
  const deliveryWholesalers = new Map<string, number | null>();
  deliveryZones.forEach((dz) => deliveryWholesalers.set(dz.mayoristaId, dz.deliveryFee));

  // Buscar ofertas activas de la ciudad del usuario y cercanas
  const targetCityIds = [user.cityId, ...nearbyCityIds];

  const offers = await prisma.offer.findMany({
    where: {
      isActive: true,
      stockQty: { gt: 0 },
      wholesaler: {
        isActive: true,
        cityId: { in: targetCityIds },
      },
    },
    include: {
      product: {
        include: {
          category: { select: { name: true, slug: true } },
        },
      },
      wholesaler: {
        select: {
          id: true,
          storeName: true,
          city: true,
          cityId: true,
          latitude: true,
          longitude: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: 50,
  });

  // Mapear y calcular campos para el ordenamiento
  const mappedOffers = offers.map((offer) => {
    const hasDelivery = deliveryWholesalers.has(offer.wholesalerId);
    const deliveryFee = deliveryWholesalers.get(offer.wholesalerId) || null;
    
    // Distancia precalculada o calculada por coordenadas
    let distance = distanceMap.get(offer.wholesaler.cityId || '') ?? null;
    if (
      distance === null &&
      offer.wholesaler.latitude &&
      offer.wholesaler.longitude &&
      user.latitude &&
      user.longitude
    ) {
      distance = calculateDistance(
        user.latitude,
        user.longitude,
        offer.wholesaler.latitude,
        offer.wholesaler.longitude
      );
    }
    
    return {
      ...offer,
      hasDelivery,
      deliveryFee,
      distance: distance !== null ? Math.round(distance * 10) / 10 : null,
    };
  });

  // Ordenar: delivery disponible primero, luego menor distancia, luego más recientes
  return mappedOffers.sort((a, b) => {
    if (a.hasDelivery && !b.hasDelivery) return -1;
    if (!a.hasDelivery && b.hasDelivery) return 1;
    
    const distA = a.distance ?? 9999;
    const distB = b.distance ?? 9999;
    if (distA !== distB) return distA - distB;
    
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

/**
 * Servicio de geocodificación usando OpenStreetMap Nominatim (gratuito, sin API key).
 * Convierte una dirección o ciudad de Argentina en coordenadas lat/lng.
 */
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

export async function getCoordinatesFromAddress(
  address: string,
  city: string,
  country: string = 'Argentina'
): Promise<{ lat: number; lng: number } | null> {
  try {
    const query = `${address}, ${city}, ${country}`;
    const url = `${NOMINATIM_URL}?q=${encodeURIComponent(query)}&format=json&limit=1&countrycodes=ar`;

    const res = await fetch(url, {
      headers: { 'User-Agent': 'Ofertar-App/1.0 (ofertar-one.vercel.app)' },
      next: { revalidate: 86400 } // cache 24h
    });

    if (!res.ok) return null;

    const data = await res.json();
    if (!data || data.length === 0) {
      // Fallback: buscar solo por ciudad
      const fallbackUrl = `${NOMINATIM_URL}?q=${encodeURIComponent(`${city}, ${country}`)}&format=json&limit=1&countrycodes=ar`;
      const fallbackRes = await fetch(fallbackUrl, {
        headers: { 'User-Agent': 'Ofertar-App/1.0 (ofertar-one.vercel.app)' },
        next: { revalidate: 86400 }
      });
      if (!fallbackRes.ok) return null;
      const fallbackData = await fallbackRes.json();
      if (!fallbackData || fallbackData.length === 0) return null;
      return { lat: parseFloat(fallbackData[0].lat), lng: parseFloat(fallbackData[0].lon) };
    }

    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon)
    };
  } catch (err) {
    logger.error('[Geo] Error geocodificando:', err);
    return null;
  }
}




