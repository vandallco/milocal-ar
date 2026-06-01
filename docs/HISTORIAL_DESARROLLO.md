# Historial de Desarrollo y Documentaci�n del Sistema - MiLocal.ar

Este documento consolida la arquitectura t�cnica, los m�dulos clave y la infraestructura implementada en el proyecto **MiLocal.ar**, incluyendo aquellas funcionalidades que no fueron registradas formalmente en las fases de desarrollo anteriores.

---

## 1. Fase 11.5 - Integraci�n WhatsApp Business API

El sistema cuenta con un motor robusto de integraci�n con la **API de la nube de Meta (WhatsApp Business API)** para notificaciones transaccionales y flujos automatizados.

### Arquitectura y Flujo
- **Endpoint de Entrada (Webhook)**: Ubicado en `src/app/api/webhooks/whatsapp/route.ts` (y re-exportado en `src/app/api/whatsapp/webhook/route.ts`), recibe eventos de Meta (mensajes entrantes, confirmaciones de entrega y lectura).
- **Cola de Mensajes (Queue)**: Implementada en `src/lib/whatsapp-queue.ts`. Permite encolar los mensajes salientes para procesarlos as�ncronamente a trav�s de crons (`/api/cron/process-whatsapp-queue` y `/api/cron/cleanup-whatsapp-queue`), garantizando la entrega incluso ante ca�das temporales del API de Meta.
- **Ruteo de Mensajes**: En `src/lib/whatsapp-routing.ts`. Mapea los mensajes entrantes hacia el Bot de atenci�n interactivo (Fases 10-14), derivando a chats humanos o disparando flujos de respuestas r�pidas (`src/lib/quick-replies.ts`).

### Mecanismos de Robustez
- **Deduplicaci�n (`src/lib/whatsapp-dedup.ts`)**: Filtra mensajes duplicados que Meta pueda re-enviar debido a reintentos de red, registrando hashes de mensajes procesados en Upstash Redis.
- **Rate Limiting (`src/lib/whatsapp-rate-limiter.ts`)**: Controla que el env�o de mensajes no sature las cuotas del tier asignado por Meta por n�mero telef�nico.
- **Plantillas y Utilidades (`src/lib/whatsapp-templates.ts`, `src/lib/whatsapp-utils.ts`)**: Facilitan el renderizado de mensajes con formato interactivo (botones, negritas) y limpian los n�meros telef�nicos al formato internacional (ej. `549...`).

### Variables de Entorno Requeridas
```env
WHATSAPP_VERIFY_TOKEN=tu_token_de_verificacion_webhook
WHATSAPP_PHONE_NUMBER_ID=id_del_telefono_emisor
WHATSAPP_ACCESS_TOKEN=token_acceso_permanente_meta
WHATSAPP_APP_SECRET=secreto_de_la_app_meta
```

---

## 2. M�dulos de Seguridad y Resiliencia

### Motores de Validaci�n y Control
- **Motor de Seguridad en Checkout (`src/lib/security-engine.ts`)**:
  - Funci�n: `runCheckoutSecurityCheck(retailerId, cartItems)`.
  - Prop�sito: Analiza anomal�as en el carrito, comportamientos sospechosos (ej. r�fagas de pedidos id�nticos) y riesgos de fraude antes de proceder al checkout de Mercado Pago.
- **Moderaci�n de Datos de Contacto (`src/lib/moderation-validation.ts`)**:
  - Funci�n: Validaciones basadas en `ANTI_LEAK_REGEX`.
  - Prop�sito: Filtra y bloquea intentos de compartir n�meros telef�nicos, direcciones de email o URLs externas en campos p�blicos (como la descripci�n del perfil), mitigando la elusi�n de la plataforma.
- **Gesti�n de Sesi�n e Inactividad (`src/lib/session-manager.ts` & `src/hooks/use-session-countdown.ts`)**:
  - Controla el tiempo de vida de la sesi�n activa en el cliente.
  - El hook de React muestra una cuenta regresiva visual y alertas de inactividad antes de desloguear al usuario para evitar secuestro de sesi�n f�sica.

### Resiliencia del Servidor
- **Wrapper de Server Actions (`src/lib/server-action-wrapper.ts`)**:
  - HOF: `withErrorHandling(actionFn, options)`.
  - Prop�sito: Captura errores no controlados, genera logs estructurados en el servidor y retorna respuestas estandarizadas al cliente sin exponer stack traces sensibles.
- **Utilidades de Resiliencia (`src/lib/server-resilience.ts`)**:
  - Implementa patrones como reintentos autom�ticos (`withRetry`), disyuntores (Circuit Breakers) y fallbacks r�pidos para servicios de terceros (como AFIP o Mercado Pago).
- **Monitoreo de Errores (Sentry)**:
  - Archivos: `sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`.
  - Captura y reporta excepciones no manejadas en producci�n hacia Sentry de forma segmentada por tipo de runtime.
- **Estrategia de Cach� (`src/lib/cache-strategy.ts`)**:
  - Define pol�ticas de almacenamiento en Upstash Redis para cat�logos y b�squedas r�pidas, incluyendo estrategias stale-while-revalidate (SWR) y purgas de cach� mediante tags de invalidaci�n.

---

## 3. M�dulos de Negocio y Notificaciones

- **Motor de Env�os por Zonas (`src/lib/shipment-engine.ts`)**:
  - Funci�n: `calculateShippingCost(wholesalerId, provinceId, subtotal)`.
  - Prop�sito: Calcula din�micamente los costos de reparto del mayorista hacia la provincia del minorista aplicando reglas de negocio y env�os gratis configurados.
- **Motor de Notificaciones (`src/lib/notification-engine.ts` y `src/lib/notification-generator.ts`)**:
  - Gestiona el ciclo de vida de las alertas transaccionales (Pedidos, Facturas, Mensajes de chat).
  - Env�a notificaciones Push simuladas y notificaciones prioritarias por WhatsApp de manera concurrente.
- **Carrito de Zustand (`src/store/useCartStore.ts`)**:
  - Almacena de forma persistente en el cliente (localStorage) el estado del carrito de compras multi-vendedor con soporte para ofertas rel�mpago.
- **Validaci�n de Uploads (`src/lib/upload-validation.ts`)**:
  - Valida el tama�o de los archivos, extensiones y tipos mime de las im�genes subidas al storage de Supabase (ej. logos de tiendas, fotos de productos).
- **Sanitizaci�n de Inputs (`src/lib/sanitize.ts`)**:
  - Limpia cadenas de texto para evitar ataques de Cross-Site Scripting (XSS) e inyecci�n de HTML en campos de texto enriquecidos.
- **Proxy Inverso (`src/proxy.ts`)**:
  - Configuraci�n para redirigir tr�fico o enmascarar URLs de APIs externas en desarrollo local.

---

## 4. P�ginas de Admin y P�blicas No Registradas

### Panel de Administraci�n (`src/app/admin/`)
- `/admin/monitoreo`: Dashboard en tiempo real que mide la salud del sistema, consumo de APIs de Upstash/Meta, latencia de base de datos e integridad del modelo de datos.
- `/admin/creditos`: Interfaz para validar comprobantes de transferencias y acreditar saldo de cr�ditos publicitarios manualmente a los mayoristas.
- `/admin/configuracion`: ABM de variables globales de la plataforma (ej. comisi�n base 0.5%, costo del pack publicitario).

### P�ginas P�blicas (`src/app/`)
- `/privacidad` y `/terminos`: T�rminos de condiciones legales requeridos para la indexaci�n y validaci�n de la app en las tiendas de Meta/Google.
- `/t/[id]`: Rutas de redirecci�n corta con tracking de clics para campa�as de marketing en WhatsApp.

---

## 5. Infraestructura y Despliegue

El proyecto cuenta con gu�as de infraestructura detalladas en la carpeta `docs/`:
- **Cloudflare (`docs/CLOUDFLARE_SETUP.md`)**: Configuraci�n de DNS, reglas de cach�, mitigaci�n de ataques DDoS y WAF para proteger el dominio `milocal.ar`.
- **Backups (`docs/DATABASE_BACKUP.md`)**: Scripting y automatizaci�n de respaldos diarios de la base de datos PostgreSQL de Supabase en buckets S3 externos.
- **Staging (`docs/STAGING_SETUP.md`)**: Instrucciones para levantar un entorno id�ntico a producci�n para control de calidad.
- **Post-Deploy (`INSTRUCCIONES_POST_DEPLOY.md`)**: Tareas post-despliegue como sincronizaci�n geogr�fica, validaci�n de variables de entorno y chequeos del linter de producci�n.
- **Vercel (`vercel.json`)**: Configuraci�n de cabeceras de seguridad, redirecciones y la programaci�n cron de las tareas recurrentes del sistema.
