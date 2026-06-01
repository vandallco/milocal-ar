import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prisma } from '@/lib/dal/catalog';

// Mock dependencies
vi.mock('@prisma/client', () => ({
  PrismaClient: class {
    constructor() {
      return {
        masterProduct: { findMany: vi.fn(), aggregate: vi.fn(), groupBy: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn() },
        flashDeal: { findMany: vi.fn() },
        category: { findMany: vi.fn() },
        userProfile: { findUnique: vi.fn(), count: vi.fn(), findMany: vi.fn(), groupBy: vi.fn() },
        inventory: { findMany: vi.fn(), update: vi.fn(), create: vi.fn(), upsert: vi.fn(), aggregate: vi.fn() },
        offer: { findMany: vi.fn(), aggregate: vi.fn(), groupBy: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn() },
        order: { findMany: vi.fn(), aggregate: vi.fn(), groupBy: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn() },
        orderItem: { groupBy: vi.fn() },
        dispute: { findMany: vi.fn() },
        systemConfig: { findMany: vi.fn(), findUnique: vi.fn() },
        wallet: { findUnique: vi.fn(), findMany: vi.fn() },
        activityLog: { findMany: vi.fn() },
        province: { findMany: vi.fn(), findUnique: vi.fn() },
        systemError: { count: vi.fn() },
        $use: vi.fn()
      };
    }
  },
  Role: { MINORISTA: 'MINORISTA', MAYORISTA: 'MAYORISTA', ADMIN: 'ADMIN', FABRICA: 'FABRICA' }
}));

vi.mock('@/lib/redis', () => ({
  getCache: vi.fn(),
  setCache: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn()
}));

describe('Integration Block: Catalog & Products', () => {
  beforeEach(async () => { 
    vi.clearAllMocks(); 
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'u1', role: 'MAYORISTA' } });
  });

  it('INTEGRACION 1: getProductsByCategory devuelve array y mapea cursores', async () => {
    const { getProductsByCategory } = await import('@/lib/dal/catalog');
    (prisma.masterProduct.findMany as any).mockResolvedValue([
      { id: '1', name: 'P1', categoryId: 'c1' },
      { id: '2', name: 'P2', categoryId: 'c1' }
    ]);
    
    const result = await getProductsByCategory('c1', undefined, 1);
    expect(result.data).toHaveLength(1);
    expect(result.hasMore).toBe(true);
    expect(result.nextCursor).toBe('1');
  });

  it('INTEGRACION 2: searchProducts devuelve resultados filtrados', async () => {
    const { searchProducts } = await import('@/lib/dal/catalog');
    (prisma.masterProduct.findMany as any).mockResolvedValue([{ id: '1', name: 'Coca Cola' }]);
    
    const result = await searchProducts('Coca');
    expect(result.data[0].name).toContain('Coca');
    expect(prisma.masterProduct.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ OR: expect.any(Array) })
    }));
  });

  it('INTEGRACION 3: searchProducts con paginación respeta el take', async () => {
    const { searchProducts } = await import('@/lib/dal/catalog');
    (prisma.masterProduct.findMany as any).mockResolvedValue([{ id: '1' }, { id: '2' }]);
    
    const result = await searchProducts('test', undefined, 1);
    expect(result.data).toHaveLength(1);
    expect(result.hasMore).toBe(true);
  });

  it('INTEGRACION 4: getActiveFlashDeals filtra ofertas vigentes', async () => {
    const { getActiveFlashDeals } = await import('@/lib/dal/catalog');
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'u1', role: 'MINORISTA' });
    (prisma.flashDeal.findMany as any).mockResolvedValue([{
      id: 'd1', promoPrice: 100, product: { name: 'P1' }, wholesaler: { id: 'w1' }, 
      targetRoles: [], targetProvinces: [], targetCities: []
    }]);

    const result = await getActiveFlashDeals('u1');
    expect(result.data).toHaveLength(1);
  });

  it('INTEGRACION 5: saveProduct crea un nuevo producto correctamente', async () => {
    const { saveProduct } = await import('@/app/actions/productos');
    const productData = { 
      name: 'New Prod', 
      sku: 'SKU1', 
      categoryId: '550e8400-e29b-41d4-a716-446655440000', 
      brand: 'BrandX',
      description: 'Esta es una descripción larga de producto de prueba de al menos 10 caracteres.',
      stockQty: 100,
      minOrderQty: 1,
      deliveryDays: 3,
      isActive: true
    };
    
    (prisma.masterProduct.findUnique as any).mockResolvedValue(null);
    (prisma.masterProduct.create as any).mockResolvedValue({ id: 'p1', ...productData });

    const result = await saveProduct(productData as any);
    expect(result.success, result.error).toBe(true);
    expect(prisma.masterProduct.create).toHaveBeenCalled();
  });

  it('INTEGRACION 6: saveProduct falla con datos inválidos', async () => {
    const { saveProduct } = await import('@/app/actions/productos');
    const result = await saveProduct({ name: '' } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('INTEGRACION 7: toggleProductStatus cambia el estado de visibilidad', async () => {
    const { toggleProductStatus } = await import('@/app/actions/productos');
    (prisma.masterProduct.findUnique as any).mockResolvedValue({ id: 'p1', factoryId: 'u1' });
    (prisma.masterProduct.update as any).mockResolvedValue({ id: 'p1', isActive: false });

    const result = await toggleProductStatus('p1', false);
    expect(result.success).toBe(true);
    expect(prisma.masterProduct.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { isActive: false }
    }));
  });

  it('INTEGRACION 8: getWholesaleCatalogForRetailer valida rol del usuario', async () => {
    const { getWholesaleCatalogForRetailer } = await import('@/lib/dal/catalog');
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'u1', role: 'ADMIN' }); // No es MINORISTA

    await expect(getWholesaleCatalogForRetailer('u1')).rejects.toThrow(/Minorista/);
  });

  it('INTEGRACION 9: getWholesaleCatalogForRetailer aplica reglas de geocodificación', async () => {
    const { getWholesaleCatalogForRetailer } = await import('@/lib/dal/catalog');
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'u1', role: 'MINORISTA', city: 'C1', provinceId: 'prov-1' });
    (prisma.offer.findMany as any).mockResolvedValue([{
      id: 'i1', 
      stockQty: 10, 
      wholesalePrice: 50,
      reachType: 'PROVINCE',
      reachProvinceId: 'prov-1',
      wholesaler: { id: 'w1', storeName: 'Wholesaler 1', city: 'C1', role: 'MAYORISTA', targetRoles: [], offersDelivery: true, deliveryCost: 0, reputationScore: 100, metadata: {} }, 
      product: { id: 'p1', name: 'Product 1', brand: 'Brand 1', suggestedRetailPrice: 100, category: { name: 'Cat' } }, 
      targetProvinces: [], targetCities: []
    }]);

    const result = await getWholesaleCatalogForRetailer('u1') as any;
    expect(result.data).toHaveLength(1);
  });

  it('INTEGRACION 10: getSupplierCatalogForWholesaler devuelve productos de fábrica', async () => {
    const { getSupplierCatalogForWholesaler } = await import('@/lib/dal/catalog');
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'w1', role: 'MAYORISTA' });
    (prisma.masterProduct.findMany as any).mockResolvedValue([{ id: 'p1', name: 'Factory P' }]);
    (prisma.inventory.findMany as any).mockResolvedValue([]);

    const result = await getSupplierCatalogForWholesaler('w1');
    expect(result.factoryProducts).toBeDefined();
    expect(prisma.masterProduct.findMany).toHaveBeenCalled();
  });

  it('INTEGRACION 11: getFactoryPriceAudit calcula score de cumplimiento', async () => {
    const { getFactoryPriceAudit } = await import('@/lib/dal/catalog');
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'f1', role: 'FABRICA' });
    (prisma.masterProduct.findMany as any).mockResolvedValue([{
      id: 'p1', suggestedRetailPrice: 100, inventory: [{ wholesalePrice: 100, wholesaler: { storeName: 'W1' } }],
      category: { name: 'C1' }
    }]);

    const result = await getFactoryPriceAudit('f1');
    expect(result.complianceScore).toBe(100);
  });

  it('INTEGRACION 12: getAdminDashboardData agrega métricas globales', async () => {
    const { getAdminDashboardData } = await import('@/lib/dal/catalog');
    (prisma.order.aggregate as any).mockResolvedValue({ _sum: { totalAmount: 1000 }, _count: { id: 5 } });
    (prisma.userProfile.count as any).mockResolvedValue(100);
    (prisma.order.findMany as any).mockResolvedValue([]);
    (prisma.userProfile.findMany as any).mockResolvedValue([]);
    (prisma.systemConfig.findMany as any).mockResolvedValue([]);
    (prisma.orderItem.groupBy as any).mockResolvedValue([]);
    (prisma.order.groupBy as any).mockResolvedValue([]);
    (prisma.userProfile.groupBy as any).mockResolvedValue([]);
    (prisma.dispute.findMany as any).mockResolvedValue([]);
    (prisma.wallet.findMany as any).mockResolvedValue([]);

    const result = await getAdminDashboardData();
    expect(result.totalUsers).toBe(100);
    expect(result.historicalGMV).toBe(1000);
  });

  it('INTEGRACION 13: getWholesaleDashboardData recupera órdenes y métricas del mayorista', async () => {
    const { getWholesaleDashboardData } = await import('@/lib/dal/catalog');
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'w1', role: 'MAYORISTA', reputationScore: 100 });
    (prisma.order.findMany as any).mockResolvedValue([]);
    (prisma.order.count as any).mockResolvedValue(0);
    (prisma.order.aggregate as any).mockResolvedValue({ _sum: { totalAmount: 0 } });
    (prisma.inventory.findMany as any).mockResolvedValue([]);
    (prisma.order.groupBy as any).mockResolvedValue([]);
    (prisma.wallet.findUnique as any).mockResolvedValue({ balanceArg: 0 });

    const result = await getWholesaleDashboardData('w1');
    expect(result.profile.reputationScore).toBe(100);
  });

  it('INTEGRACION 14: getActiveFlashDeals filtra por fecha activa', async () => {
    const { getActiveFlashDeals } = await import('@/lib/dal/catalog');
    const now = new Date();
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'u1', role: 'MINORISTA' });
    (prisma.flashDeal.findMany as any).mockResolvedValue([{
      id: 'd1', promoPrice: 100, product: { name: 'P1' }, wholesaler: { id: 'w1' }, 
      targetRoles: [], targetProvinces: [], targetCities: [],
      startsAt: now, expiresAt: new Date(now.getTime() + 86400000)
    }]);

    const result = await getActiveFlashDeals('u1');
    expect(result.data).toBeDefined();
    expect(prisma.flashDeal.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        startsAt: expect.objectContaining({ lte: expect.any(Date) }),
        expiresAt: expect.objectContaining({ gte: expect.any(Date) })
      })
    }));
  });

  it('INTEGRACION 15: getWholesalerInventory devuelve stock correcto', async () => {
    const { getWholesalerInventory } = await import('@/lib/dal/catalog');
    (prisma.inventory.findMany as any).mockResolvedValue([{
      id: 'i1', stockQty: 42, product: { name: 'P1', factoryCostPrice: 10, suggestedRetailPrice: 20, bulkPrice: 15 }
    }]);

    const result = await getWholesalerInventory('w1');
    expect(result.data[0].stockQty).toBe(42);
  });

  it('INTEGRACION 16: searchProducts con término vacío devuelve todos sin filtro de texto', async () => {
    const { searchProducts } = await import('@/lib/dal/catalog');
    (prisma.masterProduct.findMany as any).mockResolvedValue([{ id: 'p1' }]);
    
    await searchProducts('');
    expect(prisma.masterProduct.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.not.objectContaining({ OR: expect.any(Array) })
    }));
  });
});

