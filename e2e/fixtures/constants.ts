import path from 'path';

/**
 * Rutas de almacenamiento para los estados de sesi�n compartidos de Playwright
 */
export const ADMIN_FILE = path.join('playwright', '.auth', 'admin.json');
export const MAYORISTA_FILE = path.join('playwright', '.auth', 'mayorista.json');
export const MINORISTA_FILE = path.join('playwright', '.auth', 'minorista.json');
