// src/app/actions/admin/credits/approve.ts
'use server';

import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import { grantCredits } from '@/lib/credits';
import { revalidatePath } from 'next/cache';

/**
 * Aprueba o rechaza una compra de créditos realizada por transferencia bancaria.
 */
export async function approveCreditPurchaseAdmin(data: {
  purchaseId: number;
  approve: boolean;
  notes?: string;
}) {
  try {
    const session = await requireRole('ADMIN');
    const adminId = session.user.id;

    const { purchaseId, approve, notes } = data;

    if (!purchaseId) {
      return { success: false, error: 'ID de compra no especificado.' };
    }

    // Ejecutar en transacción para garantizar consistencia atómica
    return await prisma.$transaction(async (tx) => {
      // 1. Obtener la compra de créditos
      const purchase = await tx.creditPurchase.findUnique({
        where: { id: purchaseId },
        include: { package: true },
      });

      if (!purchase) {
        throw new Error('La transacción de compra de créditos no existe.');
      }

      if (purchase.status !== 'pending') {
        throw new Error(`La transacción ya fue procesada previamente (estado: ${purchase.status}).`);
      }

      if (approve) {
        // 2. Aprobar compra
        await tx.creditPurchase.update({
          where: { id: purchaseId },
          data: {
            status: 'approved',
            approvedBy: adminId,
            approvedAt: new Date(),
            notes: notes || 'Compra aprobada por administración.',
          },
        });

        // 3. Otorgar los créditos al mayorista
        // NOTA: grantCredits crea la CreditTransaction y la Notification correspondiente.
        // Dado que grantCredits ya usa prisma.$transaction por dentro, y Prisma no permite transacciones anidadas directas de manera simple sin usar el cliente transaccional recibido,
        // vamos a duplicar de forma segura la lógica de creación de la transacción de crédito aquí adentro usando 'tx' para que sea verdaderamente atómico en la misma transacción.
        
        // Obtener el último saldo
        const lastTx = await tx.creditTransaction.findFirst({
          where: { userId: purchase.userId },
          orderBy: { id: 'desc' },
        });
        const currentBalance = lastTx ? lastTx.balanceAfter : 0;
        const newBalance = currentBalance + purchase.credits;

        // Crear la transacción de créditos
        await tx.creditTransaction.create({
          data: {
            userId: purchase.userId,
            amount: purchase.credits,
            balanceAfter: newBalance,
            type: 'purchase',
            description: `Compra de paquete: ${purchase.package.name}`,
            metadata: { purchaseId: purchase.id },
          },
        });

        // Crear notificación para el mayorista
        await tx.notification.create({
          data: {
            userId: purchase.userId,
            type: 'PAYMENT_RECEIVED',
            title: '�YZ? Créditos Acreditados',
            message: `Tu pago por el paquete ${purchase.package.name} fue aprobado. Se te acreditaron ${purchase.credits} créditos.`,
            icon: 'CheckCircle2',
            actionUrl: '/mayorista/creditos',
            actionLabel: 'Ver saldo',
          },
        });

        return { success: true, message: 'Compra aprobada y créditos otorgados con éxito.' };
      } else {
        // 4. Rechazar compra
        if (!notes) {
          throw new Error('Es obligatorio indicar el motivo de rechazo.');
        }

        await tx.creditPurchase.update({
          where: { id: purchaseId },
          data: {
            status: 'rejected',
            notes,
            updatedAt: new Date(),
          },
        });

        // Crear notificación de rechazo para el mayorista
        await tx.notification.create({
          data: {
            userId: purchase.userId,
            type: 'SYSTEM',
            title: '�s�️ Pago de Créditos Rechazado',
            message: `Tu comprobante de pago fue rechazado. Motivo: ${notes}`,
            icon: 'AlertTriangle',
            actionUrl: '/mayorista/creditos',
            actionLabel: 'Ver detalles',
          },
        });

        return { success: true, message: 'Compra rechazada correctamente.' };
      }
    });
  } catch (error: any) {
    console.error('Error al procesar compra de créditos:', error);
    return { success: false, error: error.message || 'Error al procesar compra de créditos.' };
  } finally {
    revalidatePath('/mayorista/creditos');
    revalidatePath('/admin/creditos');
  }
}

