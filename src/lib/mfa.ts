import crypto from 'crypto';

/**
 * Decodifica una cadena en formato Base32 (según RFC 3548 / 4648).
 */
function base32Decode(base32: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = base32.toUpperCase().replace(/=+$/, '');
  let bits = '';
  for (let i = 0; i < clean.length; i++) {
    const val = alphabet.indexOf(clean[i]);
    if (val === -1) throw new Error('Caracter Base32 inválido');
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    const chunk = bits.substring(i, i + 8);
    if (chunk.length === 8) {
      bytes.push(parseInt(chunk, 2));
    }
  }
  return Buffer.from(bytes);
}

/**
 * Genera una clave secreta en Base32 aleatoria de 16 caracteres (80 bits) y la URI para el QR.
 */
export function generateTOTPSecret(email: string): { secret: string; uri: string } {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let secret = '';
  // 10 bytes aleatorios dan 80 bits de entropía, representados por 16 caracteres base32
  const bytes = crypto.randomBytes(10);
  for (let i = 0; i < bytes.length; i++) {
    secret += alphabet[bytes[i] % 32];
  }

  const label = encodeURIComponent(`MiLocal.ar:${email}`);
  const issuer = encodeURIComponent('MiLocal.ar');
  const uri = `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;

  return { secret, uri };
}

/**
 * Valida un código TOTP de 6 dígitos con respecto a un secreto Base32.
 * Soporta una ventana de tiempo de +/- 30 segundos (tolerancia ante desincronizaciones de reloj).
 */
export function verifyTOTP(secret: string, token: string): boolean {
  try {
    const key = base32Decode(secret);
    const epoch = Math.floor(Date.now() / 1000);
    const timeStep = 30;
    const currentStep = Math.floor(epoch / timeStep);

    // Revisar paso anterior, actual y siguiente (+/- 30 segundos)
    for (let i = -1; i <= 1; i++) {
      const step = currentStep + i;
      const buffer = Buffer.alloc(8);
      
      // Escribir paso de tiempo como 64-bit unsigned integer en Big Endian
      buffer.writeUInt32BE(Math.floor(step / 0x100000000), 0);
      buffer.writeUInt32BE(step % 0x100000000, 4);

      const hmac = crypto.createHmac('sha1', key);
      hmac.update(buffer);
      const hmacResult = hmac.digest();

      // Dynamic Truncation según RFC 4226 / 6238
      const offset = hmacResult[hmacResult.length - 1] & 0xf;
      const code =
        ((hmacResult[offset] & 0x7f) << 24) |
        ((hmacResult[offset + 1] & 0xff) << 16) |
        ((hmacResult[offset + 2] & 0xff) << 8) |
        (hmacResult[offset + 3] & 0xff);

      const otp = (code % 1000000).toString().padStart(6, '0');
      if (otp === token) return true;
    }
    return false;
  } catch (e) {
    console.error('[verifyTOTP Error]', e);
    return false;
  }
}

