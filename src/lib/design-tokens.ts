// src/lib/design-tokens.ts

/**
 * BRAND COLORS
 * Estandarización de colores core de MiLocal.Ar y marcas de terceros.
 */
export const BRAND = {
  dark: '#00275B',    // Navy MiLocal
  navy: '#00275B',    // Alias para dark
  light: '#7CB9E8',   // Sky MiLocal
  sky: '#7CB9E8',     // Acento sky oficial v11
  mercado: '#009EE3', // MercadoPago
  facebook: '#1877F2',
  facebookHover: '#166FE5',
} as const;

/**
 * CHART COLORS
 * Paletas consistentes para visualizaciones de datos.
 */
export const CHART_COLORS_ADMIN = [
  '#00275B', 
  '#7CB9E8', 
  '#004a8e', 
  '#5fa8db', 
  '#1e3a8a'
] as const;

export const CHART_COLORS_ANALYTICS = [
  '#7CB9E8', // sky oficial
  '#10b981', // emerald
  '#f59e0b', // amber
  '#8b5cf6', // violet
  '#ef4444', // red
  '#06b6d4', // cyan
  '#f97316', // orange
  '#ec4899', // pink
  '#64748b', // slate
  '#00275B', // navy
] as const;

export const CHART_COLORS = CHART_COLORS_ANALYTICS;

/**
 * SHADOWS 
 * Para usar en inline styles donde Tailwind no alcance o sombras complejas.
 */
export const SHADOWS = {
  brand: '0 50px 100px -20px rgba(0,39,91,0.5)',
  dark: '0 50px 100px -20px rgba(0,0,0,0.5)',
  card: '0 20px 50px rgba(0,0,0,0.05)',
  sky: '0 20px 50px rgba(124,185,232,0.1)',
  deep: '0 0 100px rgba(0,0,0,0.5)',
} as const;

/**
 * BORDER RADIUS MAP
 * Mapeo de valores absolutos a clases semánticas de MiLocal.Ar.
 */
export const RADIUS = {
  card: '2rem',      // rounded-card
  modal: '2.5rem',   // rounded-modal
  hero: '3rem',      // rounded-hero
  panel: '3.5rem',   // rounded-panel
} as const;

/**
 * LABEL TYPOGRAPHY (Utility Classes reference)
 * Clases de utilidad comunes para etiquetas y textos pequeños.
 */
export const LABEL_CLASS = 'text-[10px] font-black uppercase tracking-widest' as const;
export const LABEL_TIGHT_CLASS = 'text-[10px] font-black uppercase tracking-[0.2em]' as const;
export const LABEL_WIDE_CLASS = 'text-[10px] font-black uppercase tracking-[0.3em]' as const;
export const MICRO_CLASS = 'text-[9px] font-black' as const;

