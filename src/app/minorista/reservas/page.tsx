import { redirect } from 'next/navigation';

/**
 * /minorista/reservas ahora redirige a Pedidos con tab=reservas.
 * Las reservas están integradas en la vista unificada de pedidos (Fase 6.1).
 */
export default function ReservasRedirect() {
  redirect('/minorista/pedidos?tab=reservas');
}

