import { describe, it, expect, vi, beforeEach } from 'vitest';
import { 
  createOrUpdateMayoristaPage, 
  toggleFollowPage, 
  isFollowingPage, 
  getFollowersCount, 
  registerPageVisit, 
  toggleFeaturedOffer 
} from '@/app/actions/tienda';
import { prisma } from '@/lib/dal/catalog';
import { consumeCredits } from '@/lib/credits';

// Mock de helpers de autenticación
vi.mock('@/lib/auth-helpers', () => ({
  requireAuth: vi.fn().mockResolvedValue({ user: { id: 'user-minorista-1', role: 'MINORISTA' } }),
  requireRole: vi.fn().mockResolvedValue({ user: { id: 'user-mayorista-1', role: 'MAYORISTA' } }),
  verifyOwnership: vi.fn(),
}));

// Mock de la librería de créditos
vi.mock('@/lib/credits', () => ({
  consumeCredits: vi.fn(),
  getBalance: vi.fn().mockResolvedValue(100),
}));

// Mock del cliente Prisma
vi.mock('@/lib/dal/catalog', () => {
  const mockPrisma = {
    mayoristaPage: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    pageFollower: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    userProfile: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    offer: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    notification: {
      create: vi.fn(),
    },
    $transaction: vi.fn((callback) => callback(mockPrisma)),
  };
  return { prisma: mockPrisma };
});

describe('Tienda Mayorista Logic Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('TEST 1: createOrUpdateMayoristaPage crea una página si no existe', async () => {
    (prisma.mayoristaPage.findUnique as any).mockResolvedValue(null);
    (prisma.userProfile.findUnique as any).mockResolvedValue({ storeName: 'Distribuidora Central' });
    (prisma.mayoristaPage.findFirst as any).mockResolvedValue(null); // Para chequear slug único
    (prisma.mayoristaPage.create as any).mockResolvedValue({
      id: 1,
      userId: 'user-mayorista-1',
      slug: 'distribuidora-central',
      descripcion: 'Test'
    });

    const result = await createOrUpdateMayoristaPage({ descripcion: 'Test' });

    expect(result.success).toBe(true);
    expect(result.page?.slug).toBe('distribuidora-central');
    expect(prisma.mayoristaPage.create).toHaveBeenCalled();
    expect(prisma.offer.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { wholesalerId: 'user-mayorista-1' },
        data: { mayoristaPageId: 1 }
      })
    );
  });

  it('TEST 2: createOrUpdateMayoristaPage actualiza la página si ya existe', async () => {
    (prisma.mayoristaPage.findUnique as any).mockResolvedValue({
      id: 1,
      userId: 'user-mayorista-1',
      slug: 'distribuidora-central',
      descripcion: 'Old'
    });
    (prisma.mayoristaPage.update as any).mockResolvedValue({
      id: 1,
      userId: 'user-mayorista-1',
      slug: 'distribuidora-central',
      descripcion: 'New'
    });

    const result = await createOrUpdateMayoristaPage({ descripcion: 'New' });

    expect(result.success).toBe(true);
    expect(result.page?.descripcion).toBe('New');
    expect(prisma.mayoristaPage.update).toHaveBeenCalled();
  });

  it('TEST 3: toggleFollowPage comienza a seguir y crea una notificación', async () => {
    (prisma.pageFollower.findUnique as any).mockResolvedValue(null);
    (prisma.pageFollower.create as any).mockResolvedValue({
      pageId: 1,
      followerId: 'user-minorista-1',
      page: { userId: 'user-mayorista-1' },
      follower: { storeName: 'Kiosco Test' }
    });

    const result = await toggleFollowPage(1);

    expect(result.success).toBe(true);
    expect(result.following).toBe(true);
    expect(prisma.pageFollower.create).toHaveBeenCalled();
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-mayorista-1',
          type: 'NUEVO_SEGUIDOR'
        })
      })
    );
  });

  it('TEST 4: toggleFollowPage deja de seguir si ya seguía', async () => {
    (prisma.pageFollower.findUnique as any).mockResolvedValue({ pageId: 1, followerId: 'user-minorista-1' });

    const result = await toggleFollowPage(1);

    expect(result.success).toBe(true);
    expect(result.following).toBe(false);
    expect(prisma.pageFollower.delete).toHaveBeenCalled();
  });

  it('TEST 5: isFollowingPage retorna true si hay relación', async () => {
    (prisma.pageFollower.findUnique as any).mockResolvedValue({ pageId: 1, followerId: 'user-minorista-1' });
    const res = await isFollowingPage(1);
    expect(res).toBe(true);
  });

  it('TEST 6: getFollowersCount retorna el conteo de seguidores', async () => {
    (prisma.pageFollower.count as any).mockResolvedValue(15);
    const count = await getFollowersCount(1);
    expect(count).toBe(15);
  });

  it('TEST 7: registerPageVisit incrementa el contador de visitas', async () => {
    (prisma.mayoristaPage.update as any).mockResolvedValue({ id: 1, visitCount: 101 });
    const result = await registerPageVisit(1);
    expect(result.success).toBe(true);
    expect(result.visitCount).toBe(101);
  });

  it('TEST 8: toggleFeaturedOffer quita de destacados gratis si ya estaba destacada', async () => {
    (prisma.offer.findUnique as any).mockResolvedValue({
      id: 'offer-1',
      wholesalerId: 'user-mayorista-1',
      isFeatured: true,
      mayoristaPage: { slug: 'distribuidora-central' }
    });
    (prisma.offer.update as any).mockResolvedValue({ id: 'offer-1', isFeatured: false });

    const result = await toggleFeaturedOffer('offer-1');

    expect(result.success).toBe(true);
    expect(result.isFeatured).toBe(false);
    expect(prisma.offer.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'offer-1' },
        data: { isFeatured: false, featuredAt: null }
      })
    );
  });

  it('TEST 9: toggleFeaturedOffer destaca oferta consumiendo créditos', async () => {
    (prisma.offer.findUnique as any).mockResolvedValue({
      id: 'offer-1',
      wholesalerId: 'user-mayorista-1',
      isFeatured: false,
      mayoristaPageId: 1,
      mayoristaPage: { slug: 'distribuidora-central' }
    });
    (consumeCredits as any).mockResolvedValue({ success: true, queued: false });
    (prisma.offer.update as any).mockResolvedValue({ id: 'offer-1', isFeatured: true });

    const result = await toggleFeaturedOffer('offer-1');

    expect(result.success).toBe(true);
    expect(result.isFeatured).toBe(true);
    expect(consumeCredits).toHaveBeenCalledWith('user-mayorista-1', 'destacar_producto', { offerId: 'offer-1' });
    expect(prisma.offer.update).toHaveBeenCalled();
  });
});

