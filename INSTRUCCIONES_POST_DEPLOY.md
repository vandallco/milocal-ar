# ?? Gu�a Post-Despliegue - MiLocal.Ar

Esta gu�a contiene los pasos necesarios para conectar tu base de datos remota y configurar las llaves de seguridad en Vercel.

---

## PASO 1: Configurar Base de Datos en Supabase

1. Ve a [Supabase](https://supabase.com) ? **New Project**.
2. **Nombre**: `milocal-ar-production`
3. **Regi�n**: `South America (S�o Paulo)` - vital para baja latencia en Argentina.
4. **Password**: Genera una segura y **gu�rdala bien**.
5. Una vez creado el proyecto, ve a **Project Settings** ? **Database**.
6. En **Connection string**, selecciona **URI** y copia la URL.
   - *Nota*: Debe terminar en `?pgbouncer=true` si usas el modo pooler (puerto 6543).

---

## PASO 2: Preparar la DB Remota (desde tu terminal local)

Ejecuta estos dos comandos en tu computadora para crear las tablas e inicializar los datos b�sicos:

### 2.1 - Crear Tablas
```bash
DATABASE_URL="[TU_URL_DE_SUPABASE]" npx prisma db push
```

### 2.2 - Inicializar Configuraci�n (Seed)
Tienes dos opciones:

**Opci�n A: Solo Configuraci�n (Recomendado para producci�n real)**
```bash
DATABASE_URL="[TU_URL_DE_SUPABASE]" npx tsx prisma/seed-production.ts
```

**Opci�n B: Con Datos Demo (Usuarios, productos y pedidos de prueba)**
```bash
DATABASE_URL="[TU_URL_DE_SUPABASE]" npx tsx prisma/seed.ts
```

---

## PASO 3: Configurar Variables de Entorno en Vercel

1. Ve a [Vercel Dashboard](https://vercel.com) ? Proyecto **ofertar** ? **Settings** ? **Environment Variables**.
2. Agrega las siguientes variables para los entornos **Production**, **Preview** y **Development**:

| Variable | Valor sugerido / Instrucci�n |
|----------|-----------------------------|
| `DATABASE_URL` | La URL de Supabase del Paso 1. |
| `NEXTAUTH_URL` | `https://ofertar-one.vercel.app` |
| `NEXTAUTH_SECRET` | Generar con: `openssl rand -base64 32` |
| `GEMINI_API_KEY` | Tu API Key de Google AI Studio. |

3. Haz clic en **Save**.

---

## PASO 4: Redeploy y Verificaci�n

1. Ve a la pesta�a **Deployments** en Vercel.
2. En tu �ltimo despliegue, haz clic en los **3 puntos (...)** y selecciona **Redeploy**.
3. Una vez finalizado, abre [https://ofertar-one.vercel.app](https://ofertar-one.vercel.app).

### Checklist de verificaci�n:
- [ ] La p�gina carga sin errores 500.
- [ ] Puedes acceder (usa `/logindemo` si usaste el Seed de la Opci�n B).
- [ ] El cat�logo muestra productos.
- [ ] **MiLocal Habla**: Prueba diciendo "�Qu� ten�s en oferta?" para verificar la IA de Gemini.

---

## Soporte T�cnico (AntiGravity)
He dejado los siguientes archivos listos para tu referencia:
- `migration_full.sql`: Listado completo de comandos SQL generados.
- `prisma/seed-production.ts`: Script de inicializaci�n m�nima.
