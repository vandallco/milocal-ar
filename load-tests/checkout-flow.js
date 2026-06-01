import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

/**
 * Load Test: Flujo de Checkout - MiLocal.ar
 * Simula usuarios autenticados realizando el flujo de checkout.
 * 
 * REQUISITOS:
 *   - Ejecutar seed antes: npx prisma db seed
 *   - AUTH_TOKEN: JWT de un usuario minorista del seed
 *
 * Ejecutar:
 *   k6 run -e BASE_URL=https://staging.milocal.ar -e AUTH_TOKEN=xxx load-tests/checkout-flow.js
 *
 * Obtener AUTH_TOKEN del seed:
 *   1. Ir a /logindemo en staging
 *   2. Iniciar sesi�n como minorista
 *   3. Abrir DevTools ? Application ? Cookies ? next-auth.session-token
 *   4. Usar ese valor como AUTH_TOKEN
 */

const checkoutErrors = new Rate('checkout_errors');
const checkoutDuration = new Trend('checkout_duration');

export const options = {
  stages: [
    { duration: '30s', target: 5 },    // Ramp-up: 0 ? 5 usuarios
    { duration: '1m', target: 20 },    // Peak: 20 usuarios durante 1 minuto
    { duration: '30s', target: 10 },   // Ramp-down: 20 ? 10
    { duration: '30s', target: 0 },    // Ramp-down final
  ],
  thresholds: {
    // Checkout debe completarse en menos de 1 segundo el 95% de las veces
    http_req_duration: ['p(95)<1000', 'p(99)<3000'],
    // Menos del 5% de errores en el flujo de checkout
    checkout_errors: ['rate<0.05'],
    checks: ['rate>0.95'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const AUTH_TOKEN = __ENV.AUTH_TOKEN || '';

// Headers comunes para requests autenticados
const authHeaders = {
  headers: {
    'Content-Type': 'application/json',
    'Cookie': AUTH_TOKEN ? `next-auth.session-token=${AUTH_TOKEN}` : '',
  },
};

export default function () {
  // 1. Ver el cat�logo (simulando que el usuario llega al cat�logo)
  const catalogRes = http.get(`${BASE_URL}/minorista`, authHeaders);
  check(catalogRes, {
    'cat�logo carga OK': (r) => r.status === 200,
  });
  checkoutErrors.add(catalogRes.status !== 200);

  sleep(2);

  // 2. Validar oferta antes del checkout (API)
  const validateRes = http.get(`${BASE_URL}/api/checkout/validate?offerId=demo-offer-001&quantity=1`, authHeaders);
  check(validateRes, {
    'validaci�n oferta OK o 404': (r) => r.status === 200 || r.status === 404 || r.status === 400,
  });

  sleep(1);

  // 3. Simular inicio de checkout (con datos de prueba)
  const checkoutStart = Date.now();
  const checkoutRes = http.get(`${BASE_URL}/checkout?offerId=demo-offer-001&quantity=1`, authHeaders);
  const checkoutMs = Date.now() - checkoutStart;

  check(checkoutRes, {
    'checkout carga OK': (r) => r.status === 200 || r.status === 302 || r.status === 307,
    'checkout < 1s': (r) => checkoutMs < 1000,
  });
  checkoutErrors.add(checkoutRes.status >= 500);
  checkoutDuration.add(checkoutMs);

  sleep(3);
}
