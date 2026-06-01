import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  replaysSessionSampleRate: 0.01,
  replaysOnErrorSampleRate: 0.1,
  environment: process.env.NODE_ENV,
  debug: process.env.NODE_ENV !== 'production',
  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],
  beforeSend(event) {
    // Filtrar eventos en modo demo
    if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
      const isDemoError = event.tags?.demo === true;
      if (!isDemoError) return null; // Ignorar errores no relacionados con demo
    }
    return event;
  },
});
