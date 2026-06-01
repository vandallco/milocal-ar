// src/lib/constants.ts

/**
 * MiLocal.Ar �?" Configuración Centralizada (v3.0)
 * @deprecated Usar getPlatformConfig de @/lib/platform-config para valores dinámicos.
 */
export const PLATFORM_CONFIG = {
  // Comisiones
  COMMISSION_RATE: 0.005,        // 0.5% sobre ventas (Auditoría v3.0)
  
  // Seña (Escrow)
  SENA_MIN_PERCENTAGE: 0.03,     // 3% seña mínima (VIP)
  SENA_MAX_PERCENTAGE: 0.10,     // 10% seña máxima (Nuevo)
  SENA_DEFAULT_PERCENTAGE: 0.07, // 7% seña por defecto (Regular)
  
  // Tiempos y Expiraciones
  ESCROW_AUTO_ACCEPT_HOURS: 72,  // 72hs para auto-aceptar sin disputa
  QR_EXPIRY_MINUTES: 15,         // 15 min validez QR
  RECEIPT_VERIFICATION_DEADLINE_HOURS: 72, // 72hs para subir comprobante externo
  
  // Logística y Geo
  GPS_MAX_DISTANCE_METERS: 500,  // 500m máximo para validar entrega local
  
  // Niveles de Confianza (Trust Levels)
  TRUST_LEVELS: {
    NEW:      { minOrders: 0,  maxDisputes: 99, senaPercentage: 0.10 },
    REGULAR:  { minOrders: 1,  maxDisputes: 99, senaPercentage: 0.07 },
    TRUSTED:  { minOrders: 6,  maxDisputes: 99, senaPercentage: 0.05 },
    VIP:      { minOrders: 20, maxDisputes: 0,  senaPercentage: 0.03 },
    PREMIUM:  { minOrders: 50, maxDisputes: 0,  senaPercentage: 0.00 },
  },
};

