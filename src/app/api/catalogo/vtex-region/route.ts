import { NextRequest, NextResponse } from "next/server";
import { ProductOffer } from '@/types/catalog';
import { logger } from '@/lib/logger';

const VTEX_CHAINS: Record<string, string> = {
  carrefour: 'https://www.carrefour.com.ar',
  vea: 'https://www.vea.com.ar',
  changomas: 'https://www.changomas.com.ar',
  jumbo: 'https://www.jumbo.com.ar',
};

const CHAIN_LABELS: Record<string, string> = {
  carrefour: 'Carrefour',
  vea: 'Vea',
  changomas: 'ChangoMás',
  jumbo: 'Jumbo',
};

/** Coordenadas por ciudad para fallback */
const CITY_COORDS: Record<string, [number, number]> = {
  'salta': [-24.7821, -65.4232],
  'buenos aires': [-34.6037, -58.3816],
  'cordoba': [-31.4165, -64.1836],
  'rosario': [-32.9442, -60.6505],
  'mendoza': [-32.8908, -68.8272],
  'tucuman': [-26.8083, -65.2176],
  'neuquen': [-38.9516, -68.0591],
  'mar del plata': [-38.0023, -57.5575],
  'la plata': [-34.9215, -57.9545],
};

/** Redondear coordenadas a 1 decimal = grilla de ~11km �- 11km (radio efectivo ~15km) */
function clusterCoords(lat: number, lng: number) {
  return { lat: Math.round(lat * 10) / 10, lng: Math.round(lng * 10) / 10 };
}

function resolveCoords(lat: number, lng: number, city?: string): { lat: number; lng: number } {
  if (lat !== 0 && lng !== 0) return clusterCoords(lat, lng);
  if (city) {
    const key = city.toLowerCase().trim();
    for (const [k, v] of Object.entries(CITY_COORDS)) {
      if (key.includes(k) || k.includes(key)) return { lat: v[0], lng: v[1] };
    }
  }
  return { lat: -24.7821, lng: -65.4232 }; // Demo: Salta
}

/** Pide regionId de una cadena VTEX para las coordenadas dadas */
async function getVtexRegionId(chain: string, lat: number, lng: number): Promise<string | null> {
  const baseUrl = VTEX_CHAINS[chain];
  if (!baseUrl) return null;
  try {
    const url = `${baseUrl}/api/checkout/pub/regions?geoCoordinates=${lng};${lat}`;
    const res = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; Ofertar/1.0)',
      },
      next: { revalidate: 43200 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) && data.length > 0 ? data[0]?.id || null : null;
  } catch {
    return null;
  }
}

/** Busca productos en una cadena VTEX usando el regionId */
async function buscarProductosVtex(chain: string, regionId: string, searchTerm: string): Promise<ProductOffer[]> {
  const baseUrl = VTEX_CHAINS[chain];
  if (!baseUrl) return [];
  try {
    // Usar el search REST API (más simple que GraphQL, sin hash)
    const url = `${baseUrl}/api/catalog_system/pub/products/search/${encodeURIComponent(searchTerm)}?_from=0&_to=19`;
    const res = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; Ofertar/1.0)',
        'X-VTEX-Region': regionId,
      },
      next: { revalidate: 14400 },
    });
    if (!res.ok) return [];
    const products = await res.json();
    if (!Array.isArray(products)) return [];

    return products.map((p: any) => {
      const sku = p.items?.[0];
      const seller = sku?.sellers?.[0]?.commertialOffer;
      const price = seller?.Price || 0;
      const oldPrice = seller?.ListPrice > price ? seller.ListPrice : undefined;
      return {
        id: p.productId,
        name: p.productName,
        brand: p.brand,
        price,
        oldPrice,
        unit: sku?.measurementUnit ? `${sku.unitMultiplier}${sku.measurementUnit}` : undefined,
        image: sku?.images?.[0]?.imageUrl,
        source: CHAIN_LABELS[chain] || chain,
        category: p.categories?.[0] || '',
        subcategory: p.categories?.[1] || '',
        isPromotion: !!oldPrice,
      } as ProductOffer;
    }).filter((p: ProductOffer) => p.price > 0);
  } catch (err) {
    logger.error(`[VTEX/${chain}]`, { error: err });
    return [];
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const rawLat = parseFloat(searchParams.get('lat') || '0');
  const rawLng = parseFloat(searchParams.get('lng') || '0');
  const city = searchParams.get('city') || undefined;
  const searchTerm = searchParams.get('q') || '';
  const chains = (searchParams.get('chains') || 'carrefour,vea,changomas').split(',');

  if (!searchTerm) {
    return NextResponse.json({ error: 'Se requiere q' }, { status: 400 });
  }

  const { lat, lng } = resolveCoords(rawLat, rawLng, city);

  try {
    const results = await Promise.allSettled(
      chains.map(async (chain) => {
        const regionId = await getVtexRegionId(chain, lat, lng);
        if (!regionId) return [];
        return buscarProductosVtex(chain, regionId, searchTerm);
      })
    );

    const allProducts = results
      .filter((r): r is PromiseFulfilledResult<ProductOffer[]> => r.status === 'fulfilled')
      .flatMap(r => r.value)
      .sort((a, b) => a.price - b.price);

    // VTEX devuelve productos adicionales (el demo ya es manejado en precios-claros route)
    return NextResponse.json({
      products: allProducts,
      meta: { lat, lng, chains, count: allProducts.length, clustered: true }
    }, {
      headers: { 'Cache-Control': 'public, s-maxage=14400, stale-while-revalidate=43200' }
    });
  } catch (err: any) {
    // En error, devolver vacío (PC route ya tiene el demo fallback)
    logger.error('[API/vtex-region]', { error: err });
    return NextResponse.json({ products: [], meta: { error: err.message } });
  }
}

