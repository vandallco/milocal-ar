import { NextResponse } from "next/server";
import { prisma } from "@/lib/dal/catalog";
import bcrypt from "bcryptjs";
import { checkRateLimit, authRateLimit } from "@/lib/ratelimit";
import { redis } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  const parseDbUrl = (url?: string) => {
    if (!url) return "not-configured";
    try {
      const sanitized = url.replace("postgres://", "http://").replace("postgresql://", "http://");
      const parsed = new URL(sanitized);
      return {
        host: parsed.hostname,
        port: parsed.port,
        user: parsed.username,
        database: parsed.pathname,
      };
    } catch (e: any) {
      return `parse-error: ${e.message}`;
    }
  };

  const diagnostics: Record<string, any> = {
    timestamp: new Date().toISOString(),
    env: {
      hasDatabaseUrl: !!process.env.DATABASE_URL,
      databaseUrlRaw: process.env.DATABASE_URL,
      hasDirectUrl: !!process.env.DIRECT_URL,
      directUrlRaw: process.env.DIRECT_URL,
      hasRedisUrl: !!process.env.UPSTASH_REDIS_REST_URL,
      hasRedisToken: !!process.env.UPSTASH_REDIS_REST_TOKEN,
      nodeEnv: process.env.NODE_ENV,
    },
    database: {},
    redisStatus: {},
  };

  // 1. Diagnóstico de base de datos
  try {
    const userCount = await prisma.userProfile.count();
    diagnostics.database.connected = true;
    diagnostics.database.userCount = userCount;

    // Buscar min_001
    const testUser = await prisma.userProfile.findUnique({
      where: { whatsappNumber: "min_001" },
    });

    if (testUser) {
      diagnostics.database.userFound = true;
      diagnostics.database.userActive = testUser.isActive;
      diagnostics.database.hasPassword = !!testUser.password;
      diagnostics.database.userRole = testUser.role;

      // Verificar password con bcrypt
      try {
        const isPasswordValid = await bcrypt.compare("demo123", testUser.password || "");
        diagnostics.database.passwordMatch = isPasswordValid;
      } catch (bcryptErr: any) {
        diagnostics.database.bcryptError = bcryptErr.message || String(bcryptErr);
      }
    } else {
      diagnostics.database.userFound = false;
    }
  } catch (dbErr: any) {
    diagnostics.database.connected = false;
    diagnostics.database.error = dbErr.message || String(dbErr);
    diagnostics.database.code = dbErr.code;
  }

  // 2. Diagnóstico de Redis
  try {
    diagnostics.redisStatus.clientInitialized = !!redis;
    if (redis) {
      const pingRes = await redis.ping();
      diagnostics.redisStatus.ping = pingRes;
      
      const ratelimitRes = await checkRateLimit("debug_test_key", authRateLimit);
      diagnostics.redisStatus.ratelimit = ratelimitRes;
    } else {
      diagnostics.redisStatus.ping = "Redis client is null (no env vars)";
    }
  } catch (redisErr: any) {
    diagnostics.redisStatus.error = redisErr.message || String(redisErr);
  }

  return NextResponse.json(diagnostics);
}

