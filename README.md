# MiLocal.Ar

Plataforma B2B que conecta minoristas, mayoristas y fábricas en Argentina. Marketplace con geolocalización, pagos integrados (MercadoPago), facturación AFIP, y bot de WhatsApp.

## Stack

- **Framework:** Next.js 16 (App Router) + TypeScript 5
- **Base de datos:** PostgreSQL (Supabase) + Prisma ORM
- **Auth:** NextAuth v4 (credentials + OAuth) con MFA
- **Pagos:** MercadoPago + billetera digital + sistema de créditos
- **Notificaciones:** WhatsApp Business API + Web Push + in-app
- **Estilos:** Tailwind CSS 4 + Radix UI + Lucide + Framer Motion
- **Infra:** Vercel + Upstash Redis + Sentry + Cron jobs
- **Testing:** Vitest (unit + integration) + Playwright (E2E) + k6 (load)

## Requisitos

- Node.js 20+
- PostgreSQL (Supabase)
- Redis (Upstash)
- Variables de entorno (ver `.env.example`)

## Instalación

```bash
npm install
cp .env.example .env
# Completar .env con las claves reales
npx prisma generate
npx prisma db push
npm run dev
```

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run lint` | Linting |
| `npm run test:unit` | Tests unitarios |
| `npm run test:e2e` | Tests end-to-end |
| `npm run db:migrate` | Migraciones de DB |
| `npm run db:seed` | Datos de prueba |

## Estructura

```
src/
├── app/          # App Router (páginas, layouts, API routes)
├── components/   # Componentes React reutilizables
├── hooks/        # Custom hooks
├── lib/          # Lógica de negocio, DAL, helpers
├── store/        # Zustand stores
└── styles/       # Design tokens
prisma/           # Schema y seeds
e2e/              # Tests end-to-end
supabase/         # Migraciones SQL
docs/             # Documentación técnica
```

## Roles

- **Minorista:** Descubre ofertas por cercanía, compra y reserva productos
- **Mayorista:** Gestiona catálogo, inventario, ventas y página pública
- **Fábrica:** Distribuye producción, controla stock y analíticas
- **Admin:** Dashboard centralizado, monitoreo, créditos y configuración

## Despliegue

Ver `INSTRUCCIONES_POST_DEPLOY.md` para la guía completa de deploy en Vercel + Supabase.

## 🔒 Seguridad

Este proyecto pasó por una revisión de seguridad dedicada (los fixes están marcados
como `FIX-48` en el código). Medidas implementadas:

### Autenticación y autorización
- **MFA (autenticación multifactor)** en el flujo de acceso (`setup-mfa` / `verify-mfa`).
- **Control de acceso por roles (RBAC)** vía `requireRole()` en cada Server Action sensible.
- **Row Level Security (RLS)** en Supabase, versionada en `supabase/migrations/`
  (`enable_rls.sql`, `phase3_rls_fix.sql`). La autorización se aplica en la base, no solo en la app.

### Cabeceras HTTP de seguridad (`next.config.ts`)
- **Content-Security-Policy** con allowlist explícita y `frame-ancestors 'self'` (anti-clickjacking).
- **HSTS** (`max-age` 1 año, `includeSubDomains`, `preload`) — fuerza HTTPS.
- `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` estricta.
- **Permissions-Policy** que deshabilita cámara, micrófono, USB y Bluetooth (menor superficie de ataque).

### Validación y resiliencia
- **Validación de input con Zod** en las Server Actions (rechazo de datos malformados en el servidor).
- **Rate limiting** (Upstash) en acciones sensibles y en el webhook de pagos (anti fuerza bruta / abuso).
- **Registro de auditoría** de acciones administrativas, con acceso restringido por rol.
- **Secretos por variables de entorno** (nada hardcodeado) y **monitoreo de errores** con Sentry.

> Sección documentada por el autor como parte de su formación en ciberseguridad (perfil SOC / Blue Team).
