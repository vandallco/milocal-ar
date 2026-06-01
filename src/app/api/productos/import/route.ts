import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/dal/catalog";
import { requireAuth } from "@/lib/auth-helpers";

// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
// Template CSV descargable
// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
export async function GET(req: NextRequest) {
  const isTemplate = req.nextUrl.searchParams.get("template") === "1";
  if (isTemplate) {
    const headers = [
      "nombre",
      "marca",
      "descripcion",
      "categoria",
      "sku",
      "precio_unitario",
      "precio_bulto",
      "unidades_por_bulto",
      "stock",
      "pedido_minimo",
      "pedido_maximo",
      "dias_entrega",
      "activo",
    ].join(",");
    const exampleRow = [
      '"Coca Cola 2.25L"',
      '"Coca Cola"',
      '"Gaseosa cola 2.25 litros botella retornable. Ideal para kioscos y almacenes."',
      '"Alimentos y Bebidas"',
      '"CC-225"',
      "850",
      "7800",
      "12",
      "500",
      "6",
      "",
      "3",
      "true",
    ].join(",");
    const csv = `${headers}\n${exampleRow}`;
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="plantilla_productos_milocal.csv"',
      },
    });
  }
  return NextResponse.json({ error: "Parámetro template requerido" }, { status: 400 });
}

// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
// Helpers
// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
function parseCSV(text: string) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return { headers: [], rows: [] };
  const headers = parseCSVRow(lines[0]);
  const rows = lines.slice(1).map((line, i) => {
    const values = parseCSVRow(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h.trim()] = (values[idx] ?? "").trim();
    });
    return { ...obj, _row: i + 2 };
  });
  return { headers, rows };
}

function parseCSVRow(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

const REQUIRED_HEADERS = ["nombre", "descripcion", "categoria", "precio_unitario", "stock"];

// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
// POST: Validar o procesar
// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
export async function POST(req: NextRequest) {
  // Auth
  const session = await requireAuth({ redirectOnError: false });
  const userId = session.user.id;
  const role = session.user.role;

  if (!userId || (role !== "FABRICA" && role !== "MAYORISTA")) {
    return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
  }

  const action = req.nextUrl.searchParams.get("action") ?? "validate"; // validate | process

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No se recibió archivo." }, { status: 400 });
  if (!file.name.endsWith(".csv")) {
    return NextResponse.json({ error: "Solo se aceptan archivos .csv." }, { status: 400 });
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "El archivo no puede superar 5 MB." }, { status: 400 });
  }

  const text = await file.text();
  const { headers, rows } = parseCSV(text);

  // Verificar headers requeridos
  const missingHeaders = REQUIRED_HEADERS.filter(h => !headers.map(hh => hh.trim()).includes(h));
  if (missingHeaders.length > 0) {
    return NextResponse.json({
      error: `Faltan columnas requeridas: ${missingHeaders.join(", ")}. Descargá la plantilla oficial.`
    }, { status: 400 });
  }

  if (rows.length > 500) {
    return NextResponse.json({ error: "Máximo 500 productos por importación." }, { status: 400 });
  }

  // Cargar categorías para lookup
  const allCategories = await prisma.category.findMany({
      take: 25, select: { id: true, name: true } });
  const catMap = new Map(allCategories.map(c => [c.name.toLowerCase(), c]));

  // Validar cada fila
  const validRows: any[] = [];
  const errorRows: { row: number; field: string; message: string }[] = [];

  for (const row of rows as any[]) {
    const rowNum = row._row as number;
    const rowErrors: typeof errorRows = [];

    const nombre = row.nombre?.trim();
    const descripcion = row.descripcion?.trim();
    const categoria = row.categoria?.trim().toLowerCase();
    const precio_unitario = parseFloat(row.precio_unitario);
    const stock = parseInt(row.stock);
    const marca = row.marca?.trim() || "Sin marca";
    const sku = row.sku?.trim() || undefined;
    const precio_bulto = row.precio_bulto ? parseFloat(row.precio_bulto) : undefined;
    const unidades_por_bulto = row.unidades_por_bulto ? parseInt(row.unidades_por_bulto) : undefined;
    const pedido_minimo = parseInt(row.pedido_minimo) || 1;
    const pedido_maximo = row.pedido_maximo ? parseInt(row.pedido_maximo) : undefined;
    const dias_entrega = parseInt(row.dias_entrega) || 3;
    const activo = row.activo?.toLowerCase() !== "false";

    if (!nombre || nombre.length < 2) rowErrors.push({ row: rowNum, field: "nombre", message: "Nombre vacío o muy corto." });
    if (!descripcion || descripcion.length < 10) rowErrors.push({ row: rowNum, field: "descripcion", message: "Descripción muy corta (mín. 10 caracteres)." });
    if (isNaN(precio_unitario) || precio_unitario < 0) rowErrors.push({ row: rowNum, field: "precio_unitario", message: "Precio unitario inválido." });
    if (isNaN(stock) || stock < 0) rowErrors.push({ row: rowNum, field: "stock", message: "Stock inválido." });
    if (precio_bulto !== undefined && !unidades_por_bulto) rowErrors.push({ row: rowNum, field: "unidades_por_bulto", message: "Si hay precio de bulto, indicá las unidades por bulto." });

    const catObj = catMap.get(categoria);
    if (!catObj) rowErrors.push({ row: rowNum, field: "categoria", message: `Categoría "${row.categoria}" no encontrada.` });

    // SKU duplicado (del mismo vendedor)
    if (sku) {
      const existingSku = await prisma.masterProduct.findFirst({ where: { sku } });
      if (existingSku && existingSku.factoryId !== userId) {
        rowErrors.push({ row: rowNum, field: "sku", message: `SKU "${sku}" ya está en uso.` });
      }
    }

    if (rowErrors.length > 0) {
      errorRows.push(...rowErrors);
    } else {
      validRows.push({
        name: nombre,
        brand: marca,
        description: descripcion,
        categoryId: catObj!.id,
        sku: sku || undefined,
        factoryCostPrice: precio_unitario,
        bulkPrice: precio_bulto,
        bulkQuantity: unidades_por_bulto,
        stockQty: stock,
        minOrderQty: pedido_minimo,
        maxOrderQty: pedido_maximo,
        deliveryDays: dias_entrega,
        isActive: activo,
        factoryId: role === "FABRICA" ? userId : undefined,
        factoryStock: 0,
        images: [],
        tags: [],
        allowedRoles: ["MINORISTA", "MAYORISTA"],
      });
    }
  }

  // �"?�"? Solo validación �"?�"?
  if (action === "validate") {
    return NextResponse.json({
      valid: errorRows.length === 0,
      validCount: validRows.length,
      totalRows: rows.length,
      errors: errorRows,
      preview: validRows.slice(0, 5).map(r => ({
        name: r.name,
        brand: r.brand,
        price: r.factoryCostPrice,
        stock: r.stockQty,
        isActive: r.isActive,
      })),
    });
  }

  // �"?�"? Proceso real �"?�"?
  if (action === "process") {
    if (validRows.length === 0) {
      return NextResponse.json({ error: "No hay filas válidas para importar." }, { status: 400 });
    }

    let created = 0;
    const processingErrors: { row: number; message: string }[] = [];

    // Generar SKUs para los que no tienen
    const count = await prisma.masterProduct.count();
    let skuIndex = count + 1;

    for (const row of validRows) {
      if (!row.sku) {
        row.sku = `IMP-${String(skuIndex++).padStart(5, "0")}`;
      }
      try {
        await prisma.masterProduct.create({ data: row });
        created++;
      } catch (err: any) {
        processingErrors.push({ row: skuIndex, message: err.message });
      }
    }

    return NextResponse.json({
      success: true,
      created,
      failed: processingErrors.length,
      errors: processingErrors,
    });
  }

  return NextResponse.json({ error: "Acción inválida." }, { status: 400 });
}

