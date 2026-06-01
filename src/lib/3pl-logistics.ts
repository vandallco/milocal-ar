import { logger } from './logger';

export interface Location {
  lat: number;
  lng: number;
  address: string;
}

export interface QuoteRequest {
  origin: Location;
  destination: Location;
  weightKg?: number;
}

export interface QuoteResult {
  provider: 'MOOVA' | 'TREGGO' | 'ANDREANI';
  price: number;
  estimatedDeliveryHs: number;
  available: boolean;
}

/**
 * Cotizador 3PL (Fase 3.1 - MiLocal V2)
 * Simula la integración con couriers privados para última milla.
 */
export async function quoteShipping(req: QuoteRequest): Promise<QuoteResult[]> {
  logger.info('[3PL] Cotizando envío', { origin: req.origin.address, destination: req.destination.address });

  // En producción, aquí se haría un fetch() a la API de Moova / Treggo
  // simulamos latencia de red
  await new Promise(r => setTimeout(r, 500));

  // Mock de resultados basados en distancia ficticia
  const basePrice = 3500;
  
  return [
    {
      provider: 'MOOVA',
      price: basePrice + Math.random() * 1000,
      estimatedDeliveryHs: 24,
      available: true
    },
    {
      provider: 'TREGGO',
      price: basePrice + 500 + Math.random() * 1000,
      estimatedDeliveryHs: 48,
      available: true
    }
  ];
}

export async function createShippingOrder(orderId: string, provider: string, payload: any) {
  logger.info(`[3PL] Creando orden de envío con ${provider}`, { orderId });
  // Mock de respuesta de despacho
  return {
    success: true,
    trackingCode: `TRK-${provider.substring(0, 3)}-${Math.floor(Math.random() * 1000000)}`,
    labelUrl: `https://api.${provider.toLowerCase()}.com/labels/${orderId}.pdf`
  };
}

