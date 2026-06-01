import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { generateFiscalHtml } from '@/lib/afip/afip-pdf';
import { requireAuth } from '@/lib/auth-helpers';

export async function POST(request: NextRequest) {
  try {
    await requireAuth({ redirectOnError: false });

    let invoiceId: string | null = null;
    
    // Soporte para FormData y JSON
    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      invoiceId = formData.get('invoiceId') as string;
    } else {
      const body = await request.json();
      invoiceId = body.invoiceId;
    }

    if (!invoiceId) {
      return NextResponse.json({ success: false, error: 'invoiceId requerido' }, { status: 400 });
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        order: {
          include: {
            items: { include: { product: true } },
            retailer: true,
            wholesaler: true,
          },
        },
        issuer: true,
        receiver: true,
      },
    });

    if (!invoice) {
      return NextResponse.json({ success: false, error: 'Factura no encontrada' }, { status: 404 });
    }

    const sellerProfile = invoice.issuer;
    const buyerProfile = invoice.receiver;

    // Construir items
    const items = (invoice.order as any)?.items?.map((item: any) => {
      const price = Number(item.unitPrice || 0);
      const qty = Number(item.quantity || 1);
      const subtotal = price * qty;
      return {
        codigo: item.product?.sku || item.productId?.slice(0, 8) || 'S/N',
        descripcion: item.product?.name || 'Producto',
        cantidad: qty,
        unidad: 'u',
        precioUnitario: price,
        bonificacion: 0,
        subtotal,
        ivaAlicuota: 21,
        ivaImporte: Math.round(subtotal * 0.21 * 100) / 100,
      };
    }) || [];

    const subtotal = Number(invoice.netAmount || 0);
    const isFacturaC = invoice.invoiceType === 'FACTURA_C';
    let cbteTipoInt = 6;
    if (invoice.invoiceType === 'FACTURA_A') cbteTipoInt = 1;
    if (invoice.invoiceType === 'FACTURA_C') cbteTipoInt = 11;

    const html = generateFiscalHtml({
      razonSocialEmisor: sellerProfile?.storeName || 'Mi Empresa',
      cuitEmisor: sellerProfile?.cuit || invoice.cuitIssuer || '00000000000',
      domicilioEmisor: sellerProfile?.address || `${sellerProfile?.city || ''}, Argentina`,
      condicionIvaEmisor: 'Responsable Inscripto',
      inicioActividades: sellerProfile?.createdAt?.toISOString().slice(0, 10) || '',
      razonSocialReceptor: buyerProfile?.storeName || 'Consumidor Final',
      cuitReceptor: buyerProfile?.cuit || invoice.cuitReceiver || '',
      domicilioReceptor: buyerProfile?.address || '',
      condicionIvaReceptor: buyerProfile?.cuit ? 'Responsable Inscripto' : 'Consumidor Final',
      cbteTipo: cbteTipoInt,
      ptoVta: invoice.pointOfSale,
      cbteNro: invoice.number,
      fechaEmision: invoice.afipProcessedAt?.toISOString().slice(0, 10) || invoice.issuedAt?.toISOString().slice(0, 10) || new Date().toISOString().slice(0, 10),
      cae: invoice.cae || 'PENDIENTE',
      caeVto: invoice.caeExpiration?.toISOString().slice(0, 10) || new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
      simulated: invoice.simulated ?? true,
      items,
      netoGravado: isFacturaC ? 0 : subtotal,
      netoNoGravado: 0,
      exento: 0,
      iva21: isFacturaC ? 0 : Number(invoice.ivaAmount || 0),
      iva105: 0,
      totalIva: isFacturaC ? 0 : Number(invoice.ivaAmount || 0),
      totalTributos: Number(invoice.iibbAmount || 0),
      total: Number(invoice.totalAmount || 0),
      observaciones: invoice.cae ? undefined : ['Factura pendiente de emisión en AFIP'],
    });

    return new NextResponse(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

