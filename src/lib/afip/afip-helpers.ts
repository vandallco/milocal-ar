import { AfipCbteTipo, AfipDocTipo, AfipAlicIvaId, AfipMoneda } from './types';

/**
 * Formatear CUIT con guiones: 20123456789 �?' 20-12345678-9
 */
export function formatCUIT(cuit: string): string {
  const clean = cuit.replace(/[-\s]/g, '');
  if (clean.length !== 11) return cuit;
  return `${clean.slice(0, 2)}-${clean.slice(2, 10)}-${clean.slice(10)}`;
}

/**
 * Validar CUIT con algoritmo Módulo 11 (dígito verificador).
 */
export function validateCUIT(cuit: string): boolean {
  const clean = cuit.replace(/[-\s]/g, '');
  if (clean.length !== 11) return false;
  
  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const digits = clean.split('').map(Number);
  const checkDigit = digits.pop()!;
  
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += digits[i] * weights[i];
  }
  
  const calculated = 11 - (sum % 11);
  const expected = calculated === 11 ? 0 : calculated === 10 ? 9 : calculated;
  
  return checkDigit === expected;
}

/**
 * Calcular importe de IVA a partir del neto gravado y la alícuota.
 * Redondea a 2 decimales para precisión fiscal.
 */
export function calcIVA(netoGravado: number, alicuotaId: AfipAlicIvaId): number {
  const tasa: Record<AfipAlicIvaId, number> = {
    [AfipAlicIvaId.IVA_0]: 0,
    [AfipAlicIvaId.IVA_105]: 10.5,
    [AfipAlicIvaId.IVA_21]: 21,
    [AfipAlicIvaId.IVA_27]: 27,
  };
  
  return Math.round(netoGravado * (tasa[alicuotaId] / 100) * 100) / 100;
}

/**
 * Calcular el total final (Neto + IVA + Tributos + Exento).
 */
export function calcTotal(netoGravado: number, iva: number, tributos: number = 0, exento: number = 0): number {
  return Math.round((netoGravado + iva + tributos + exento) * 100) / 100;
}

/**
 * Obtiene el nombre descriptivo del tipo de comprobante.
 */
export function tipoComprobanteLabel(tipo: AfipCbteTipo): string {
  const labels: Record<AfipCbteTipo, string> = {
    [AfipCbteTipo.FACTURA_A]: 'Factura A',
    [AfipCbteTipo.NOTA_DEBITO_A]: 'Nota de Débito A',
    [AfipCbteTipo.NOTA_CREDITO_A]: 'Nota de Crédito A',
    [AfipCbteTipo.FACTURA_B]: 'Factura B',
    [AfipCbteTipo.NOTA_DEBITO_B]: 'Nota de Débito B',
    [AfipCbteTipo.NOTA_CREDITO_B]: 'Nota de Crédito B',
    [AfipCbteTipo.FACTURA_C]: 'Factura C',
    [AfipCbteTipo.NOTA_DEBITO_C]: 'Nota de Débito C',
    [AfipCbteTipo.NOTA_CREDITO_C]: 'Nota de Crédito C',
  };
  return labels[tipo] || `Tipo ${tipo}`;
}

/**
 * Obtiene el nombre descriptivo del tipo de documento.
 */
export function tipoDocLabel(tipo: AfipDocTipo): string {
  const labels: Record<AfipDocTipo, string> = {
    [AfipDocTipo.CUIT]: 'CUIT',
    [AfipDocTipo.CUIL]: 'CUIL',
    [AfipDocTipo.DNI]: 'DNI',
    [AfipDocTipo.PASAPORTE]: 'Pasaporte',
    [AfipDocTipo.CI_EXTRANJERA]: 'CI Extranjera',
  };
  return labels[tipo] || `Tipo ${tipo}`;
}

/**
 * Obtiene el símbolo o label de la moneda.
 */
export function monedaLabel(moneda: AfipMoneda): string {
  const labels: Record<AfipMoneda, string> = {
    [AfipMoneda.PESOS]: '$',
    [AfipMoneda.DOLAR]: 'U$S',
    [AfipMoneda.EURO]: 'ñ,�',
    [AfipMoneda.REAL]: 'R$',
  };
  return labels[moneda] || moneda;
}

/**
 * Formatear número para visualización tipo moneda es-AR.
 */
export function formatAfipNumber(num: number | string): string {
  return Number(num).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Determina el tipo de comprobante fiscal según la condición de IVA de emisor y receptor.
 */
export function determinarCbteTipo(condicionIvaEmisor: string, condicionIvaReceptor: string): AfipCbteTipo {
  if (condicionIvaEmisor === 'RI') {
    // Responsable Inscripto
    if (condicionIvaReceptor === 'RI') return AfipCbteTipo.FACTURA_A;
    if (condicionIvaReceptor === 'CF' || condicionIvaReceptor === 'MT') return AfipCbteTipo.FACTURA_B;
    return AfipCbteTipo.FACTURA_B;
  }
  // Monotributo, Exento, etc. siempre emiten Factura C
  return AfipCbteTipo.FACTURA_C;
}

/**
 * Genera la cadena del código de barras (estándar AFIP de 38-42 dígitos).
 */
export function generarCodBarra(cuit: string, cbteTipo: number, ptoVta: number, cbteNro: number, cae: string, fchVto: string): string {
  const clean = cuit.replace(/[-\s]/g, '').padStart(11, '0');
  const tipo = String(cbteTipo).padStart(2, '0');
  const pto = String(ptoVta).padStart(4, '0');
  const nro = String(cbteNro).padStart(8, '0');
  const caeClean = cae.replace(/[-\s]/g, '').padStart(14, '0');
  const vto = fchVto.replace(/-/g, '');
  
  return `${clean}${tipo}${pto}${nro}${caeClean}${vto}`;
}

/**
 * Formatear fecha AFIP (YYYYMMDD �?' DD/MM/YYYY).
 */
export function formatFechaAfip(fecha: string): string {
  if (fecha.length !== 8) return fecha;
  return `${fecha.slice(6, 8)}/${fecha.slice(4, 6)}/${fecha.slice(0, 4)}`;
}

/**
 * Formatear fecha a estándar AFIP (YYYYMMDD).
 */
export function toFechaAfip(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

