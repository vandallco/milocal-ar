import { vi } from 'vitest';

// === ENV ===
process.env.UPSTASH_REDIS_REST_URL = 'http://localhost:8080';
process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';
process.env.MP_ACCESS_TOKEN = 'test-token-mp';
process.env.MP_WEBHOOK_SECRET = 'test-secret-mp';
process.env.NEXTAUTH_SECRET = 'test-secret-nextauth';
process.env.CRON_SECRET = 'test-cron-secret';

// === Redis (lib) ===
vi.mock('@/lib/redis', () => ({
  redis: null,
  getCache: vi.fn(),
  setCache: vi.fn(),
  invalidateCache: vi.fn(),
  CACHE_TTL: 300,
}));

// === Upstash Redis (SDK directo) ===
vi.mock('@upstash/redis', () => ({
  Redis: class MockRedis {
    static fromEnv() { return new MockRedis(); }
    async get() { return null; }
    async set() { return 'OK'; }
    async del() { return 1; }
    async setex() { return 'OK'; }
  },
}));

// === Rate Limit (lib) ===
vi.mock('@/lib/ratelimit', () => ({
  apiRateLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 20, remaining: 19, reset: Date.now() + 60000 }) },
  authRateLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 10, remaining: 9, reset: Date.now() + 60000 }) },
  checkoutRateLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 10, remaining: 9, reset: Date.now() + 60000 }) },
  webhookRateLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 100, remaining: 99, reset: Date.now() + 60000 }) },
  actionLimiter: { limit: vi.fn().mockResolvedValue({ success: true, limit: 100, remaining: 99, reset: Date.now() + 60000 }) },
  chatLimiter: { limit: vi.fn().mockResolvedValue({ success: true, limit: 30, remaining: 29, reset: Date.now() + 60000 }) },
  genDescRateLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 10, remaining: 9, reset: Date.now() + 3600000 }) },
  reservationsCreateLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 10, remaining: 9, reset: Date.now() + 60000 }) },
  offersCreateLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 10, remaining: 9, reset: Date.now() + 60000 }) },
  ordersCreateLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 10, remaining: 9, reset: Date.now() + 60000 }) },
  profileUpdateLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 5, remaining: 4, reset: Date.now() + 60000 }) },
  apiGlobalLimit: { limit: vi.fn().mockResolvedValue({ success: true, limit: 100, remaining: 99, reset: Date.now() + 60000 }) },
  createLimiter: { limit: vi.fn().mockResolvedValue({ success: true, limit: 10, remaining: 9, reset: Date.now() + 60000 }) },
  readLimiter: { limit: vi.fn().mockResolvedValue({ success: true, limit: 30, remaining: 29, reset: Date.now() + 60000 }) },
  authLimiter: { limit: vi.fn().mockResolvedValue({ success: true, limit: 5, remaining: 4, reset: Date.now() + 60000 }) },
  checkRateLimit: vi.fn().mockResolvedValue({ success: true, limit: 10, remaining: 9, reset: Date.now() + 60000 }),
}));

// === Secrets ===
vi.mock('@/lib/secrets', () => ({
  getSecret: vi.fn((key: string) => {
    const map: Record<string, string> = {
      redisUrl: 'http://localhost:8080',
      redisToken: 'test-token',
      cronSecret: 'test-cron-secret',
    };
    return map[key] || null;
  }),
}));

// === MercadoPago SDK ===
vi.mock('mercadopago', () => ({
  MercadoPagoConfig: class {},
  Preference: class { create = vi.fn(); get = vi.fn(); },
  Payment: class { get = vi.fn(); },
}));

// === Next Auth ===
vi.mock('next-auth', () => ({
  getServerSession: vi.fn(),
}));

// === Next Navigation ===
vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => { throw new Error('redirected'); }),
  useRouter: vi.fn(),
  usePathname: vi.fn(),
}));

// === Next Headers ===
vi.mock('next/headers', () => ({
  headers: vi.fn().mockImplementation(() => Promise.resolve({
    get: vi.fn((key: string) => {
      const k = key.toLowerCase();
      if (k === 'x-forwarded-for') return '127.0.0.1';
      if (k === 'x-request-id') return 'test-req-id';
      if (k === 'authorization') return 'Bearer test-cron-secret';
      return null;
    }),
  })),
}));

// === Growth & Province Mocks ===
vi.mock('@/app/actions/growth', () => ({
  awardMilestonePoints: vi.fn(),
}));

vi.mock('@/lib/guards/province-guard', () => ({
  checkProvinceActive: vi.fn().mockResolvedValue({ active: true }),
}));

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

vi.mock('@/lib/moderation-validation', () => ({
  validateProductContent: vi.fn().mockResolvedValue({ success: true, issues: [] }),
  ANTI_LEAK_REGEX: [
    /(\+|-|\s)*[0-9][0-9\s\-\(\)\.]{6,14}[0-9]/,
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/
  ]
}));



