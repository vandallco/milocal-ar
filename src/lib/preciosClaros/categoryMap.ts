/**
 * Mapeo entre categorías/subcategorías internas y términos de búsqueda
 * para las APIs de Precios Claros y VTEX. Incluye también un precio sugerido
 * al mayorista basado en los precios de referencia del mercado.
 */

export interface CategoryConfig {
  searchTerms: string[];   // Términos para consultar Precios Claros / VTEX
  pcCategoryId?: string;   // ID de categoría en Precios Claros (opcional)
  wholesaleSuggestedMargin: number; // % de descuento sugerido al mayorista vs. precio de retail
}

export const CATEGORY_MAP: Record<string, Record<string, CategoryConfig>> = {
  "Almacén": {
    "Aceites": { searchTerms: ["aceite girasol", "aceite oliva"], wholesaleSuggestedMargin: 0.30 },
    "Aceitunas y encurtidos": { searchTerms: ["aceitunas", "encurtidos"], wholesaleSuggestedMargin: 0.28 },
    "Aderezos y especias": { searchTerms: ["mayonesa", "ketchup", "mostaza", "especias"], wholesaleSuggestedMargin: 0.32 },
    "Arroces, legumbres y semillas": { searchTerms: ["arroz", "lenteja", "garbanzo"], wholesaleSuggestedMargin: 0.25 },
    "Conservas": { searchTerms: ["conserva tomate", "atún lata", "caballa"], wholesaleSuggestedMargin: 0.27 },
    "Desayuno y merienda": { searchTerms: ["galletita", "cereal", "mermelada", "dulce de leche"], wholesaleSuggestedMargin: 0.35 },
    "Frutas secas": { searchTerms: ["maní", "almendras", "nueces"], wholesaleSuggestedMargin: 0.30 },
    "Golosinas y chocolates": { searchTerms: ["chocolate", "caramelo", "alfajor"], wholesaleSuggestedMargin: 0.40 },
    "Harinas y pastas": { searchTerms: ["harina", "pasta fideos", "spaghetti"], wholesaleSuggestedMargin: 0.22 },
    "Panificados": { searchTerms: ["pan lactal", "pan de molde", "baguette"], wholesaleSuggestedMargin: 0.20 },
    "Para preparar": { searchTerms: ["caldo", "sopas sobre", "puré sobre"], wholesaleSuggestedMargin: 0.30 },
    "Snacks": { searchTerms: ["papas fritas", "palomitas", "chizito"], wholesaleSuggestedMargin: 0.38 },
  },
  "Frescos": {
    "Lácteos": { searchTerms: ["leche", "yogur", "queso"], wholesaleSuggestedMargin: 0.20 },
    "Carnicería / pollería": { searchTerms: ["pollo", "carne vacuna", "cerdo"], wholesaleSuggestedMargin: 0.18 },
    "Comidas elaboradas": { searchTerms: ["milanesa", "empanadas"], wholesaleSuggestedMargin: 0.22 },
    "Fiambrería": { searchTerms: ["jamón", "salame", "queso cremoso"], wholesaleSuggestedMargin: 0.25 },
    "Frutas": { searchTerms: ["manzana", "banana", "naranja"], wholesaleSuggestedMargin: 0.20 },
    "Huevos": { searchTerms: ["huevos docena"], wholesaleSuggestedMargin: 0.18 },
    "Levaduras y grasas": { searchTerms: ["manteca", "margarina", "levadura"], wholesaleSuggestedMargin: 0.22 },
    "Pastas y tapas": { searchTerms: ["tapas empanadas", "pasta fresca"], wholesaleSuggestedMargin: 0.25 },
    "Verduras": { searchTerms: ["tomate", "papa", "cebolla", "zanahoria"], wholesaleSuggestedMargin: 0.20 },
  },
  "Bebidas sin alcohol": {
    "Aguas": { searchTerms: ["agua mineral", "agua sin gas"], wholesaleSuggestedMargin: 0.30 },
    "Aguas saborizadas": { searchTerms: ["agua saborizada"],  wholesaleSuggestedMargin: 0.32 },
    "Gaseosas": { searchTerms: ["coca cola", "pepsi", "sprite", "fanta"], wholesaleSuggestedMargin: 0.28 },
    "Isotónicas y energizantes": { searchTerms: ["gatorade", "powerade", "monster", "red bull"], wholesaleSuggestedMargin: 0.35 },
    "Jugos": { searchTerms: ["jugo cepita", "jugo baggio", "jugo concentrado"], wholesaleSuggestedMargin: 0.30 },
    "Soda": { searchTerms: ["soda sifón"], wholesaleSuggestedMargin: 0.25 },
  },
  "Bebidas con alcohol": {
    "Cervezas": { searchTerms: ["cerveza quilmes", "cerveza stella", "cerveza brahma"], wholesaleSuggestedMargin: 0.28 },
    "Vinos": { searchTerms: ["vino tinto", "vino blanco", "malbec"], wholesaleSuggestedMargin: 0.32 },
    "Aperitivos": { searchTerms: ["fernet", "aperol", "campari"], wholesaleSuggestedMargin: 0.30 },
    "Espumantes": { searchTerms: ["champagne", "espumante"], wholesaleSuggestedMargin: 0.28 },
    "Sidras y otros": { searchTerms: ["sidra"], wholesaleSuggestedMargin: 0.25 },
  },
  "Limpieza": {
    "Lavandinas": { searchTerms: ["lavandina"], wholesaleSuggestedMargin: 0.30 },
    "Limpieza de la ropa": { searchTerms: ["lavandería detergente", "suavizante", "persil"], wholesaleSuggestedMargin: 0.30 },
    "Limpieza de pisos y muebles": { searchTerms: ["pino sol", "desengrasante"], wholesaleSuggestedMargin: 0.28 },
    "Papeles": { searchTerms: ["papel higiénico", "servilleta", "rollo cocina"], wholesaleSuggestedMargin: 0.25 },
    "Insecticidas": { searchTerms: ["raid", "baygon", "insecticida"], wholesaleSuggestedMargin: 0.35 },
  },
  "Perfumería y cuidado personal": {
    "Cuidado del Cabello": { searchTerms: ["shampoo", "acondicionador", "tinte cabello"], wholesaleSuggestedMargin: 0.38 },
    "Desodorantes": { searchTerms: ["desodorante dove", "desodorante rexona", "antitranspirante"], wholesaleSuggestedMargin: 0.35 },
    "Higiene Bucal": { searchTerms: ["pasta dental", "cepillo dental", "enjuague bucal"], wholesaleSuggestedMargin: 0.35 },
    "Jabones": { searchTerms: ["jabón tocador", "jabón líquido"], wholesaleSuggestedMargin: 0.32 },
  },
  "Bebés": {
    "Alimentación": { searchTerms: ["leche bebé", "pañales", "papilla"], wholesaleSuggestedMargin: 0.25 },
    "Higiene y accesorios": { searchTerms: ["toallitas bebé", "colonia bebé"], wholesaleSuggestedMargin: 0.30 },
  },
  "Mascotas": {
    "Alimento para Perros": { searchTerms: ["dog chow", "pedigree", "alimento perro"], wholesaleSuggestedMargin: 0.30 },
    "Alimento para Gatos": { searchTerms: ["cat chow", "whiskas", "alimento gato"], wholesaleSuggestedMargin: 0.30 },
    "Accesorios": { searchTerms: ["collar perro", "arena gato"], wholesaleSuggestedMargin: 0.35 },
  },
  "Alimentos congelados": {
    "Alimentos de soja": { searchTerms: ["hamburguesa soja", "milanesa soja"], wholesaleSuggestedMargin: 0.30 },
    "Carnes": { searchTerms: ["carne congelada", "milanesa congelada"], wholesaleSuggestedMargin: 0.22 },
    "Empanadas y tartas": { searchTerms: ["empanadas", "tarta congelada"], wholesaleSuggestedMargin: 0.28 },
    "Hamburguesas": { searchTerms: ["hamburguesa", "burger"], wholesaleSuggestedMargin: 0.25 },
    "Helados": { searchTerms: ["helado", "chunky monkey", "krem"], wholesaleSuggestedMargin: 0.35 },
    "Otros alimentos congelados": { searchTerms: ["congelado", "nuggets"], wholesaleSuggestedMargin: 0.28 },
    "Pescados y mariscos": { searchTerms: ["merluza", "langostino congelado"], wholesaleSuggestedMargin: 0.25 },
    "Pizzas": { searchTerms: ["pizza congelada", "pizza"], wholesaleSuggestedMargin: 0.30 },
    "Rebozados": { searchTerms: ["nuggets pollo", "bastones rebozados"], wholesaleSuggestedMargin: 0.28 },
    "Vegetales": { searchTerms: ["choclo congelado", "arvejas congeladas", "vegetal congelado"], wholesaleSuggestedMargin: 0.25 },
  },
  "Electrodomésticos y equipamiento para el hogar": {
    "Climatización": { searchTerms: ["ventilador", "calefactor", "aire acondicionado"], wholesaleSuggestedMargin: 0.20 },
    "Cocinas y hornos": { searchTerms: ["cocina gas", "horno eléctrico"], wholesaleSuggestedMargin: 0.18 },
    "Heladeras y freezers": { searchTerms: ["heladera", "freezer"], wholesaleSuggestedMargin: 0.18 },
    "Informática": { searchTerms: ["notebook", "tablet", "teclado"], wholesaleSuggestedMargin: 0.15 },
    "Lavado": { searchTerms: ["lavarropas", "secadora"], wholesaleSuggestedMargin: 0.18 },
    "Tv, audio y video": { searchTerms: ["televisor", "smart tv", "parlante"], wholesaleSuggestedMargin: 0.18 },
  },
  "Materiales para la construcción": {
    "Cemento y Cal": { searchTerms: ["cemento", "cal constructora"], wholesaleSuggestedMargin: 0.15 },
    "Pinturas": { searchTerms: ["pintura latex", "pintura exterior", "sherwin"], wholesaleSuggestedMargin: 0.25 },
    "Herramientas": { searchTerms: ["martillo", "destornillador", "sierra"], wholesaleSuggestedMargin: 0.28 },
    "Electricidad": { searchTerms: ["cables electricidad", "enchufes", "disyuntor"], wholesaleSuggestedMargin: 0.25 },
  },
};

/**
 * Dado el nombre de categoría y subcategoría, retorna los términos de búsqueda
 * y el margen sugerido para el mayorista.
 */
export function getCategoryConfig(category: string, subcategory: string): CategoryConfig | null {
  return CATEGORY_MAP[category]?.[subcategory] || null;
}

