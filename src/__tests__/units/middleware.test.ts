// src/__tests__/units/middleware.test.ts
// NOTA: En Next.js 16, middleware.ts fue renombrado a proxy.ts
// Este test verifica la lógica de protección de rutas y demo mode
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

// Mock de next-auth/middleware para evitar dependencia de JWT real
vi.mock('next-auth/middleware', () => ({
  withAuth: vi.fn((fn: Function) => {
    // Retorna una función que simula el comportamiento de withAuth
    return async (req: NextRequest) => {
      // Simular token según header de test
      const testRole = req.headers.get('x-test-role') || null;
      const testCity = req.headers.get('x-test-city') || 'Salta';
      const testWaitlisted = req.headers.get('x-test-waitlisted') === 'true';
      const token = testRole ? { id: 'user-1', role: testRole, city: testCity, isWaitlisted: testWaitlisted } : null;
      const reqWithAuth = Object.assign(req, { nextauth: { token } });
      return fn(reqWithAuth);
    };
  }),
}));

// Mock de ratelimit para que no falle en tests
vi.mock('@/lib/ratelimit', () => ({
  apiRateLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 10, reset: Date.now() + 60000, remaining: 9 }) },
  webhookRateLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 10, reset: Date.now() + 60000, remaining: 9 }) },
  authRateLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 10, reset: Date.now() + 60000, remaining: 9 }) },
}));

// Mock de logger
vi.mock('@/lib/logger', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() },
}));

// Mock de NextResponse
vi.mock('next/server', async (importOriginal) => {
  const original = await importOriginal<any>();
  return {
    ...original,
    NextResponse: {
      next: vi.fn(() => ({ status: 200, headers: new Map() })),
      redirect: vi.fn((url) => ({ status: 307, headers: new Map([['location', url.toString()]]) })),
      json: vi.fn((body, init) => ({ status: init?.status || 200, json: () => Promise.resolve(body) })),
    }
  };
});

const createMockRequest = (
  method: string,
  path: string,
  options: { role?: string; city?: string; waitlisted?: boolean } = {}
): NextRequest => {
  const url = new URL(`http://localhost:3000${path}`);
  const headers = new Headers();
  if (options.role) headers.set('x-test-role', options.role);
  if (options.city) headers.set('x-test-city', options.city);
  if (options.waitlisted) headers.set('x-test-waitlisted', 'true');

  return new NextRequest(url, { method, headers });
};

describe('Proxy Security Tests (Next.js 16)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('TEST 1: Permite acceso libre a rutas públicas (/login)', async () => {
    // Importar dinámicamente para respetar los mocks
    const proxyModule = await import('@/proxy');
    const proxyFn = proxyModule.default;
    const req = createMockRequest('GET', '/login');
    await proxyFn(req as any, {} as any);
    expect(NextResponse.next).toHaveBeenCalled();
  });

  it('TEST 2: Redirige a /login si no hay sesión en ruta protegida', async () => {
    delete process.env.NEXT_PUBLIC_DEMO_MODE;
    (process.env as any).NODE_ENV = 'production';
    const proxyModule = await import('@/proxy');
    const proxyFn = proxyModule.default;
    const req = createMockRequest('GET', '/minorista/dashboard'); // sin role = sin token
    await proxyFn(req as any, {} as any);
    expect(NextResponse.redirect).toHaveBeenCalled();
    const redirectCall = (NextResponse.redirect as any).mock.calls[0][0];
    expect(redirectCall.toString()).toContain('/login');
  });

  it('TEST 3: Admin puede acceder a /admin con rol ADMIN', async () => {
    const proxyModule = await import('@/proxy');
    const proxyFn = proxyModule.default;
    const req = createMockRequest('GET', '/admin/dashboard', { role: 'ADMIN', city: 'Salta' });
    await proxyFn(req as any, {} as any);
    // No debe redirigir a /
    const redirectCalls = (NextResponse.redirect as any).mock.calls;
    const blockedRedirect = redirectCalls.find((call: any) => call[0].toString().endsWith('/'));
    expect(blockedRedirect).toBeUndefined();
  });

  it('TEST 4: No-admin es redirigido desde /admin a /', async () => {
    const proxyModule = await import('@/proxy');
    const proxyFn = proxyModule.default;
    const req = createMockRequest('GET', '/admin/dashboard', { role: 'MAYORISTA', city: 'Salta' });
    await proxyFn(req as any, {} as any);
    expect(NextResponse.redirect).toHaveBeenCalled();
    const redirectCall = (NextResponse.redirect as any).mock.calls[0][0];
    expect(redirectCall.toString()).toMatch(/\/$/);
  });
});

