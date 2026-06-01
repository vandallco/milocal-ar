// Límites de seguridad
export const CSV_LIMITS = {
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  MAX_ROWS: 10000,
  MAX_UPLOADS_PER_HOUR: 10,
  ALLOWED_EXTENSIONS: ['.csv'],
  ALLOWED_MIME_TYPES: ['text/csv', 'application/csv', 'text/plain'],
  REQUIRED_COLUMNS: {
    products: ['sku', 'nombre', 'precio'],
    orders: ['numero', 'fecha', 'estado'],
  },
} as const;

/**
 * D-02: Rate limit CSV migrado de memoria (ineficaz en serverless) a Redis.
 * La memoria se resetea en cada cold start de Vercel �?" Redis persiste entre instancias.
 */
import { redis } from '@/lib/redis';

export async function checkRateLimit(userId: string): Promise<{ allowed: boolean; remaining: number }> {
  // Fallback: si Redis no está disponible, permitir (falla abierta)
  if (!redis) {
    console.warn('[csv-security] Redis no disponible �?" rate limit CSV desactivado');
    return { allowed: true, remaining: CSV_LIMITS.MAX_UPLOADS_PER_HOUR };
  }

  try {
    const key = `csv:upload:${userId}`;
    const count = await redis.incr(key);

    if (count === 1) {
      await redis.expire(key, 3600); // 1 hora
    }

    const allowed = count <= CSV_LIMITS.MAX_UPLOADS_PER_HOUR;
    const remaining = Math.max(0, CSV_LIMITS.MAX_UPLOADS_PER_HOUR - count);
    return { allowed, remaining };
  } catch (err) {
    console.error('[csv-security] Error de Redis en rate limit:', err);
    return { allowed: true, remaining: CSV_LIMITS.MAX_UPLOADS_PER_HOUR }; // Falla abierta
  }
}

// Validar archivo CSV
export function validateCsvFile(file: File): { valid: boolean; error?: string } {
  // Verificar extensión
  const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
  if (!CSV_LIMITS.ALLOWED_EXTENSIONS.includes(ext as ".csv")) {
    return { valid: false, error: `Extensión no permitida. Solo se acepta .csv` };
  }

  // Verificar MIME type (aunque algunos browsers envían text/plain para CSV)
  if (file.type && !(CSV_LIMITS.ALLOWED_MIME_TYPES as readonly string[]).includes(file.type) && file.type !== '') {
    return { valid: false, error: `Tipo de archivo no permitido: ${file.type}` };
  }

  // Verificar tamaño
  if (file.size > CSV_LIMITS.MAX_FILE_SIZE) {
    const maxMB = CSV_LIMITS.MAX_FILE_SIZE / (1024 * 1024);
    return { valid: false, error: `Archivo demasiado grande. Máximo ${maxMB}MB` };
  }

  if (file.size === 0) {
    return { valid: false, error: 'Archivo vacío' };
  }

  return { valid: true };
}

// Sanitizar celda contra CSV Injection
// Si una celda empieza con =, +, -, @, se le antepone un apóstrofe para que Excel no la interprete como fórmula
export function sanitizeCsvCell(value: string): string {
  const trimmed = value.trim();
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

// Sanitizar una fila completa de CSV
export function sanitizeCsvRow(row: Record<string, string>): Record<string, string> {
  const sanitized: Record<string, string> = {};
  Object.keys(row).forEach(key => {
    sanitized[key] = sanitizeCsvCell(row[key]);
  });
  return sanitized;
}

// Parsear CSV string a array de objetos
export function parseCsvString(csvText: string): { rows: Record<string, string>[]; headers: string[]; error?: string } {
  const lines = csvText.split(/\r?\n/).filter(line => line.trim().length > 0);

  if (lines.length === 0) {
    return { rows: [], headers: [], error: 'Archivo vacío' };
  }

  if (lines.length > CSV_LIMITS.MAX_ROWS + 1) {
    return { rows: [], headers: [], error: `Demasiadas filas. Máximo ${CSV_LIMITS.MAX_ROWS}` };
  }

  // Parsear headers (primera línea)
  const headers = parseCsvLine(lines[0]).map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));

  // Parsear filas
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    if (values.length === 0 || (values.length === 1 && values[0].trim() === '')) continue;

    const row: Record<string, string> = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] || '';
    });
    rows.push(row);
  }

  return { rows, headers };
}

// Parser de línea CSV que maneja comillas
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
  }

  result.push(current);
  return result;
}

// Validar columnas requeridas para un tipo de importación
export function validateRequiredColumns(
  headers: string[],
  type: 'products' | 'orders'
): { valid: boolean; missing: string[] } {
  const required = CSV_LIMITS.REQUIRED_COLUMNS[type];
  const missing = required.filter(col => !headers.includes(col.toLowerCase().replace(/\s+/g, '_')));

  return {
    valid: missing.length === 0,
    missing,
  };
}

// Generar CSV string desde array de objetos
export function generateCsvString(
  data: Record<string, unknown>[],
  columns: string[],
  headers?: string[]
): string {
  const displayHeaders = headers || columns;
  const headerRow = displayHeaders.join(',');

  const dataRows = data.map(row => {
    return columns.map(col => {
      const value = String(row[col] ?? '');
      const sanitized = sanitizeCsvCell(value);
      // Si el valor contiene coma, comillas o salto de línea, envolver en comillas
      if (sanitized.includes(',') || sanitized.includes('"') || sanitized.includes('\n')) {
        return `"${sanitized.replace(/"/g, '""')}"`;
      }
      return sanitized;
    }).join(',');
  });

  return [headerRow, ...dataRows].join('\n');
}

// Generar BOM UTF-8 para que Excel reconozca acentos correctamente
export function getCsvWithBom(csvString: string): string {
  return '\uFEFF' + csvString;
}

