import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { Ratelimit } from '@upstash/ratelimit';
import { redis } from '@/lib/redis';
import { Role } from '@prisma/client';

// Configuración de rate limiting por IP para visitas a páginas específicas (máx 5 visitas por hora por IP y por página)
const visitRateLimit = redis ? new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, '1 h'),
  analytics: true,
  prefix: '@upstash/ratelimit/visita_tienda',
}) : null;

export async function POST(request: NextRequest) {
  try {
    const { pageId } = await request.json();

    if (!pageId) {
      return NextResponse.json({ error: "pageId es requerido" }, { status: 400 });
    }

    const page = await prisma.mayoristaPage.findUnique({
      where: { id: Number(pageId) },
      include: { user: true }
    });

    if (!page) {
      return NextResponse.json({ error: "Tienda no encontrada" }, { status: 404 });
    }

    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    const rateLimitKey = `visita:${pageId}:${ip}`;

    let isAllowed = true;

    if (visitRateLimit) {
      try {
        const { success } = await visitRateLimit.limit(rateLimitKey);
        isAllowed = success;
      } catch (err) {
        console.error("[RateLimit] Falló rate limit de visitas:", err);
        isAllowed = true; // Bypass ante fallos de Redis
      }
    }

    if (!isAllowed) {
      return NextResponse.json({ 
        success: false, 
        message: "Visita ya registrada recientemente" 
      }, { status: 429 });
    }

    // Obtener sesión del usuario si está logueado
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id || null;
    const userRole = session?.user?.role || null;

    // Incrementar visitas de forma atómica y registrar evento de analíticas en transacción
    await prisma.$transaction(async (tx) => {
      // 1. Incrementar contador en MayoristaPage
      await tx.mayoristaPage.update({
        where: { id: Number(pageId) },
        data: { visitCount: { increment: 1 } }
      });

      // 2. Registrar evento en AnalyticsEvent
      await tx.analyticsEvent.create({
        data: {
          eventType: 'VISITA_PAGINA',
          entityType: 'MayoristaPage',
          entityId: String(pageId),
          userId: userId,
          userRole: userRole ? (userRole as Role) : null,
          metadata: {
            ip,
            slug: page.slug
          }
        }
      });

      // 3. Opcional: Crear una notificación en la base de datos para el mayorista
      await tx.notification.create({
        data: {
          userId: page.userId,
          type: 'VISITA_PAGINA',
          title: '�Y"^ Nueva Visita en tu Tienda',
          message: `Tu página comercial "${page.user.storeName}" recibió una visita.`,
          priority: 'LOW',
          sentVia: 'in_app'
        }
      });
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Error interno del servidor" }, { status: 500 });
  }
}

