// src/lib/quick-replies.ts
// Chips de respuestas rápidas para la interacción Mayorista <-> Minorista en MiLocal.ar

export interface QuickReply {
  id: string;
  label: string;
  template: string;
  category: 'stock' | 'payment' | 'delivery' | 'general';
}

export const QUICK_REPLIES: QuickReply[] = [
  {
    id: 'stock-ok',
    label: 'Stock Listo',
    template: '¡Hola! Te confirmo que tenemos el stock reservado de tu pedido listo para retirar.',
    category: 'stock'
  },
  {
    id: 'payment-cbu',
    label: 'Enviar CBU/Alias',
    template: 'Hola. Podés abonar tu reserva mediante transferencia bancaria. Alias: {payment_alias} | CUIT: {payment_cuit} | CBU: {payment_cbu}. Al finalizar, cargá el comprobante desde la app.',
    category: 'payment'
  },
  {
    id: 'delivery-dispatch',
    label: 'Despachado',
    template: '¡Hola! Tu reserva ha sido despachada y está en camino a tu comercio. En breve el repartidor estará en tu zona.',
    category: 'delivery'
  },
  {
    id: 'pickup-address',
    label: 'Dirección de Retiro',
    template: 'Hola. Podés retirar tu pedido en nuestro depósito ubicado en: {wholesaler_address}. Nuestro horario de atención es de lunes a viernes de 8:00 a 18:00 hs.',
    category: 'general'
  },
  {
    id: 'delay-notice',
    label: 'Aviso Demora',
    template: 'Estimado cliente, tenemos una pequeña demora en la preparación de tu pedido. Te avisaremos apenas esté listo para su entrega/retiro. Disculpá las molestias.',
    category: 'general'
  }
];

/**
 * Reemplaza variables dinámicas en el template de respuesta rápida
 */
export function formatQuickReply(
  template: string,
  variables: {
    payment_alias?: string;
    payment_cbu?: string;
    payment_cuit?: string;
    wholesaler_address?: string;
    [key: string]: string | undefined;
  }
): string {
  let text = template;
  Object.entries(variables).forEach(([key, val]) => {
    if (val !== undefined) {
      text = text.replace(new RegExp(`{${key}}`, 'g'), val);
    }
  });
  return text;
}

