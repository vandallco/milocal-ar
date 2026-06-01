/**
 * Transformaciones automáticas para imágenes vía Supabase Storage CDN.
 * Supabase Storage soporta transformaciones on-the-fly via query params.
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

interface ImageTransformOptions {
  width?: number;
  height?: number;
  quality?: number;      // 1-100, default 80
  resize?: 'cover' | 'contain' | 'fill';
  format?: 'webp' | 'avif' | 'jpg' | 'png';
}

/**
 * Generar URL de imagen optimizada vía Supabase Storage transformations.
 */
export function getOptimizedImageUrl(
  storagePath: string,
  options: ImageTransformOptions = {}
): string {
  if (!storagePath) return '';

  // Si ya es una URL completa (ej: wa.me, http externo, data URI, blob), no transformar
  if (
    storagePath.startsWith('http') ||
    storagePath.startsWith('data:') ||
    storagePath.startsWith('blob:')
  ) {
    return storagePath;
  }

  // Si no está configurada la URL de Supabase, retornar el path relativo
  if (!SUPABASE_URL) return storagePath;

  const {
    width = 800,
    height,
    quality = 80,
    resize = 'cover',
    format = 'webp',
  } = options;

  const params = new URLSearchParams({
    width: String(width),
    quality: String(quality),
    resize,
    format,
  });

  if (height) params.set('height', String(height));

  // Asegurar que el path no comience con barras diagonales repetidas
  const cleanPath = storagePath.startsWith('/') ? storagePath.substring(1) : storagePath;

  // Si es un path que ya incluye el prefijo public, o si lo construimos con el bucket
  // En Supabase, para render/image/public se usa /storage/v1/render/image/public/<bucket>/<path>
  // Si el path ya contiene el nombre del bucket, lo usamos directamente.
  // Por defecto, asumimos que storagePath contiene la estructura completa `<bucket>/<nombre-archivo>` o similar.
  return `${SUPABASE_URL}/storage/v1/render/image/public/${cleanPath}?${params.toString()}`;
}

/**
 * Tamaños predefinidos para diferentes contextos.
 */
export const IMAGE_SIZES = {
  // Oferta card
  offerCard: { width: 400, height: 300, quality: 80 },
  // Oferta detail (hero)
  offerDetail: { width: 1200, height: 800, quality: 85 },
  // Tienda cover
  tiendaCover: { width: 1200, height: 400, quality: 80 },
  // Avatar
  avatar: { width: 200, height: 200, quality: 75 },
  avatarSmall: { width: 48, height: 48, quality: 70 },
  // Catálogo producto
  productThumb: { width: 300, height: 300, quality: 75 },
  productFull: { width: 800, height: 600, quality: 80 },
} as const;

