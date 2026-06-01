import type { ProductOffer } from '@/types/catalog';

/**
 * Datos demo realistas con marcas y precios reales de Argentina (Abril 2025).
 * Se usan como fallback cuando la API de Precios Claros no responde.
 * Clave: término de búsqueda (match parcial).
 */
export const DEMO_PRODUCTS: Record<string, ProductOffer[]> = {
  // ALMAC�?N
  'aceite': [
    { id: 'd-ac1', name: 'Aceite de Girasol', brand: 'Cocinero', price: 2890, oldPrice: 3200, unit: '900ml', source: 'Vea Salta', category: 'Almacén', isPromotion: true },
    { id: 'd-ac2', name: 'Aceite de Girasol', brand: 'Natura', price: 3100, unit: '900ml', source: 'Carrefour NOA', category: 'Almacén', isPromotion: false },
    { id: 'd-ac3', name: 'Aceite de Oliva Extra Virgen', brand: 'Oliovita', price: 5990, oldPrice: 6800, unit: '500ml', source: 'ChangoMás', category: 'Almacén', isPromotion: true },
    { id: 'd-ac4', name: 'Aceite de Maíz', brand: 'Mazola', price: 3450, unit: '900ml', source: 'Jumbo NOA', category: 'Almacén', isPromotion: false },
    { id: 'd-ac5', name: 'Aceite Girasol Económico', brand: 'La �snica', price: 2650, unit: '900ml', source: 'Comodín Online', category: 'Almacén', isPromotion: false },
  ],
  'arroz': [
    { id: 'd-ar1', name: 'Arroz Largo Fino', brand: 'Gallo', price: 1890, oldPrice: 2100, unit: 'kg', source: 'Comodín Online', category: 'Almacén', isPromotion: true },
    { id: 'd-ar2', name: 'Arroz Largo Fino', brand: 'Molinos Ala', price: 1750, unit: 'kg', source: 'Vea Salta', category: 'Almacén', isPromotion: false },
    { id: 'd-ar3', name: 'Arroz Integral', brand: 'Marolio', price: 1950, unit: 'kg', source: 'Carrefour NOA', category: 'Almacén', isPromotion: false },
    { id: 'd-ar4', name: 'Arroz Largo Fino x5kg', brand: 'Gallo', price: 8900, oldPrice: 9500, unit: '5kg', source: 'ChangoMás', category: 'Almacén', isPromotion: true },
    { id: 'd-ar5', name: 'Arroz Basmati', brand: 'Zafran', price: 3200, unit: '500g', source: 'Jumbo NOA', category: 'Almacén', isPromotion: false },
  ],
  'leche': [
    { id: 'd-lc1', name: 'Leche Entera', brand: 'La Serenísima', price: 1190, oldPrice: 1450, unit: 'Sachet 1L', source: 'Vea Ahorro', category: 'Frescos', isPromotion: true },
    { id: 'd-lc2', name: 'Leche Entera', brand: 'La Lácteo', price: 990, unit: 'Sachet 1L', source: 'Comodín Online', category: 'Frescos', isPromotion: false },
    { id: 'd-lc3', name: 'Leche Descremada', brand: 'La Serenísima', price: 1290, unit: 'Sachet 1L', source: 'Carrefour NOA', category: 'Frescos', isPromotion: false },
    { id: 'd-lc4', name: 'Leche Entera Larga Vida', brand: 'Sancor', price: 1350, unit: '1L', source: 'Carrefour NOA', category: 'Frescos', isPromotion: false },
    { id: 'd-lc5', name: 'Leche Entera x6', brand: 'La Serenísima', price: 6800, oldPrice: 7800, unit: '6�-1L', source: 'ChangoMás', category: 'Frescos', isPromotion: true },
    { id: 'd-lc6', name: 'Leche Chocolatada', brand: 'Cindor', price: 1580, unit: '1L', source: 'Vea Salta', category: 'Frescos', isPromotion: false },
  ],
  'yogur': [
    { id: 'd-yo1', name: 'Yogur Natural', brand: 'La Serenísima', price: 890, unit: '190g', source: 'Vea Salta', category: 'Frescos', isPromotion: false },
    { id: 'd-yo2', name: 'Yogur Frutado Frutilla', brand: 'Sancor Bebé', price: 750, oldPrice: 900, unit: '190g', source: 'Carrefour NOA', category: 'Frescos', isPromotion: true },
    { id: 'd-yo3', name: 'Yogur Griego Natural', brand: 'Ilolay', price: 1290, unit: '150g', source: 'Jumbo NOA', category: 'Frescos', isPromotion: false },
    { id: 'd-yo4', name: 'Yogur Bebible Frutilla', brand: 'Actimel', price: 2100, unit: '4�-100g', source: 'ChangoMás', category: 'Frescos', isPromotion: false },
    { id: 'd-yo5', name: 'Yogur Entero Natural x1kg', brand: 'La Serenísima', price: 3200, oldPrice: 3800, unit: '1kg', source: 'Comodín Online', category: 'Frescos', isPromotion: true },
  ],
  'queso': [
    { id: 'd-qu1', name: 'Queso Cremoso', brand: 'La Paulina', price: 4890, unit: 'kg', source: 'Vea Salta', category: 'Frescos', isPromotion: false },
    { id: 'd-qu2', name: 'Queso Mozzarella', brand: 'Mastellone', price: 5200, unit: 'kg', source: 'Carrefour NOA', category: 'Frescos', isPromotion: false },
    { id: 'd-qu3', name: 'Queso en Barra Tybo', brand: 'Tregar', price: 3900, unit: '400g', source: 'ChangoMás', category: 'Frescos', isPromotion: false },
    { id: 'd-qu4', name: 'Queso Reggianito Rallado', brand: 'La Serenísima', price: 2890, oldPrice: 3200, unit: '200g', source: 'Jumbo NOA', category: 'Frescos', isPromotion: true },
    { id: 'd-qu5', name: 'Queso Untable Natural', brand: 'Casancrem', price: 2100, unit: '190g', source: 'Comodín Online', category: 'Frescos', isPromotion: false },
  ],
  'galletita': [
    { id: 'd-ga1', name: 'Galletitas Crackers', brand: 'Criollitas', price: 1290, oldPrice: 1500, unit: '230g', source: 'Vea Salta', category: 'Almacén', isPromotion: true },
    { id: 'd-ga2', name: 'Galletitas Chocolate', brand: 'Oreo', price: 1890, unit: '119g', source: 'Carrefour NOA', category: 'Almacén', isPromotion: false },
    { id: 'd-ga3', name: 'Galletitas Salvado', brand: 'Traganini', price: 1450, unit: '200g', source: 'ChangoMás', category: 'Almacén', isPromotion: false },
    { id: 'd-ga4', name: 'Galletitas Dulces Marineras', brand: 'Terrabusi', price: 1100, unit: '250g', source: 'Comodín Online', category: 'Almacén', isPromotion: false },
    { id: 'd-ga5', name: 'Galleta Agua y Sal', brand: '9 de Oro', price: 980, oldPrice: 1200, unit: '200g', source: 'Jumbo NOA', category: 'Almacén', isPromotion: true },
  ],
  'dulce de leche': [
    { id: 'd-dl1', name: 'Dulce de Leche Repostero', brand: 'La Serenísima', price: 2890, unit: '400g', source: 'Vea Salta', category: 'Almacén', isPromotion: false },
    { id: 'd-dl2', name: 'Dulce de Leche Familiar', brand: 'Estancia Niño', price: 2100, oldPrice: 2500, unit: '400g', source: 'Carrefour NOA', category: 'Almacén', isPromotion: true },
    { id: 'd-dl3', name: 'Dulce de Leche Clásico', brand: 'Chimbote', price: 1950, unit: '400g', source: 'Comodín Online', category: 'Almacén', isPromotion: false },
    { id: 'd-dl4', name: 'Dulce de Leche Light', brand: 'La Serenísima', price: 3100, unit: '400g', source: 'ChangoMás', category: 'Almacén', isPromotion: false },
    { id: 'd-dl5', name: 'Dulce de Leche x1kg', brand: 'Manjar', price: 5800, oldPrice: 6500, unit: '1kg', source: 'Jumbo NOA', category: 'Almacén', isPromotion: true },
  ],
  'coca cola': [
    { id: 'd-cc1', name: 'Coca-Cola', brand: 'Coca-Cola', price: 1890, unit: '1.5L', source: 'Vea Salta', category: 'Bebidas sin alcohol', isPromotion: false },
    { id: 'd-cc2', name: 'Coca-Cola Zero', brand: 'Coca-Cola', price: 1890, unit: '1.5L', source: 'Carrefour NOA', category: 'Bebidas sin alcohol', isPromotion: false },
    { id: 'd-cc3', name: 'Coca-Cola x6', brand: 'Coca-Cola', price: 9800, oldPrice: 11400, unit: '6�-1.5L', source: 'ChangoMás', category: 'Bebidas sin alcohol', isPromotion: true },
    { id: 'd-cc4', name: 'Coca-Cola Lata', brand: 'Coca-Cola', price: 890, unit: '354ml', source: 'Comodín Online', category: 'Bebidas sin alcohol', isPromotion: false },
    { id: 'd-cc5', name: 'Sprinte Limón', brand: 'Coca-Cola', price: 1750, unit: '1.5L', source: 'Jumbo NOA', category: 'Bebidas sin alcohol', isPromotion: false },
  ],
  'gaseosa': [
    { id: 'd-gs1', name: 'Pepsi Cola', brand: 'PepsiCo', price: 1690, oldPrice: 1900, unit: '1.5L', source: 'Carrefour NOA', category: 'Bebidas sin alcohol', isPromotion: true },
    { id: 'd-gs2', name: '7UP', brand: 'PepsiCo', price: 1690, unit: '1.5L', source: 'Vea Salta', category: 'Bebidas sin alcohol', isPromotion: false },
    { id: 'd-gs3', name: 'Manaos Cola', brand: 'Manaos', price: 990, unit: '2L', source: 'Comodín Online', category: 'Bebidas sin alcohol', isPromotion: false },
    { id: 'd-gs4', name: 'Manaos Naranja', brand: 'Manaos', price: 990, unit: '2L', source: 'Comodín Online', category: 'Bebidas sin alcohol', isPromotion: false },
    { id: 'd-gs5', name: 'Fanta Naranja', brand: 'Coca-Cola', price: 1790, unit: '1.5L', source: 'ChangoMás', category: 'Bebidas sin alcohol', isPromotion: false },
  ],
  'agua': [
    { id: 'd-ag1', name: 'Agua Mineral Sin Gas', brand: 'Villa del Sur', price: 890, unit: '1.5L', source: 'Vea Salta', category: 'Bebidas sin alcohol', isPromotion: false },
    { id: 'd-ag2', name: 'Agua Mineral Sin Gas', brand: 'Villavicencio', price: 950, unit: '1.5L', source: 'Carrefour NOA', category: 'Bebidas sin alcohol', isPromotion: false },
    { id: 'd-ag3', name: 'Agua Saborizada Limón', brand: 'Levité', price: 1050, oldPrice: 1250, unit: '1.5L', source: 'ChangoMás', category: 'Bebidas sin alcohol', isPromotion: true },
    { id: 'd-ag4', name: 'Agua Con Gas', brand: 'Villavicencio', price: 990, unit: '1.5L', source: 'Jumbo NOA', category: 'Bebidas sin alcohol', isPromotion: false },
    { id: 'd-ag5', name: 'Agua x12', brand: 'Villa del Sur', price: 9800, oldPrice: 11500, unit: '12�-1.5L', source: 'ChangoMás', category: 'Bebidas sin alcohol', isPromotion: true },
  ],
  'cerveza': [
    { id: 'd-ce1', name: 'Cerveza Rubia', brand: 'Quilmes', price: 1290, unit: '1L', source: 'Comodín Online', category: 'Bebidas con alcohol', isPromotion: false },
    { id: 'd-ce2', name: 'Cerveza Lata', brand: 'Brahma', price: 790, unit: '473ml', source: 'Vea Salta', category: 'Bebidas con alcohol', isPromotion: false },
    { id: 'd-ce3', name: 'Cerveza Rubia x6', brand: 'Quilmes', price: 7200, oldPrice: 8500, unit: '6�-1L', source: 'ChangoMás', category: 'Bebidas con alcohol', isPromotion: true },
    { id: 'd-ce4', name: 'Cerveza Negra', brand: 'Imperial', price: 1490, unit: '1L', source: 'Jumbo NOA', category: 'Bebidas con alcohol', isPromotion: false },
    { id: 'd-ce5', name: 'Cerveza Artesanal IPA', brand: 'Beagle', price: 2100, unit: '710ml', source: 'Carrefour NOA', category: 'Bebidas con alcohol', isPromotion: false },
  ],
  'lavandina': [
    { id: 'd-lv1', name: 'Lavandina Clásica', brand: 'Ayudín', price: 890, oldPrice: 1050, unit: '1L', source: 'Vea Salta', category: 'Limpieza', isPromotion: true },
    { id: 'd-lv2', name: 'Lavandina Concentrada', brand: 'Clorox', price: 1290, unit: '1L', source: 'Carrefour NOA', category: 'Limpieza', isPromotion: false },
    { id: 'd-lv3', name: 'Lavandina 2L', brand: 'Ayudín', price: 1650, unit: '2L', source: 'ChangoMás', category: 'Limpieza', isPromotion: false },
    { id: 'd-lv4', name: 'Lavandina Gel', brand: 'Clorox', price: 1450, unit: '750ml', source: 'Comodín Online', category: 'Limpieza', isPromotion: false },
    { id: 'd-lv5', name: 'Lavandina x5L', brand: 'Ayudín', price: 3500, oldPrice: 4200, unit: '5L', source: 'Jumbo NOA', category: 'Limpieza', isPromotion: true },
  ],
  'detergente': [
    { id: 'd-de1', name: 'Detergente Líquido', brand: 'Magistral', price: 890, oldPrice: 1100, unit: '750ml', source: 'Vea Salta', category: 'Limpieza', isPromotion: true },
    { id: 'd-de2', name: 'Detergente Concentrado', brand: 'Ala', price: 2100, unit: '750ml', source: 'ChangoMás', category: 'Limpieza', isPromotion: false },
    { id: 'd-de3', name: 'Jabón en Polvo', brand: 'Omo', price: 4500, unit: 'kg', source: 'Carrefour NOA', category: 'Limpieza', isPromotion: false },
    { id: 'd-de4', name: 'Jabón en Polvo', brand: 'Skip', price: 4200, oldPrice: 5100, unit: 'kg', source: 'Comodín Online', category: 'Limpieza', isPromotion: true },
    { id: 'd-de5', name: 'Suavizante Floral', brand: 'Comfort', price: 2800, unit: '900ml', source: 'Jumbo NOA', category: 'Limpieza', isPromotion: false },
  ],
  'papel higiénico': [
    { id: 'd-ph1', name: 'Papel Higiénico Doble Hoja x4', brand: 'Elite', price: 2890, oldPrice: 3500, unit: '4 unid.', source: 'Vea Salta', category: 'Limpieza', isPromotion: true },
    { id: 'd-ph2', name: 'Papel Higiénico x8', brand: 'Higienol', price: 4200, unit: '8 unid.', source: 'Carrefour NOA', category: 'Limpieza', isPromotion: false },
    { id: 'd-ph3', name: 'Papel Higiénico Doble x12', brand: 'Princesa', price: 5900, oldPrice: 7000, unit: '12 unid.', source: 'ChangoMás', category: 'Limpieza', isPromotion: true },
    { id: 'd-ph4', name: 'Rollo de Cocina', brand: 'Ayudín', price: 890, unit: '2 rollos', source: 'Comodín Online', category: 'Limpieza', isPromotion: false },
    { id: 'd-ph5', name: 'Servilletas x100', brand: 'Higienol', price: 750, unit: '100 unid.', source: 'Jumbo NOA', category: 'Limpieza', isPromotion: false },
  ],
  'shampoo': [
    { id: 'd-sh1', name: 'Shampoo Hidratación', brand: 'Sedal', price: 3200, oldPrice: 3900, unit: '650ml', source: 'Vea Salta', category: 'Perfumería', isPromotion: true },
    { id: 'd-sh2', name: 'Shampoo Anticaspa', brand: 'Head & Shoulders', price: 3890, unit: '400ml', source: 'Carrefour NOA', category: 'Perfumería', isPromotion: false },
    { id: 'd-sh3', name: 'Shampoo Dove', brand: 'Dove', price: 3500, unit: '750ml', source: 'ChangoMás', category: 'Perfumería', isPromotion: false },
    { id: 'd-sh4', name: 'Shampoo 2en1', brand: 'Pantene', price: 3700, oldPrice: 4500, unit: '400ml', source: 'Comodín Online', category: 'Perfumería', isPromotion: true },
    { id: 'd-sh5', name: 'Acondicionador Hidratación', brand: 'Sedal', price: 3100, unit: '650ml', source: 'Jumbo NOA', category: 'Perfumería', isPromotion: false },
  ],
  'desodorante': [
    { id: 'd-deo1', name: 'Desodorante Aerosol Original', brand: 'Rexona', price: 2890, oldPrice: 3400, unit: '150ml', source: 'Vea Salta', category: 'Perfumería', isPromotion: true },
    { id: 'd-deo2', name: 'Desodorante Antitranspirante', brand: 'Dove', price: 2950, unit: '150ml', source: 'Carrefour NOA', category: 'Perfumería', isPromotion: false },
    { id: 'd-deo3', name: 'Desodorante Roll-On', brand: 'Rexona', price: 2100, unit: '50ml', source: 'ChangoMás', category: 'Perfumería', isPromotion: false },
    { id: 'd-deo4', name: 'Desodorante Spray Azul', brand: 'Axe', price: 2750, oldPrice: 3200, unit: '152ml', source: 'Comodín Online', category: 'Perfumería', isPromotion: true },
    { id: 'd-deo5', name: 'Desodorante Mujer Sport', brand: 'Nivea', price: 2890, unit: '150ml', source: 'Jumbo NOA', category: 'Perfumería', isPromotion: false },
  ],
  'pasta dental': [
    { id: 'd-pd1', name: 'Pasta Dental Blanqueadora', brand: 'Colgate', price: 1890, oldPrice: 2200, unit: '90g', source: 'Vea Salta', category: 'Perfumería', isPromotion: true },
    { id: 'd-pd2', name: 'Pasta Dental Triple Acción', brand: 'Oral-B', price: 2100, unit: '70g', source: 'Carrefour NOA', category: 'Perfumería', isPromotion: false },
    { id: 'd-pd3', name: 'Enjuague Bucal', brand: 'Listerine', price: 2890, unit: '500ml', source: 'ChangoMás', category: 'Perfumería', isPromotion: false },
    { id: 'd-pd4', name: 'Cepillo Dental Medio', brand: 'Colgate', price: 890, unit: '1 unid.', source: 'Comodín Online', category: 'Perfumería', isPromotion: false },
    { id: 'd-pd5', name: 'Pasta Dental Niños', brand: 'Colgate Kids', price: 1650, oldPrice: 2000, unit: '75g', source: 'Jumbo NOA', category: 'Perfumería', isPromotion: true },
  ],
  'dog chow': [
    { id: 'd-dc1', name: 'Alimento Perros Adultos', brand: 'Dog Chow', price: 8900, oldPrice: 10500, unit: '3kg', source: 'Vea Salta', category: 'Mascotas', isPromotion: true },
    { id: 'd-dc2', name: 'Alimento Perros Cachorros', brand: 'Pedigree', price: 7800, unit: '3kg', source: 'Carrefour NOA', category: 'Mascotas', isPromotion: false },
    { id: 'd-dc3', name: 'Alimento Perros Adultos', brand: 'Eukanuba', price: 12500, unit: '3kg', source: 'Jumbo NOA', category: 'Mascotas', isPromotion: false },
    { id: 'd-dc4', name: 'Alimento Perros Razas Grandes', brand: 'Royal Canin', price: 14900, oldPrice: 17000, unit: '3kg', source: 'ChangoMás', category: 'Mascotas', isPromotion: true },
    { id: 'd-dc5', name: 'Snack Perro Hueso', brand: 'Canid', price: 1200, unit: '100g', source: 'Comodín Online', category: 'Mascotas', isPromotion: false },
  ],
  'alimento gato': [
    { id: 'd-ac1g', name: 'Alimento Gato Adulto', brand: 'Whiskas', price: 7200, oldPrice: 8500, unit: '3kg', source: 'Vea Salta', category: 'Mascotas', isPromotion: true },
    { id: 'd-ac2g', name: 'Alimento Gato Adulto', brand: 'Cat Chow', price: 7900, unit: '3kg', source: 'Carrefour NOA', category: 'Mascotas', isPromotion: false },
    { id: 'd-ac3g', name: 'Arena Sanitaria Perfumada', brand: 'Durasand', price: 4200, oldPrice: 5000, unit: '5kg', source: 'Comodín Online', category: 'Mascotas', isPromotion: true },
    { id: 'd-ac4g', name: 'Alimento Gato Premium', brand: 'Royal Canin', price: 13800, unit: '2kg', source: 'Jumbo NOA', category: 'Mascotas', isPromotion: false },
    { id: 'd-ac5g', name: 'Pouch Gato Atún', brand: 'Whiskas', price: 650, unit: '85g', source: 'ChangoMás', category: 'Mascotas', isPromotion: false },
  ],
  'pañales': [
    { id: 'd-pan1', name: 'Pañales Talla M x40', brand: 'Pampers', price: 14500, oldPrice: 17000, unit: '40 unid.', source: 'Vea Salta', category: 'Bebés', isPromotion: true },
    { id: 'd-pan2', name: 'Pañales G x36', brand: 'Huggies', price: 13800, unit: '36 unid.', source: 'Carrefour NOA', category: 'Bebés', isPromotion: false },
    { id: 'd-pan3', name: 'Toallitas Húmedas x80', brand: 'Pampers', price: 3200, oldPrice: 3900, unit: '80 unid.', source: 'ChangoMás', category: 'Bebés', isPromotion: true },
    { id: 'd-pan4', name: 'Leche en Polvo Bebé Etapa 2', brand: 'Nan', price: 12900, unit: '400g', source: 'Jumbo NOA', category: 'Bebés', isPromotion: false },
    { id: 'd-pan5', name: 'Pañales XL x32', brand: 'Pampers', price: 15200, unit: '32 unid.', source: 'Comodín Online', category: 'Bebés', isPromotion: false },
  ],
  'empanadas': [
    { id: 'd-emp1', name: 'Empanadas de Carne x12', brand: 'Granja del Sol', price: 5900, oldPrice: 7200, unit: '12 unid.', source: 'Vea Salta', category: 'Alimentos congelados', isPromotion: true },
    { id: 'd-emp2', name: 'Empanadas de Pollo x12', brand: 'Granja del Sol', price: 5700, unit: '12 unid.', source: 'Carrefour NOA', category: 'Alimentos congelados', isPromotion: false },
    { id: 'd-emp3', name: 'Tarta de Verdura', brand: 'Las Delicias', price: 3900, unit: '450g', source: 'ChangoMás', category: 'Alimentos congelados', isPromotion: false },
    { id: 'd-emp4', name: 'Empanadas de Jamón x12', brand: 'Granja el Sol', price: 5500, oldPrice: 6500, unit: '12 unid.', source: 'Comodín Online', category: 'Alimentos congelados', isPromotion: true },
    { id: 'd-emp5', name: 'Empanadas Criollas x6', brand: 'Comidas del Norte', price: 3200, unit: '6 unid.', source: 'Jumbo NOA', category: 'Alimentos congelados', isPromotion: false },
  ],
  'pizza': [
    { id: 'd-pi1', name: 'Pizza Mozzarella Congelada', brand: 'Baggio', price: 4200, oldPrice: 5200, unit: '350g', source: 'Vea Salta', category: 'Alimentos congelados', isPromotion: true },
    { id: 'd-pi2', name: 'Pizza Jamón y Morrones', brand: 'Tops', price: 3900, unit: '350g', source: 'Carrefour NOA', category: 'Alimentos congelados', isPromotion: false },
    { id: 'd-pi3', name: 'Pizza 4 Quesos', brand: 'Baggio', price: 4500, unit: '350g', source: 'ChangoMás', category: 'Alimentos congelados', isPromotion: false },
    { id: 'd-pi4', name: 'Pizza Muzarela Grande', brand: 'Tops', price: 5800, oldPrice: 6800, unit: '500g', source: 'Comodín Online', category: 'Alimentos congelados', isPromotion: true },
    { id: 'd-pi5', name: 'Mini Pizzas x4', brand: 'Serenissima', price: 3200, unit: '4 unid.', source: 'Jumbo NOA', category: 'Alimentos congelados', isPromotion: false },
  ],
  'hamburguesa': [
    { id: 'd-hb1', name: 'Hamburguesas de Res x4', brand: 'Paty', price: 3500, oldPrice: 4200, unit: '4�-130g', source: 'Vea Salta', category: 'Alimentos congelados', isPromotion: true },
    { id: 'd-hb2', name: 'Hamburguesas Doble x6', brand: 'Vienissima', price: 5900, unit: '6 unid.', source: 'Carrefour NOA', category: 'Alimentos congelados', isPromotion: false },
    { id: 'd-hb3', name: 'Nuggets de Pollo x12', brand: 'Granja del Sol', price: 4200, oldPrice: 5100, unit: '12 unid.', source: 'ChangoMás', category: 'Alimentos congelados', isPromotion: true },
    { id: 'd-hb4', name: 'Hamburguesa Vegana', brand: 'NotMeat', price: 4900, unit: '2 unid.', source: 'Jumbo NOA', category: 'Alimentos congelados', isPromotion: false },
    { id: 'd-hb5', name: 'Hamburguesa de Pollo x4', brand: 'Paty', price: 3200, unit: '4�-100g', source: 'Comodín Online', category: 'Alimentos congelados', isPromotion: false },
  ],
  'mayonesa': [
    { id: 'd-my1', name: 'Mayonesa Clásica', brand: 'Hellmann\'s', price: 2890, oldPrice: 3400, unit: '500g', source: 'Vea Salta', category: 'Almacén', isPromotion: true },
    { id: 'd-my2', name: 'Mayonesa Light', brand: 'Hellmann\'s', price: 3100, unit: '500g', source: 'Carrefour NOA', category: 'Almacén', isPromotion: false },
    { id: 'd-my3', name: 'Ketchup', brand: 'Heinz', price: 2500, unit: '397g', source: 'ChangoMás', category: 'Almacén', isPromotion: false },
    { id: 'd-my4', name: 'Mostaza', brand: 'Fanacoa', price: 1890, unit: '500g', source: 'Comodín Online', category: 'Almacén', isPromotion: false },
    { id: 'd-my5', name: 'Aderezo Cesar', brand: 'Kraft', price: 2100, oldPrice: 2500, unit: '250ml', source: 'Jumbo NOA', category: 'Almacén', isPromotion: true },
  ],
  'atún': [
    { id: 'd-at1', name: 'Atún al Natural', brand: 'La Campagnola', price: 1290, oldPrice: 1600, unit: '170g', source: 'Vea Salta', category: 'Almacén', isPromotion: true },
    { id: 'd-at2', name: 'Atún en Aceite', brand: 'Cormoran', price: 1150, unit: '170g', source: 'Carrefour NOA', category: 'Almacén', isPromotion: false },
    { id: 'd-at3', name: 'Atún x3 Latas', brand: 'La Campagnola', price: 3500, oldPrice: 4200, unit: '3�-170g', source: 'ChangoMás', category: 'Almacén', isPromotion: true },
    { id: 'd-at4', name: 'Caballa en Aceite', brand: 'La Campagnola', price: 1090, unit: '170g', source: 'Comodín Online', category: 'Almacén', isPromotion: false },
    { id: 'd-at5', name: 'Sardinas en Salsa', brand: 'Ramber', price: 980, unit: '125g', source: 'Jumbo NOA', category: 'Almacén', isPromotion: false },
  ],
  'harina': [
    { id: 'd-ha1', name: 'Harina 000 Común', brand: 'Cañuelas', price: 1290, oldPrice: 1600, unit: 'kg', source: 'Vea Salta', category: 'Almacén', isPromotion: true },
    { id: 'd-ha2', name: 'Harina 0000 Extra Fina', brand: 'Blancaflor', price: 1650, unit: 'kg', source: 'Carrefour NOA', category: 'Almacén', isPromotion: false },
    { id: 'd-ha3', name: 'Fideos Guisero N°5', brand: 'Matarazzo', price: 980, unit: '500g', source: 'Comodín Online', category: 'Almacén', isPromotion: false },
    { id: 'd-ha4', name: 'Fideos Spaghetti', brand: 'Lucchetti', price: 1050, oldPrice: 1300, unit: '500g', source: 'ChangoMás', category: 'Almacén', isPromotion: true },
    { id: 'd-ha5', name: 'Harina de Trigo Integral', brand: 'Morixe', price: 1490, unit: 'kg', source: 'Jumbo NOA', category: 'Almacén', isPromotion: false },
  ],
  'chocolate': [
    { id: 'd-ch1', name: 'Chocolate con Leche', brand: 'Milka', price: 1890, oldPrice: 2300, unit: '100g', source: 'Vea Salta', category: 'Almacén', isPromotion: true },
    { id: 'd-ch2', name: 'Alfajor Triple de Chocolate', brand: 'Havanna', price: 1250, unit: '1 unid.', source: 'Carrefour NOA', category: 'Almacén', isPromotion: false },
    { id: 'd-ch3', name: 'Chocolate Semiamargo', brand: 'Águila', price: 1790, unit: '100g', source: 'ChangoMás', category: 'Almacén', isPromotion: false },
    { id: 'd-ch4', name: 'Cacao en Polvo Amargo', brand: 'Nesquik', price: 2890, oldPrice: 3400, unit: '200g', source: 'Comodín Online', category: 'Almacén', isPromotion: true },
    { id: 'd-ch5', name: 'Bombones Surtidos', brand: 'Felfort', price: 2100, unit: '200g', source: 'Jumbo NOA', category: 'Almacén', isPromotion: false },
  ],
  'pollo': [
    { id: 'd-po1', name: 'Pollo Entero', brand: 'Prodefa', price: 4890, oldPrice: 5500, unit: 'kg', source: 'Vea Salta', category: 'Frescos', isPromotion: true },
    { id: 'd-po2', name: 'Pechuga de Pollo', brand: 'Granja del Norte', price: 6200, unit: 'kg', source: 'Carrefour NOA', category: 'Frescos', isPromotion: false },
    { id: 'd-po3', name: 'Muslo de Pollo', brand: 'La Granja', price: 4200, unit: 'kg', source: 'Comodín Online', category: 'Frescos', isPromotion: false },
    { id: 'd-po4', name: 'Filet de Pechuga', brand: 'Prodefa', price: 6500, oldPrice: 7800, unit: 'kg', source: 'ChangoMás', category: 'Frescos', isPromotion: true },
    { id: 'd-po5', name: 'Milanesa de Pollo', brand: 'Granja del Norte', price: 7200, unit: 'kg', source: 'Jumbo NOA', category: 'Frescos', isPromotion: false },
  ],
  // Generic fallback for unmatched terms
  '_generic': [
    { id: 'd-gx1', name: 'Producto en Oferta', brand: 'Varias Marcas', price: 1500, oldPrice: 2000, unit: 'unid.', source: 'Vea Salta', category: 'Varios', isPromotion: true },
    { id: 'd-gx2', name: 'Producto Destacado', brand: 'Marca Local', price: 2200, unit: 'unid.', source: 'Carrefour NOA', category: 'Varios', isPromotion: false },
    { id: 'd-gx3', name: 'Pack Económico', brand: 'Marolio', price: 3900, oldPrice: 4800, unit: 'pack', source: 'ChangoMás', category: 'Varios', isPromotion: true },
    { id: 'd-gx4', name: 'Oferta Especial', brand: 'Arcor', price: 1800, unit: 'unid.', source: 'Comodín Online', category: 'Varios', isPromotion: false },
    { id: 'd-gx5', name: 'Producto Económico', brand: 'Día %', price: 1200, unit: 'unid.', source: 'DIA Salta', category: 'Varios', isPromotion: false },
  ],
};

/**
 * Busca en el demo dataset usando el término de búsqueda.
 * Retorna los productos del primer key que haga match parcial,
 * o el conjunto genérico si no hay match.
 */
export function searchDemoProducts(searchTerm: string): ProductOffer[] {
  const term = searchTerm.toLowerCase();

  // Buscar key con match parcial
  for (const [key, products] of Object.entries(DEMO_PRODUCTS)) {
    if (key === '_generic') continue;
    if (term.includes(key) || key.includes(term)) {
      return products;
    }
  }

  // Buscar en múltiples keywords
  const keywords = term.split(' ').filter(w => w.length > 3);
  for (const kw of keywords) {
    for (const [key, products] of Object.entries(DEMO_PRODUCTS)) {
      if (key === '_generic') continue;
      if (key.includes(kw)) return products;
    }
  }

  return DEMO_PRODUCTS['_generic'];
}

