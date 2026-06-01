import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';

/**
 * Cliente de Mercado Pago Null-Safe
 */
const mpToken = process.env.MP_ACCESS_TOKEN;

if (!mpToken) {
  if (process.env.NODE_ENV === 'production') {
    // En producción es un error crítico
    console.error('ÑO [MercadoPago] MP_ACCESS_TOKEN no está configurado.');
  } else {
    // En desarrollo permitimos continuar con un dummy o null
    console.warn('�s�️ [MercadoPago] MP_ACCESS_TOKEN no configurado. Las transacciones reales fallarán.');
  }
}

// Inicializar configuración (MP SDK requiere un string, aunque sea dummy para no crashear al instanciar)
export const client = new MercadoPagoConfig({ 
  accessToken: mpToken || 'dummy_token' 
});

// Helpers null-safe para exportar
export const mpPreference = mpToken ? new Preference(client) : null;
export const mpPayment = mpToken ? new Payment(client) : null;

export default client;

