import { randomBytes, createHmac } from 'crypto';
import { cookies } from 'next/headers';

const CSRF_SECRET = process.env.CSRF_SECRET || process.env.NEXTAUTH_SECRET;
if (!CSRF_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('CSRF_SECRET and NEXTAUTH_SECRET must be configured in production');
}
const ACTUAL_SECRET = CSRF_SECRET || 'milocal_csrf_dev_fallback_123';


/**
 * Genera un token CSRF rotativo basado en la sesión
 */
export async function generateCsrfToken(sessionId: string): Promise<string> {
  const nonce = randomBytes(16).toString('hex');
  const hmac = createHmac('sha256', ACTUAL_SECRET);
  hmac.update(`${sessionId}:${nonce}`);
  const hash = hmac.digest('hex');
  const token = `${nonce}.${hash}`;
  
  const cookieStore = await cookies();
  cookieStore.set('csrf_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/'
  });

  return token;
}

/**
 * Valida un token CSRF provisto en los headers contra la cookie
 */
export async function validateCsrfToken(sessionId: string, providedToken: string): Promise<boolean> {
  if (!providedToken) return false;

  const [nonce, hash] = providedToken.split('.');
  if (!nonce || !hash) return false;

  const hmac = createHmac('sha256', ACTUAL_SECRET);
  hmac.update(`${sessionId}:${nonce}`);
  const expectedHash = hmac.digest('hex');

  const cookieStore = await cookies();
  const storedToken = cookieStore.get('csrf_token')?.value;

  return expectedHash === hash && storedToken === providedToken;
}

