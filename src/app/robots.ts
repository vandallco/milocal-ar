import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_URL || 'https://milocal.ar';
  
  return {
    rules: {
      userAgent: '*',
      // Permitir indexar la landing, las tiendas de mayoristas públicas y legales
      allow: [
        '/', 
        '/tienda/', 
        '/terminos', 
        '/privacidad'
      ],
      // Denegar indexación de dashboards privados y llamadas a endpoints de API internas
      disallow: [
        '/mayorista/', 
        '/admin/', 
        '/minorista/', 
        '/fabrica/', 
        '/api/', 
        '/checkout/', 
        '/verify-mfa', 
        '/setup-mfa'
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

