// src/__tests__/units/demo-mode.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { isDemoModeEnv, getLaunchDateEnv, getDemoConfig, isDemoMode, isActionDisabled } from '@/lib/demo-mode';
import { prisma } from '@/lib/dal/catalog';

// Mock del cliente Prisma
vi.mock('@/lib/dal/catalog', () => {
  const mockPrisma = {
    systemConfig: {
      findUnique: vi.fn(),
    },
  };
  return { prisma: mockPrisma };
});

describe('Demo Mode Logic Tests', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  it('TEST 1: isDemoModeEnv responde correctamente según NEXT_PUBLIC_DEMO_MODE', () => {
    process.env.NEXT_PUBLIC_DEMO_MODE = 'true';
    expect(isDemoModeEnv()).toBe(true);

    process.env.NEXT_PUBLIC_DEMO_MODE = 'false';
    expect(isDemoModeEnv()).toBe(false);
  });

  it('TEST 2: getLaunchDateEnv retorna null o una fecha válida', () => {
    process.env.NEXT_PUBLIC_LAUNCH_DATE = '2026-06-01';
    const date = getLaunchDateEnv();
    expect(date).toBeInstanceOf(Date);
    expect(date?.getFullYear()).toBe(2026);

    process.env.NEXT_PUBLIC_LAUNCH_DATE = '';
    expect(getLaunchDateEnv()).toBeNull();
  });

  it('TEST 3: getDemoConfig lee de la base de datos prioritariamente', async () => {
    // Configurar base de datos en true
    (prisma.systemConfig.findUnique as any).mockImplementation(({ where }: { where: { key: string } }) => {
      if (where.key === 'demo_mode') return Promise.resolve({ value: 'true' });
      if (where.key === 'launch_date') return Promise.resolve({ value: '2026-06-01' });
      return Promise.resolve(null);
    });

    const config = await getDemoConfig();
    expect(config.demoMode).toBe(true);
    expect(config.launchDate?.getFullYear()).toBe(2026);
  });

  it('TEST 4: getDemoConfig usa variables de entorno como fallback si no hay config en DB', async () => {
    (prisma.systemConfig.findUnique as any).mockResolvedValue(null);
    process.env.NEXT_PUBLIC_DEMO_MODE = 'true';
    process.env.NEXT_PUBLIC_LAUNCH_DATE = '2026-07-01T12:00:00';

    const config = await getDemoConfig();
    expect(config.demoMode).toBe(true);
    expect(config.launchDate?.getFullYear()).toBe(2026);
    expect(config.launchDate?.getMonth()).toBe(6); // Julio (0-indexed)
  });

  it('TEST 5: isActionDisabled bloquea acciones para usuarios comunes en Modo Demo', async () => {
    // Modo Demo Dinámico encendido
    (prisma.systemConfig.findUnique as any).mockImplementation(({ where }: { where: { key: string } }) => {
      if (where.key === 'demo_mode') return Promise.resolve({ value: 'true' });
      if (where.key === 'launch_date') return Promise.resolve({ value: '2030-01-01' }); // Futuro lejano
      return Promise.resolve(null);
    });

    // Acción de creación de ofertas deshabilitada para no-admin
    const isDisabled = await isActionDisabled('offers.create', false);
    expect(isDisabled).toBe(true);

    // Acción para administradores permitida
    const isAdminDisabled = await isActionDisabled('offers.create', true);
    expect(isAdminDisabled).toBe(false);

    // Acción desconocida (ej. lectura) permitida
    const isReadDisabled = await isActionDisabled('offers.get', false);
    expect(isReadDisabled).toBe(false);
  });
});

