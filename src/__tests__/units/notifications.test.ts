// src/__tests__/units/notifications.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createNotification, notifyNewOrder, notifyLowStock, notifyLowCredits } from '@/lib/notification-generator';
import { prisma } from '@/lib/dal/catalog';
import { sendPushNotification } from '@/lib/push-notifications';

// Mock de prisma
vi.mock('@/lib/dal/catalog', () => {
  const mockPrisma = {
    notification: {
      create: vi.fn(),
    },
  };
  return { prisma: mockPrisma };
});

// Mock de push-notifications
vi.mock('@/lib/push-notifications', () => {
  return {
    sendPushNotification: vi.fn(() => Promise.resolve({ success: true, simulated: true })),
  };
});

describe('Notification Generator Logic Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('TEST 1: createNotification guarda en Prisma y dispara push notification', async () => {
    (prisma.notification.create as any).mockResolvedValue({ id: 1, title: 'Test Title' });

    const result = await createNotification(
      'user-123',
      'SYSTEM' as any,
      'Test Title',
      'Test message content',
      { actionUrl: '/some/url', priority: 'MEDIUM', icon: 'Bell' }
    );

    expect(result.success).toBe(true);
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-123',
          type: 'SYSTEM',
          title: 'Test Title',
          message: 'Test message content',
          actionUrl: '/some/url',
          priority: 'MEDIUM',
          icon: 'Bell',
        })
      })
    );
    expect(sendPushNotification).toHaveBeenCalledWith('user-123', 'Test Title', 'Test message content', expect.any(Object));
  });

  it('TEST 2: notifyNewOrder crea notificación de orden recibida para mayorista', async () => {
    (prisma.notification.create as any).mockResolvedValue({ id: 2 });

    const result = await notifyNewOrder('order-456', 'wholesaler-789', 'Almacén Pepe', 12500);

    expect(result.success).toBe(true);
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'wholesaler-789',
          type: 'ORDER_CREATED',
          icon: 'ShoppingBag',
          priority: 'HIGH',
        })
      })
    );
  });

  it('TEST 3: notifyLowStock crea notificación de stock bajo', async () => {
    (prisma.notification.create as any).mockResolvedValue({ id: 3 });

    const result = await notifyLowStock('wholesaler-789', 'Coca Cola 1.5L', 3);

    expect(result.success).toBe(true);
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'wholesaler-789',
          type: 'stock_bajo',
          icon: 'AlertTriangle',
          priority: 'MEDIUM',
        })
      })
    );
  });

  it('TEST 4: notifyLowCredits crea alerta de saldo bajo de créditos', async () => {
    (prisma.notification.create as any).mockResolvedValue({ id: 4 });

    const result = await notifyLowCredits('wholesaler-789', 5);

    expect(result.success).toBe(true);
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'wholesaler-789',
          type: 'creditos_bajos',
          icon: 'CreditCard',
          priority: 'HIGH',
        })
      })
    );
  });
});

