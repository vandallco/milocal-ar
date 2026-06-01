// src/app/api/search/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { Role } from '@prisma/client';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  
  const q = searchParams.get('q') || '';
  const categoryId = searchParams.get('categoryId');
  const lat = parseFloat(searchParams.get('lat') || '0');
  const lng = parseFloat(searchParams.get('lng') || '0');
  const radius = parseFloat(searchParams.get('radius') || '50'); // km
  const role = searchParams.get('role') as Role | null;
  const sortBy = searchParams.get('sortBy') || 'relevance';

  try {
    // 1. Búsqueda de Vendedores Cercanos (Haversine)
    let vendorIds: string[] = [];
    
    if (lat !== 0 && lng !== 0) {
      const nearbyVendors: any[] = await prisma.$queryRaw`
        SELECT id, ( 6371 * acos( cos( radians(${lat}) ) * cos( radians(latitude) ) * cos( radians(longitude) - radians(${lng}) ) + sin( radians(${lat}) ) * sin( radians(latitude) ) ) ) AS distance 
        FROM "UserProfile" 
        WHERE latitude IS NOT NULL AND longitude IS NOT NULL
        AND role IN ('MAYORISTA', 'FABRICA')
        AND "isActive" = true
        HAVING ( 6371 * acos( cos( radians(${lat}) ) * cos( radians(latitude) ) * cos( radians(longitude) - radians(${lng}) ) + sin( radians(${lat}) ) * sin( radians(latitude) ) ) ) < ${radius}
        ORDER BY distance
      `;
      vendorIds = nearbyVendors.map(v => v.id);
    }

    // 2. Búsqueda de Productos
    const where: any = {
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
        { brand: { contains: q, mode: 'insensitive' } },
      ],
    };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (vendorIds.length > 0) {
      where.inventory = {
        some: {
          wholesalerId: { in: vendorIds }
        }
      };
    }

    const products = await prisma.masterProduct.findMany({
      where,
      include: {
        category: true,
        inventory: {
          where: vendorIds.length > 0 ? { wholesalerId: { in: vendorIds } } : undefined,
          include: {
            wholesaler: {
              select: {
                id: true,
                storeName: true,
                city: true,
                province: true,
                avgRating: true,
              }
            }
          }
        }
      },
      take: 50,
    });

    // 3. Formatear resultados
    const results = products.map(p => {
      const bestOffer = p.inventory.sort((a, b) => Number(a.wholesalePrice) - Number(b.wholesalePrice))[0];
      return {
        id: p.id,
        name: p.name,
        brand: p.brand,
        sku: p.sku,
        category: p.category?.name,
        minPrice: bestOffer ? Number(bestOffer.wholesalePrice) : null,
        vendorCount: p.inventory.length,
        bestVendor: bestOffer?.wholesaler?.storeName,
      };
    });

    return NextResponse.json({
      success: true,
      results,
      count: results.length,
    });

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

