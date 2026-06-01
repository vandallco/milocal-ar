'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireAuth, requireRole } from '@/lib/auth-helpers';
import { revalidatePath } from "next/cache";
import { WalletTopupSchema, WithdrawalSchema } from "@/lib/validations/wallet.schema";

// Helper de sesión (build-safe)
async function getSession(role: string) {
  return await requireRole([role as any]);
}

/**
 * 1. Obtener balance del wallet del mayorista actual
 */
export async function getWalletBalance() {
  try {
    const session = await getSession('MAYORISTA');
    if (!session) return { success: false, error: 'No autorizado' };

    let wallet = await prisma.wallet.findUnique({
      where: { wholesalerId: session.user.id }
    });

    if (!wallet) {
      wallet = await prisma.wallet.create({
        data: { wholesalerId: session.user.id, balanceArg: 0 }
      });
    }

    return { 
      success: true, 
      balance: Number(wallet.balanceArg), 
      walletId: wallet.id 
    };
  } catch (error: any) { if (error.message === "redirected") throw error;
    return { success: false, error: 'Error al obtener balance' };
  }
}

/**
 * 2. Obtener movimientos del wallet
 */
export async function getWalletMovements(limit = 20, offset = 0) {
  try {
    const session = await getSession('MAYORISTA');
    if (!session) return { success: false, movements: [], total: 0 };

    const wallet = await prisma.wallet.findUnique({
      where: { wholesalerId: session.user.id }
    });

    if (!wallet) return { success: true, movements: [], total: 0 };

    const [movements, total] = await Promise.all([
      prisma.walletMovement.findMany({
        where: { walletId: wallet.id },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset
      }),
      prisma.walletMovement.count({
        where: { walletId: wallet.id }
      })
    ]);

    const serializedMovements = movements.map(m => ({
      ...m,
      amount: Number(m.amount),
      balanceBefore: Number(m.balanceBefore),
      balanceAfter: Number(m.balanceAfter)
    }));

    return { success: true, movements: JSON.parse(JSON.stringify(serializedMovements)), total };
  } catch (error: any) { if (error.message === "redirected") throw error;
    return { success: false, movements: [], total: 0 };
  }
}

/**
 * 3. Recarga de fondos (Topup)
 * M-02: Restringido a ADMIN �?" los fondos de producción deben venir del webhook verificado de MP.
 * TODO: Para el flujo B2B real, el topup se activa desde el webhook de MercadoPago, no desde aquí.
 */
export async function createTopup(amount: number, description: string) {
  const validated = WalletTopupSchema.safeParse({ amount, description });
  if (!validated.success) return { success: false, error: validated.error.issues[0].message };

  try {
    // M-02: Solo ADMIN puede cargar saldo manualmente
    const session = await requireRole(['ADMIN']);
    if (!session) return { success: false, error: 'No autorizado' };

    const result = await prisma.$transaction(async (tx) => {
      let wallet = await tx.wallet.findUnique({
        where: { wholesalerId: session.user.id }
      });

      if (!wallet) {
        wallet = await tx.wallet.create({
          data: { wholesalerId: session.user.id, balanceArg: 0 }
        });
      }

      const balanceBefore = Number(wallet.balanceArg);
      const balanceAfter = balanceBefore + amount;

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balanceArg: balanceAfter }
      });

      await tx.walletMovement.create({
        data: {
          walletId: wallet.id,
          type: 'TOPUP',
          amount,
          description,
          balanceBefore,
          balanceAfter
        }
      });

      return { newBalance: balanceAfter };
    });

    // Notificación (FIX-30: Desactivado hasta que exista modelo Notification)
    /*
    await prisma.notification.create({
      data: {
        userId: session.user.id,
        type: 'PAYMENT_RECEIVED',
        title: 'Recarga Exitosa',
        message: `Se acreditaron $${amount.toLocaleString('es-AR')} en tu billetera.`,
        metadata: { amount }
      }
    });
    */

    revalidatePath("/");
    return { success: true, newBalance: result.newBalance };
  } catch (error: any) { if (error.message === "redirected") throw error;
    return { success: false, error: 'Error al procesar recarga' };
  }
}

/**
 * 4. Procesar pago de una orden
 */
export async function processOrderPayment(orderId: string) {
  try {
    const session = await getSession('MAYORISTA');
    if (!session) return { success: false, error: 'No autorizado' };

    const order = await prisma.order.findUnique({
      where: { id: orderId }
    });

    if (!order) return { success: false, error: 'Orden no encontrada' };
    if (order.wholesalerId !== session.user.id) return { success: false, error: 'No tienes permisos sobre esta orden' };
    if (order.isPaid) return { success: false, error: 'La orden ya está marcada como pagada' };

    const result = await prisma.$transaction(async (tx) => {
      let wallet = await tx.wallet.findUnique({
        where: { wholesalerId: session.user.id }
      });

      if (!wallet) {
        wallet = await tx.wallet.create({
          data: { wholesalerId: session.user.id, balanceArg: 0 }
        });
      }

      const totalAmount = Number(order.totalAmount);
      const commission = Number(order.platformCpaFee);
      // En pagos fuera de plataforma (Efectivo/Transferencia), el vendedor cobra el total
      // Por ende, la plataforma descuenta la comisión de su wallet
      const montoDeducido = commission;
      const balanceBefore = Number(wallet.balanceArg);
      const balanceAfter = balanceBefore - montoDeducido;

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balanceArg: balanceAfter }
      });

      await tx.walletMovement.create({
        data: {
          walletId: wallet.id,
          type: 'FEE', // Usar tipo de comisión en lugar de ORDER_PAYMENT
          amount: -montoDeducido,
          referenceId: orderId,
          description: `Comisión plataforma pedido #${orderId.slice(0, 8)} (${order.paymentMethod})`,
          balanceBefore,
          balanceAfter
        }
      });

      await tx.order.update({
        where: { id: orderId },
        data: { isPaid: true }
      });

      return { newBalance: balanceAfter };
    });

    // Notificación (FIX-30: Desactivado hasta que exista modelo Notification)
    /*
    await prisma.notification.create({
      data: {
        userId: session.user.id,
        type: 'PAYMENT_RECEIVED',
        title: 'Pago Recibido',
        message: `Se acreditaron $${Number(order.totalAmount).toLocaleString('es-AR')} por el pedido #${orderId.slice(0, 8)}.`,
        metadata: { orderId, amount: Number(order.totalAmount) }
      }
    });
    */

    revalidatePath("/");
    return { success: true, newBalance: result.newBalance };
  } catch (error: any) { if (error.message === "redirected") throw error;
    return { success: false, error: 'Error al procesar pago' };
  }
}

/**
 * 5. Solicitar extracción de fondos
 */
export async function requestWithdrawal(amount: number) {
  const validated = WithdrawalSchema.safeParse({ amount });
  if (!validated.success) return { success: false, error: validated.error.issues[0].message };

  try {
    const session = await getSession('MAYORISTA');
    if (!session) return { success: false, error: 'No autorizado' };

    const result = await prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({
        where: { wholesalerId: session.user.id }
      });

      if (!wallet || Number(wallet.balanceArg) < amount) {
        throw new Error('Saldo insuficiente');
      }

      const balanceBefore = Number(wallet.balanceArg);
      const balanceAfter = balanceBefore - amount;

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balanceArg: balanceAfter }
      });

      await tx.walletMovement.create({
        data: {
          walletId: wallet.id,
          type: 'WITHDRAWAL',
          amount: amount,
          description: 'Extracción de fondos',
          balanceBefore,
          balanceAfter
        }
      });

      return { newBalance: balanceAfter };
    });

    revalidatePath("/");
    return { success: true, newBalance: result.newBalance };
  } catch (error: any) { if (error.message === "redirected") throw error;
    return { success: false, error: error.message || 'Error al solicitar extracción' };
  }
}

/**
 * 6. Estadísticas de Wallet
 */
export async function getWalletStats() {
  try {
    const session = await getSession('MAYORISTA');
    if (!session) return { balance: 0, monthlyTopups: 0, monthlyPayments: 0, monthlyWithdrawals: 0 };

    const wallet = await prisma.wallet.findUnique({
      where: { wholesalerId: session.user.id }
    });

    if (!wallet) return { balance: 0, monthlyTopups: 0, monthlyPayments: 0, monthlyWithdrawals: 0 };

    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    const movements = await prisma.walletMovement.findMany({
      take: 25,
      where: {
        walletId: wallet.id,
        createdAt: { gte: startOfMonth }
      }
    });

    const monthlyTopups = movements
      .filter(m => m.type === 'TOPUP')
      .reduce((sum, m) => sum + Number(m.amount), 0);
      
    const monthlyPayments = movements
      .filter(m => m.type === 'ORDER_PAYMENT')
      .reduce((sum, m) => sum + Number(m.amount), 0);

    const monthlyWithdrawals = movements
      .filter(m => m.type === 'WITHDRAWAL')
      .reduce((sum, m) => sum + Number(m.amount), 0);

    return {
      balance: Number(wallet.balanceArg),
      monthlyTopups,
      monthlyPayments,
      monthlyWithdrawals
    };
  } catch (error: any) { if (error.message === "redirected") throw error;
    return { balance: 0, monthlyTopups: 0, monthlyPayments: 0, monthlyWithdrawals: 0 };
  }
}


