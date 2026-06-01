'use server';

import { requireAuth } from '@/lib/auth-helpers';
import { prisma } from '@/lib/dal/catalog';
import {
  parseCsvString,
  validateRequiredColumns,
  sanitizeCsvRow,
  generateCsvString,
  getCsvWithBom,
  checkRateLimit,
} from '@/lib/csv-security';

async function getSession() {
  return await requireAuth();
}

// ==========================================
// EXPORTAR
// ==========================================

export async function exportOrdersCsv(period?: string) {
  try {
    const session = await getSession();
    const userId = session.user.id;
    const role = session.user.role;

    const where: any = {};
    if (role === 'MAYORISTA' || role === 'FABRICA') where.wholesalerId = userId;
    if (role === 'MINORISTA') where.retailerId = userId;
    
    if (period) {
      const startDate = new Date();
      if (period === '7d') startDate.setDate(startDate.getDate() - 7);
      if (period === '30d') startDate.setDate(startDate.getDate() - 30);
      if (period === '90d') startDate.setDate(startDate.getDate() - 90);
      if (period === '1y') startDate.setFullYear(startDate.getFullYear() - 1);
      where.createdAt = { gte: startDate };
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: true,
        retailer: true,
        wholesaler: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const data = orders.map(o => ({
      numero: o.id.slice(0, 8).toUpperCase(),
      fecha: o.createdAt.toISOString().slice(0, 10),
      cliente: o.retailer?.storeName || '-',
      estado: o.status,
      items_count: o.items?.length || 0,
      total: Number(o.totalAmount || 0),
      moneda: 'ARS',
    }));

    const columns = ['numero', 'fecha', 'cliente', 'estado', 'items_count', 'total', 'moneda'];
    const headers = ['Numero', 'Fecha', 'Cliente', 'Estado', 'Items', 'Total', 'Moneda'];

    const csv = generateCsvString(data, columns, headers);
    return { success: true, csv: getCsvWithBom(csv), filename: `pedidos_${new Date().toISOString().slice(0, 10)}.csv`, count: data.length };
  } catch (error: unknown) {
    return { success: false, error: (error as Error).message };
  }
}

export async function exportProductsCsv() {
  try {
    const session = await getSession();
    const userId = session.user.id;
    const role = session.user.role;

    if (role !== 'MAYORISTA' && role !== 'FABRICA') {
      return { success: false, error: 'Solo mayoristas y fbricas pueden exportar catlogo' };
    }

    const inventory = await prisma.inventory.findMany({
      where: { wholesalerId: userId },
      include: { product: { include: { category: true } } },
      orderBy: { product: { name: 'asc' } },
    });

    const data = inventory.map(i => ({
      sku: i.product.sku || '',
      nombre: i.product.name || '',
      precio: Number(i.wholesalePrice || 0),
      stock: Number(i.stockQty || 0),
      categoria: i.product.category?.name || '',
      activo: 'S',
    }));

    const columns = ['sku', 'nombre', 'precio', 'stock', 'categoria', 'activo'];
    const headers = ['SKU', 'Nombre', 'Precio', 'Stock', 'Categora', 'Activo'];

    const csv = generateCsvString(data, columns, headers);
    return { success: true, csv: getCsvWithBom(csv), filename: `catalogo_${new Date().toISOString().slice(0, 10)}.csv`, count: data.length };
  } catch (error: unknown) {
    return { success: false, error: (error as Error).message };
  }
}

export async function exportWalletCsv() {
  try {
    const session = await getSession();
    const userId = session.user.id;

    const wallet = await prisma.wallet.findUnique({ where: { wholesalerId: userId } });
    if (!wallet) return { success: false, error: 'Wallet no encontrada' };

    const movements = await prisma.walletMovement.findMany({
      where: { walletId: wallet.id },
      orderBy: { createdAt: 'desc' },
    });

    const data = movements.map(m => ({
      fecha: m.createdAt.toISOString().slice(0, 10),
      tipo: m.type,
      monto: Number(m.amount || 0),
      descripcion: m.description || '-',
      balance: Number(m.balanceAfter || 0),
    }));

    const columns = ['fecha', 'tipo', 'monto', 'descripcion', 'balance'];
    const headers = ['Fecha', 'Tipo', 'Monto', 'Descripcion', 'Balance'];

    const csv = generateCsvString(data, columns, headers);
    return { success: true, csv: getCsvWithBom(csv), filename: `wallet_${new Date().toISOString().slice(0, 10)}.csv`, count: data.length };
  } catch (error: unknown) {
    return { success: false, error: (error as Error).message };
  }
}

export async function exportInvoicesCsv() {
  try {
    const session = await getSession();
    const userId = session.user.id;
    const role = session.user.role;

    const where: any = {};
    if (role === 'MAYORISTA' || role === 'FABRICA') where.issuerId = userId;
    if (role === 'MINORISTA') where.receiverId = userId;

    const invoices = await prisma.invoice.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const data = invoices.map(inv => ({
      numero: inv.number.toString().padStart(8, '0'),
      fecha: inv.afipProcessedAt?.toISOString().slice(0, 10) || inv.createdAt.toISOString().slice(0, 10),
      tipo: inv.invoiceType || '-',
      cuit_receptor: inv.cuitReceiver || '-',
      total: Number(inv.totalAmount || 0),
      cae: inv.cae || '-',
      estado: inv.status,
      simulada: inv.simulated ? 'S' : 'No',
    }));

    const columns = ['numero', 'fecha', 'tipo', 'cuit_receptor', 'total', 'cae', 'estado', 'simulada'];
    const headers = ['Numero', 'Fecha', 'Tipo', 'CUIT Receptor', 'Total', 'CAE', 'Estado', 'Simulada'];

    const csv = generateCsvString(data, columns, headers);
    return { success: true, csv: getCsvWithBom(csv), filename: `facturas_${new Date().toISOString().slice(0, 10)}.csv`, count: data.length };
  } catch (error: unknown) {
    return { success: false, error: (error as Error).message };
  }
}

// ==========================================
// IMPORTAR
// ==========================================

export async function importProductsCsv(csvText: string) {
  try {
    const session = await getSession();
    const userId = session.user.id;

    if (session.user.role !== 'MAYORISTA' && session.user.role !== 'FABRICA') {
      return { success: false, error: 'Solo mayoristas y fbricas pueden importar catlogo' };
    }

    const rateCheck = await checkRateLimit(userId);
    if (!rateCheck.allowed) {
      return { success: false, error: 'Demasiados imports. Máximo 10 por hora.' };
    }

    const { rows, headers, error: parseError } = parseCsvString(csvText);
    if (parseError) return { success: false, error: parseError };

    const columnCheck = validateRequiredColumns(headers, 'products');
    if (!columnCheck.valid) {
      return { success: false, error: `Faltan columnas requeridas: ${columnCheck.missing.join(', ')}` };
    }

    // Buscar una lista de precios predeterminada para el mayorista
    const priceList = await prisma.priceList.findFirst({
      where: { userId: userId, isActive: true },
    });

    if (!priceList) {
      return { success: false, error: 'No se encontr una List de Precios activa para tu perfil. Creada una antes de importar.' };
    }

    let imported = 0;
    let errors = 0;
    const errorMessages: string[] = [];

    // FIX FASE 4: Importación Robusta
    for (const row of rows) {
      try {
        const sanitized = sanitizeCsvRow(row);
        
        // Mapeo flexible de columnas
        const sku = sanitized.sku || sanitized.SKU || '';
        const nombre = sanitized.nombre || sanitized.Nombre || sanitized.name || '';
        const precio = parseFloat(sanitized.precio || sanitized.Precio || sanitized.price || '0');
        const stock = parseInt(sanitized.stock || sanitized.Stock || '0', 10);
        const categoriaName = sanitized.categoria || sanitized.Categoria || sanitized.category || 'General';

        if (!sku || !nombre || precio <= 0) {
          errors++;
          errorMessages.push(`Fila ${imported + errors}: Datos insuficientes (SKU: ${sku})`);
          continue;
        }

        // 1. Manejar Categoría (Búsqueda por nombre o creación)
        const category = await prisma.category.findFirst({
          where: { name: { equals: categoriaName, mode: 'insensitive' } }
        }) || await prisma.category.create({ data: { name: categoriaName, slug: categoriaName.toLowerCase().replace(/ /g, '-') } });

        // 2. Manejar MasterProduct
        const product = await prisma.masterProduct.upsert({
          where: { sku },
          update: {
            name: nombre,
            categoryId: category.id,
          },
          create: {
            sku,
            name: nombre,
            brand: 'Importado',
            categoryId: category.id,
          }
        });

        // 3. Manejar Inventory
        await prisma.inventory.upsert({
          where: {
            productId_priceListId: {
              productId: product.id,
              priceListId: priceList.id
            }
          },
          update: {
            wholesalePrice: precio,
            stockQty: stock,
          },
          create: {
            productId: product.id,
            priceListId: priceList.id,
            wholesalerId: userId,
            wholesalePrice: precio,
            stockQty: stock,
          }
        });

        imported++;
      } catch (err: any) {
        errors++;
        if (errorMessages.length < 10) {
          errorMessages.push(`Error en fila: ${err.message}`);
        }
      }
    }

    return {
      success: true,
      imported,
      errors,
      total: rows.length,
      errorMessages: errorMessages.slice(0, 10),
    };
  } catch (error: unknown) {
    return { success: false, error: (error as Error).message };
  }
}



