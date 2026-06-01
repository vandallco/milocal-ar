import { OrderStatus } from '@prisma/client';

type StatusTransition = {
  from: OrderStatus[];
  to: OrderStatus[];
  who: ('BUYER' | 'SELLER' | 'SYSTEM' | 'MP_WEBHOOK')[];
};

const ALLOWED_TRANSITIONS: StatusTransition[] = [
  { 
    from: ['PENDING_PAYMENT'], 
    to: ['PAYMENT_PROCESSING', 'CANCELLED', 'PAYMENT_FAILED'], 
    who: ['BUYER', 'MP_WEBHOOK'] 
  },
  { 
    from: ['PAYMENT_PROCESSING'], 
    to: ['PAID', 'PAYMENT_FAILED'], 
    who: ['MP_WEBHOOK'] 
  },
  { 
    from: ['PAID'], 
    to: ['CONFIRMED', 'CANCELLED'], 
    who: ['SELLER', 'BUYER'] 
  },
  { 
    from: ['CONFIRMED'], 
    to: ['IN_TRANSIT'], 
    who: ['SELLER'] 
  },
  { 
    from: ['IN_TRANSIT'], 
    to: ['COMPLETADO'], 
    who: ['SELLER', 'BUYER'] 
  },
  { 
    from: ['COMPLETADO'], 
    to: ['REFUND_REQUESTED'], 
    who: ['BUYER'] 
  },
  { 
    from: ['REFUND_REQUESTED'], 
    to: ['REFUNDED', 'COMPLETADO'], 
    who: ['SELLER'] 
  },
  { 
    from: ['CANCELLED'], 
    to: [], 
    who: [] 
  }, // estado terminal
  { 
    from: ['PAYMENT_FAILED'], 
    to: ['PENDING_PAYMENT'], 
    who: ['BUYER'] 
  }, // reintentar pago
  { 
    from: ['REFUNDED'], 
    to: [], 
    who: [] 
  }, // estado terminal
];

export function canTransitionTo(
  currentStatus: OrderStatus,
  newStatus: OrderStatus,
  actor: string
): boolean {
  const transition = ALLOWED_TRANSITIONS.find(
    t => t.from.includes(currentStatus) && t.to.includes(newStatus)
  );
  return transition ? transition.who.includes(actor as any) : false;
}

export function getStatusLabel(status: OrderStatus): string {
  const labels: Record<OrderStatus, string> = {
    PENDING_PAYMENT: 'Esperando pago',
    PAYMENT_PROCESSING: 'Procesando pago',
    PAID: 'Pagado',
    CONFIRMED: 'Confirmado por vendedor',
    IN_TRANSIT: 'En camino',
    CANCELLED: 'Cancelado',
    PAYMENT_FAILED: 'Pago rechazado',
    REFUND_REQUESTED: 'Reembolso solicitado',
    REFUNDED: 'Reembolsado',
    // Estados previos del schema
    PENDING: 'Pendiente',
    ACCEPTED: 'Aceptado',
    SENADO: 'Señado',
    EN_CAMINO: 'En camino',
    EN_LOCAL: 'En local',
    COMPLETADO: 'Completado',
    DISPUTED: 'En disputa',
    pending_minorista: 'Pendiente minorista',
    pending_mayorista: 'Pendiente mayorista',
    confirmed: 'Confirmado',
    rejected: 'Rechazado',
    rated: 'Calificado',
    DELIVERED: 'Completado', // Fallback de compatibilidad
  };
  return labels[status] || status;
}

export function getStatusColor(status: OrderStatus): string {
  const colors: Record<OrderStatus, string> = {
    PENDING_PAYMENT: 'text-yellow-600 bg-yellow-50 border-yellow-200',
    PAYMENT_PROCESSING: 'text-blue-600 bg-blue-50 border-blue-200',
    PAID: 'text-green-600 bg-green-50 border-green-200',
    CONFIRMED: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    IN_TRANSIT: 'text-purple-600 bg-purple-50 border-purple-200',
    CANCELLED: 'text-red-600 bg-red-50 border-red-200',
    PAYMENT_FAILED: 'text-red-600 bg-red-50 border-red-200',
    REFUND_REQUESTED: 'text-orange-600 bg-orange-50 border-orange-200',
    REFUNDED: 'text-gray-500 bg-gray-50 border-gray-200',
    // Estados previos del schema
    PENDING: 'text-yellow-600 bg-yellow-50 border-yellow-200',
    ACCEPTED: 'text-green-600 bg-green-50 border-green-200',
    SENADO: 'text-amber-600 bg-amber-50 border-amber-200',
    EN_CAMINO: 'text-purple-600 bg-purple-50 border-purple-200',
    EN_LOCAL: 'text-teal-600 bg-teal-50 border-teal-200',
    COMPLETADO: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    DISPUTED: 'text-red-600 bg-red-50 border-red-200',
    pending_minorista: 'text-yellow-600 bg-yellow-50 border-yellow-200',
    pending_mayorista: 'text-yellow-600 bg-yellow-50 border-yellow-200',
    confirmed: 'text-green-600 bg-green-50 border-green-200',
    rejected: 'text-red-600 bg-red-50 border-red-200',
    rated: 'text-gray-600 bg-gray-50 border-gray-200',
    DELIVERED: 'text-emerald-600 bg-emerald-50 border-emerald-200', // Fallback de compatibilidad
  };
  return colors[status] || 'text-gray-600 bg-gray-50';
}

