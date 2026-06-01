import { describe, it, expect, vi, beforeEach } from 'vitest';
import { prisma } from '@/lib/dal/catalog';

// Mock dependencies
vi.mock('@prisma/client', () => ({
  PrismaClient: class {
    constructor() {
      return {
        wallet: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
        walletMovement: { findMany: vi.fn(), count: vi.fn(), create: vi.fn(), aggregate: vi.fn() },
        order: { findUnique: vi.fn(), update: vi.fn() },
        notification: { create: vi.fn() },
        $transaction: vi.fn((cb) => cb(prisma)),
        $use: vi.fn()
      };
    }
  },
}));

vi.mock('next-auth', () => ({
  getServerSession: vi.fn()
}));

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn()
}));

describe('Integration Block: Payments & Wallet', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('PAY 1: processOrderPayment incrementa saldo del wallet del mayorista', async () => {
    const { processOrderPayment } = await import('@/app/actions/wallet');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'w1', role: 'MAYORISTA' } });
    (prisma.order.findUnique as any).mockResolvedValue({ id: 'o1', totalAmount: 1000, platformCpaFee: 100, wholesalerId: 'w1', isPaid: false, paymentMethod: 'EFECTIVO' });
    (prisma.wallet.findUnique as any).mockResolvedValue({ id: 'wallet1', balanceArg: 500 });
    
    const result = await processOrderPayment('o1');
    expect(result.success, result.error).toBe(true);
    expect(prisma.wallet.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { balanceArg: 400 }
    }));
  });

  it('PAY 2: processOrderPayment falla si la orden ya esta pagada', async () => {
    const { processOrderPayment } = await import('@/app/actions/wallet');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'w1', role: 'MAYORISTA' } });
    (prisma.order.findUnique as any).mockResolvedValue({ id: 'o1', isPaid: true, wholesalerId: 'w1' });

    const result = await processOrderPayment('o1');
    expect(result.success).toBe(false);
    expect(result.error).toContain('pagada');
  });

  it('PAY 3: requestWithdrawal no permite monto mayor al saldo', async () => {
    const { requestWithdrawal } = await import('@/app/actions/wallet');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'w1', role: 'MAYORISTA' } });
    (prisma.wallet.findUnique as any).mockResolvedValue({ id: 'wallet1', balanceArg: 100 });

    const result = await requestWithdrawal(500);
    expect(result.success).toBe(false);
    expect(result.error).toContain('insuficiente');
  });

  it('PAY 4: createTopup suma saldo correctamente', async () => {
    const { createTopup } = await import('@/app/actions/wallet');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'w1', role: 'ADMIN' } });
    (prisma.wallet.findUnique as any).mockResolvedValue({ id: 'wallet1', balanceArg: 100 });

    const result = await createTopup(200, 'Test topup');
    expect(result.success, result.error).toBe(true);
    expect(prisma.wallet.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { balanceArg: 300 }
    }));
  });

  it('PAY 5: getWalletBalance devuelve numero positivo', async () => {
    const { getWalletBalance } = await import('@/app/actions/wallet');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'w1', role: 'MAYORISTA' } });
    (prisma.wallet.findUnique as any).mockResolvedValue({ id: 'wallet1', balanceArg: 1234 });

    const result = await getWalletBalance();
    expect(result.success).toBe(true);
    expect(result.balance).toBe(1234);
  });

  it('PAY 6: getWalletMovements recupera lista de transacciones', async () => {
    const { getWalletMovements } = await import('@/app/actions/wallet');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'w1', role: 'MAYORISTA' } });
    (prisma.wallet.findUnique as any).mockResolvedValue({ id: 'wallet1' });
    (prisma.walletMovement.findMany as any).mockResolvedValue([{ id: 'm1', amount: 100 }]);
    (prisma.walletMovement.count as any).mockResolvedValue(1);

    const result = await getWalletMovements();
    expect(result.success).toBe(true);
    expect(result.movements).toHaveLength(1);
  });

  it('PAY 7: getWalletStats devuelve acumulados mensuales', async () => {
    const { getWalletStats } = await import('@/app/actions/wallet');
    const { getServerSession } = await import('next-auth');
    (getServerSession as any).mockResolvedValue({ user: { id: 'w1', role: 'MAYORISTA' } });
    (prisma.wallet.findUnique as any).mockResolvedValue({ id: 'wallet1', balanceArg: 1000 });
    (prisma.walletMovement.findMany as any).mockResolvedValue([
      { type: 'TOPUP', amount: 500 },
      { type: 'WITHDRAWAL', amount: 100 }
    ]);

    const result = await getWalletStats();
    expect(result.balance).toBe(1000);
    expect(result.monthlyTopups).toBe(500);
    expect(result.monthlyWithdrawals).toBe(100);
  });
});

