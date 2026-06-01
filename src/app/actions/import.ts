'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireAuth, requireRole } from '@/lib/auth-helpers';
import * as XLSX from "xlsx";
import { revalidatePath } from "next/cache";

/**
 * Server Action: Importación Masiva de Catálogo vía Excel
 */
export async function importWholesaleExcel(formData: FormData) {
  const session = await requireRole("MAYORISTA");

  const file = formData.get("file") as File;
  if (!file) throw new Error("No se subió ningún archivo.");

  const wholesalerId = session.user.id;

  try {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 1. Parseamos el Excel
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet) as any[];

    if (data.length === 0) throw new Error("El archivo está vacío.");

    // 2. Aseguramos que el Mayorista tenga una Lista de Precios "GENERAL"
    let defaultPriceList = await prisma.priceList.findFirst({
      where: { userId: wholesalerId, tierName: "LISTA GENERAL" }
    });

    if (!defaultPriceList) {
      defaultPriceList = await prisma.priceList.create({
        data: {
          userId: wholesalerId,
          tierName: "LISTA GENERAL",
          isActive: true
        }
      });
    }

    const results = { updated: 0, created: 0, errors: 0 };

    // 3. Procesamiento Fila por Fila (Optimizado para B2B)
    for (const row of data) {
      const sku = String(row["SKU"] || row["Código"] || "").trim();
      const name = String(row["Producto"] || row["Nombre"] || "").trim();
      const brand = String(row["Marca"] || "").trim();
      const categoryName = String(row["Categoría"] || "Varios").trim();
      const price = parseFloat(row["Precio Mayorista"] || row["Precio"] || "0");
      const stockQuantity = parseInt(row["Stock"] || row["Cantidad"] || "0");

      if (!sku || !name) {
        results.errors++;
        continue;
      }

      try {
        // A. Manejo de Categoría
        const category = await prisma.category.upsert({
          where: { id: categoryName }, // Esto asume que el ID es el nombre por simplicidad o buscamos por nombre
          create: { name: categoryName },
          update: {},
        }).catch(async () => {
            // Si el index por ID falla (que fallará si mandamos un string raro), buscamos por nombre
            let cat = await prisma.category.findFirst({ where: { name: categoryName } });
            if (!cat) cat = await prisma.category.create({ data: { name: categoryName } });
            return cat;
        });

        // B. Buscar/Crear MasterProduct (Catálogo Global)
        const product = await prisma.masterProduct.upsert({
          where: { sku },
          update: { name, brand, categoryId: category.id },
          create: {
            sku,
            name,
            brand,
            categoryId: category.id,
          }
        });

        // C. Vincular con Inventario del Mayorista
        const inventory = await prisma.inventory.upsert({
          where: {
            productId_priceListId: {
                productId: product.id,
                priceListId: defaultPriceList.id
            }
          },
          update: {
            wholesalePrice: price,
            stockQty: stockQuantity,
            wholesalerId // Reforzamos el vínculo
          },
          create: {
            productId: product.id,
            priceListId: defaultPriceList.id,
            wholesalerId,
            wholesalePrice: price,
            stockQty: stockQuantity
          }
        });

        results.created++;
      } catch (err) {
        results.errors++;
      }
    }

    revalidatePath("/mayorista");
    return { success: true, results };

  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

