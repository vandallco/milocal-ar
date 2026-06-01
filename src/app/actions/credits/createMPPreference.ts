// src/app/actions/credits/createMPPreference.ts
'use server';

import { prisma } from '@/lib/dal/catalog';
import { requireAuth } from '@/lib/auth-helpers';
import { mpPreference } from '@/lib/mercadopago';

/**
 * Crea una preferencia de MercadoPago para la compra de un paquete de créditos.
 * En modo Demo (IS_DEMO_MODE=true) retorna una URL simulada sin llamar a MP.
 */
export async function createMercadoPagoPreference(packageId: number) {
  try {
    const session = await requireAuth();
    const userId = session.user.id;

    // Obtener paquete
    const pkg = await prisma.creditPackage.findUnique({ where: { id: packageId } });
    if (!pkg || !pkg.active) {
      return { success: false, error: 'Paquete no disponible.' };
    }

    const isDemoMode = process.env.IS_DEMO_MODE === 'true' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

    // �"?�"? MODO DEMO: simular pago sin llamar a MP �"?�"?
    if (isDemoMode) {
      // Crear registro pendiente para que el historial lo muestre
      const purchase = await prisma.creditPurchase.create({
        data: {
          userId,
          packageId,
          credits: pkg.credits + (pkg.bonusCredits ?? 0),
          priceARS: pkg.priceARS,
          paymentMethod: 'mercadopago',
          status: 'pending_mp',
          notes: `Paquete: ${pkg.name}`,
        },
      });

      // URL simulada que explica que estamos en modo Demo
      const demoUrl = `/mayorista/creditos?demo=mp&purchaseId=${purchase.id}`;
      return { success: true, init_point: demoUrl, preferenceId: `DEMO-${purchase.id}`, isDemoMode: true };
    }

    // �"?�"? MODO PRODUCCI�"N: llamada real a MercadoPago �"?�"?
    if (!mpPreference) {
      return { success: false, error: 'MercadoPago no está configurado en este entorno.' };
    }

    // Obtener datos del usuario para la preferencia
    const user = await prisma.userProfile.findUnique({
      where: { id: userId },
      select: { storeName: true, whatsappNumber: true, email: true },
    });

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://ofertar-one.vercel.app';

    const preference = await mpPreference.create({
      body: {
        items: [
          {
            id: String(pkg.id),
            title: `MiLocal.ar �?" ${pkg.name}`,
            description: `${pkg.credits + (pkg.bonusCredits ?? 0)} créditos para tu cuenta mayorista`,
            quantity: 1,
            unit_price: Number(pkg.priceARS),
            currency_id: 'ARS',
          },
        ],
        payer: {
          name: user?.storeName ?? 'Mayorista',
          phone: { area_code: '54', number: user?.whatsappNumber ?? '' },
          email: user?.email ?? `${userId}@milocal.ar`,
        },
        back_urls: {
          success: `${baseUrl}/mayorista/creditos?mp=success`,
          failure: `${baseUrl}/mayorista/creditos?mp=failure`,
          pending: `${baseUrl}/mayorista/creditos?mp=pending`,
        },
        auto_return: 'approved',
        external_reference: `credits-${userId}-${packageId}-${Date.now()}`,
        notification_url: `${baseUrl}/api/webhooks/mercadopago`,
        metadata: {
          userId,
          packageId,
          credits: pkg.credits + (pkg.bonusCredits ?? 0),
          priceARS: pkg.priceARS,
          type: 'credit_purchase',
        },
        statement_descriptor: 'MiLocal.ar Creditos',
        expires: false,
      },
    });

    if (!preference.init_point) {
      return { success: false, error: 'No se pudo crear la preferencia de pago.' };
    }

    // Registrar la compra pendiente
    await prisma.creditPurchase.create({
      data: {
        userId,
        packageId,
        credits: pkg.credits + (pkg.bonusCredits ?? 0),
        priceARS: pkg.priceARS,
        paymentMethod: 'mercadopago',
        status: 'pending_mp',
        notes: `Preferencia MP: ${preference.id} | Paquete: ${pkg.name}`,
      },
    });

    return {
      success: true,
      init_point: preference.init_point,
      preferenceId: preference.id,
      isDemoMode: false,
    };
  } catch (error: any) {
    console.error('[createMercadoPagoPreference] Error:', error);
    return { success: false, error: error.message || 'Error al crear preferencia de pago.' };
  }
}

