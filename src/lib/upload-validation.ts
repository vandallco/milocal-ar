const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function validateImageUpload(file: File): Promise<{ valid: true } | { valid: false; error: string }> {
  // 1. Validar tamaño
  if (file.size > MAX_FILE_SIZE) {
    return { 
      valid: false, 
      error: `La imagen supera los 5MB. Tamaño actual: ${(file.size / 1024 / 1024).toFixed(1)}MB` 
    };
  }

  // 2. Validar tipo MIME real por firma de bytes (números mágicos)
  try {
    const buffer = await file.arrayBuffer();
    const arr = new Uint8Array(buffer).subarray(0, 12);
    
    let header = "";
    for (let i = 0; i < arr.length; i++) {
      header += arr[i].toString(16).padStart(2, '0').toUpperCase();
    }

    let mime = "";
    
    // PNG: 89504E470D0A1A0A
    if (header.startsWith("89504E47")) {
      mime = "image/png";
    }
    // JPEG: FFD8FF
    else if (header.startsWith("FFD8FF")) {
      mime = "image/jpeg";
    }
    // GIF: 47494638 ("GIF8")
    else if (header.startsWith("47494638")) {
      mime = "image/gif";
    }
    // WebP: RIFF (52494646) en 0-4 y WEBP (57454250) en 8-12
    else if (header.startsWith("52494646") && header.substring(16, 24) === "57454250") {
      mime = "image/webp";
    }

    if (!mime || !ALLOWED_MIME_TYPES.includes(mime)) {
      return { 
        valid: false, 
        error: `Tipo de archivo no permitido (detectado: ${mime || 'desconocido'}). Usá JPG, PNG, WebP o GIF.` 
      };
    }

    return { valid: true };
  } catch (err) {
    return { valid: false, error: "Error al validar la integridad de la imagen." };
  }
}

