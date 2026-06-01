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
