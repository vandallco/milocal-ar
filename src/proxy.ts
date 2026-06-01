import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import { apiRateLimit, webhookRateLimit, authRateLimit } from "./lib/ratelimit";
import { logger } from "./lib/logger";

// A-04: CSRF_SECRET obligatorio en producción (o fallback a NEXTAUTH_SECRET)
if (process.env.NODE_ENV === 'production' && !process.env.CSRF_SECRET && !process.env.NEXTAUTH_SECRET) {
  throw new Error('FATAL: Ni CSRF_SECRET ni NEXTAUTH_SECRET están definidos en producción.');
}

/**
 * PROXY (Ex-Middleware) - Next.js 16
 * Maneja seguridad, rate limiting y redirecciones por rol.
 */
export default withAuth(
  async function proxy(req) {
    const requestId = crypto.randomUUID();
    const { token } = req.nextauth;
    const { pathname } = req.nextUrl;
    const cookieNames = Array.from(req.cookies.getAll()).map(c => `${c.name}=${c.value.substring(0, 10)}...`);
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[Proxy Debug] Path: ${pathname}, HasToken: ${!!token}`);
    }

    const responseHeaders = new Headers(req.headers);
    responseHeaders.set("x-request-id", requestId);

    const logCtx = {
      requestId,
      path: pathname,
      userId: token?.id,
      role: token?.role,
      method: req.method,
    };

    // === RATE LIMITING ===
    const isWebhook = pathname.startsWith("/api/webhooks");
    const isAuth = pathname.startsWith("/api/auth");
    const isGeneralApi = pathname.startsWith("/api/") && !isWebhook && !isAuth;

    if (isGeneralApi || isWebhook || isAuth) {
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
      const identifier = token?.id as string || ip || "anonymous";
      
      let limiter = apiRateLimit;
      if (isWebhook) {
        limiter = webhookRateLimit;
      } else if (isAuth) {
        limiter = authRateLimit;
      }

      const { success, limit, reset, remaining } = await limiter.limit(identifier);

      if (!success) {
        return new NextResponse(
          JSON.stringify({ 
            error: "Too many requests", 
            retryAfter: Math.ceil((reset - Date.now()) / 1000) 
          }),
          { 
            status: 429, 
            headers: { 
              "Content-Type": "application/json",
              "X-RateLimit-Limit": limit.toString(),
              "X-RateLimit-Remaining": remaining.toString(),
              "X-RateLimit-Reset": reset.toString(),
            } 
          }
        );
      }
    }

    // === RUTAS P�sBLICAS ===
    const publicPaths = ["/login", "/register", "/logindemo", "/offline", "/api/auth", "/api/webhooks", "/api/health", "/api/debug-auth", "/api/session-check"];
    const isPublic = publicPaths.some((p) => pathname.startsWith(p));

    if (isPublic) {
      return NextResponse.next();
    }

    // === DEMO / SIN TOKEN ===
    if (!token) {
      if (process.env.NODE_ENV === 'production') {
        logger.warn("Acceso denegado: Usuario sin sesión en producción", logCtx);
        return NextResponse.redirect(new URL("/login", req.url));
      }
      return NextResponse.next({
        request: { headers: responseHeaders }
      });
    }

    // === CONTROL DE SESI�"N POR INACTIVIDAD ===
    const { checkAndUpdateSession } = await import("@/lib/session-manager");
    const sessionCheck = await checkAndUpdateSession(
      token.id as string,
      token.role as string,
      token.jti as string || token.id as string,
      req.nextUrl.origin
    );
    if (!sessionCheck.valid) {
      logger.warn(`Sesión expirada por inactividad para el usuario: ${token.id}`, logCtx);
      return NextResponse.redirect(new URL("/login?reason=session_expired", req.url));
    }

    // === PERFIL INCOMPLETO ===
    const isIncomplete = token.city === "Sin configurar" || !token.city;
    const isCompletePath = pathname.startsWith("/complete-profile");

    if (isIncomplete && !isCompletePath) {
      return NextResponse.redirect(new URL("/complete-profile", req.url));
    }

    const role = token.role as string;

    // === VERIFICACI�"N DE MFA ===
    const isMfaEnabled = !!token.mfaEnabled;
    const isMfaVerified = !!token.mfaVerified;
    const isVerifyMfaPage = pathname.startsWith("/verify-mfa");

    if (isMfaEnabled && !isMfaVerified && !isVerifyMfaPage && (role === "MAYORISTA" || role === "ADMIN")) {
      return NextResponse.redirect(new URL("/verify-mfa", req.url));
    }

    // === LISTA DE ESPERA ===
    const isWaitlisted = !!token.isWaitlisted;
    const isWaitlistPage = pathname.startsWith("/proximamente");

    if (isWaitlisted && !isWaitlistPage && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/proximamente", req.url));
    }

    if (!isWaitlisted && isWaitlistPage) {
       return NextResponse.redirect(new URL("/", req.url));
    }

    // === PROTECCI�"N POR ROL ===
    const sharedPaths = ["/estadisticas", "/shared", "/notificaciones", "/complete-profile"];
    const isShared = sharedPaths.some((p) => pathname.startsWith(p));

    if (isShared) {
      return NextResponse.next();
    }

    // === REDIRECCIONES MAYORISTA v4/v5 (Simplificación) ===
    if (pathname.startsWith('/mayorista/')) {
      const obsoleteRoutes = ['auditoria', 'wallet', 'logistica', 'pedidos-fabricas', 'clientes', 'facturacion', 'config'];
      const segment = pathname.split('/')[2];
      if (obsoleteRoutes.includes(segment)) {
        if (segment === 'pedidos-fabricas' || segment === 'logistica') {
          return NextResponse.redirect(new URL('/mayorista/pedidos', req.url));
        }
        if (segment === 'config') {
          return NextResponse.redirect(new URL('/shared/profile', req.url));
        }
        if (segment === 'facturacion' || segment === 'wallet') {
          return NextResponse.redirect(new URL('/mayorista/estadisticas', req.url));
        }
        return NextResponse.redirect(new URL('/mayorista', req.url));
      }
    }

    // === REDIRECCIONES MINORISTA v5 (Simplificación) ===
    if (pathname.startsWith('/minorista/')) {
      const obsoleteRoutes = ['pos', 'clientes', 'auditoria', 'inventario', 'facturas', 'proveedores', 'mis-deudas', 'carrito'];
      const segment = pathname.split('/')[2];
      if (obsoleteRoutes.includes(segment)) {
        if (segment === 'mis-deudas' || segment === 'carrito') {
          return NextResponse.redirect(new URL('/minorista/pedidos', req.url));
        }
        return NextResponse.redirect(new URL('/minorista', req.url));
      }
    }

    if (pathname.startsWith("/admin") && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (pathname.startsWith("/fabrica") && role !== "FABRICA") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (pathname.startsWith("/mayorista") && role !== "MAYORISTA") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (pathname.startsWith("/minorista") && role !== "MINORISTA") {
      logger.warn("Acceso denegado: Rol insuficiente", logCtx);
      return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next({
      request: { headers: responseHeaders }
    });
  },
  {
    secret: process.env.NEXTAUTH_SECRET || (() => { throw new Error("FATAL: NEXTAUTH_SECRET must be set in environment"); })(),
    callbacks: {
      authorized: () => true,
    },
  }
);

export const config = {
  matcher: [
    "/admin/:path*",
    "/mayorista/:path*",
    "/minorista/:path*",
    "/fabrica/:path*",
    "/shared/:path*",

    "/estadisticas/:path*",
    "/notificaciones/:path*",
    "/complete-profile/:path*",
    "/api/((?!auth|webhooks).*)",

    // MFA/2FA routes
    "/setup-mfa",
    "/verify-mfa",
  ],
};

