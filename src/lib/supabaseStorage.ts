import { createClient } from '@supabase/supabase-js';
import { logger } from '@/lib/logger';

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ufrvsfinspmmzvcqpshs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const supabase = supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

// FIX-46: Tipos MIME permitidos y tamaño máximo
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Motor de Almacenamiento Profesional B2B
 * FIX-46: Validación de tipo MIME y tamaño máximo (5MB) antes de subir a Supabase Storage.
 */
export async function uploadImage(file: File, bucket: string = 'storefronts') {
  // FIX-46: Validar tipo MIME
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new Error(
      `Tipo de archivo no permitido: ${file.type}. Solo se aceptan imágenes (JPEG, PNG, WebP, GIF).`
    );
  }

  // FIX-46: Validar tamaño (máx 5MB)
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `El archivo supera el límite de 5MB. Tamaño actual: ${(file.size / 1024 / 1024).toFixed(2)}MB.`
    );
  }

  if (!supabaseKey || !supabase) {
    logger.warn("Supabase Key faltante. Simulando subida local para Demo.");
    return "/images/placeholder-uploaded.jpg";
  }

  // FIX-46: Nombre de archivo seguro �?" basado en UUID para evitar path traversal
  const extMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };
  const safeExt = extMap[file.type] || 'jpg';
  const safeFileName = `${crypto.randomUUID()}.${safeExt}`;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(safeFileName, file, {
      contentType: file.type, // FIX-46: Forzar content-type correcto
      upsert: false
    });

  if (error) {
    logger.error("Error subiendo imagen a Supabase:", error);
    throw new Error("Fallo en la subida al Storage.");
  }

  const { data: { publicUrl } } = supabase.storage
    .from(bucket)
    .getPublicUrl(safeFileName);

  return publicUrl;
}

