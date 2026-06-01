// src/app/tienda/[slug]/page.tsx
import React from 'react';
import { prisma } from '@/lib/dal/catalog';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getVendorReputation } from '@/lib/reputation';
import { cachedQuery, cacheKey, CACHE_TTL } from '@/lib/cache-strategy';
import StorefrontClientView from './StorefrontClientView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: any }): Promise<Metadata> {
  const { slug } = await params;
  const vendor = await prisma.userProfile.findUnique({
    where: { slug },
    select: { storeName: true, city: true }
  });

  if (!vendor) return { title: 'Tienda no encontrada' };

  return {
    title: `${vendor.storeName} | Compr� Directo en ${vendor.city}`,
    description: `Cat�logo mayorista de ${vendor.storeName} en MiLocal.Ar. Abastecimiento directo de f�brica y mayorista con los mejores precios.`,
  };
}

async function getVendorBySlug(slug: string) {
  return cachedQuery(
    cacheKey('tienda', slug),
    CACHE_TTL.TIENDA_PUBLICA,
    async () => {
      return await prisma.userProfile.findUnique({
        where: { slug },
        include: {
          province: true,
          inventory: {
            include: { product: { include: { category: true } } }
          }
        }
      });
    }
  );
}

export default async function StorefrontPage({ params }: { params: any }) {
  const { slug } = await params;
  const vendor = await getVendorBySlug(slug);

  if (!vendor) {
    notFound();
  }

  const badges = getVendorReputation(vendor as any);

  return (
    <StorefrontClientView vendor={vendor} badges={badges} />
  );
}
