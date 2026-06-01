// src/app/actions/credits/purchase.ts
'use server';

import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import { uploadImage } from '@/lib/supabaseStorage';
import { revalidatePath } from 'next/cache';

/**
 * Registra una intención de compra de un paquete de créditos por transferencia.
 */
export async function purchaseCreditPackage(packageId: number) {
  try {
    const session = await requireRole('MAYORISTA');
    const userId = session.user.id;

    // Buscar el paquete de créditos
    const creditPackage = await prisma.creditPackage.findUnique({
      where: { id: packageId, active: true },
    });

    if (!creditPackage) {
      return { success: false, error: 'El paquete de créditos no existe o no está activo.' };
    }

    // Calcular créditos totales sumando bonus
    const totalCredits = creditPackage.credits + (creditPackage.bonusCredits ?? 0);

    // Crear la compra pendiente
    const purchase = await prisma.creditPurchase.create({
      data: {
        userId,
        packageId,
        credits: totalCredits,
        priceARS: creditPackage.priceARS,
        status: 'pending',
        paymentMethod: 'transfer',
      },
      include: {
        package: true,
      },
    });

    revalidatePath('/mayorista/creditos');

    return {
      success: true,
      message: 'Intención de compra registrada con éxito.',
      purchase: JSON.parse(JSON.stringify(purchase)),
    };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al iniciar la compra.' };
  }
}

/**
 * Sube el comprobante de transferencia bancaria y lo asocia a una compra.
 */
export async function uploadPaymentProof(formData: FormData) {
  try {
    const session = await requireRole('MAYORISTA');
    const userId = session.user.id;

    const purchaseIdStr = formData.get('purchaseId');
    if (!purchaseIdStr) {
      return { success: false, error: 'ID de compra no especificado.' };
    }

    const purchaseId = Number(purchaseIdStr);
    const proofFile = formData.get('proofFile') as File | null;

    if (!proofFile || proofFile.size === 0) {
      return { success: false, error: 'Por favor, selecciona un archivo de comprobante válido.' };
    }

    // Buscar la compra y verificar que pertenezca al usuario
    const purchase = await prisma.creditPurchase.findUnique({
      where: { id: purchaseId },
    });

    if (!purchase) {
      return { success: false, error: 'La transacción de compra no existe.' };
    }

    if (purchase.userId !== userId) {
      return { success: false, error: 'No tienes autorización para modificar esta transacción.' };
    }

    if (purchase.status === 'approved') {
      return { success: false, error: 'Esta transacción ya fue aprobada y no puede modificarse.' };
    }

    // Subir archivo al bucket 'proofs'
    const proofUrl = await uploadImage(proofFile, 'proofs');

    // Actualizar la compra con la URL del comprobante
    const updatedPurchase = await prisma.creditPurchase.update({
      where: { id: purchaseId },
      data: {
        proofUrl,
        // Al subir el comprobante, nos aseguramos de que el estado vuelva a ser 'pending'
        status: 'pending',
      },
      include: {
        package: true,
      },
    });

    revalidatePath('/mayorista/creditos');

    return {
      success: true,
      message: 'Comprobante cargado exitosamente. Un administrador revisará la transferencia.',
      purchase: JSON.parse(JSON.stringify(updatedPurchase)),
    };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al subir el comprobante.' };
  }
}

