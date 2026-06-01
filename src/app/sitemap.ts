import { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_URL || 'https://milocal.ar';
  
  // 1. Páginas estáticas principales de la plataforma
  const staticPages: MetadataRoute.Sitemap = [
    { 
      url: `${baseUrl}`, 
      lastModified: new Date(), 
      changeFrequency: 'daily', 
      priority: 1 
    },
    { 
      url: `${baseUrl}/terminos`, 
      lastModified: new Date(), 
      changeFrequency: 'monthly', 
      priority: 0.3 
    },
    { 
      url: `${baseUrl}/privacidad`, 
      lastModified: new Date(), 
      changeFrequency: 'monthly', 
      priority: 0.3 
    },
  ];

  // 2. Páginas de tiendas públicas de mayoristas (dinámicas)
  let storePages: MetadataRoute.Sitemap = [];
  
  try {
    const stores = await prisma.mayoristaPage.findMany({
      where: { isActive: true },
      select: { slug: true, updatedAt: true },
    });

    storePages = stores.map(store => ({
      url: `${baseUrl}/tienda/${store.slug}`,
      lastModified: store.updatedAt || new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.7,
    }));
  } catch (err) {
    console.error('[SITEMAP_GENERATION_ERROR] Error al consultar tiendas:', err);
  }

  return [...staticPages, ...storePages];
}

