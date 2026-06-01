// src/lib/whatsapp-utils.ts

/**
 * Normaliza un número de teléfono para usar en la API de WhatsApp y enlaces wa.me.
 * Quita caracteres no numéricos y agrega el código de país por defecto si es necesario.
 */
export function normalizePhoneNumber(phone: string): string {
  if (!phone) return "";
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) cleaned = cleaned.substring(1);
  if (!cleaned.startsWith("54") && !cleaned.startsWith("591") && !cleaned.startsWith("595")) {
    cleaned = "54" + cleaned; // Por defecto Argentina
  }
  return cleaned;
}

/**
 * Genera un enlace de redirección a WhatsApp para abrir un chat con un mensaje predefinido.
 */
export function getWhatsAppLink(phone: string, text: string = ""): string {
  const normalized = normalizePhoneNumber(phone);
  const encodedText = encodeURIComponent(text);
  return `https://wa.me/${normalized}${text ? `?text=${encodedText}` : ""}`;
}

