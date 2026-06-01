import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

/**
 * Load Test: Navegaci�n de Ofertas - MiLocal.ar
 * Simula usuarios navegando el cat�logo de ofertas (ruta p�blica).
 * 
 * Ejecutar:
 *   k6 run load-tests/offers-browse.js
 *   k6 run -e BASE_URL=https://staging.milocal.ar load-tests/offers-browse.js
 */

const errorRate = new Rate('errors');
const responseTime = new Trend('response_time');

export const options = {
  stages: [
    { duration: '30s', target: 10 },   // Ramp-up: 0 ? 10 usuarios en 30s
    { duration: '1m', target: 50 },    // Peak: 50 usuarios durante 1 minuto
    { duration: '30s', target: 20 },   // Ramp-down parcial: 50 ? 20
    { duration: '30s', target: 0 },    // Ramp-down final: 20 ? 0
  ],
  thresholds: {
    // 95% de las requests deben completarse en menos de 500ms
    http_req_duration: ['p(95)<500', 'p(99)<2000'],
    // Menos del 10% de errores
    errors: ['rate<0.1'],
    // Checks deben pasar en al menos el 90% de los casos
    checks: ['rate>0.90'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  // 1. Homepage del marketplace (p�blica)
  const homeRes = http.get(`${BASE_URL}/marketplace`);
  check(homeRes, {
    'marketplace status 200': (r) => r.status === 200,
    'marketplace response < 500ms': (r) => r.timings.duration < 500,
  });
  errorRate.add(homeRes.status !== 200);
  responseTime.add(homeRes.timings.duration);

  sleep(1);

  // 2. Buscar en el cat�logo
  const searchRes = http.get(`${BASE_URL}/buscar?q=coca+cola`);
  check(searchRes, {
    'b�squeda status 200': (r) => r.status === 200,
    'b�squeda response < 800ms': (r) => r.timings.duration < 800,
  });
  errorRate.add(searchRes.status !== 200);
  responseTime.add(searchRes.timings.duration);

  sleep(1);

  // 3. Ver una tienda p�blica
  const tiendaRes = http.get(`${BASE_URL}/tienda/distribuidora-norte-a`);
  check(tiendaRes, {
    'tienda status OK': (r) => r.status === 200 || r.status === 404, // 404 si slug no existe en test DB
    'tienda response < 1000ms': (r) => r.timings.duration < 1000,
  });
  responseTime.add(tiendaRes.timings.duration);

  sleep(1);

  // 4. Health check de la API
  const healthRes = http.get(`${BASE_URL}/api/health`);
  check(healthRes, {
    'health check OK': (r) => r.status === 200,
  });

  sleep(2);
}
