// src/__tests__/units/credits.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getBalance, hasCredits, grantCredits, consumeCredits } from '@/lib/credits';
import { prisma } from '@/lib/dal/catalog';

// Mock catalog module to mock the prisma instance
vi.mock('@/lib/dal/catalog', () => {
  const mockPrisma = {
    creditTransaction: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
    },
    creditRule: {
      findUnique: vi.fn(),
    },
    userProfile: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    notification: {
      create: vi.fn(),
    },
    offerQueue: {
      create: vi.fn(),
    },
    $transaction: vi.fn((callback) => callback(mockPrisma)),
  };
  return { prisma: mockPrisma };
});

describe('Credits Logic Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('TEST 1: getBalance returns 0 if no transactions exist', async () => {
    (prisma.creditTransaction.findFirst as any).mockResolvedValue(null);
    const balance = await getBalance('user-1');
    expect(balance).toBe(0);
  });

  it('TEST 2: getBalance returns correct balance from last transaction', async () => {
    (prisma.creditTransaction.findFirst as any).mockResolvedValue({ balanceAfter: 150 });
    const balance = await getBalance('user-1');
    expect(balance).toBe(150);
  });

  it('TEST 3: hasCredits returns true if balance is sufficient', async () => {
    (prisma.creditTransaction.findFirst as any).mockResolvedValue({ balanceAfter: 15 });
    const has = await hasCredits('user-1', 10);
    expect(has).toBe(true);
  });

  it('TEST 4: hasCredits returns false if balance is insufficient', async () => {
    (prisma.creditTransaction.findFirst as any).mockResolvedValue({ balanceAfter: 5 });
    const has = await hasCredits('user-1', 10);
    expect(has).toBe(false);
  });

  it('TEST 5: grantCredits increments balance and creates transaction', async () => {
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'user-1' });
    (prisma.creditTransaction.findFirst as any).mockResolvedValue({ balanceAfter: 100 });
    (prisma.creditTransaction.create as any).mockResolvedValue({ id: 'tx-1' });

    const result = await grantCredits('user-1', 50, 'welcome_bonus', 'Welcome bonus credits');
    
    expect(result.success).toBe(true);
    expect(result.newBalance).toBe(150);
    expect(prisma.creditTransaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-1',
          amount: 50,
          balanceAfter: 150,
          type: 'welcome_bonus',
        })
      })
    );
  });

  it('TEST 6: consumeCredits successfully consumes credits', async () => {
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'user-1', role: 'MAYORISTA' });
    (prisma.creditRule.findUnique as any).mockResolvedValue({ id: 1, action: 'whatsapp_appearance', costCredits: 3, description: 'WA', active: true });
    (prisma.creditTransaction.findMany as any).mockResolvedValue([]); // No consumptions today
    (prisma.creditTransaction.findFirst as any).mockResolvedValue({ balanceAfter: 10 });
    (prisma.creditTransaction.create as any).mockResolvedValue({ id: 'tx-2' });

    const result = await consumeCredits('user-1', 'whatsapp_appearance');

    expect(result.success).toBe(true);
    expect(result.newBalance).toBe(7);
    expect(result.queued).toBe(false);
  });

  it('TEST 7: consumeCredits queues transaction if daily cap (50 credits) is exceeded', async () => {
    (prisma.userProfile.findUnique as any).mockResolvedValue({ id: 'user-1', role: 'MAYORISTA' });
    (prisma.creditRule.findUnique as any).mockResolvedValue({ id: 1, action: 'whatsapp_appearance', costCredits: 3, description: 'WA', active: true });
    
    // Simular que el usuario ya gastó 49 créditos hoy
    (prisma.creditTransaction.findMany as any).mockResolvedValue([
      { amount: -40 },
      { amount: -9 }
    ]);
    (prisma.creditTransaction.findFirst as any).mockResolvedValue({ balanceAfter: 100 });
    (prisma.offerQueue.create as any).mockResolvedValue({ id: 1 });

    const result = await consumeCredits('user-1', 'whatsapp_appearance', { offerId: 'offer-1' });

    expect(result.success).toBe(true);
    expect(result.queued).toBe(true);
    expect(prisma.offerQueue.create).toHaveBeenCalled();
  });
});

