// src/lib/country-detection.ts
import { prisma } from '@/lib/dal/catalog';

export interface CountryInfo {
  code: string;
  name: string;
  currencyCode: string;
  currencySymbol: string;
  phonePrefix: string;
}

export function getCountryInfoByPhone(phoneNumber: string): CountryInfo {
  const cleanPhone = phoneNumber.replace(/[^\d+]/g, '');
  
  if (cleanPhone.startsWith('+591') || cleanPhone.startsWith('591')) {
    return {
      code: 'BO',
      name: 'Bolivia',
      currencyCode: 'BOB',
      currencySymbol: 'Bs',
      phonePrefix: '+591',
    };
  } else if (cleanPhone.startsWith('+595') || cleanPhone.startsWith('595')) {
    return {
      code: 'PY',
      name: 'Paraguay',
      currencyCode: 'PYG',
      currencySymbol: 'Gs.',
      phonePrefix: '+595',
    };
  }
  
  // Default to Argentina
  return {
    code: 'AR',
    name: 'Argentina',
    currencyCode: 'ARS',
    currencySymbol: '$',
    phonePrefix: '+54',
  };
}

export async function resolveCountryForUser(phoneNumber: string) {
  const info = getCountryInfoByPhone(phoneNumber);
  
  // Buscar o crear el país en la base de datos para obtener el id
  let country = await prisma.country.findUnique({
    where: { code: info.code },
  });
  
  if (!country) {
    country = await prisma.country.create({
      data: {
        code: info.code,
        name: info.name,
        currencyCode: info.currencyCode,
        currencySymbol: info.currencySymbol,
        phonePrefix: info.phonePrefix,
        active: true,
      },
    });
  }
  
  return country;
}

