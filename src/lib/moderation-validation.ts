import { prisma } from "@/lib/dal/catalog";
import { logger } from "@/lib/logger";

export const ANTI_LEAK_REGEX = [
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, // Email
  /(\+?\d{1,4}[-.\s]?)?\(?\d{2,4}?\)?[-.\s]?\d{3,5}[-.\s]?\d{3,5}/g, // Teléfonos
  /(whatsapp|celular|celu|wsp|wp|mail|correo|instagram|ig|facebook|fb|teléfono|telefono|número|numero|llamame|escribime|pago directo|por fuera|transferencia directa)/gi 
];

const PROHIBITED_WORDS = [
  "droga", "arma", "replica", "imitacion", "clon", 
  "falsificado", "estafa", "premium gratis", "hack"
];

/**
 * FIX-26a: Motor de Validación Automática de Productos
 * Analiza el contenido del producto para detectar infracciones antes de su publicación.
 */
export async function validateProductContent(productId: string) {
  try {
    const product = await prisma.masterProduct.findUnique({
      where: { id: productId },
      include: { category: true }
    });

    if (!product) return { success: false, error: "Producto no encontrado" };

    const issues: string[] = [];

    // 1. Detección de Palabras Prohibidas
    const contentToSearch = `${product.name} ${product.brand} ${product.description || ""}`.toLowerCase();
    const foundProhibited = PROHIBITED_WORDS.filter(word => contentToSearch.includes(word));
    
    if (foundProhibited.length > 0) {
      issues.push(`Contiene términos prohibidos: ${foundProhibited.join(", ")}`);
    }

    // 1b. Detección de Datos de Contacto (Anti-Leak) - FIX-22
    let hasLeak = false;
    ANTI_LEAK_REGEX.forEach(regex => {
      if (regex.test(contentToSearch)) hasLeak = true;
    });
    if (hasLeak) {
      issues.push("No está permitido incluir datos de contacto (teléfono, email, redes) en la descripción del producto.");
    }

    // 2. Validación de Precios (Detección de Outliers) - FIX-26b
    const price = Number(product.factoryCostPrice || product.bulkPrice || 0);
    if (price > 0 && price < 50 && !product.name.toLowerCase().includes("bolsa") && !product.name.toLowerCase().includes("unidad")) {
       issues.push("Precio sospechosamente bajo para el tipo de producto.");
    }

    // 3. Validación de Imágenes
    if (!product.images || product.images.length === 0) {
      issues.push("El producto no posee imágenes.");
    }

    // 4. Actualizar estado del producto si hay problemas
    if (issues.length > 0) {
      await prisma.masterProduct.update({
        where: { id: productId },
        data: { 
          isActive: false
        }
      });
      
      logger.warn(`[MODERATION] Producto ${productId} rechazado automáticamente`, { issues });
      return { success: false, issues };
    }

    return { success: true };
  } catch (error: any) {
    logger.error("[MODERATION-ERROR] Error validando producto", { productId, error: error.message });
    return { success: false, error: error.message };
  }
}

