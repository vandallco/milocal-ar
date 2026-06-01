import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/dal/catalog";
import { logFromSession } from '@/lib/activity-logger';
import { logger } from '@/lib/logger';
import { authLimiter } from "@/lib/ratelimit";
import { getClientIdentifier } from "@/lib/ip-utils";


const useSecureCookies = process.env.NODE_ENV === "production" && 
  !process.env.NEXTAUTH_URL?.includes("localhost") && 
  !process.env.NEXTAUTH_URL?.includes("127.0.0.1");

const secret = process.env.NEXTAUTH_SECRET;
if (!secret) throw new Error("FATAL: NEXTAUTH_SECRET must be set in environment");

export const authOptions: NextAuthOptions = {
  secret,
  session: { strategy: "jwt" },

  pages: {
    signIn: "/login",
    error: "/login",
  },

  /*
  cookies: {
    sessionToken: {
      name: useSecureCookies ? `__Secure-next-auth.session-token` : `next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: useSecureCookies,
      },
    },
    callbackUrl: {
      name: useSecureCookies ? `__Secure-next-auth.callback-url` : `next-auth.callback-url`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: useSecureCookies,
      },
    },
    csrfToken: {
      name: useSecureCookies ? `__Host-next-auth.csrf-token` : `next-auth.csrf-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: useSecureCookies,
      },
    },
  },
  */

  providers: [
    // Google OAuth �?" solo si hay env vars configuradas
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            authorization: { params: { prompt: "select_account" } },
          }),
        ]
      : []),

    // Facebook OAuth �?" solo si hay env vars configuradas
    ...(process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET
      ? [
          FacebookProvider({
            clientId: process.env.FACEBOOK_CLIENT_ID,
            clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
          }),
        ]
      : []),

    // Credentials (WhatsApp + Password)
    CredentialsProvider({
      name: "MiLocal.Ar",
      credentials: {
        whatsappNumber: { label: "WhatsApp", type: "text" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const identifier = credentials?.whatsappNumber || "anonymous";
        console.log(`[Auth] Iniciando intento de login para el identificador: "${identifier}"`);

        try {
          // 1. Verificar Rate Limit
          const ip = await getClientIdentifier();
          const { success, reset } = await authLimiter.limit(ip);
          if (!success) {
            const waitSeconds = Math.ceil((reset - Date.now()) / 1000);
            console.warn(`[Auth] Rate limit excedido para la IP: "${ip}"`);
            throw new Error(`Demasiados intentos de login. Esperá ${waitSeconds} segundo${waitSeconds > 1 ? 's' : ''}.`);
          }

          // 2. Validar que vengan los campos requeridos
          if (!credentials?.whatsappNumber || !credentials?.password) {
            console.warn(`[Auth] Intento de ingreso con campos incompletos para: "${identifier}"`);
            throw new Error("Completá número y contraseña.");
          }

          // 3. Consultar usuario en la Base de Datos
          console.log(`[Auth] Buscando usuario "${credentials.whatsappNumber}" en la base de datos...`);
          let user;
          try {
            user = await prisma.userProfile.findUnique({
              where: { whatsappNumber: credentials.whatsappNumber },
            });
          } catch (dbError: any) {
            console.error(`[Auth] ERROR crítico al conectar o consultar la base de datos para "${credentials.whatsappNumber}":`, dbError);
            throw new Error("Error de conexión con la base de datos de producción. Por favor, verificá la URL de Supabase.");
          }

          if (!user) {
            console.warn(`[Auth] Usuario no encontrado: "${credentials.whatsappNumber}"`);
            throw new Error("Usuario inexistente o inactivo.");
          }

          if (!user.isActive) {
            console.warn(`[Auth] Usuario inactivo en el sistema: "${credentials.whatsappNumber}"`);
            throw new Error("Usuario inexistente o inactivo.");
          }

          if (!user.password) {
            console.warn(`[Auth] El usuario "${credentials.whatsappNumber}" no tiene contraseña local (OAuth/Social)`);
            throw new Error("Esta cuenta se registró con OAuth. Usá Google o Facebook para ingresar.");
          }

          // 4. Comparar contraseña (Bcrypt)
          console.log(`[Auth] Verificando hash de contraseña para: "${credentials.whatsappNumber}"...`);
          let valid = false;
          try {
            valid = await bcrypt.compare(credentials.password, user.password);
          } catch (bcryptError: any) {
            console.error(`[Auth] ERROR al comparar contraseña con bcrypt para "${credentials.whatsappNumber}":`, bcryptError);
            throw new Error("Error en el servicio de verificación de credenciales.");
          }

          if (!valid) {
            console.warn(`[Auth] Contraseña incorrecta para el usuario: "${credentials.whatsappNumber}"`);
            throw new Error("Contraseña incorrecta.");
          }

          console.log(`[Auth] Autenticación exitosa para: "${credentials.whatsappNumber}". Rol: ${user.role}. Registrando actividad...`);

          // 5. Registrar actividad de Login de forma no bloqueante
          try {
            logFromSession(
              { user: { id: user.id, role: user.role } },
              'LOGIN',
              { entity: 'UserProfile', entityId: user.id }
            );

            // Registrar en AuditLog
            const { logAction } = await import("@/lib/audit");
            logAction({
              userId: user.id,
              userRole: user.role,
              action: 'LOGIN',
              resourceType: 'User',
              resourceId: user.id,
            });
          } catch (logError) {
            console.error(`[Auth] Error no bloqueante al registrar actividad de login para "${user.id}":`, logError);
          }

          console.log(`[Auth] Sesión establecida correctamente para usuario ID: ${user.id}`);

          return {
            id: user.id,
            name: user.storeName,
            role: user.role,
            city: user.city || "Sin configurar",
            isWaitlisted: user.isWaitlisted,
            mfaEnabled: user.mfaEnabled,
          };
        } catch (error: any) {
          console.error(`[Auth] Error capturado en el flujo authorize para "${identifier}":`, error.message || error);
          throw error;
        }
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user, account, trigger, session }) {
      // Primer login �?" inyectar datos del user
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.city = user.city;
        token.isWaitlisted = user.isWaitlisted;
        token.mfaEnabled = !!(user as any).mfaEnabled;
        token.mfaVerified = !(user as any).mfaEnabled; // Si no está habilitado, está verificado
      }

      // OAuth (Google/Facebook) �?" buscar o crear usuario
      if (account && (account.provider === "google" || account.provider === "facebook")) {
        const oauthId = `oauth_${account.provider}_${account.providerAccountId}`;

        try {
          const existingUser = await prisma.userProfile.findUnique({
            where: { whatsappNumber: oauthId },
          });

          if (existingUser) {
            token.id = existingUser.id;
            token.role = existingUser.role;
            token.city = existingUser.city || "Sin configurar";
            token.isWaitlisted = existingUser.isWaitlisted;
            token.mfaEnabled = !!existingUser.mfaEnabled;
            token.mfaVerified = !existingUser.mfaEnabled;
          } else {
            // Crear nuevo usuario OAuth
            const newUser = await prisma.userProfile.create({
              data: {
                storeName: user?.name || `Usuario ${account.provider}`,
                whatsappNumber: oauthId,
                city: "Sin configurar",
                role: "MINORISTA",
                isActive: true,
                subscriptionActive: true,
                isWaitlisted: false,
              },
            });
            token.id = newUser.id;
            token.role = newUser.role;
            token.city = newUser.city;
            token.isWaitlisted = newUser.isWaitlisted;
            token.mfaEnabled = false;
            token.mfaVerified = true;
          }
        } catch (dbError) {
          logger.error("[Auth] Error al procesar OAuth:", dbError);
        }
      }

      if (trigger === "update" && session) {
        if (session.mfaVerified !== undefined) {
          token.mfaVerified = !!session.mfaVerified;
        }
        if (session.mfaEnabled !== undefined) {
          token.mfaEnabled = !!session.mfaEnabled;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.city = token.city as string;
        session.user.isWaitlisted = !!token.isWaitlisted;
        session.user.mfaEnabled = !!token.mfaEnabled;
        session.user.mfaVerified = !!token.mfaVerified;
      }
      return session;
    },
  },
};

