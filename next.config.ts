import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "web-push",
    "node-cron",
    "node-forge",
    "bcryptjs",
  ],
  experimental: {
    serverActions: {
      allowedOrigins: [
        "milocal.ar",
        "*.milocal.ar",
        "localhost:3000",
        "ofertar-one.vercel.app",
        "*.vercel.app",
      ]
    }
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      }
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            // FIX-48: Evitar que la app se cargue en iframes de terceros (Clickjacking)
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            // FIX-48: CSP reforzada - frame-ancestors bloquea embedding externo
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.mercadopago.com https://sdk.mercadopago.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: blob: https:",
              "font-src 'self' https://fonts.gstatic.com",
              "connect-src 'self' https://api.mercadopago.com https://*.supabase.co wss://*.supabase.co https://upstash.io https://*.upstash.io",
              "frame-src 'self' https://checkout.mercadopago.com",
              "frame-ancestors 'self'", // Bloquear embedding en iframes externos
              "media-src 'self' blob:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'"
            ].join('; ')
          },
          {
            // FIX-48: HSTS - forzar HTTPS por 1 a�o + subdomains + preload
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload'
          },
          {
            // FIX-48: Permissions-Policy - deshabilitar APIs sensibles no usadas
            key: 'Permissions-Policy',
            value: [
              'camera=()',           // No usamos c�mara
              'microphone=()',       // No usamos micr�fono
              'geolocation=(self)', // Solo la propia p�gina puede pedir ubicaci�n
              'payment=(self)',     // Solo la propia p�gina puede usar Payment API
              'usb=()',             // Sin acceso USB
              'bluetooth=()'       // Sin acceso Bluetooth
            ].join(', ')
          }
        ]
      }
    ];
  }
};

export default nextConfig;
