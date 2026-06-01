// src/app/mayorista/tienda/editar/page.tsx
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import { getBalance } from '@/lib/credits';
import React from 'react';
import EditarTiendaView from './EditarTiendaView';
import DashboardLayout from '@/components/shared/DashboardLayout';

export const dynamic = 'force-dynamic';

export default async function EditarTiendaPage() {
  const session = await requireRole(['MAYORISTA']);
  const userId = session.user.id;

  // Buscar la página comercial del mayorista o crear una si no existe
  let page = await prisma.mayoristaPage.findUnique({
    where: { userId },
    include: {
      user: {
        select: {
          storeName: true,
          whatsappNumber: true,
          city: true,
          address: true
        }
      }
    }
  });

  // Si no tiene página, creamos una básica implícitamente
  if (!page) {
    const profile = await prisma.userProfile.findUnique({
      where: { id: userId },
      select: { storeName: true }
    });
    
    if (!profile) {
      redirect('/login');
    }

    // Generar un slug temporal único
    let baseSlug = profile.storeName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    if (!baseSlug) baseSlug = "tienda";
    let slug = baseSlug;
    let counter = 1;
    while (true) {
      const existing = await prisma.mayoristaPage.findUnique({
        where: { slug }
      });
      if (!existing) break;
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    page = await prisma.mayoristaPage.create({
      data: {
        userId,
        slug,
        mediosPago: [],
        isActive: true
      },
      include: {
        user: {
          select: {
            storeName: true,
            whatsappNumber: true,
            city: true,
            address: true
          }
        }
      }
    });

    // Asociar ofertas existentes del mayorista a esta nueva página
    await prisma.offer.updateMany({
      where: { wholesalerId: userId },
      data: { mayoristaPageId: page.id }
    });
  }

  // Traer las ofertas del mayorista
  const offers = await prisma.offer.findMany({
    where: { wholesalerId: userId, isActive: true },
    include: {
      product: {
        include: {
          category: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  const mappedOffers = offers.map(o => ({
    id: o.id,
    wholesalePrice: Number(o.wholesalePrice),
    stockQty: o.stockQty,
    isFeatured: o.isFeatured,
    product: {
      id: o.product.id,
      name: o.product.name,
      imageUrl: o.product.images?.[0] || null,
      category: o.product.category.name,
      unitType: o.product.unitOfMeasure || 'unidad',
      packSize: o.product.unitsPerBulk || 1,
    }
  }));

  const creditsBalance = await getBalance(userId);

  return (
    <DashboardLayout role="MAYORISTA" userName={session.user.name || page?.user?.storeName || 'Distribuidor'}>
      <EditarTiendaView 
        page={JSON.parse(JSON.stringify(page))}
        offers={JSON.parse(JSON.stringify(mappedOffers))}
        creditsBalance={creditsBalance}
      />
    </DashboardLayout>
  );
}

