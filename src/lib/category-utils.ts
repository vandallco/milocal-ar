/**
 * Retorna el emoji correspondiente para una categoría de producto.
 */
export function getCategoryEmoji(category: string): string {
  const normalized = category.toLowerCase();
  if (normalized.includes('bebida') || normalized.includes('gaseosa')) return '�Y��';
  if (normalized.includes('alcohol')) return '�Y��';
  if (normalized.includes('lacteo') || normalized.includes('queso')) return '�Y�>';
  if (normalized.includes('limpieza')) return '�Y��';
  if (normalized.includes('golosina') || normalized.includes('snack')) return '�Y��';
  if (normalized.includes('alimento') || normalized.includes('seco')) return '�YO�';
  if (normalized.includes('tabaco') || normalized.includes('kiosko') || normalized.includes('tabaqueria')) return '�Ys�';
  return '�Y"�';
}

