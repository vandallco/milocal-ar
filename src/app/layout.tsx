import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import PWARegister from "@/components/shared/PWARegister";
import PWAInstallPrompt from "@/components/shared/PWAInstallPrompt";
import OnlineStatus from "@/components/shared/OnlineStatus";
import MessagePanel from "@/components/messaging/message-panel";
import DemoBanner from "@/components/shared/DemoBanner";
import { ToastProvider } from "@/components/shared/Toast";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: '#173451',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: true,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: {
    default: "MiLocal.Ar | Conectamos Fábricas, Mayoristas y Minoristas",
    template: "%s | MiLocal.Ar"
  },
  description: "La red comercial más inteligente de Argentina. Potenciamos el abastecimiento de kioscos y almacenes conectándolos con fábricas y mayoristas en tiempo real.",
  keywords: ["B2B", "Marketplace Argentina", "Distribución Mayorista", "Kioscos Argentinos", "Fábricas Alimentos", "MiLocal", "Abastecimiento Inteligente"],
  authors: [{ name: "MiLocal.Ar Team" }],
  manifest: '/manifest.webmanifest',
  openGraph: {
    title: "MiLocal.Ar | El Corazón de la Cadena Comercial",
    description: "Conectamos a todos. La plataforma integral para automatizar logística y ventas B2B en Argentina.",
    url: "https://milocal.ar",
    siteName: "MiLocal.Ar",
    locale: "es_AR",
    type: "website",
    images: [
      {
        url: "/og",
        width: 1200,
        height: 630,
        alt: "MiLocal.Ar - Red Comercial"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "MiLocal.Ar",
    description: "La red comercial más inteligente de Argentina.",
    images: ["/og"]
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'MiLocal.Ar',
  },
  icons: {
    icon: [
      { url: '/favicon.png', type: 'image/png', sizes: '48x48' },
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [
      { url: '/icons/icon.svg', sizes: '180x180' },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-AR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased overflow-x-hidden`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-emerald-200 overflow-x-hidden">
        <Providers>
          <ToastProvider>
            <DemoBanner />
            <OnlineStatus />
            {children}
            <PWARegister />
            <PWAInstallPrompt />
            <MessagePanel />
            <Analytics />
            <SpeedInsights />
          </ToastProvider>
        </Providers>
      </body>
    </html>
  );
}

