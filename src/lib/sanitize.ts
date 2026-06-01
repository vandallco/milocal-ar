import DOMPurify from 'isomorphic-dompurify';

/**
 * Sanitiza un string eliminando HTML/JS potencialmente peligroso.
 * Usar en TODO campo de texto libre ingresado por usuarios.
 */
export function sanitizeInput(input: string): string {
  if (!input || typeof input !== 'string') return '';
  return DOMPurify.sanitize(input.trim(), {
    ALLOWED_TAGS: [], // Strip ALL HTML tags �?" solo texto plano
    ALLOWED_ATTR: [],
  });
}

/**
 * Sanitiza texto permitiendo algunas safe HTML tags para descripciones.
 */
export function sanitizeRichText(input: string): string {
  if (!input || typeof input !== 'string') return '';
  return DOMPurify.sanitize(input.trim(), {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'br', 'p', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: [],
  });
}

