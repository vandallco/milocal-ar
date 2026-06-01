import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prisma } from '@/lib/dal/catalog';

// Mock dependencies
vi.mock('@prisma/client', () => ({
  PrismaClient: class {
    constructor() {
      return {
        userProfile: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
        registrationAttempt: { create: vi.fn() },
        notification: { create: vi.fn() },
        province: { findUnique: vi.fn() },
        $use: vi.fn()
      };
    }
  },
  Role: { MINORISTA: 'MINORISTA', MAYORISTA: 'MAYORISTA', ADMIN: 'ADMIN', FABRICA: 'FABRICA' }
}));

vi.mock('next-auth', () => ({
  getServerSession: vi.fn()
}));

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn()
}));


vi.mock('@/lib/geo', () => ({
  getCoordinatesFromAddress: vi.fn().mockResolvedValue({ lat: -34, lng: -58 })
}));

describe('Integration Block: Auth & Security', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('AUTH 1: registerUser crea perfil correctamente', async () => {
    const { registerUser } = await import('@/app/actions/auth');
    (prisma.userProfile.findUnique as any).mockResolvedValue(null);
    (prisma.userProfile.create as any).mockResolvedValue({ id: 'u1' });

    const result = await registerUser({
      storeName: 'Kiosco', whatsappNumber: '1122334455', password: 'Password123', city: 'CABA', role: 'MINORISTA'
    } as any);

    expect(result.success).toBe(true);
    expect(prisma.userProfile.create).toHaveBeenCalled();
  });

  it('AUTH 2: registerUser detecta duplicados por WhatsApp', async () => {
    const { registerUser } = await import('@/app/actions/auth');
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'u1' });

    const result = await registerUser({
      storeName: 'Kiosco', whatsappNumber: '1122334455', password: 'Password123', city: 'CABA', role: 'MINORISTA'
    } as any);

    expect(result.success).toBe(false);
    expect(result.error).toContain('no disponible');
  });

  it('AUTH 3: requireAuth bloquea acceso sin sesión', async () => {
    const { requireAuth } = await import('@/lib/auth-helpers');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue(null);

    await expect(requireAuth()).rejects.toThrow();
  });

  it('AUTH 4: requireAuth permite acceso con sesión válida', async () => {
    const { requireAuth } = await import('@/lib/auth-helpers');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'u1', role: 'MINORISTA' } });

    const session = await requireAuth();
    expect(session.user.id).toBe('u1');
  });

  it('AUTH 5: completeOAuthProfile actualiza datos faltantes', async () => {
    const { completeOAuthProfile } = await import('@/app/actions/auth');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'u1' } });
    (prisma.userProfile.update as any) = vi.fn().mockResolvedValue({ id: 'u1' });

    const result = await completeOAuthProfile({
      storeName: 'OAuth Store', city: 'CABA'
    } as any);

    expect(result.success).toBe(true);
  });

  it('AUTH 6: Registro en provincia inactiva crea intento y notifica', async () => {
    const { registerUser } = await import('@/app/actions/auth');
    (prisma.userProfile.findUnique as any).mockResolvedValue(null);
    (prisma.province.findUnique as any).mockResolvedValue({ id: 'p1', active: false, name: 'Región Prueba' });

    const result = await registerUser({
      storeName: 'Kiosco', whatsappNumber: '1122334455', password: 'Password123', city: 'CABA', role: 'MINORISTA', provinceId: 'p1'
    } as any);

    expect(result.success).toBe(true);
    expect(result.isWaitlisted).toBe(true);
    expect(prisma.registrationAttempt.create).toHaveBeenCalled();
  });

  it('AUTH 7: updateUserProfile con datos válidos funciona', async () => {
    const { updateUserProfile } = await import('@/app/actions/profile');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'u1' } });
    (prisma.userProfile.update as any) = vi.fn().mockResolvedValue({ id: 'u1', storeName: 'Updated' });

    const formData = new FormData();
    formData.append('storeName', 'Updated Name');
    
    const result = await updateUserProfile(formData);
    expect(result.success).toBe(true);
    expect(prisma.userProfile.update).toHaveBeenCalled();
  });

  it('AUTH 8: updateUserProfile con whatsapp inválido falla (en lugar de email)', async () => {
    const { updateUserProfile } = await import('@/app/actions/profile');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'u1' } });

    const formData = new FormData();
    formData.append('whatsappNumber', 'invalid-phone');
    
    const result = await updateUserProfile(formData);
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });
});

