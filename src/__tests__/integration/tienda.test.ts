import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prisma } from '@/lib/dal/catalog';

// Mock dependencias del cliente Prisma
vi.mock('@prisma/client', () => ({
  PrismaClient: class {
    constructor() {
      return {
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
        creditRule: {
          findUnique: vi.fn(),
        },
        creditTransaction: {
          findFirst: vi.fn(),
          findMany: vi.fn(),
          create: vi.fn(),
        },
        $transaction: vi.fn((cb) => cb(prisma)),
        $use: vi.fn()
      };
    }
  },
  Role: {
    ADMIN: 'ADMIN',
    MAYORISTA: 'MAYORISTA',
    MINORISTA: 'MINORISTA'
  }
}));

vi.mock('next-auth', () => ({
  getServerSession: vi.fn()
}));

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn()
}));

describe('Integration Block: Wholesaler Storefront & Follow System', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('TIENDA 1: createOrUpdateMayoristaPage inicializa correctamente y asocia ofertas', async () => {
    const { createOrUpdateMayoristaPage } = await import('@/app/actions/tienda');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'w1', role: 'MAYORISTA' } });
    (prisma.mayoristaPage.findUnique as any).mockResolvedValue(null);
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'w1', storeName: 'Mayorista Sol' });
    (prisma.mayoristaPage.findFirst as any).mockResolvedValue(null);
    (prisma.mayoristaPage.create as any).mockResolvedValue({ id: 10, userId: 'w1', slug: 'mayorista-sol' });

    const result = await createOrUpdateMayoristaPage({ descripcion: 'Test integration' });
    expect(result.success).toBe(true);
    expect(result.page?.slug).toBe('mayorista-sol');
    expect(prisma.offer.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { wholesalerId: 'w1' },
      data: { mayoristaPageId: 10 }
    }));
  });

  it('TIENDA 2: toggleFollowPage cambia relacion y manda notificacion', async () => {
    const { toggleFollowPage } = await import('@/app/actions/tienda');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'm1', role: 'MINORISTA' } });
    
    (prisma.pageFollower.findUnique as any).mockResolvedValue(null);
    (prisma.pageFollower.create as any).mockResolvedValue({
      pageId: 5,
      followerId: 'm1',
      page: { userId: 'w1' },
      follower: { storeName: 'Kiosco Sol' }
    });

    const result = await toggleFollowPage(5);
    expect(result.success).toBe(true);
    expect(result.following).toBe(true);
    expect(prisma.notification.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        userId: 'w1',
        type: 'NUEVO_SEGUIDOR'
      })
    }));
  });

  it('TIENDA 3: toggleFeaturedOffer falla si no es dueño', async () => {
    const { toggleFeaturedOffer } = await import('@/app/actions/tienda');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'w1', role: 'MAYORISTA' } });
    (prisma.offer.findUnique as any).mockResolvedValue({ id: 'o1', wholesalerId: 'w2', isFeatured: false });

    const result = await toggleFeaturedOffer('o1');
    expect(result.success).toBe(false);
    expect(result.error).toContain('No autorizado');
  });

  it('TIENDA 4: toggleFeaturedOffer quita destacado gratis si ya estaba destacada', async () => {
    const { toggleFeaturedOffer } = await import('@/app/actions/tienda');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'w1', role: 'MAYORISTA' } });
    (prisma.offer.findUnique as any).mockResolvedValue({ 
      id: 'o1', 
      wholesalerId: 'w1', 
      isFeatured: true,
      mayoristaPage: { slug: 'test' }
    });
    (prisma.offer.update as any).mockResolvedValue({ id: 'o1', isFeatured: false });

    const result = await toggleFeaturedOffer('o1');
    expect(result.success).toBe(true);
    expect(result.isFeatured).toBe(false);
    expect(prisma.offer.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { isFeatured: false, featuredAt: null }
    }));
  });
});

