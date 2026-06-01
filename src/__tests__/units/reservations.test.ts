// src/__tests__/units/reservations.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { confirmReservationAction } from '@/app/actions/reservations/confirm';
import { rejectReservationAction } from '@/app/actions/reservations/reject';
import { prisma } from '@/lib/dal/catalog';

// Mock de auth-helpers
vi.mock('@/lib/auth-helpers', () => {
  return {
    requireRole: vi.fn(() => Promise.resolve({
      user: { id: 'wholesaler-123', role: 'MAYORISTA', storeName: 'Distribuidora Norte' }
    }))
  };
});

// Mock de prisma
vi.mock('@/lib/dal/catalog', () => {
  const mockPrisma = {
    order: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    offer: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn((callback) => callback(mockPrisma)),
  };
  return { prisma: mockPrisma };
});

// Mock de notification-generator
vi.mock('@/lib/notification-generator', () => {
  return {
    notifyOrderConfirmed: vi.fn(() => Promise.resolve({ success: true })),
    notifyOrderCancelled: vi.fn(() => Promise.resolve({ success: true })),
  };
});

describe('Reservations Actions Logic Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('TEST 1: confirmReservationAction confirma una reserva pendiente exitosamente', async () => {
    // Mock de buscar orden pendiente
    (prisma.order.findUnique as any).mockResolvedValue({
      id: 'order-111',
      wholesalerId: 'wholesaler-123',
      retailerId: 'retailer-999',
      status: 'pending_mayorista',
    });

    // Mock de actualizar orden
    (prisma.order.update as any).mockResolvedValue({
      id: 'order-111',
      status: 'confirmed',
    });

    const result = await confirmReservationAction('order-111');

    expect(result.success).toBe(true);
    expect(result.order?.status).toBe('confirmed');
    expect(prisma.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order-111' },
        data: expect.objectContaining({ status: 'confirmed' }),
      })
    );
  });

  it('TEST 2: confirmReservationAction falla si el usuario no tiene permisos', async () => {
    (prisma.order.findUnique as any).mockResolvedValue({
      id: 'order-222',
      wholesalerId: 'other-wholesaler', // Otro mayorista
      retailerId: 'retailer-999',
      status: 'pending_mayorista',
    });

    const result = await confirmReservationAction('order-222');

    expect(result.success).toBe(false);
    expect(result.error).toContain('No tenés permisos');
  });

  it('TEST 3: rejectReservationAction requiere obligatoriamente un motivo de rechazo', async () => {
    const result = await rejectReservationAction('order-333', '');
    expect(result.success).toBe(false);
    expect(result.error).toContain('motivo de rechazo es obligatorio');
  });

  it('TEST 4: rejectReservationAction rechaza orden y devuelve stock a la oferta', async () => {
    // Mock de orden a rechazar
    (prisma.order.findUnique as any).mockResolvedValue({
      id: 'order-333',
      wholesalerId: 'wholesaler-123',
      retailerId: 'retailer-999',
      status: 'pending_mayorista',
      offerId: 'offer-555',
      items: [{ quantity: 10 }],
    });

    // Mock de oferta existente
    (prisma.offer.findUnique as any).mockResolvedValue({
      id: 'offer-555',
      stockQty: 50,
    });

    // Mock de actualizar orden a rechazado
    (prisma.order.update as any).mockResolvedValue({
      id: 'order-333',
      status: 'rejected',
    });

    const result = await rejectReservationAction('order-333', 'Sin stock del producto');

    expect(result.success).toBe(true);
    expect(prisma.offer.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'offer-555' },
        data: { stockQty: { increment: 10 } }
      })
    );
    expect(prisma.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order-333' },
        data: expect.objectContaining({ status: 'rejected' }),
      })
    );
  });
});

