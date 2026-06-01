# Load Tests - MiLocal.ar

Scripts de performance testing con [k6](https://k6.io) para validar que la plataforma soporta la carga prevista antes del lanzamiento.

## Instalaci�n de k6

```bash
# Windows (Chocolatey)
choco install k6

# Windows (winget)
winget install k6 --source winget

# macOS
brew install k6

# Linux (Debian/Ubuntu)
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update && sudo apt-get install k6

# Docker (sin instalaci�n)
docker run --rm -i grafana/k6 run - <load-tests/offers-browse.js
```

## Scripts disponibles

| Script | Descripci�n | Peak VUs | Threshold |
|--------|-------------|----------|-----------|
| `offers-browse.js` | Navegaci�n del cat�logo (p�blico) | 50 VUs | p95 < 500ms |
| `checkout-flow.js` | Flujo de checkout (autenticado) | 20 VUs | p95 < 1000ms |

## Correr tests localmente

### Browse de Ofertas (sin auth)
```bash
# Contra localhost (dev server corriendo)
k6 run load-tests/offers-browse.js

# Contra staging
k6 run -e BASE_URL=https://staging.milocal.ar load-tests/offers-browse.js
```

### Checkout Flow (con auth)
```bash
# 1. Primero obtener el AUTH_TOKEN:
#    ? Ir a /logindemo en staging
#    ? Iniciar sesi�n como minorista
#    ? DevTools ? Application ? Cookies ? buscar 'next-auth.session-token'

# 2. Correr el test
k6 run \
  -e BASE_URL=https://staging.milocal.ar \
  -e AUTH_TOKEN=tu-session-token-aqui \
  load-tests/checkout-flow.js
```

## Interpretar resultados

```
http_req_duration.............: avg=245ms  min=120ms  med=198ms  max=2.1s  p(90)=410ms  p(95)=490ms
```

| M�trica | Significado | Valor esperado |
|---------|-------------|----------------|
| `p(95)` | 95% de las requests terminan en este tiempo | < 500ms (browse) / < 1s (checkout) |
| `p(99)` | 99% de las requests | < 2s (browse) / < 3s (checkout) |
| `errors` | % de requests con error HTTP | < 10% (browse) / < 5% (checkout) |
| `checks` | % de assertions que pasan | > 90% |

### Qu� hacer si `p(95) > 500ms`
1. Revisar queries lentas en Prisma con `prisma.$on('query', ...)`
2. Verificar �ndices en el schema (tabla `Order`, `Offer`, `Inventory`)
3. Revisar cach� de Redis (�est� configurado Upstash?)
4. Verificar Vercel Edge Network latency

### Qu� hacer si `errors > 10%`
1. Revisar logs de Sentry para errores 500
2. Verificar rate limiting (Upstash) no est� bloqueando k6
3. Revisar memory/CPU del servidor en Vercel

## Correr en CI (pre-lanzamiento)

```bash
# En el pipeline de GitHub Actions (antes del go-live)
k6 run \
  --out json=load-test-results.json \
  -e BASE_URL=${{ secrets.STAGING_URL }} \
  load-tests/offers-browse.js
```

> **Nota:** Los tests de k6 NO forman parte del CI normal (son muy costosos en tiempo). 
> Correrlos manualmente antes de un lanzamiento o release importante.
