'use server';

import { requireAuth } from '@/lib/auth-helpers';
import { prisma } from '@/lib/dal/catalog';
import { getAfipConfig, solicitarCAE, consultarComprobante, getAfipStatus } from '@/lib/afip/afip-bridge';
import { AfipCbteTipo, AfipDocTipo, AfipConceptoTipo, AfipMoneda, AfipAlicIvaId, FECAERequest, AfipAlicIva } from '@/lib/afip/types';
import { calcIVA, calcTotal, determinarCbteTipo, toFechaAfip } from '@/lib/afip/afip-helpers';
import { notifyInvoiceGenerated } from '@/lib/notification-engine';

async function getSession() {
  return await requireAuth();
}

/**
 * Obtener estado de la conexión AFIP.
 */
export async function getAfipConnectionStatus() {
  try {
    const session = await getSession();
    if (!session || !session.user) return { success: false, error: 'No autorizado.' };
    
    if (session.user.role !== 'MAYORISTA' && session.user.role !== 'FABRICA' && session.user.role !== 'ADMIN') {
      return { success: false, error: 'Acceso restringido a emisores fiscales.' };
    }

    const status = getAfipStatus();
    return { success: true, status };
  } catch (error: any) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    return { success: false, error: message };
  }
}

/**
 * Acción principal para emitir el comprobante fiscal real (o simulado) en AFIP.
 */
export async function emitirComprobanteFiscal(invoiceId: string) {
  try {
    const session = await getSession();
    if (!session || !session.user) return { success: false, error: 'No autorizado.' };

    if (session.user.role !== 'MAYORISTA' && session.user.role !== 'FABRICA') {
      return { success: false, error: 'Solo mayoristas y fábricas pueden emitir comprobantes.' };
    }

    // 1. Cargar factura y orden asociada
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { order: true },
    });

    if (!invoice) return { success: false, error: 'Factura no encontrada.' };
    if (invoice.issuerId !== session.user.id) {
      throw new Error('No autorizado para emitir este comprobante');
    }
    if (invoice.status !== 'PENDING') return { success: false, error: 'Esta factura ya ha sido procesada.' };

    // 2. Obtener perfiles para determinación de tipo de comprobante
    const sellerProfile = await prisma.userProfile.findUnique({
      where: { id: session.user.id },
    });
    if (!sellerProfile) return { success: false, error: 'Perfil de emisor no encontrado.' };

    const buyerId = invoice.receiverId || invoice.order?.retailerId;
    if (!buyerId) return { success: false, error: 'No se pudo identificar al receptor de la factura.' };

    const buyerProfile = await prisma.userProfile.findUnique({
      where: { id: buyerId },
    });
    if (!buyerProfile) return { success: false, error: 'Perfil de receptor no encontrado.' };

    // 3. Lógica de negocio fiscal
    const config = getAfipConfig();
    const cuitEmisor = config.cuit || sellerProfile.whatsappNumber.replace(/\D/g, ''); // Fallback
    const condicionIvaEmisor = 'RI'; // Por defecto Responsable Inscripto para B2B industrial
    const condicionIvaReceptor = buyerProfile.city === 'Sin configurar' ? 'CF' : 'RI'; // Simplificado para demo/prod
    
    const cbteTipo = determinarCbteTipo(condicionIvaEmisor, condicionIvaReceptor);

    const subtotal = Number(invoice.netAmount || 0);
    const exento = 0; // No se manejan exentos discriminados en el esquema simplificado
    const iva21 = calcIVA(subtotal, AfipAlicIvaId.IVA_21);
    const ivaTotal = cbteTipo === AfipCbteTipo.FACTURA_C ? 0 : iva21;
    const total = calcTotal(subtotal, ivaTotal, 0, exento);

    // 4. Preparar Alícuotas
    const iva: AfipAlicIva[] = [];
    if (cbteTipo !== AfipCbteTipo.FACTURA_C && iva21 > 0) {
      iva.push({
        Id: AfipAlicIvaId.IVA_21,
        BaseImp: subtotal,
        Importe: iva21,
      });
    }

    // 5. Determinar Documento del receptor
    const cleanCuitReceptor = (buyerProfile.whatsappNumber || '').replace(/\D/g, '');
    const docTipo = cleanCuitReceptor.length === 11 ? AfipDocTipo.CUIT : AfipDocTipo.DNI;

    // 6. Ejecución mediante el Bridge
    const nroCbte = invoice.number || 1;
    const request: FECAERequest = {
      CantReg: 1,
      PtoVta: config.puntoVenta,
      CbteTipo: cbteTipo,
      Concepto: AfipConceptoTipo.PRODUCTOS,
      DocTipo: docTipo,
      NroDoc: cleanCuitReceptor || '0',
      CbteDesde: nroCbte,
      CbteHasta: nroCbte,
      FchServ: null,
      FchVto: null,
      FchEmis: toFechaAfip(new Date()),
      ImpTotal: total,
      ImpTotConc: 0,
      ImpNeto: subtotal,
      ImpOpEx: exento,
      ImpIVA: ivaTotal,
      ImpTrib: 0,
      MonId: AfipMoneda.PESOS,
      MonCotiz: 1,
      Iva: iva,
    };

    const result = await solicitarCAE(request);

    if (!result.success || !result.response) {
      return { success: false, error: result.error || 'Fallo en la comunicación con AFIP.' };
    }

    const caeData = result.response.FeDetResp[0];

    // 7. Persistencia de resultados
    const updated = await prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        cae: caeData.CAE,
        caeExpiration: new Date(caeData.CAEFchVto.replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3')),
        status: caeData.Resultado === 'A' ? 'APPROVED' : 'REJECTED',
        cuitIssuer: cuitEmisor,
        cuitReceiver: cleanCuitReceptor || null,
        afipProcessedAt: new Date(),
        simulated: result.simulated,
      },
    });

    // 8. Notificación operativa
    try {
      await notifyInvoiceGenerated(
        invoice.issuerId || session.user.id,
        buyerId,
        invoice.orderId || '',
        caeData.CAE,
        result.simulated || false
      );
    } catch (e) {}

    return {
      success: true,
      data: {
        cae: caeData.CAE,
        resultado: caeData.Resultado,
        simulated: result.simulated
      }
    };
  } catch (error: any) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    return { success: false, error: message };
  }
}

/**
 * Obtener estadísticas globales de facturación.
 */
export async function getAfipInvoiceStats() {
  try {
    const session = await getSession();
    if (!session || !session.user?.id) return { success: false, error: 'Sesión no válida.' };

    const role = session.user.role;
    const where = role === 'MAYORISTA' || role === 'FABRICA' 
      ? { issuerId: session.user.id } 
      : { receiverId: session.user.id };

    const [total, approved, pending, simulated] = await Promise.all([
      prisma.invoice.count({ where }),
      prisma.invoice.count({ where: { ...where, status: 'APPROVED' } }),
      prisma.invoice.count({ where: { ...where, status: 'PENDING' } }),
      prisma.invoice.count({ where: { ...where, simulated: true } }),
    ]);

    const aggregate = await prisma.invoice.aggregate({
      where: { ...where, status: 'APPROVED' },
      _sum: { totalAmount: true }
    });

    return {
      success: true,
      stats: {
        total,
        approved,
        pending,
        simulated,
        real: total - simulated,
        totalAmount: Number(aggregate._sum.totalAmount || 0),
      }
    };
  } catch (error: any) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    return { success: false, error: message };
  }
}

/**
 * Consulta un comprobante en AFIP y actualiza los datos locales.
 */
export async function consultarComprobanteAfip(invoiceId: string) {
  try {
    const session = await getSession();
    if (!session || !session.user?.id) return { success: false, error: 'Sesión no válida.' };

    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId }
    });

    if (!invoice || !invoice.cae) {
      return { success: false, error: 'Comprobante no encontrado o sin CAE para consultar.' };
    }

    if (invoice.issuerId !== session.user.id && invoice.receiverId !== session.user.id) {
      throw new Error('No autorizado para consultar este comprobante');
    }

    const result = await consultarComprobante(
      Number(invoice.invoiceType),
      Number(process.env.AFIP_PUNTO_VENTA || 1),
      Number(invoice.number || 1)
    );

    if (!result.success || !result.response) {
      return { success: false, error: result.error || 'Error en consulta AFIP.' };
    }

    const data = result.response.ResultGet;

    // Actualizamos datos locales por si hay discrepancias
    const updated = await prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        totalAmount: data.ImpTotal,
        cae: data.CodAutorizacion,
        caeExpiration: new Date(data.FchVto.replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3')),
        afipProcessedAt: new Date(data.FchEmis.replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3')),
      }
    });

    return { success: true, data: result.response.ResultGet, simulated: result.simulated };
  } catch (error: any) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    return { success: false, error: message };
  }
}


