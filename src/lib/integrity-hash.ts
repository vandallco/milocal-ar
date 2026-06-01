"use server";

interface OrderItemHash {
  productId: string;
  quantity: number;
  unitPrice: number;
}

interface OrderHashData {
  orderId: string;
  retailerId: string;
  wholesalerId: string;
  totalAmount: number | string;
  paymentType: string;
  discountAmount?: number;
  couponCode?: string | null;
  items: OrderItemHash[];
}

/**
 * Genera un hash SHA-256 para asegurar la integridad de una orden.
 * Retorna un string hexadecimal de 64 caracteres.
 */
export async function generateOrderHash(data: OrderHashData): Promise<string> {
  const itemsString = data.items
    .map(i => `${i.productId}:${i.quantity}:${i.unitPrice}`)
    .join(',');

  const couponPart = data.couponCode ? `${data.discountAmount || 0}:${data.couponCode}` : '0:none';
  const rawString = `${data.orderId}|${data.retailerId}|${data.wholesalerId}|${data.totalAmount}|${data.paymentType}|${couponPart}|${itemsString}`;

  const encoder = new TextEncoder();
  const textData = encoder.encode(rawString);
  const hashBuffer = await crypto.subtle.digest('SHA-256', textData);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

  return hashHex;
}

/**
 * Verifica si los datos actuales de una orden coinciden con el hash almacenado.
 */
export async function verifyOrderHash(
  orderId: string, 
  storedHash: string | null, 
  orderData: OrderHashData
): Promise<{ valid: boolean; currentHash: string }> {
  if (!storedHash) {
    return { valid: false, currentHash: '' };
  }

  const currentHash = await generateOrderHash(orderData);
  
  return {
    valid: currentHash === storedHash,
    currentHash
  };
}

