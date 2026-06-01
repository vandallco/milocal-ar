/**
 * Routing de mensajes WhatsApp por provincia.
 * Asigna automáticamente el número de salida correcto según:
 * 1. La provincia del destinatario
 * 2. El código de área del teléfono
 * 3. Fallback al número principal
 */

export interface WhatsAppNumber {
  id: string;             // Phone Number ID de Meta
  phoneNumber: string;    // Número en formato internacional (549387XXXX)
  province: string;       // Nombre de provincia
  areaCode: string;       // Código de área (387, 388, 381, etc.)
  isActive: boolean;
  isPrimary: boolean;     // Número principal (fallback)
}

// Configuración de números por provincia cargados dinámicamente por variables de entorno
const WHATSAPP_NUMBERS: WhatsAppNumber[] = [
  // NOA �?" Fase 7 (activar primero)
  {
    id: process.env.PHONE_SALTA_ID || '',
    phoneNumber: process.env.PHONE_SALTA_NUMBER || '',
    province: 'Salta',
    areaCode: '387',
    isActive: !!process.env.PHONE_SALTA_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_JUJUY_ID || '',
    phoneNumber: process.env.PHONE_JUJUY_NUMBER || '',
    province: 'Jujuy',
    areaCode: '388',
    isActive: !!process.env.PHONE_JUJUY_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_TUCUMAN_ID || '',
    phoneNumber: process.env.PHONE_TUCUMAN_NUMBER || '',
    province: 'Tucumán',
    areaCode: '381',
    isActive: !!process.env.PHONE_TUCUMAN_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_CATAMARCA_ID || '',
    phoneNumber: process.env.PHONE_CATAMARCA_NUMBER || '',
    province: 'Catamarca',
    areaCode: '383',
    isActive: !!process.env.PHONE_CATAMARCA_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_SANTIAGO_ID || '',
    phoneNumber: process.env.PHONE_SANTIAGO_NUMBER || '',
    province: 'Sgo. del Estero',
    areaCode: '385',
    isActive: !!process.env.PHONE_SANTIAGO_ID,
    isPrimary: false,
  },
  // NEA �?" Fase 10
  {
    id: process.env.PHONE_CORRIENTES_ID || '',
    phoneNumber: process.env.PHONE_CORRIENTES_NUMBER || '',
    province: 'Corrientes',
    areaCode: '379',
    isActive: !!process.env.PHONE_CORRIENTES_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_MISIONES_ID || '',
    phoneNumber: process.env.PHONE_MISIONES_NUMBER || '',
    province: 'Misiones',
    areaCode: '376',
    isActive: !!process.env.PHONE_MISIONES_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_CHACO_ID || '',
    phoneNumber: process.env.PHONE_CHACO_NUMBER || '',
    province: 'Chaco',
    areaCode: '362',
    isActive: !!process.env.PHONE_CHACO_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_FORMOSA_ID || '',
    phoneNumber: process.env.PHONE_FORMOSA_NUMBER || '',
    province: 'Formosa',
    areaCode: '370',
    isActive: !!process.env.PHONE_FORMOSA_ID,
    isPrimary: false,
  },
  // Cuyo �?" Fase 10
  {
    id: process.env.PHONE_MENDOZA_ID || '',
    phoneNumber: process.env.PHONE_MENDOZA_NUMBER || '',
    province: 'Mendoza',
    areaCode: '261',
    isActive: !!process.env.PHONE_MENDOZA_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_SANJUAN_ID || '',
    phoneNumber: process.env.PHONE_SANJUAN_NUMBER || '',
    province: 'San Juan',
    areaCode: '264',
    isActive: !!process.env.PHONE_SANJUAN_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_SANLUIS_ID || '',
    phoneNumber: process.env.PHONE_SANLUIS_NUMBER || '',
    province: 'San Luis',
    areaCode: '266',
    isActive: !!process.env.PHONE_SANLUIS_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_LARIOJA_ID || '',
    phoneNumber: process.env.PHONE_LARIOJA_NUMBER || '',
    province: 'La Rioja',
    areaCode: '380',
    isActive: !!process.env.PHONE_LARIOJA_ID,
    isPrimary: false,
  },
  // Centro �?" Fase 10
  {
    id: process.env.PHONE_CORDOBA_ID || '',
    phoneNumber: process.env.PHONE_CORDOBA_NUMBER || '',
    province: 'Córdoba',
    areaCode: '351',
    isActive: !!process.env.PHONE_CORDOBA_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_SANTAFE_ID || '',
    phoneNumber: process.env.PHONE_SANTAFE_NUMBER || '',
    province: 'Santa Fe',
    areaCode: '342',
    isActive: !!process.env.PHONE_SANTAFE_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_ENTRERIOS_ID || '',
    phoneNumber: process.env.PHONE_ENTRERIOS_NUMBER || '',
    province: 'Entre Ríos',
    areaCode: '343',
    isActive: !!process.env.PHONE_ENTRERIOS_ID,
    isPrimary: false,
  },
  // Buenos Aires �?" Fase 10
  {
    id: process.env.PHONE_BUENOSAIRES_ID || '',
    phoneNumber: process.env.PHONE_BUENOSAIRES_NUMBER || '',
    province: 'Buenos Aires',
    areaCode: '11',
    isActive: !!process.env.PHONE_BUENOSAIRES_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_CABA_ID || '',
    phoneNumber: process.env.PHONE_CABA_NUMBER || '',
    province: 'CABA',
    areaCode: '11',
    isActive: !!process.env.PHONE_CABA_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_LAPAMPA_ID || '',
    phoneNumber: process.env.PHONE_LAPAMPA_NUMBER || '',
    province: 'La Pampa',
    areaCode: '295',
    isActive: !!process.env.PHONE_LAPAMPA_ID,
    isPrimary: false,
  },
  // Patagonia �?" Fase 10
  {
    id: process.env.PHONE_RIONEGRO_ID || '',
    phoneNumber: process.env.PHONE_RIONEGRO_NUMBER || '',
    province: 'Río Negro',
    areaCode: '299',
    isActive: !!process.env.PHONE_RIONEGRO_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_NEUQUEN_ID || '',
    phoneNumber: process.env.PHONE_NEUQUEN_NUMBER || '',
    province: 'Neuquén',
    areaCode: '299',
    isActive: !!process.env.PHONE_NEUQUEN_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_CHUBUT_ID || '',
    phoneNumber: process.env.PHONE_CHUBUT_NUMBER || '',
    province: 'Chubut',
    areaCode: '280',
    isActive: !!process.env.PHONE_CHUBUT_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_SANTACRUZ_ID || '',
    phoneNumber: process.env.PHONE_SANTACRUZ_NUMBER || '',
    province: 'Santa Cruz',
    areaCode: '2966',
    isActive: !!process.env.PHONE_SANTACRUZ_ID,
    isPrimary: false,
  },
  {
    id: process.env.PHONE_TIERRADELFUEGO_ID || '',
    phoneNumber: process.env.PHONE_TIERRADELFUEGO_NUMBER || '',
    province: 'Tierra del Fuego',
    areaCode: '2902',
    isActive: !!process.env.PHONE_TIERRADELFUEGO_ID,
    isPrimary: false,
  },
];

// Fallback al número principal de la app
const PRIMARY_NUMBER: WhatsAppNumber | null = process.env.WHATSAPP_PHONE_NUMBER_ID
  ? {
      id: process.env.WHATSAPP_PHONE_NUMBER_ID,
      phoneNumber: '',
      province: 'Nacional',
      areaCode: '',
      isActive: true,
      isPrimary: true,
    }
  : null;

/**
 * Obtener el número de WhatsApp correcto para enviar a un destinatario.
 * Estrategia:
 * 1. Buscar por código de área del teléfono
 * 2. Buscar por provincia (si se conoce)
 * 3. Fallback al número principal activo
 */
export function getWhatsAppNumberForRecipient(
  to: string,
  province?: string
): WhatsAppNumber | null {
  const activeNumbers = WHATSAPP_NUMBERS.filter(n => n.isActive);

  // Estrategia 1: Buscar por código de área
  const digits = to.replace(/\D/g, '');
  if (activeNumbers.length > 0) {
    for (const num of activeNumbers) {
      if (digits.includes(num.areaCode)) {
        return num;
      }
    }
  }

  // Estrategia 2: Buscar por provincia
  if (province && activeNumbers.length > 0) {
    const byProvince = activeNumbers.find(n => n.province === province);
    if (byProvince) return byProvince;
  }

  // Estrategia 3: Fallback al número principal
  if (PRIMARY_NUMBER) return PRIMARY_NUMBER;

  // Estrategia 4: Primer número activo de la lista
  if (activeNumbers.length > 0) return activeNumbers[0];

  return null;
}

/**
 * Obtener el Phone Number ID de Meta para un destinatario.
 * Retorna el ID principal como fallback si no hay números por provincia activos.
 */
export function getPhoneNumberIdForRecipient(
  to: string,
  province?: string
): string | null {
  const number = getWhatsAppNumberForRecipient(to, province);
  return number?.id || process.env.WHATSAPP_PHONE_NUMBER_ID || null;
}

/**
 * Determinar la provincia de un número de teléfono por su código de área.
 */
export function getProvinceFromPhoneNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  const match = WHATSAPP_NUMBERS.find(n => digits.includes(n.areaCode));
  return match?.province || null;
}

/**
 * Obtener estadísticas de números configurados.
 */
export function getWhatsAppRoutingStats(): {
  total: number;
  active: number;
  inactive: number;
  byRegion: Record<string, number>;
} {
  const regions: Record<string, string[]> = {
    NOA: ['Salta', 'Jujuy', 'Tucumán', 'Catamarca', 'Sgo. del Estero'],
    NEA: ['Corrientes', 'Misiones', 'Chaco', 'Formosa'],
    Cuyo: ['Mendoza', 'San Juan', 'San Luis', 'La Rioja'],
    Centro: ['Córdoba', 'Santa Fe', 'Entre Ríos'],
    BuenosAires: ['Buenos Aires', 'CABA', 'La Pampa'],
    Patagonia: ['Río Negro', 'Neuquén', 'Chubut', 'Santa Cruz', 'Tierra del Fuego'],
  };

  const activeNumbers = WHATSAPP_NUMBERS.filter(n => n.isActive);

  const byRegion: Record<string, number> = {};
  for (const [region, provinces] of Object.entries(regions)) {
    byRegion[region] = WHATSAPP_NUMBERS.filter(
      n => provinces.includes(n.province) && n.isActive
    ).length;
  }

  return {
    total: WHATSAPP_NUMBERS.length + (PRIMARY_NUMBER ? 1 : 0),
    active: activeNumbers.length + (PRIMARY_NUMBER ? 1 : 0),
    inactive: WHATSAPP_NUMBERS.filter(n => !n.isActive).length,
    byRegion,
  };
}

