// src/__tests__/units/geo.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { calculateDistance, resolveUserCity } from '@/lib/geo';
import { prisma } from '@/lib/dal/catalog';

vi.mock('@/lib/dal/catalog', () => {
  const mockPrisma = {
    city: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    userLocation: {
      create: vi.fn(),
    },
    locationLog: {
      create: vi.fn(),
    },
    userProfile: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn((promises) => {
      if (typeof promises === 'function') {
        return promises(mockPrisma);
      }
      return Promise.all(promises);
    }),
  };
  return { prisma: mockPrisma };
});

describe('Geolocation & Distance Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('TEST 1: calculateDistance between Salta and Vaqueros is around 5km', () => {
    // Coordenadas de Salta y Vaqueros de seed.ts
    const salta = { lat: -24.7829, lng: -65.4232 };
    const vaqueros = { lat: -24.8167, lng: -65.4167 };
    
    const dist = calculateDistance(salta.lat, salta.lng, vaqueros.lat, vaqueros.lng);
    expect(dist).toBeGreaterThan(3);
    expect(dist).toBeLessThan(7);
  });

  it('TEST 2: resolveUserCity Layer 1 (GPS shared) resolves to nearest active city', async () => {
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'user-1', whatsappNumber: '5493874123456' });
    
    // Simular ciudades activas en DB
    (prisma.city.findMany as any).mockResolvedValue([
      { id: 'city-salta', name: 'Salta Capital', latitude: -24.7829, longitude: -65.4232, active: true },
      { id: 'city-oran', name: 'San Ramón de la Nueva Orán', latitude: -23.13, longitude: -64.32, active: true },
    ]);
    (prisma.userLocation.create as any).mockResolvedValue({});
    (prisma.locationLog.create as any).mockResolvedValue({});
    (prisma.userProfile.update as any).mockResolvedValue({});

    // Coordenadas de GPS cercanas a Salta Capital
    const result = await resolveUserCity('user-1', { lat: -24.78, lng: -65.42 });

    expect(result).not.toBeNull();
    expect(result?.id).toBe('city-salta');
    expect(prisma.userLocation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          source: 'gps_whatsapp',
          cityId: 'city-salta'
        })
      })
    );
  });

  it('TEST 3: resolveUserCity Layer 2 (Command) resolves matching city name', async () => {
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'user-1', whatsappNumber: '5493874123456' });
    (prisma.city.findFirst as any).mockResolvedValue({ id: 'city-sl', name: 'San Lorenzo', active: true });
    
    const result = await resolveUserCity('user-1', { cityNameCommand: 'San Lorenzo' });

    expect(result).not.toBeNull();
    expect(result?.id).toBe('city-sl');
    expect(prisma.userLocation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          source: 'city_command'
        })
      })
    );
  });

  it('TEST 4: resolveUserCity Layer 3 (Area Code) resolves using phone prefix', async () => {
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'user-1', whatsappNumber: '5493874123456' });
    (prisma.city.findFirst as any).mockResolvedValue({ id: 'city-salta', name: 'Salta Capital', active: true });

    const result = await resolveUserCity('user-1');

    expect(result).not.toBeNull();
    expect(result?.id).toBe('city-salta');
    expect(prisma.userLocation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          source: 'area_code'
        })
      })
    );
  });
});

