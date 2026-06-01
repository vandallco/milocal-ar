import { formatCUIT, formatFechaAfip, formatAfipNumber, tipoComprobanteLabel, monedaLabel, generarCodBarra } from './afip-helpers';
import { AfipCbteTipo, AfipMoneda } from './types';

interface PdfInvoiceData {
  // Datos del emisor
  razonSocialEmisor: string;
  cuitEmisor: string;
  domicilioEmisor: string;
  condicionIvaEmisor: string;
  inicioActividades: string;
  // Datos del receptor
  razonSocialReceptor: string;
  cuitReceptor: string;
  domicilioReceptor: string;
  condicionIvaReceptor: string;
  // Datos del comprobante
  cbteTipo: number;
  ptoVta: number;
  cbteNro: number;
  fechaEmision: string;
  // CAE
  cae: string;
  caeVto: string;
  simulated: boolean;
  // Items
  items: Array<{
    codigo: string;
    descripcion: string;
    cantidad: number;
    unidad: string;
    precioUnitario: number;
    bonificacion: number;
    subtotal: number;
    ivaAlicuota: number;
    ivaImporte: number;
  }>;
  // Totales
  netoGravado: number;
  netoNoGravado: number;
  exento: number;
  iva21: number;
  iva105: number;
  totalIva: number;
  totalTributos: number;
  total: number;
  // Tributos opcionales
  tributos?: Array<{
    descripcion: string;
    baseImponible: number;
    alicuota: number;
    importe: number;
  }>;
  // Observaciones
  observaciones?: string[];
}

export function generateFiscalHtml(data: PdfInvoiceData): string {
  const monSym = monedaLabel(AfipMoneda.PESOS);
  const cbteLabel = tipoComprobanteLabel(data.cbteTipo as AfipCbteTipo);
  const codBarra = generarCodBarra(
    data.cuitEmisor,
    data.cbteTipo,
    data.ptoVta,
    data.cbteNro,
    data.cae,
    data.caeVto.replace(/-/g, '')
  );

  const isFacturaC = data.cbteTipo === AfipCbteTipo.FACTURA_C ||
                     data.cbteTipo === AfipCbteTipo.NOTA_CREDITO_C ||
                     data.cbteTipo === AfipCbteTipo.NOTA_DEBITO_C;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${cbteLabel} ${String(data.ptoVta).padStart(4,'0')}-${String(data.cbteNro).padStart(8,'0')}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Inter', Arial, sans-serif; font-size: 11px; color: #111; background: #f5f5f5; padding: 20px; }
    .page { max-width: 800px; margin: 0 auto; background: white; padding: 40px; box-shadow: 0 2px 20px rgba(0,0,0,0.1); }
    
    /* Header */
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1e293b; padding-bottom: 20px; margin-bottom: 20px; }
    .header-left h1 { font-size: 28px; font-weight: 900; color: #0f172a; letter-spacing: -0.5px; }
    .header-left .cbte-info { margin-top: 8px; }
    .header-left .cbte-label { font-size: 16px; font-weight: 700; color: #475569; }
    .header-left .cbte-nro { font-size: 22px; font-weight: 900; color: #0f172a; font-family: 'Courier New', monospace; }
    
    .header-right { text-align: right; }
    .cae-box { background: ${data.simulated ? '#fef3c7' : '#ecfdf5'}; border: 2px solid ${data.simulated ? '#f59e0b' : '#10b981'}; border-radius: 12px; padding: 12px 20px; margin-bottom: 10px; }
    .cae-box .cae-label { font-size: 9px; font-weight: 900; letter-spacing: 2px; color: ${data.simulated ? '#b45309' : '#065f46'}; }
    .cae-box .cae-number { font-size: 18px; font-weight: 900; font-family: 'Courier New', monospace; color: ${data.simulated ? '#b45309' : '#065f46'}; }
    .cae-box .cae-vto { font-size: 10px; color: ${data.simulated ? '#b45309' : '#065f46'}; margin-top: 4px; }
    .sim-badge { display: inline-block; background: #f59e0b; color: white; font-size: 9px; font-weight: 900; padding: 3px 10px; border-radius: 20px; letter-spacing: 1px; }
    
    /* Fecha y emisión */
    .emision { text-align: center; margin-bottom: 20px; }
    .emision .fecha { font-size: 14px; font-weight: 700; color: #475569; }
    .emision .ptovta { font-size: 12px; color: #94a3b8; margin-top: 4px; }
    
    /* Partes */
    .partes { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
    .parte { border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
    .parte .parte-label { font-size: 9px; font-weight: 900; letter-spacing: 2px; color: #94a3b8; margin-bottom: 8px; text-transform: uppercase; }
    .parte .razon { font-size: 14px; font-weight: 900; color: #0f172a; }
    .parte .cuit { font-size: 11px; color: #475569; margin-top: 4px; }
    .parte .dom { font-size: 10px; color: #64748b; margin-top: 2px; }
    .parte .cond-iva { font-size: 10px; color: #475569; margin-top: 6px; font-weight: 700; }
    
    /* Tabla items */
    .items-table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 10px; }
    .items-table thead th { background: #0f172a; color: white; padding: 10px 8px; text-align: left; font-size: 9px; font-weight: 900; letter-spacing: 1px; text-transform: uppercase; }
    .items-table thead th:last-child, .items-table thead th:nth-child(n+3) { text-align: right; }
    .items-table tbody td { padding: 10px 8px; border-bottom: 1px solid #f1f5f9; }
    .items-table tbody td:last-child, .items-table tbody td:nth-child(n+3) { text-align: right; font-family: 'Courier New', monospace; }
    .items-table tbody tr:hover { background: #f8fafc; }
    
    /* Totales */
    .totales { margin-left: auto; width: 320px; border: 2px solid #0f172a; border-radius: 12px; overflow: hidden; margin-bottom: 24px; }
    .totales-row { display: flex; justify-content: space-between; padding: 10px 16px; border-bottom: 1px solid #e2e8f0; }
    .totales-row:last-child { border-bottom: none; }
    .totales-row .label { font-size: 11px; color: #475569; }
    .totales-row .value { font-size: 12px; font-weight: 900; font-family: 'Courier New', monospace; }
    .totales-row.total-row { background: #0f172a; }
    .totales-row.total-row .label { color: white; font-size: 14px; font-weight: 900; }
    .totales-row.total-row .value { color: white; font-size: 18px; }
    
    /* Código de barras */
    .barcode-section { text-align: center; margin: 24px 0; padding: 20px; border: 1px dashed #cbd5e1; border-radius: 12px; }
    .barcode-section .barcode-label { font-size: 9px; font-weight: 900; letter-spacing: 2px; color: #94a3b8; margin-bottom: 10px; }
    .barcode-num { font-size: 12px; font-family: 'Courier New', monospace; color: #475569; letter-spacing: 1px; word-break: break-all; }
    
    /* Obs */
    .observaciones { margin-top: 16px; padding: 12px; background: #f8fafc; border-radius: 8px; }
    .observaciones .obs-title { font-size: 9px; font-weight: 900; letter-spacing: 2px; color: #94a3b8; margin-bottom: 6px; }
    .observaciones .obs-item { font-size: 10px; color: #64748b; }
    
    /* Footer */
    .footer { margin-top: 30px; text-align: center; font-size: 8px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; }
    
    @media print {
      body { background: white; padding: 0; }
      .page { box-shadow: none; padding: 20px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="page">
    <!-- Header -->
    <div class="header">
      <div class="header-left">
        <h1>${cbteLabel}</h1>
        <div class="cbte-info">
          <div class="cbte-label">Comprobante Nro.</div>
          <div class="cbte-nro">${String(data.ptoVta).padStart(4,'0')}-${String(data.cbteNro).padStart(8,'0')}</div>
        </div>
      </div>
      <div class="header-right">
        <div class="cae-box">
          <div class="cae-label">${data.simulated ? 'CAE SIMULADO' : 'C�"DIGO DE AUTORIZACI�"N ELECTR�"NICO'}</div>
          <div class="cae-number">${data.cae}</div>
          <div class="cae-vto">Vto: ${data.caeVto.replace(/(\d{4})-(\d{2})-(\d{2})/, '$3/$2/$1')}</div>
        </div>
        ${data.simulated ? '<div class="sim-badge">DOCUMENTO NO FISCAL</div>' : ''}
      </div>
    </div>
    
    <!-- Emisión -->
    <div class="emision">
      <div class="fecha">Fecha de emisión: ${formatFechaAfip(data.fechaEmision.replace(/-/g, ''))}</div>
      <div class="ptovta">Punto de Venta: ${String(data.ptoVta).padStart(4, '0')}</div>
    </div>
    
    <!-- Partes -->
    <div class="partes">
      <div class="parte">
        <div class="parte-label">Emisor</div>
        <div class="razon">${data.razonSocialEmisor}</div>
        <div class="cuit">CUIT: ${formatCUIT(data.cuitEmisor)}</div>
        <div class="dom">${data.domicilioEmisor}</div>
        <div class="cond-iva">${data.condicionIvaEmisor}</div>
      </div>
      <div class="parte">
        <div class="parte-label">Receptor</div>
        <div class="razon">${data.razonSocialReceptor || 'Consumidor Final'}</div>
        <div class="cuit">${data.cuitReceptor ? 'CUIT: ' + formatCUIT(data.cuitReceptor) : 'DNI: ---'}</div>
        <div class="dom">${data.domicilioReceptor || '-'}</div>
        <div class="cond-iva">${data.condicionIvaReceptor}</div>
      </div>
    </div>
    
    <!-- Items -->
    <table class="items-table">
      <thead>
        <tr>
          <th>Código</th>
          <th>Descripción</th>
          <th>Cant.</th>
          <th>Un.</th>
          <th>P. Unit.</th>
          <th>Bonif.</th>
          <th>Subtotal</th>
        </tr>
      </thead>
      <tbody>
        ${data.items.map(item => `
        <tr>
          <td>${item.codigo}</td>
          <td>${item.descripcion}</td>
          <td>${item.cantidad}</td>
          <td>${item.unidad}</td>
          <td>${formatAfipNumber(item.precioUnitario)}</td>
          <td>${item.bonificacion > 0 ? formatAfipNumber(item.bonificacion) + '%' : '-'}</td>
          <td>${monSym} ${formatAfipNumber(item.subtotal)}</td>
        </tr>`).join('')}
      </tbody>
    </table>
    
    <!-- Totales -->
    <div class="totales">
      ${!isFacturaC ? `
      <div class="totales-row">
        <span class="label">Neto Gravado</span>
        <span class="value">${monSym} ${formatAfipNumber(data.netoGravado)}</span>
      </div>` : ''}
      ${data.netoNoGravado > 0 ? `
      <div class="totales-row">
        <span class="label">Neto No Gravado</span>
        <span class="value">${monSym} ${formatAfipNumber(data.netoNoGravado)}</span>
      </div>` : ''}
      ${data.exento > 0 ? `
      <div class="totales-row">
        <span class="label">Exento</span>
        <span class="value">${monSym} ${formatAfipNumber(data.exento)}</span>
      </div>` : ''}
      ${!isFacturaC && data.iva105 > 0 ? `
      <div class="totales-row">
        <span class="label">IVA 10.5%</span>
        <span class="value">${monSym} ${formatAfipNumber(data.iva105)}</span>
      </div>` : ''}
      ${!isFacturaC && data.iva21 > 0 ? `
      <div class="totales-row">
        <span class="label">IVA 21%</span>
        <span class="value">${monSym} ${formatAfipNumber(data.iva21)}</span>
      </div>` : ''}
      ${data.totalTributos > 0 ? data.tributos?.map(t => `
      <div class="totales-row">
        <span class="label">${t.descripcion}</span>
        <span class="value">${monSym} ${formatAfipNumber(t.importe)}</span>
      </div>`).join('') : ''}
      <div class="totales-row total-row">
        <span class="label">TOTAL</span>
        <span class="value">${monSym} ${formatAfipNumber(data.total)}</span>
      </div>
    </div>
    
    <!-- Código de barras -->
    <div class="barcode-section">
      <div class="barcode-label">C�"DIGO DE BARRAS AFIP</div>
      <div class="barcode-num">${codBarra}</div>
    </div>
    
    ${data.observaciones && data.observaciones.length > 0 ? `
    <div class="observaciones">
      <div class="obs-title">OBSERVACIONES</div>
      ${data.observaciones.map(obs => `<div class="obs-item">- ${obs}</div>`).join('')}
    </div>` : ''}
    
    <div class="footer">
      Comprobante generado por MiLocal.Ar �?" ${data.simulated ? 'Documento SIMULADO, sin valor fiscal' : 'Documento electrónico válido �?" CAE registrado en AFIP'}
      <br>Fecha de generación: ${new Date().toLocaleString('es-AR')}
    </div>
  </div>
  
  <div class="no-print" style="text-align: center; margin: 20px 0;">
    <button onclick="window.print()" style="background: #0f172a; color: white; border: none; padding: 12px 32px; border-radius: 12px; font-size: 14px; font-weight: 900; cursor: pointer; letter-spacing: 1px;">
      IMPRIMIR / GUARDAR PDF
    </button>
  </div>
</body>
</html>`;
}

