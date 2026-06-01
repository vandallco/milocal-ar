import { describe, it, expect, vi, beforeEach } from 'vitest';
import { submitOrder } from '@/app/actions/checkout';
import { updateWholesaleOrderStatus } from '@/app/actions/orders';
import { getClientes } from '@/app/actions/clientes';
import { prisma } from '@/lib/dal/catalog';
import { createTopup, requestWithdrawal } from '@/app/actions/wallet';
import { validateCoupon } from '@/app/actions/coupons';
import { updateUserProfile } from '@/app/actions/profile';
import { processVerification, setGlobalConfig } from '@/app/actions/admin-action';
import { getServerSession } from 'next-auth';
import { checkProvinceActive } from '@/lib/guards/province-guard';

// Mocks Globales
const mockPrisma = vi.hoisted(() => ({
  receivable: { findUnique: vi.fn(), update: vi.fn(), findMany: vi.fn() },
  creditAccount: { update: vi.fn(), findUnique: vi.fn(), upsert: vi.fn(), findMany: vi.fn() },
  creditScoreHistory: { create: vi.fn() },
  order: { create: vi.fn(), findUnique: vi.fn(), count: vi.fn(), update: vi.fn(), findMany: vi.fn(), aggregate: vi.fn(), groupBy: vi.fn() },
  orderChat: { create: vi.fn() },
  inventory: { findMany: vi.fn(), update: vi.fn(), upsert: vi.fn(), updateMany: vi.fn().mockResolvedValue({ count: 1 }), findFirst: vi.fn(), delete: vi.fn() },
  systemConfig: { findUnique: vi.fn(), findMany: vi.fn(), upsert: vi.fn() },
  userProfile: { findUnique: vi.fn(), update: vi.fn(), findMany: vi.fn(), groupBy: vi.fn(), count: vi.fn() },
  province: { findMany: vi.fn() },
  customer: { findMany: vi.fn(), create: vi.fn(), update: vi.fn(), findFirst: vi.fn() },
  flashDeal: { findMany: vi.fn() },
  masterProduct: { findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(), count: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn() },
  orderItem: { findMany: vi.fn(), groupBy: vi.fn() },
  dispute: { findMany: vi.fn() },
  wallet: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  walletMovement: { findMany: vi.fn(), aggregate: vi.fn(), create: vi.fn() },
  activityLog: { findMany: vi.fn(), create: vi.fn() },
  notification: { create: vi.fn() },
  category: { findMany: vi.fn() },
  coupon: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  couponUsage: { count: vi.fn() },
  $transaction: vi.fn((cb) => cb(mockPrisma)),
  $use: vi.fn(),
  $queryRaw: vi.fn(),
  $executeRaw: vi.fn(),
}));

vi.mock('@prisma/client', () => ({
  PrismaClient: class {
    constructor() {
      return mockPrisma;
    }
  },
  Role: { MINORISTA: 'MINORISTA', MAYORISTA: 'MAYORISTA', ADMIN: 'ADMIN', FABRICA: 'FABRICA' },
  OrderStatus: { PENDING: 'PENDING', ACCEPTED: 'ACCEPTED', COMPLETADO: 'COMPLETADO', CANCELLED: 'CANCELLED' }
}));

// Mocks de Next y otros
vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    storage: { from: vi.fn(() => ({ upload: vi.fn(), getPublicUrl: vi.fn() })) }
  }))
}));

vi.mock('@/lib/redis', () => ({
  redis: null,
  getCache: vi.fn(),
  setCache: vi.fn(),
  invalidateCache: vi.fn(),
}));


vi.mock('@/lib/prisma', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/prisma')>();
  const catalog = await import('@/lib/dal/catalog');
  return { ...mod, prisma: catalog.prisma };
});

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/app/actions/notifications', () => ({ createNotification: vi.fn() }));
vi.mock('@/lib/notification-engine', () => ({ notifyNewOrder: vi.fn(), notifyOrderStatusChange: vi.fn() }));
vi.mock('@/lib/activity-logger', () => ({ logFromSession: vi.fn() }));
vi.mock('@/lib/guards/province-guard', () => ({ checkProvinceActive: vi.fn() }));
vi.mock('@/app/actions/growth', () => ({ awardMilestonePoints: vi.fn() }));
vi.mock('@/lib/serialize', () => ({ serialize: (x: any) => x }));

const MOCK_RETAILER_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d47a';
const MOCK_WHOLESALER_ID = '3e25304b-3720-432d-94a9-d3bd82c8969f';
const MOCK_PRODUCT_ID = '550e8400-e29b-41d4-a716-446655440000';
const MOCK_ORDER_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

describe('Bloque 1: Checkout & Stock', () => {
  beforeEach(() => { 
    vi.clearAllMocks(); 
    (prisma.systemConfig.findUnique as any).mockResolvedValue({ value: 'false' });
    (checkProvinceActive as any).mockResolvedValue({ active: true });
    
    (prisma.userProfile.findUnique as any).mockImplementation(({ where }: any) => {
      if (where.id === MOCK_WHOLESALER_ID) {
        return Promise.resolve({ id: MOCK_WHOLESALER_ID, storeName: 'Wholesaler 1', offersDelivery: true, role: 'MAYORISTA' });
      }
      if (where.id === MOCK_RETAILER_ID) {
        return Promise.resolve({ id: MOCK_RETAILER_ID, provinceId: 'prov-1', role: 'MINORISTA' });
      }
      return Promise.resolve(null);
    });
  });

  it('TEST 5: submitOrder falla si no hay stock suficiente', async () => {
    (getServerSession as any).mockResolvedValue({ user: { id: MOCK_RETAILER_ID, role: 'MINORISTA' } });
    (prisma.inventory.findFirst as any).mockResolvedValue({ id: 'i1', productId: MOCK_PRODUCT_ID, stockQty: 2, wholesalePrice: 100, product: { name: 'P1' } });
    (prisma.inventory.updateMany as any).mockResolvedValue({ count: 0 });
    await expect(submitOrder([{ id: MOCK_PRODUCT_ID, quantity: 5, wholesalerId: MOCK_WHOLESALER_ID }])).rejects.toThrow(/stock suficiente/);
  });

  it('TEST 6: submitOrder reduce stock con éxito', async () => {
    (getServerSession as any).mockResolvedValue({ user: { id: MOCK_RETAILER_ID, role: 'MINORISTA' } });
    (prisma.inventory.findFirst as any).mockResolvedValue({ id: 'i1', productId: MOCK_PRODUCT_ID, stockQty: 10, wholesalerId: MOCK_WHOLESALER_ID, wholesalePrice: 100, product: { name: 'P1' } });
    (prisma.inventory.updateMany as any).mockResolvedValue({ count: 1 });
    (prisma.order.create as any).mockResolvedValue({ id: MOCK_ORDER_ID });
    (prisma.order.findUnique as any).mockResolvedValue({ id: MOCK_ORDER_ID, wholesalerId: MOCK_WHOLESALER_ID, retailerId: MOCK_RETAILER_ID, items: [], totalAmount: 100, retailer: {}, wholesaler: {} });
    (prisma.order.count as any).mockResolvedValue(0);

    const res = await submitOrder([{ id: MOCK_PRODUCT_ID, quantity: 1, wholesalerId: MOCK_WHOLESALER_ID }]);
    expect(res.success).toBe(true);
    expect(prisma.inventory.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { stockQty: { decrement: 1 } } }));
  });

  it('TEST 8: Bloquear pedido si provincia está inactiva', async () => {
    (checkProvinceActive as any).mockResolvedValue({ active: false, provinceName: 'Chaco' });
    (getServerSession as any).mockResolvedValue({ user: { id: MOCK_RETAILER_ID, role: 'MINORISTA' } });
    await expect(submitOrder([{ id: MOCK_PRODUCT_ID, quantity: 1, wholesalerId: MOCK_WHOLESALER_ID }])).rejects.toThrow(/desactivada/);
  });
});

describe('Bloque 1: Orders & Visibility', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('TEST 9: updateWholesaleOrderStatus solo permitido para MAYORISTA', async () => {
    (getServerSession as any).mockResolvedValue({ user: { id: MOCK_RETAILER_ID, role: 'MINORISTA' } });
    await expect(updateWholesaleOrderStatus(MOCK_ORDER_ID, 'ACCEPTED')).rejects.toThrow(/redirected/);
  });

  it('TEST 10: getClientes filtra por el retailer actual', async () => {
     (getServerSession as any).mockResolvedValue({ user: { id: MOCK_RETAILER_ID, role: 'MINORISTA' } });
     await getClientes();
     expect(prisma.customer.findMany).toHaveBeenCalledWith(expect.objectContaining({
       where: { retailerId: MOCK_RETAILER_ID }
     }));
  });
});


describe('Bloque 5: Catalog, Cache & Validations', () => {
  it('TEST 12: getProductsByCategory utiliza caché de Redis', async () => {
    const { getProductsByCategory } = await import('@/lib/dal/catalog');
    const { getCache } = await import('@/lib/redis');
    
    (getCache as any).mockResolvedValue([{ id: 'p1', name: 'Product 1' }]);
    
    const res = await getProductsByCategory('cat-123');
    expect(res).toHaveLength(1);
    expect(getCache).toHaveBeenCalledWith('products_cat:cat-123:c:none:t:20');
  });

  it('TEST 13: getActiveFlashDeals persiste en caché', async () => {
    const { getActiveFlashDeals } = await import('@/lib/dal/catalog');
    const { setCache, getCache } = await import('@/lib/redis');
    
    (getCache as any).mockResolvedValue(null);
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'u1', role: 'MINORISTA' });
    (prisma.flashDeal.findMany as any).mockResolvedValue([]);
    
    await getActiveFlashDeals('u1');
    expect(setCache).toHaveBeenCalled();
  });

  it('TEST 14: ProductSchema valida correctamente un producto válido', async () => {
    const { ProductSchema } = await import('@/lib/validations/product.schema');
    const validProduct = {
      name: "Gaseosa Cola 2L",
      brand: "MarcaX",
      description: "Gaseosa refrescante de 2 litros",
      categoryId: "550e8400-e29b-41d4-a716-446655440000",
      stockQty: 100,
      minOrderQty: 1,
      deliveryDays: 3,
      isActive: true
    };
    
    const result = ProductSchema.safeParse(validProduct);
    expect(result.success).toBe(true);
  });
});

describe('Bloque 5: Wallet & Finance', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('TEST 16: createTopup suma saldo correctamente', async () => {
    (getServerSession as any).mockResolvedValue({ user: { id: 'w1', role: 'ADMIN' } });
    (mockPrisma.wallet.findUnique as any).mockResolvedValue({ id: 'wallet1', balanceArg: 100 });
    (mockPrisma.wallet.update as any).mockResolvedValue({});
    
    const res = await createTopup(150, 'Recarga test');
    expect(res.success).toBe(true);
    expect(mockPrisma.wallet.update).toHaveBeenCalledWith(expect.objectContaining({
       data: { balanceArg: 250 }
    }));
  });

  it('TEST 17: requestWithdrawal falla si no hay saldo suficiente', async () => {
    (getServerSession as any).mockResolvedValue({ user: { id: 'w1', role: 'MAYORISTA' } });
    (mockPrisma.wallet.findUnique as any).mockResolvedValue({ id: 'wallet1', balanceArg: 10 });
    
    const res = await requestWithdrawal(50);
    expect(res.success).toBe(false);
    expect(res.error).toMatch(/Saldo insuficiente/);
  });
});

describe('Bloque 5: Coupons & Business Rules', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('TEST 18: validateCoupon falla si el cupón está expirado', async () => {
    (getServerSession as any).mockResolvedValue({ user: { id: 'u1', role: 'MINORISTA' } });
    const expiredCoupon = {
       id: 'c1', code: 'OLD', isActive: true, 
       startsAt: new Date(Date.now() - 200000), 
       expiresAt: new Date(Date.now() - 100000), 
       targetRoles: [] 
    };
    (mockPrisma.coupon.findUnique as any).mockResolvedValue(expiredCoupon);
    
    const res = await validateCoupon('OLD');
    expect(res.valid).toBe(false);
    expect(res.error).toContain('expiró');
  });

  it('TEST 19: validateCoupon valida minOrderAmount', async () => {
    (getServerSession as any).mockResolvedValue({ user: { id: 'u1', role: 'MINORISTA' } });
    const coupon = {
       id: 'c1', code: 'MIN', isActive: true, 
       startsAt: new Date(Date.now() - 100000), 
       expiresAt: new Date(Date.now() + 100000), 
       targetRoles: [],
       minOrderAmount: 1000
     };
    (mockPrisma.coupon.findUnique as any).mockResolvedValue(coupon);
    
    const res = await validateCoupon('MIN');
    expect(res.valid).toBe(true);
    expect(res.coupon?.minOrderAmount).toBe(1000);
  });
});

describe('Bloque 5: Profile & Security', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('TEST 20: updateUserProfile valida CUIT formato incorrecto', async () => {
    (getServerSession as any).mockResolvedValue({ user: { id: 'u1', role: 'MINORISTA' } });
    const formData = new FormData();
    formData.append('cuit', '12345');
    
    const res = await updateUserProfile(formData);
    expect(res.success).toBe(false);
    expect(res.error).toContain('CUIT');
  });

  it('TEST 21: updateUserProfile permite actualizar storeName válido', async () => {
    (getServerSession as any).mockResolvedValue({ user: { id: 'u1', role: 'MINORISTA' } });
    (mockPrisma.userProfile.update as any).mockResolvedValue({});
    const formData = new FormData();
    formData.append('storeName', 'Mi Nuevo Kiosco');
    
    const res = await updateUserProfile(formData);
    expect(res.success).toBe(true);
  });
});

describe('Bloque 5: Admin & System Config', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('TEST 22: processVerification requiere rol ADMIN', async () => {
    (getServerSession as any).mockResolvedValue({ user: { id: '550e8400-e29b-41d4-a716-446655440000', role: 'MINORISTA' } });
    await expect(processVerification('550e8400-e29b-41d4-a716-446655440001', 'APPROVED')).rejects.toThrow(/redirected/);
  });

  it('TEST 23: setGlobalConfig requiere rol ADMIN', async () => {
    (getServerSession as any).mockResolvedValue({ user: { id: '550e8400-e29b-41d4-a716-446655440000', role: 'MINORISTA' } });
    await expect(setGlobalConfig('KEY', 'VALUE')).rejects.toThrow(/redirected/);
  });

  it('TEST 24: setGlobalConfig guarda correctamente si es ADMIN', async () => {
    (getServerSession as any).mockResolvedValue({ user: { id: 'admin', role: 'ADMIN' } });
    (mockPrisma.systemConfig.upsert as any).mockResolvedValue({ id: 'sys1' });
    
    const res = await setGlobalConfig('MAINTENANCE', 'true');
    expect(res.success).toBe(true);
  });
});

describe('Bloque Remediacin: Soft Delete, Events & Architecture', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('TEST 26: softDeleteMiddleware intercepta delete ? convierte a update', async () => {
    const { softDeleteMiddleware } = await import('@/lib/dal/prisma-middleware');
    const next = vi.fn().mockResolvedValue({ id: '1' });
    const params: any = { model: 'MasterProduct', action: 'delete', args: { where: { id: '1' } } };
    await softDeleteMiddleware(params, next);
    expect(params.action).toBe('update');
    expect(params.args.data).toHaveProperty('deletedAt');
  });

  it('TEST 27: paginate utility retorna nextCursor correctamente', async () => {
    const { paginate } = await import('@/lib/dal/pagination');
    const mockModel = {
      findMany: vi.fn().mockResolvedValue([{ id: '1' }, { id: '2' }])
    };
    const res = await paginate(mockModel, { take: 1 });
    expect(res.hasMore).toBe(true);
    expect(res.nextCursor).toBe('1');
  });

  it('TEST 28: EventBus emite y recibe eventos correctamente', async () => {
    const { eventBus, AppEvents } = await import('@/lib/events/event-bus');
    const spy = vi.fn();
    eventBus.on(AppEvents.ORDER_CREATED, spy);
    eventBus.emit(AppEvents.ORDER_CREATED, { orderId: 'ord1' });
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ orderId: 'ord1' }));
  });

  it('TEST 30: health-check structure incluye uptime y checks', async () => {
    const { GET } = await import('@/app/api/health/route');
    (mockPrisma.$queryRaw as any).mockResolvedValue([{ 1: 1 }]);
    const { getCache } = await import('@/lib/redis');
    (getCache as any).mockResolvedValue('pong');
    const res = await GET();
    const data = await res.json();
    expect(data).toHaveProperty('uptime');
    expect(data).toHaveProperty('checks');
    expect(data).toHaveProperty('timestamp');
  });

  it('TEST 31: paginate filtra correctamente con take extra para hasMore', async () => {
    const { paginate } = await import('@/lib/dal/pagination');
    const mockModel = { findMany: vi.fn().mockResolvedValue([{ id: 'a' }, { id: 'b' }, { id: 'c' }]) };
    const result = await paginate(mockModel, { take: 2 });
    expect(result.hasMore).toBe(true);
    expect(result.data).toHaveLength(2);
    expect(result.nextCursor).toBe('b');
  });

  it('TEST 33: initEventBus es idempotente (no registra handlers duplicados)', async () => {
    const { initEventBus } = await import('@/lib/events/init');
    const { eventBus } = await import('@/lib/events/event-bus');
    const listenersBefore = eventBus.listenerCount('order.created');
    initEventBus(); 
    initEventBus(); 
    const listenersAfter = eventBus.listenerCount('order.created');
    expect(listenersAfter - listenersBefore).toBeLessThanOrEqual(1);
  });
});

