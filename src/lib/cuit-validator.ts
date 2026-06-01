/**
 * Validador de CUIT/CUIL Argentino (Algoritmo Módulo 11)
 * MiLocal.Ar Core Utility
 */
export function isValidCUIT(cuit: string): boolean {
  // 1. Limpieza y validación de longitud
  const cleanCuit = cuit.replace(/[^\d]/g, '');
  if (cleanCuit.length !== 11) return false;

  // 2. Extraer partes
  const digits = cleanCuit.split('').map(Number);
  const type = cleanCuit.substring(0, 2);
  const checkDigit = digits[10];

  // Listado de tipos válidos en AR
  const validTypes = ['20', '23', '24', '27', '30', '33', '34'];
  if (!validTypes.includes(type)) return false;

  // 3. Algoritmo Módulo 11
  const factors = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += digits[i] * factors[i];
  }

  const rest = sum % 11;
  let calculatedCheckDigit = 11 - rest;

  if (calculatedCheckDigit === 11) calculatedCheckDigit = 0;
  if (calculatedCheckDigit === 10) calculatedCheckDigit = 9;

  return calculatedCheckDigit === checkDigit;
}

/**
 * Formatea un CUIT raw a XX-XXXXXXXX-X
 */
export function formatCUIT(cuit: string): string {
  const clean = cuit.replace(/[^\d]/g, '');
  if (clean.length !== 11) return cuit;
  return `${clean.substring(0, 2)}-${clean.substring(2, 10)}-${clean.substring(10)}`;
}

