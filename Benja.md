# Especificaci�n Funcional y Arquitectura del Sistema: Benja (MiLocal.ar)

Este documento detalla todas las funcionalidades del sistema **Benja** (basado en la plataforma **MiLocal.ar**), integrando las capacidades actuales desarrolladas con los nuevos requerimientos solicitados para la interacci�n v�a WhatsApp, flujos de compra/reserva minorista, gesti�n de inventario mayorista y automatizaci�n del administrador.

---

## 1. Visi�n General de la Plataforma

**Benja** es una plataforma h�brida que conecta a vendedores mayoristas, distribuidores y comercios por cantidad con minoristas y consumidores finales. A trav�s de un canal �gil integrado con WhatsApp Business API y una aplicaci�n web/m�vil optimizada, los usuarios pueden descubrir ofertas del d�a, realizar compras con localizaci�n por GPS y concretar transacciones con cobro de comisi�n integrado para la administraci�n.

---

## 2. Experiencia del Minorista y Consumidor Final

El flujo de cara al cliente final est� dise�ado para ser directo, comenzando desde el chat cotidiano de WhatsApp y derivando a experiencias web interactivas y geolocalizadas.

### A. Canal de WhatsApp Interactivo
* **Interacci�n Inicial:** El usuario minorista o consumidor final env�a un mensaje de texto (ej. *"ofertas"*, *"ver ofertas"*, o cualquier saludo) al n�mero propio de WhatsApp de la aplicaci�n.
* **Respuesta Automatizada:** El bot integrado responde autom�ticamente con las **ofertas destacadas del d�a o de la semana** en formato enriquecido (lista de ofertas cortas con detalles esenciales).
* **Derivaci�n a la App:** Cada oferta o el mensaje de bienvenida incluye un enlace �nico de redirecci�n corta (utilizando la ruta `/t/[id]`) que lleva al usuario directamente a la aplicaci�n web, pre-filtrando la informaci�n seg�n su interacci�n.

### B. M�dulos de Visualizaci�n en la Aplicaci�n
Una vez que el usuario ingresa a la aplicaci�n (derivado de WhatsApp o de forma directa), se le presentan tres secciones principales y claras de navegaci�n:

1. **Ofertas del D�a o Flash:**
   * Despliega las ofertas rel�mpago con l�mite de tiempo o stock reducido de alta rotaci�n.
   * Dise�ado con un sistema de cuenta regresiva (countdown) y alertas de escasez para incentivar la compra impulsiva.
2. **Ofertas por Cercan�a (con o sin reparto):**
   * Utiliza la ubicaci�n GPS del dispositivo m�vil del usuario para ordenar de menor a mayor distancia las ofertas disponibles.
   * Muestra de forma expl�cita si el vendedor cuenta con servicio de reparto (delivery/env�o a domicilio) o si es �nicamente para retiro en local f�sico (*take away*).
   * Se integra con el *Motor de Env�os por Zonas* para calcular el costo adicional del reparto en tiempo real si corresponde.
3. **Categor�as de Ofertas Generales:**
   * Un cat�logo completo y estructurado donde se listan todas las ofertas vigentes de la plataforma.
   * Cuenta con filtros avanzados por categor�as de productos (alimentos, bebidas, limpieza, tecnolog�a, etc.), rango de precios y disponibilidad de stock.

### C. Pasarela de Pagos y Reserva
* **Acciones Disponibles:** El cliente puede optar por:
  * **Reservar el producto:** Asegura el precio y el stock para retirarlo y abonarlo en persona.
  * **Comprar directamente:** Paga en l�nea usando la aplicaci�n como pasarela de pago.
* **Integraci�n de Pagos:** Conectado con **Mercado Pago** (u otras plataformas de pago locales).
* **Monetizaci�n (Comisi�n del Administrador):** El due�o de la aplicaci�n cobra de forma autom�tica una **comisi�n del 0.5% sobre la venta total** de cada transacci�n al vendedor. El sistema deduce este porcentaje al procesar el pago o lo acumula como saldo deudor en la cuenta del vendedor dentro del sistema.

---

## 3. Experiencia del Mayorista, Distribuidor o Vendedor por Cantidad

El sistema proporciona herramientas robustas para que los vendedores gestionen su cat�logo a gran escala y maximicen la visibilidad de sus productos.

### A. Gesti�n de Inventario y Cat�logo
* **Carga Individual:** Formulario intuitivo paso a paso para dar de alta productos, especificando stock, precios por volumen, fotos y descripciones detalladas.
* **Carga Masiva (Archivos CSV):** Plantilla descargable que permite subir o actualizar cientos de productos en lote con un solo clic. El procesador valida la integridad de los datos (precios correctos, campos obligatorios, categor�as existentes) antes de impactar en la base de datos.
* **P�gina P�blica del Mayorista:** 
  * Cada vendedor cuenta con una p�gina web p�blica personalizada (ej: `milocal.ar/mayorista/[nombre-tienda]`).
  * Los minoristas o consumidores finales pueden ingresar a este perfil p�blico para ver todo su portafolio de productos.
  * Los clientes pueden enviar ofertas directas o realizar pedidos dentro de esta p�gina filtrando por categor�as, disponibilidad de stock o �tems espec�ficos.

### B. Distribuci�n y Visibilidad de Ofertas del Mayorista
Las ofertas y productos cargados por el mayorista se distribuyen autom�ticamente en los distintos canales del sistema:
* **Canal de WhatsApp:** Si el mayorista contrata o programa sus productos como "Ofertas del D�a", estas ser�n las que el bot responder� de forma prioritaria en el flujo de WhatsApp a los usuarios de su zona.
* **Ofertas Flash o del D�a:** Publicaci�n destacada en la portada principal de la app para capturar tr�fico masivo.
* **Geolocalizaci�n por GPS:** Sus productos se muestran prioritariamente a los usuarios minoristas que se encuentren f�sicamente cerca de su zona de operaciones o dep�sitos.
* **Categor�as de Productos:** Inclusi�n indexada y categorizada de todos sus art�culos en el buscador general de la plataforma.

---

## 4. Panel de Administraci�n y Autonom�a del Sistema

El sistema est� dise�ado para requerir el m�nimo esfuerzo de mantenimiento operativo, gestion�ndose de manera aut�noma y ofreciendo an�lisis detallados en tiempo real.

### A. Dashboard de Administraci�n Centralizado
El administrador dispone de un panel exclusivo con control total sobre la plataforma:
* **Estad�sticas Generales:** 
  * Volumen total de ventas transaccionadas (GMV).
  * Comisiones recaudadas (0.5% por venta).
  * Cantidad de usuarios activos, mayoristas registrados y ofertas publicadas.
  * Tasas de entrega y lectura de mensajes de WhatsApp.
* **Estad�sticas Particulares:**
  * Desglose de rendimiento por vendedor (mayorista con m�s ventas, mayor facturaci�n, productos m�s populares).
  * Comportamiento del consumidor (ofertas con m�s clics, efectividad de compra por cercan�a).
* **Gesti�n de Cr�ditos y Configuraci�n:**
  * ABM de variables globales de la plataforma (ej. porcentaje de comisi�n base, costos publicitarios).
  * Aprobaci�n y validaci�n manual/autom�tica de transferencias bancarias para cargar saldo publicitario a mayoristas.

### B. Autonom�a y Auto-resoluci�n de Conflictos (Resiliencia)
Para que el administrador pueda manejar la app solo y que esta sea autogestionable, se implementan m�dulos automatizados de resoluci�n de errores y protecci�n:
1. **Deduplicaci�n de WhatsApp:** Evita que Meta reenv�e mensajes repetidos y sature la base de datos o confunda al usuario.
2. **Cola de Mensajer�a con Reintentos As�ncronos:** Si el API de Meta o la conexi�n se caen, la cola (`src/lib/whatsapp-queue.ts`) retiene los mensajes y los procesa de forma aut�noma mediante tareas programadas (crons) en cuanto el servicio se restablece.
3. **Disyuntores (Circuit Breakers) y Reintentos de Pago:** En caso de fallos temporales con Mercado Pago, el sistema reintenta la comunicaci�n o redirige el flujo de manera amigable sin colapsar la experiencia del usuario.
4. **Motor de Seguridad de Checkout:** Analiza fraudes y anomal�as de forma aut�noma antes de enviar al usuario a la pasarela de pagos.
5. **Moderaci�n Autom�tica de Contenido (Anti-Leak):** Filtra enlaces externos, correos y tel�fonos en las descripciones p�blicas usando expresiones regulares avanzadas, impidiendo de forma aut�noma que los usuarios eludan las comisiones de la plataforma.
6. **Monitoreo Autom�tico de Salud (`/admin/monitoreo`):** Sistema interno de autodiagn�stico que vigila la latencia de la base de datos y la salud de las APIs integradas, alertando v�a Sentry e intentando recargar cach�s corruptas de Upstash Redis en segundo plano.

---

## 5. Arquitectura T�cnica y Estructura del C�digo

La plataforma est� construida utilizando tecnolog�as modernas de alta resiliencia y escalabilidad:

### Tecnolog�as Core
* **Framework:** Next.js (App Router) con TypeScript.
* **Base de Datos & Auth:** Supabase (PostgreSQL) con Prisma ORM.
* **Cach� & Rate Limiting:** Upstash Redis.
* **Gesti�n de Estado:** Zustand para persistencia del carrito multi-vendedor en el cliente.
* **Notificaciones e Integraci�n:** WhatsApp Business API, Notificaciones Push y Sentry para monitoreo de logs.

### Estructura de M�dulos Relevantes en el Repositorio
* **`src/app/api/webhooks/whatsapp/route.ts`**: Webhook que recibe y rutea los mensajes entrantes de WhatsApp.
* **`src/lib/whatsapp-queue.ts`**: Cola de procesamiento as�ncrono para env�os masivos e individuales.
* **`src/lib/security-engine.ts`**: Validador de seguridad en el carrito antes de pasar al checkout.
* **`src/lib/moderation-validation.ts`**: Validador del filtro anti-elusi�n y anti-spam en perfiles p�blicos.
* **`src/lib/shipment-engine.ts`**: Motor de l�gica para c�lculo de costos de env�o y distribuci�n.
* **`src/lib/server-resilience.ts`**: Envoltorios de auto-recuperaci�n y reintentos ante fallos de APIs externas.
* **`src/app/admin/monitoreo/`**: Interfaz de control del estado t�cnico e infraestructura para el administrador.
