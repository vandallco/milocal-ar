import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// =============================================
// CONSTANTES DE DATOS REALISTAS
// =============================================

const SALTA_CENTER = { lat: -24.7829, lng: -65.4232 };

// Ciudades dentro de 55km de Salta capital
const SALTA_CITIES = [
  { name: 'Salta', lat: -24.7829, lng: -65.4232, dist: 0 },
  { name: 'San Lorenzo', lat: -24.7344, lng: -65.4667, dist: 7 },
  { name: 'Vaqueros', lat: -24.8167, lng: -65.4167, dist: 5 },
  { name: 'La Caldera', lat: -24.6500, lng: -65.4500, dist: 15 },
  { name: 'Campo Quijano', lat: -24.9000, lng: -65.5167, dist: 16 },
  { name: 'Cerrillos', lat: -24.8833, lng: -65.5333, dist: 14 },
  { name: 'Rosario de Lerma', lat: -24.9167, lng: -65.5333, dist: 18 },
  { name: 'El Carril', lat: -24.8333, lng: -65.4167, dist: 7 },
  { name: 'Chicoana', lat: -25.0500, lng: -65.5667, dist: 32 },
  { name: 'General G�emes', lat: -24.5833, lng: -64.9500, dist: 50 },
  { name: 'La Vi�a', lat: -25.2333, lng: -65.6000, dist: 52 },
  { name: 'Cafayate', lat: -26.0667, lng: -65.9667, dist: 185 }, // Fuera de 55km pero para diversidad
];

// Categor�as de productos mayoristas
const CATEGORIES = [
  'Bebidas y Gaseosas',
  'Bebidas Alcoh�licas',
  'L�cteos y quesos',
  'Fiambres y embutidos',
  'Alimentos secos y envasados',
  'Limpieza del hogar',
  'Perfumer�a y cuidado personal',
  'Kiosko y tabaquer�a',
  'Congelados',
  'Panaderia y pasteler�a',
  'Carnicer�a y aves',
  'Verduler�a y frutas',
  'Golosinas y snacks',
  'F�rmacos y salud',
  'Ropa y textiles',
  'Electrodom�sticos',
  'Art�culos de libreria',
  'Mascotas y veterinaria',
];

// Rubros de mayoristas
const MAYORISTA_RUBROS = [
  'Supermercado Mayorista',
  'Distribuidora de Bebidas',
  'Distribuidora de L�cteos',
  'Distribuidora de Alimentos',
  'Ferroorter�a y Limpieza',
  'Kiosko Mayorista',
  'Distribuidora de Fiambres',
  'Dep�sito de Despensa',
  'Distribuidora de Perfumer�a',
  'Distribuidora de Congelados',
];

// Nombres de mayoristas
const MAYORISTA_NAMES = [
  'Distribuidora Norte�a S.R.L.',
  'Dep�sito La Salte�a',
  'Mayorista del Valle',
  'Supermercado Mayorista El Arriero',
  'Distribuidora Lerma',
  'Bebidas del Norte S.A.',
  'Almac�n del Aborigen',
  'Distribuidora G�emes',
  'El Colono Mayorista',
  'Frigor�fico Salta',
  'La Fortaleza Distribuciones',
  'Dep�sito San Lorenzo',
  'Casa Central Bebidas',
  'Mayorista Cerrillos',
  'Distribuidora Andina',
  'El Guarani Mayorista',
  'Distribuidora del Noroeste',
  'Super Depot S.A.',
  'Distribuidora Campo Verde',
  'Almac�n de la Patria',
];

// Nombres de minoristas (kioscos, despensas, almacenes)
const MINORISTA_NAMES = [
  'Despensa Lo de Juan',
  'Kiosco La Esquina',
  'Almac�n Don Pedro',
  'Minimarket El Sol',
  'Kiosco de la Villa',
  'Despensa San Martin',
  'Kiosko El Buen Precio',
  'Almac�n La Estrella',
  'Kiosco 24 Horas',
  'Despensa Familiar',
  'Minimarket El Progreso',
  'Kiosko La Esperanza',
  'Almac�n Do�a Rosa',
  'Despensa El Norte�o',
  'Kiosko Los Amigos',
  'Despensa La Uni�n',
  'Minimarket San Miguel',
  'Kiosko El Vecino',
  'Almac�n La G�ndola',
  'Despensa Tio Mario',
  'Kiosko La Brisas',
  'Minimarket El Puente',
  'Despensa El Tri�ngulo',
  'Kiosco La Playa',
  'Almac�n Don Ra�l',
  'Despensa Mi Tierra',
  'Kiosko El Punto',
  'Minimarket La Comunidad',
  'Despensa El Campesino',
  'Kiosko La Fronteira',
];

// Nombres de f�bricas (repartidas en Argentina)
const FABRICA_DATA: { name: string; city: string; province: string; rubro: string; lat: number; lng: number }[] = [
  // Bebidas
  { name: 'Cerveceria Norte�a S.A.', city: 'Z�rate', province: 'Buenos Aires', rubro: 'Cerveza', lat: -34.10, lng: -59.02 },
  { name: 'Aguas del Sur S.A.', city: 'C�rdoba', province: 'C�rdoba', rubro: 'Gaseosas', lat: -31.42, lng: -64.18 },
  { name: 'Bodegas del Valle', city: 'Maip�', province: 'Mendoza', rubro: 'Vinos', lat: -33.05, lng: -68.82 },
  { name: 'Malbec Argentina S.R.L.', city: 'Luj�n de Cuyo', province: 'Mendoza', rubro: 'Vinos', lat: -33.02, lng: -68.88 },
  { name: 'Destilerias del Litoral', city: 'Paran�', province: 'Entre Rios', rubro: 'Aperitivos', lat: -31.73, lng: -60.53 },
  // L�cteos
  { name: 'L�cteos San Marcos S.A.', city: 'Rafaela', province: 'Santa Fe', rubro: 'L�cteos', lat: -31.25, lng: -61.49 },
  { name: 'Cooperativa Tambera del Norte', city: 'Villa Maria', province: 'C�rdoba', rubro: 'L�cteos', lat: -32.41, lng: -63.24 },
  { name: 'Quesos del Sur S.R.L.', city: 'Tandil', province: 'Buenos Aires', rubro: 'Quesos', lat: -37.32, lng: -59.13 },
  { name: 'La Serenisima Filial NOA', city: 'San Miguel de Tucum�n', province: 'Tucum�n', rubro: 'L�cteos', lat: -26.82, lng: -65.22 },
  // Alimentos
  { name: 'Molino del Centro S.A.', city: 'Pergamino', province: 'Buenos Aires', rubro: 'Harinas', lat: -33.90, lng: -60.58 },
  { name: 'Aceitera General Deheza', city: 'R�o Cuarto', province: 'C�rdoba', rubro: 'Aceites', lat: -33.13, lng: -64.35 },
  { name: 'F�brica de Fideos La Donosa', city: 'San Nicol�s', province: 'Buenos Aires', rubro: 'Pastas', lat: -33.33, lng: -60.20 },
  { name: 'Arrocera del Litoral', city: 'Santo Tom�', province: 'Santa Fe', rubro: 'Arroz', lat: -31.67, lng: -60.73 },
  { name: 'Conservas del Sur S.A.', city: 'San Juan', province: 'San Juan', rubro: 'Conservas', lat: -31.54, lng: -68.52 },
  { name: 'Dulciora S.A.', city: 'San Salvador de Jujuy', province: 'Jujuy', rubro: 'Dulces', lat: -24.19, lng: -65.30 },
  // Carnes y Fiambres
  { name: 'Frigor�fico Rosario S.A.', city: 'Rosario', province: 'Santa Fe', rubro: 'Carnes', lat: -32.95, lng: -60.66 },
  { name: 'Embutidos C�rdoba S.R.L.', city: 'C�rdoba', province: 'C�rdoba', rubro: 'Fiambres', lat: -31.42, lng: -64.18 },
  { name: 'Frigor�fico Patag�nico', city: 'Comodoro Rivadavia', province: 'Chubut', rubro: 'Carnes', lat: -45.86, lng: -67.50 },
  // Limpieza
  { name: 'Quimica del Norte S.A.', city: 'Resistencia', province: 'Chaco', rubro: 'Limpieza', lat: -27.45, lng: -58.98 },
  { name: 'Detergentes del Sur', city: 'Bahia Blanca', province: 'Buenos Aires', rubro: 'Limpieza', lat: -38.72, lng: -62.27 },
  // Perfumer�a
  { name: 'Laboratorios del Norte S.A.', city: 'Tucum�n', province: 'Tucum�n', rubro: 'Perfumer�a', lat: -26.82, lng: -65.22 },
  { name: 'Cosm�tica Argentina S.R.L.', city: 'CABA', province: 'CABA', rubro: 'Cosm�ticos', lat: -34.60, lng: -58.38 },
  // Golosinas y Snacks
  { name: 'Galletitas del Sol S.A.', city: 'La Plata', province: 'Buenos Aires', rubro: 'Galletitas', lat: -34.92, lng: -57.95 },
  { name: 'Snacks Norte�os S.R.L.', city: 'Salta', province: 'Salta', rubro: 'Snacks', lat: -24.78, lng: -65.42 },
  { name: 'Chocolates Argentinos S.A.', city: 'Bariloche', province: 'R�o Negro', rubro: 'Chocolates', lat: -41.13, lng: -71.31 },
  // Kiosko / Tabaco
  { name: 'Tabacalera del Norte', city: 'Jujuy', province: 'Jujuy', rubro: 'Tabaco', lat: -24.19, lng: -65.30 },
  // F�rmacos
  { name: 'Laboratorio Farmac�utico NOA', city: 'Santiago del Estero', province: 'Santiago del Estero', rubro: 'F�rmacos', lat: -27.78, lng: -64.26 },
  // Congelados
  { name: 'Ultracongelados del Sur', city: 'Viedma', province: 'R�o Negro', rubro: 'Congelados', lat: -40.81, lng: -63.00 },
  // Mascotas
  { name: 'Alimentos para Mascotas S.A.', city: 'Mar del Plata', province: 'Buenos Aires', rubro: 'Mascotas', lat: -38.00, lng: -57.55 },
];

// Productos por categor�a (SKUs realistas argentinos)
const PRODUCTS_BY_CATEGORY: Record<string, { sku: string; name: string; brand: string; cost: number; retail: number }[]> = {
  'Bebidas y Gaseosas': [
    { sku: '7790123456001', name: 'Coca Cola 2.25L Retornable', brand: 'Coca Cola', cost: 1400, retail: 2800 },
    { sku: '7790123456002', name: 'Coca Cola 500ml', brand: 'Coca Cola', cost: 480, retail: 950 },
    { sku: '7790123456003', name: 'Pepsi 2.25L', brand: 'Pepsi', cost: 1250, retail: 2500 },
    { sku: '7790123456004', name: 'Sprite 2.25L', brand: 'Coca Cola', cost: 1300, retail: 2600 },
    { sku: '7790123456005', name: 'Fanta Naranja 2.25L', brand: 'Coca Cola', cost: 1280, retail: 2550 },
    { sku: '7790123456006', name: 'Agua Mineral Villa del Sur 1.5L', brand: 'Villa del Sur', cost: 350, retail: 800 },
    { sku: '7790123456007', name: 'Aquarius Manzana 500ml', brand: 'Coca Cola', cost: 450, retail: 900 },
    { sku: '7790123456008', name: 'Seven Up 2.25L', brand: 'Pepsi', cost: 1200, retail: 2400 },
  ],
  'Bebidas Alcoh�licas': [
    { sku: '7790123456010', name: 'Fernet Branca 750ml', brand: 'Branca', cost: 4200, retail: 8500 },
    { sku: '7790123456011', name: 'Cerveza Quilmes 1L Retornable', brand: 'Quilmes', cost: 650, retail: 1300 },
    { sku: '7790123456012', name: 'Cerveza Heineken 710ml', brand: 'Heineken', cost: 750, retail: 1500 },
    { sku: '7790123456013', name: 'Vino Torront�s Salta 750ml', brand: 'Etchart', cost: 1200, retail: 2500 },
    { sku: '7790123456014', name: 'Vino Malbec 750ml', brand: 'Trapiche', cost: 1500, retail: 3200 },
    { sku: '7790123456015', name: 'Aperitivo Hesperidina 750ml', brand: 'Hesperidina', cost: 2000, retail: 4200 },
    { sku: '7790123456016', name: 'Whisky Old Smuggler 750ml', brand: 'Old Smuggler', cost: 3800, retail: 7800 },
    { sku: '7790123456017', name: 'Cerveza IPA Norte�a 500ml', brand: 'Norte�a', cost: 550, retail: 1100 },
  ],
  'L�cteos y quesos': [
    { sku: '7790123456020', name: 'Leche Sachet La Serenisima 1L', brand: 'La Serenisima', cost: 680, retail: 1300 },
    { sku: '7790123456021', name: 'Queso Tybo SanCor 700g', brand: 'SanCor', cost: 3200, retail: 6500 },
    { sku: '7790123456022', name: 'Queso Mozzarella Ilolay 400g', brand: 'Ilolay', cost: 2400, retail: 5000 },
    { sku: '7790123456023', name: 'Yogur Bebible Ser Natural 1L', brand: 'La Serenisima', cost: 950, retail: 1900 },
    { sku: '7790123456024', name: 'Crema de Leche SanCor 200ml', brand: 'SanCor', cost: 550, retail: 1100 },
    { sku: '7790123456025', name: 'Queso Port Salut Tregar 400g', brand: 'Tregar', cost: 2800, retail: 5800 },
    { sku: '7790123456026', name: 'Leche En Polvo La Serenisima 800g', brand: 'La Serenisima', cost: 4200, retail: 8500 },
    { sku: '7790123456027', name: 'Queso Azul Casancrem 120g', brand: 'Casancrem', cost: 1800, retail: 3600 },
  ],
  'Fiambres y embutidos': [
    { sku: '7790123456030', name: 'Salame Fiambreria 500g', brand: 'Fiambreria', cost: 2200, retail: 4500 },
    { sku: '7790123456031', name: 'Jam�n Cocido Paladini 1kg', brand: 'Paladini', cost: 3800, retail: 7500 },
    { sku: '7790123456032', name: 'Mortadela Ceper 1kg', brand: 'Ceper', cost: 2500, retail: 5000 },
    { sku: '7790123456033', name: 'Salame Barriga Dorkas 350g', brand: 'Dorkas', cost: 1600, retail: 3200 },
    { sku: '7790123456034', name: 'Queso Provolone Izaguirre 350g', brand: 'Izaguirre', cost: 2200, retail: 4500 },
    { sku: '7790123456035', name: 'Paleta Cocida Paladini 1kg', brand: 'Paladini', cost: 3600, retail: 7200 },
  ],
  'Alimentos secos y envasados': [
    { sku: '7790123456040', name: 'Arroz Primor 1kg', brand: 'Primor', cost: 700, retail: 1400 },
    { sku: '7790123456041', name: 'Fideos Tallarines Don Vicente 500g', brand: 'Don Vicente', cost: 550, retail: 1100 },
    { sku: '7790123456042', name: 'Aceite de Girasol Cocinero 1.5L', brand: 'Cocinero', cost: 2200, retail: 4500 },
    { sku: '7790123456043', name: 'Az�car Ledesma 1kg', brand: 'Ledesma', cost: 750, retail: 1500 },
    { sku: '7790123456044', name: 'Harina Blancaflor 1kg', brand: 'Blancaflor', cost: 580, retail: 1150 },
    { sku: '7790123456045', name: 'Arvejas Verdes Canale 400g', brand: 'Canale', cost: 500, retail: 1000 },
    { sku: '7790123456046', name: 'Lentejas Arrocera 400g', brand: 'Arrocera', cost: 550, retail: 1100 },
    { sku: '7790123456047', name: 'Tomates Perita Canning 400g', brand: 'Canning', cost: 450, retail: 900 },
    { sku: '7790123456048', name: 'Dulce de Leche SanCor 400g', brand: 'SanCor', cost: 1100, retail: 2200 },
    { sku: '7790123456049', name: 'Mayonesa Hellmanns 500ml', brand: 'Hellmanns', cost: 950, retail: 1900 },
  ],
  'Limpieza del hogar': [
    { sku: '7790123456050', name: 'Detergente Ala 1L', brand: 'Ala', cost: 550, retail: 1100 },
    { sku: '7790123456051', name: 'Jab�n en Polvo Ace 1kg', brand: 'Ace', cost: 1200, retail: 2400 },
    { sku: '7790123456052', name: 'Lavandina Ayud�n 1L', brand: 'Ayud�n', cost: 400, retail: 800 },
    { sku: '7790123456053', name: 'Desodorante de Ambientes Poett 360ml', brand: 'Poett', cost: 1500, retail: 3000 },
    { sku: '7790123456054', name: 'Limpiador L�quido Cif 750ml', brand: 'Cif', cost: 1100, retail: 2200 },
    { sku: '7790123456055', name: 'Esponja Virulana 3 unidades', brand: 'Virulana', cost: 350, retail: 700 },
    { sku: '7790123456056', name: 'Papel Higi�nico Rosal 4 rollos', brand: 'Rosal', cost: 600, retail: 1200 },
    { sku: '7790123456057', name: 'Jab�n L�quido Magistral 750ml', brand: 'Magistral', cost: 900, retail: 1800 },
  ],
  'Perfumer�a y cuidado personal': [
    { sku: '7790123456060', name: 'Shampoo H&S 400ml', brand: 'Head & Shoulders', cost: 2800, retail: 5500 },
    { sku: '7790123456061', name: 'Jab�n Dove 3 unidades', brand: 'Dove', cost: 1200, retail: 2400 },
    { sku: '7790123456062', name: 'Pasta Dental Colgate 120g', brand: 'Colgate', cost: 800, retail: 1600 },
    { sku: '7790123456063', name: 'Desodorante Rexona 150ml', brand: 'Rexona', cost: 1500, retail: 3000 },
    { sku: '7790123456064', name: 'Acondicionador Pantene 400ml', brand: 'Pantene', cost: 2600, retail: 5200 },
    { sku: '7790123456065', name: 'Crema de Manos Nivea 75ml', brand: 'Nivea', cost: 1100, retail: 2200 },
  ],
  'Kiosko y tabaquer�a': [
    { sku: '7790123456070', name: 'Cigarrillos Marlboro 20 unidades', brand: 'Marlboro', cost: 3500, retail: 7000 },
    { sku: '7790123456071', name: 'Cigarrillos Chesterfield 20 unidades', brand: 'Chesterfield', cost: 3000, retail: 6000 },
    { sku: '7790123456072', name: 'Caramelos Sugus 100g', brand: 'Sugus', cost: 200, retail: 400 },
    { sku: '7790123456073', name: 'Chicles Bubbaloo 10 unidades', brand: 'Bubbaloo', cost: 300, retail: 600 },
    { sku: '7790123456074', name: 'Galletas Oreo 6 unidades', brand: 'Oreo', cost: 500, retail: 1000 },
    { sku: '7790123456075', name: 'Barritas Milky Way 6 unidades', brand: 'Milky Way', cost: 450, retail: 900 },
    { sku: '7790123456076', name: 'Chicle Adams 5 unidades', brand: 'Adams', cost: 350, retail: 700 },
  ],
  'Congelados': [
    { sku: '7790123456080', name: 'Medall�n de Pollo Granja del Sol 800g', brand: 'Granja del Sol', cost: 2800, retail: 5500 },
    { sku: '7790123456081', name: 'Papas Fritas McCain 750g', brand: 'McCain', cost: 2200, retail: 4400 },
    { sku: '7790123456082', name: 'Empanadas Tarta Fria 12 unidades', brand: 'Tarta Fria', cost: 3500, retail: 7000 },
    { sku: '7790123456083', name: 'Hamburguesas Paty 4 unidades', brand: 'Paty', cost: 2000, retail: 4000 },
    { sku: '7790123456084', name: 'Nuggets de Pollo Quick 400g', brand: 'Quick', cost: 1800, retail: 3600 },
  ],
  'Panaderia y pasteler�a': [
    { sku: '7790123456090', name: 'Pan de Molde Bimbo 680g', brand: 'Bimbo', cost: 1500, retail: 3000 },
    { sku: '7790123456091', name: 'Galletas de Agua Vitmar 3 paquetes', brand: 'Vitmar', cost: 600, retail: 1200 },
    { sku: '7790123456092', name: 'Facturas Don Luis 6 unidades', brand: 'Don Luis', cost: 800, retail: 1600 },
    { sku: '7790123456093', name: 'Bizcochos de Grasa Bagley 200g', brand: 'Bagley', cost: 400, retail: 800 },
    { sku: '7790123456094', name: 'Tostadas Vitas 200g', brand: 'Vitas', cost: 350, retail: 700 },
  ],
  'Carnicer�a y aves': [
    { sku: '77901234560A0', name: 'Carne Picada Com�n 1kg', brand: 'Frigorifico', cost: 3500, retail: 7000 },
    { sku: '77901234560A1', name: 'Pechuga de Pollo 1kg', brand: 'Granja', cost: 3000, retail: 6000 },
    { sku: '77901234560A2', name: 'Chorizo 6 unidades', brand: 'Fiambreria', cost: 2200, retail: 4400 },
    { sku: '77901234560A3', name: 'Milanesa de Ternera 1kg', brand: 'Frigorifico', cost: 4500, retail: 9000 },
  ],
  'Golosinas y snacks': [
    { sku: '77901234560C0', name: 'Papas Fritas Lay 150g', brand: 'Lay', cost: 600, retail: 1200 },
    { sku: '77901234560C1', name: 'Mani Pelado Fritos 200g', brand: 'Mani', cost: 400, retail: 800 },
    { sku: '77901234560C2', name: 'Alfajores Havanna 6 unidades', brand: 'Havanna', cost: 3500, retail: 7000 },
    { sku: '77901234560C3', name: 'Chizitos Cachafaz 150g', brand: 'Cachafaz', cost: 500, retail: 1000 },
    { sku: '77901234560C4', name: 'Cofler Block 40g', brand: 'Cofler', cost: 350, retail: 700 },
  ],
  'F�rmacos y salud': [
    { sku: '77901234560D0', name: 'Ibuprofeno 400mg 30 comprimidos', brand: 'Gen�rico', cost: 2500, retail: 5000 },
    { sku: '77901234560D1', name: 'Paracetamol 500mg 30 comprimidos', brand: 'Gen�rico', cost: 1500, retail: 3000 },
    { sku: '77901234560D2', name: 'Alcohol 70% 500ml', brand: 'Gen�rico', cost: 400, retail: 800 },
    { sku: '77901234560D3', name: 'Gasa Esterilizada 10 unidades', brand: 'Gen�rico', cost: 300, retail: 600 },
  ],
  'Mascotas y veterinaria': [
    { sku: '77901234560E0', name: 'Alimento Perro Dogui 1.5kg', brand: 'Dogui', cost: 2200, retail: 4400 },
    { sku: '77901234560E1', name: 'Alimento Gato Whiskas 1kg', brand: 'Whiskas', cost: 2000, retail: 4000 },
    { sku: '77901234560E2', name: 'Piedras Sanitarias Cat Litter 5kg', brand: 'Cat Litter', cost: 1500, retail: 3000 },
  ],
};

// =============================================
// HELPERS
// =============================================

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number, decimals = 2) {
  const val = Math.random() * (max - min) + min;
  return Number(val.toFixed(decimals));
}

function jitter(value: number, pct: number) {
  const factor = 1 + (Math.random() * 2 - 1) * (pct / 100);
  return Math.round(value * factor);
}

// =============================================
// SEED PRINCIPAL
// =============================================

async function main() {
  console.log('?? Iniciando Seed Masivo de Demo - MiLocal.Ar...');

  // 1. LIMPIEZA TOTAL
  console.log('--- Limpiando base de datos ---');
  const tables = [
    // Primero: tablas hoja (sin dependientes)
    'couponUsage',
    'coupon',
    'systemError',
    'analyticsEvent',
    'retailSaleItem',
    'retailSale',
    'retailStock',
    'message',
    'orderItem',
    'review',
    'invoice',
    'invoiceItem',
    'dispute',
    'notification',
    'walletMovement',
    'wallet',
    'dealReservation',
    'adSlot',
    'order',           // antes de offer y userProfile
    'offer',           // ? AGREGAR: referencia wholesalerId ? userProfile
    'factoryOffer',    // ? AGREGAR: referencia factoryId ? userProfile
    'flashDeal',
    'inventory',
    'priceListItem',
    'priceList',
    'factoryReview',
    'factoryOrderItem',
    'factoryOrder',
    'activityLog',
    'auditLog',        // ? AGREGAR: puede referenciar userId
    'pointsLedger',    // ? AGREGAR: referencia userId
    'follow',
    'favorite',
    'pushToken',
    'userAddress',
    'userLocation',
    'locationLog',
    'nearbyCity',
    'offerQueue',
    'orderChat',
    'orderChatMessage',
    'preSaleChat',
    'preSaleChatMessage',
    'productShare',
    'fraudAlert',
    'trustScore',
    'recurringOrder',
    'chatInfraction',
    'alert',
    'newsLike',
    'newsPost',
    'premiumSubscription',
    'wholeSalerClient',
    'customer',
    'reminder',
    'claim',
    'returnRequest',
    'notificationConfig',
    'registrationAttempt',
    'referral',
    'referralCode',
    'creditPurchase',
    'creditTransaction',
    'pageFollower',
    'mayoristaPage',
    'whatsAppInbound',
    'whatsAppMessageQueue',
    'purchaseOrder',
    'externalIntegration',
    'integrationKey',
  ];
  for (const t of tables) {
    try {
      if ((prisma as any)[t]?.deleteMany) {
        await (prisma as any)[t].deleteMany();
        console.log(`  ? Limpiada tabla: ${t}`);
      }
    } catch (e: any) {
      // Ignorar si la tabla no existe en esta versi�n del schema
      console.warn(`  ? No se pudo limpiar ${t}: ${e?.message?.substring(0, 80)}`);
    }
  }
  await prisma.auditNote.deleteMany().catch(() => {});
  await prisma.userProfile.deleteMany();
  await prisma.city.deleteMany();
  await prisma.province.deleteMany();
  await prisma.masterProduct.deleteMany();
  await prisma.category.deleteMany();

  // 2. TERRITORIO (provincias y ciudades relevantes)
  console.log('--- Cargando territorio ---');
  const territoryData: { province: string; cities: string[] }[] = [
    { province: 'CABA', cities: ['CABA'] },
    { province: 'Buenos Aires', cities: ['La Plata', 'Mar del Plata', 'Bahia Blanca', 'Tandil', 'San Nicol�s de los Arroyos', 'Pergamino', 'Z�rate'] },
    { province: 'C�rdoba', cities: ['C�rdoba', 'R�o Cuarto', 'Villa Maria', 'R�o Tercero'] },
    { province: 'Santa Fe', cities: ['Rosario', 'Santa Fe', 'Rafaela', 'Santo Tom�'] },
    { province: 'Mendoza', cities: ['Mendoza', 'San Rafael', 'Godoy Cruz', 'Luj�n de Cuyo', 'Maip�'] },
    { province: 'Tucum�n', cities: ['San Miguel de Tucum�n', 'Yerba Buena'] },
    { province: 'Salta', cities: ['Salta', 'San Ram�n de la Nueva Or�n', 'Tartagal', 'San Lorenzo', 'Vaqueros', 'La Caldera', 'Campo Quijano', 'Cerrillos', 'Rosario de Lerma', 'El Carril', 'Chicoana', 'General G�emes'] },
    { province: 'Entre Rios', cities: ['Paran�', 'Concordia'] },
    { province: 'Jujuy', cities: ['San Salvador de Jujuy', 'Palpal�'] },
    { province: 'Chaco', cities: ['Resistencia'] },
    { province: 'Santiago del Estero', cities: ['Santiago del Estero'] },
    { province: 'San Juan', cities: ['San Juan'] },
    { province: 'R�o Negro', cities: ['Bariloche', 'Viedma'] },
    { province: 'Chubut', cities: ['Comodoro Rivadavia'] },
    { province: 'Neuqu�n', cities: ['Neuqu�n'] },
    { province: 'Misiones', cities: ['Posadas'] },
    { province: 'Corrientes', cities: ['Corrientes'] },
  ];

  const provinceMap: Record<string, string> = {};
  const cityMap: Record<string, { id: string; provinceId: string }> = {};

  for (const item of territoryData) {
    console.log(`  ? Trabajando con provincia: ${item.province}`);
    const province = await prisma.province.upsert({
      where: { name: item.province },
      update: {},
      create: { name: item.province },
    });
    provinceMap[item.province] = province.id;

    for (const cityName of item.cities) {
      console.log(`    ? Agregando ciudad: ${cityName}`);
      const city = await prisma.city.upsert({
        where: { name_provinceId: { name: cityName, provinceId: province.id } },
        update: {},
        create: { name: cityName, provinceId: province.id },
      });
      cityMap[cityName] = { id: city.id, provinceId: province.id };
    }
  }

  // 3. CATEGORIAS
  console.log('--- Cargando categorias ---');
  const catRecords: Record<string, string> = {};
  for (const catName of CATEGORIES) {
    const cat = await prisma.category.create({ data: { name: catName } });
    catRecords[catName] = cat.id;
  }

  // 4. ADMIN
  console.log('--- Creando Admin ---');
  const admin = await prisma.userProfile.create({
    data: {
      id: 'demo-admin-0001',
      role: Role.ADMIN,
      storeName: 'Admin General',
      whatsappNumber: 'demo_admin',
      password: await bcrypt.hash('demo123', 10),
      city: 'Sede Central',
      isActive: true,
      subscriptionActive: true,
    },
  });

  // =============================================
  // 5. FABRICAS (30 en toda Argentina)
  // =============================================
  console.log('--- Creando 30 F�bricas ---');
  const fabricas: { id: string; name: string; city: string; rubro: string; province: string }[] = [];

  for (let i = 0; i < FABRICA_DATA.length; i++) {
    const fData = FABRICA_DATA[i];
    const provId = provinceMap[fData.province];
    const cId = cityMap[fData.city]?.id;
    const fabrica = await prisma.userProfile.create({
      data: {
        id: i === 0 ? 'demo-fabrica-0001' : undefined,
        role: Role.FABRICA,
        storeName: fData.name,
        whatsappNumber: `fab_${String(i + 1).padStart(3, '0')}`,
        password: await bcrypt.hash('demo123', 10),
        city: fData.city,
        cityId: cId,
        provinceId: provId,
        latitude: fData.lat + (Math.random() * 0.02 - 0.01),
        longitude: fData.lng + (Math.random() * 0.02 - 0.01),
        isActive: true,
        subscriptionActive: true,
        reputationScore: randomInt(85, 100),
        targetRoles: [Role.MAYORISTA],
      },
    });
    fabricas.push({
      id: fabrica.id,
      name: fData.name,
      city: fData.city,
      rubro: fData.rubro,
      province: fData.province,
    });
  }

  // =============================================
  // 6. PRODUCTOS MAESTROS (repartidas en Argentina)
  // =============================================
  console.log('--- Creando productos maestros ---');
  const allMasterProducts: { id: string; sku: string; name: string; categoryId: string; factoryId: string; cost: number; retail: number }[] = [];

  for (const [catName, products] of Object.entries(PRODUCTS_BY_CATEGORY)) {
    const catId = catRecords[catName];
    for (const prod of products) {
      // Asignar a una f�brica del rubro correspondiente o la primera disponible
      let factoryId = fabricas[0].id;
      if (catName.includes('Bebidas') || catName.includes('Gaseosas') || catName.includes('Alcoh�licas')) {
        const bebidas = fabricas.find(f => f.rubro === 'Cerveza' || f.rubro === 'Gaseosas' || f.rubro === 'Vinos');
        if (bebidas) factoryId = bebidas.id;
      } else if (catName.includes('L�cteos') || catName.includes('Quesos')) {
        const lacteos = fabricas.find(f => f.rubro === 'L�cteos' || f.rubro === 'Quesos');
        if (lacteos) factoryId = lacteos.id;
      } else if (catName.includes('Fiambres')) {
        const fiambres = fabricas.find(f => f.rubro === 'Fiambres' || f.rubro === 'Carnes');
        if (fiambres) factoryId = fiambres.id;
      } else if (catName.includes('Secos') || catName.includes('Envasados')) {
        const alimentos = fabricas.find(f => f.rubro === 'Harinas' || f.rubro === 'Aceites' || f.rubro === 'Pastas');
        if (alimentos) factoryId = alimentos.id;
      } else if (catName.includes('Limpieza')) {
        const limpieza = fabricas.find(f => f.rubro === 'Limpieza');
        if (limpieza) factoryId = limpieza.id;
      } else if (catName.includes('Perfumeria') || catName.includes('Cosm�ticos')) {
        const perfumeria = fabricas.find(f => f.rubro === 'Perfumeria' || f.rubro === 'Cosm�ticos');
        if (perfumeria) factoryId = perfumeria.id;
      } else if (catName.includes('Kiosko') || catName.includes('Tabaco')) {
        const tabaco = fabricas.find(f => f.rubro === 'Tabaco');
        if (tabaco) factoryId = tabaco.id;
      } else if (catName.includes('Congelados')) {
        const cong = fabricas.find(f => f.rubro === 'Congelados');
        if (cong) factoryId = cong.id;
      } else if (catName.includes('Snacks') || catName.includes('Golosinas') || catName.includes('Galletitas') || catName.includes('Chocolates')) {
        const snacks = fabricas.find(f => f.rubro === 'Snacks' || f.rubro === 'Galletitas' || f.rubro === 'Chocolates' || f.rubro === 'Dulces');
        if (snacks) factoryId = snacks.id;
      } else if (catName.includes('F�rmacos')) {
        const farma = fabricas.find(f => f.rubro === 'F�rmacos');
        if (farma) factoryId = farma.id;
      } else if (catName.includes('Mascotas')) {
        const masc = fabricas.find(f => f.rubro === 'Mascotas');
        if (masc) factoryId = masc.id;
      }

      const masterProduct = await prisma.masterProduct.create({
        data: {
          sku: prod.sku,
          name: prod.name,
          brand: prod.brand,
          categoryId: catId,
          factoryId: factoryId,
          factoryCostPrice: prod.cost,
          suggestedRetailPrice: prod.retail,
          minimumOrderQty: randomInt(3, 12),
          allowedRoles: [Role.MAYORISTA, Role.MINORISTA],
        },
      });
      allMasterProducts.push({
        id: masterProduct.id,
        sku: prod.sku,
        name: prod.name,
        categoryId: catId,
        factoryId: factoryId,
        cost: prod.cost,
        retail: prod.retail,
      });
    }
  }

  console.log(`  ? ${allMasterProducts.length} productos maestros creados`);

  // =============================================
  // 7. MAYORISTAS (20 en Salta, 55km)
  // =============================================
  console.log('--- Creando 5 Mayoristas en Salta ---');
  const mayoristas: { id: string; name: string; city: string }[] = [];

  const saltaCityId = cityMap['Salta']?.id;
  const saltaProvinceId = provinceMap['Salta'];

  for (let i = 0; i < 5; i++) {
    const cityName = SALTA_CITIES[i % SALTA_CITIES.length];
    const cityInfo = cityMap[cityName.name];
    console.log(`  ? Creando mayorista ${i + 1}/5: ${MAYORISTA_NAMES[i]} en ${cityName.name}`);
    const mayorista = await prisma.userProfile.create({
      data: {
        id: i === 0 ? 'demo-mayorista-0001' : undefined,
        role: Role.MAYORISTA,
        storeName: MAYORISTA_NAMES[i],
        whatsappNumber: `may_${String(i + 1).padStart(3, '0')}`,
        password: await bcrypt.hash('demo123', 10),
        city: cityName.name,
        cityId: cityInfo?.id,
        provinceId: saltaProvinceId,
        latitude: cityName.lat + (Math.random() * 0.02 - 0.01),
        longitude: cityName.lng + (Math.random() * 0.02 - 0.01),
        isActive: true,
        subscriptionActive: true,
        reputationScore: randomInt(80, 100),
        defaultDeliveryRadius: randomInt(10, 55),
        targetRoles: [Role.MINORISTA],
        wallet: {
          create: { balanceArg: randomInt(50000, 500000) },
        },
      },
    });
    mayoristas.push({ id: mayorista.id, name: MAYORISTA_NAMES[i], city: cityName.name });

    // Crear lista de precios
    const priceList = await prisma.priceList.create({
      data: {
        userId: mayorista.id,
        tierName: 'P�blico General',
        isActive: true,
      },
    });

    // Agregar entre 100 y 150 productos aleatorios con stock variable
    const numProducts = randomInt(100, 150);
    console.log(`    ? Generando ${numProducts} items de inventario...`);
    const shuffledProducts = [...allMasterProducts].sort(() => Math.random() - 0.5);
    const selectedProducts = shuffledProducts.slice(0, numProducts);

    const inventoryItems = selectedProducts.map(prod => {
      const wholesalePrice = Number(
        (prod.cost * randomFloat(1.15, 1.45)).toFixed(2)
      );
      const stock = randomInt(10, 500);
      return {
        productId: prod.id,
        priceListId: priceList.id,
        wholesalerId: mayorista.id,
        wholesalePrice: wholesalePrice,
        stockQty: stock,
        deliveryRadius: randomInt(10, 55),
        targetRoles: [Role.MINORISTA],
      };
    });

    await prisma.inventory.createMany({
      data: inventoryItems,
    });
  }

  console.log(`  ? ${mayoristas.length} mayoristas con 100-150 productos cada uno`);

  // =============================================
  // 8. MINORISTAS (30 en Salta)
  // =============================================
  console.log('--- Creando 5 Minoristas en Salta ---');
  const minoristas: { id: string; name: string; city: string }[] = [];

  for (let i = 0; i < 5; i++) {
    const cityName = SALTA_CITIES[i % SALTA_CITIES.length];
    const cityInfo = cityMap[cityName.name];
    const minorista = await prisma.userProfile.create({
      data: {
        id: i === 0 ? 'demo-minorista-0001' : undefined,
        role: Role.MINORISTA,
        storeName: MINORISTA_NAMES[i],
        whatsappNumber: `min_${String(i + 1).padStart(3, '0')}`,
        password: await bcrypt.hash('demo123', 10),
        city: cityName.name,
        cityId: cityInfo?.id,
        provinceId: saltaProvinceId,
        latitude: cityName.lat + (Math.random() * 0.02 - 0.01),
        longitude: cityName.lng + (Math.random() * 0.02 - 0.01),
        isActive: true,
        subscriptionActive: true,
        reputationScore: randomInt(75, 100),
      },
    });
    minoristas.push({ id: minorista.id, name: MINORISTA_NAMES[i], city: cityName.name });

    // Crear stock de retail para algunos productos (30-60 por minorista)
    const numRetailStock = randomInt(30, 60);
    const retailProducts = [...allMasterProducts].sort(() => Math.random() - 0.5).slice(0, numRetailStock);

    const retailStockItems = retailProducts.map(prod => {
      const localPrice = Number((prod.retail * randomFloat(0.95, 1.20)).toFixed(2));
      return {
        retailerId: minorista.id,
        productId: prod.id,
        currentStock: randomInt(2, 50),
        minStock: randomInt(3, 10),
        localPrice: localPrice,
      };
    });

    await prisma.retailStock.createMany({
      data: retailStockItems,
    });
  }

  console.log(`  ? ${minoristas.length} minoristas con 30-60 productos de stock retail`);

  // =============================================
  // 9. PEDIDOS DE DEMO (interacciones realistas)
  // =============================================
  console.log('--- Creando pedidos de demo ---');
  const statuses: ('PENDING' | 'ACCEPTED' | 'DELIVERED' | 'CANCELLED')[] = ['PENDING', 'ACCEPTED', 'DELIVERED', 'DELIVERED', 'DELIVERED'];
  let orderCount = 0;

  // Cada minorista hace 2-5 pedidos a mayoristas aleatorios
  for (const minorista of minoristas) {
    console.log(`  ? Minorista ${minorista.name} realizando pedidos...`);
    const numOrders = randomInt(2, 5);
    const targetMayoristas = [...mayoristas].sort(() => Math.random() - 0.5).slice(0, numOrders);

    for (const mayorista of targetMayoristas) {
      const status = statuses[randomInt(0, statuses.length - 1)];
      const daysAgo = randomInt(1, 60);
      const orderDate = new Date();
      orderDate.setDate(orderDate.getDate() - daysAgo);

      // Tomar 2-8 productos del inventario del mayorista
      const mayoristaInventory = await prisma.inventory.findMany({
        where: { wholesalerId: mayorista.id, stockQty: { gt: 0 } },
        include: { product: true },
        take: 20,
      });

      if (mayoristaInventory.length === 0) continue;

      const itemsCount = randomInt(2, Math.min(8, mayoristaInventory.length));
      const selectedItems = mayoristaInventory.sort(() => Math.random() - 0.5).slice(0, itemsCount);

      let totalAmount = 0;

      const orderItems = selectedItems.map(item => {
        const qty = randomInt(3, 24);
        const unitPrice = Number(item.wholesalePrice);
        totalAmount += unitPrice * qty;
        return {
          productId: item.productId,
          quantity: qty,
          unitPrice: unitPrice,
          createdAt: orderDate,
        };
      });

      await prisma.order.create({
        data: {
          retailerId: minorista.id,
          wholesalerId: mayorista.id,
          status,
          totalAmount: totalAmount,
          isPaid: status !== 'PENDING',
          paymentMethod: Math.random() > 0.3 ? 'EFECTIVO' : 'TRANSFERENCIA',
          deliveryType: Math.random() > 0.5 ? 'DOMICILIO' : 'RETIRO',
          createdAt: orderDate,
          integrityHash: `demo_${Date.now()}_${orderCount}`,
          items: {
            create: orderItems,
          },
        },
      });
      orderCount++;
    }
  }

  console.log(`  ? ${orderCount} pedidos creados`);

  // =============================================
  // 10. FACTORY ORDERS (mayoristas piden a f�bricas)
  // =============================================
  console.log('--- Creando Factory Orders ---');
  let factoryOrderCount = 0;

  for (const mayorista of mayoristas) {
    // Cada mayorista hace 1-3 pedidos a f�bricas
    const numFO = randomInt(1, 3);
    const targetFabricas = [...fabricas].sort(() => Math.random() - 0.5).slice(0, numFO);

    for (const fabrica of targetFabricas) {
      const foStatuses: ('PENDING' | 'ACCEPTED' | 'IN_PRODUCTION' | 'SHIPPED' | 'DELIVERED')[] = ['PENDING', 'ACCEPTED', 'IN_PRODUCTION', 'SHIPPED', 'DELIVERED'];
      const status = foStatuses[randomInt(0, 4)];
      const daysAgo = randomInt(1, 45);
      const foDate = new Date();
      foDate.setDate(foDate.getDate() - daysAgo);

      // Productos de esa f�brica
      const factoryProducts = await prisma.masterProduct.findMany({
        where: { factoryId: fabrica.id },
        take: 10,
      });

      if (factoryProducts.length === 0) continue;

      const foItemsCount = randomInt(2, Math.min(6, factoryProducts.length));
      const foItems = factoryProducts.sort(() => Math.random() - 0.5).slice(0, foItemsCount);

      let foTotal = 0;
      const foItemData = foItems.map(p => {
        const qty = randomInt(12, 120);
        const price = Number(p.factoryCostPrice || p.suggestedRetailPrice || 1000);
        foTotal += price * qty;
        return {
          productId: p.id,
          productName: p.name,
          quantity: qty,
          unitPrice: price,
          createdAt: foDate,
        };
      });

      await prisma.factoryOrder.create({
        data: {
          factoryId: fabrica.id,
          buyerId: mayorista.id,
          status,
          totalAmount: foTotal,
          paymentType: Math.random() > 0.4 ? 'CONTADO' : 'TRANSFERENCIA',
          isPaid: status === 'DELIVERED' || status === 'SHIPPED',
          notes: status === 'DELIVERED' ? 'Recibido correctamente.' : undefined,
          createdAt: foDate,
          items: {
            create: foItemData,
          },
        },
      });
      factoryOrderCount++;
    }
  }

  console.log(`  ? ${factoryOrderCount} factory orders creados`);

  // =============================================
  // 11. FLASH DEALS (ofertas rel�mpago activas)
  // =============================================
  console.log('--- Creando Flash Deals ---');
  const now = new Date();
  const dealEnd = new Date();
  dealEnd.setHours(dealEnd.getHours() + 48);

  for (let i = 0; i < Math.min(8, mayoristas.length); i++) {
    const m = mayoristas[i];
    const mInventory = await prisma.inventory.findMany({
      where: { wholesalerId: m.id, stockQty: { gt: 20 } },
      include: { product: true },
      take: 1,
    });
    if (mInventory.length === 0) continue;

    const inv = mInventory[0];
    const promoPrice = Number((Number(inv.wholesalePrice) * 0.75).toFixed(2));

    await prisma.flashDeal.create({
      data: {
        wholesalerId: m.id,
        productId: inv.productId,
        promoPrice: promoPrice,
        stockLimit: randomInt(50, 200),
        startsAt: now,
        expiresAt: dealEnd,
        targetRoles: [Role.MINORISTA],
      },
    });
  }

  console.log('  ? 8 flash deals creados');

  // =============================================
  // 12. REVIEWS (calificaciones)
  // =============================================
  console.log('--- Creando Reviews ---');
  const reviewComments = [
    'Muy buena atenci�n y productos de calidad.',
    'Lleg� todo en tiempo y forma.',
    'Precios competitivos, vuelvo a comprar.',
    'El pedido lleg� completo y bien embalado.',
    'Buena experiencia, recomendado.',
    'Tardaron un poco m�s de lo esperado pero lleg� todo bien.',
    'Excelente servicio, cumplidores.',
  ];

  for (let i = 0; i < 25; i++) {
    const order = await prisma.order.findFirst({
      where: { status: 'DELIVERED' },
      skip: i,
    });
    if (!order) break;

    const existingReview = await prisma.review.findUnique({
      where: { orderId_reviewerId: { orderId: order.id, reviewerId: order.retailerId } }
    });
    if (existingReview) continue;

    await prisma.review.create({
      data: {
        orderId: order.id,
        reviewerId: order.retailerId,
        reviewedId: order.wholesalerId || '',
        rating: randomInt(3, 5),
        comment: reviewComments[randomInt(0, reviewComments.length - 1)],
        deliveryOnTime: Math.random() > 0.2,
        conditionOk: Math.random() > 0.1,
        createdAt: new Date(Date.now() - randomInt(1, 30) * 86400000),
      },
    });
  }

  console.log('  ? Reviews creados');

  // =============================================
  // 13. NOTIFICACIONES DE DEMO
  // =============================================
  console.log('--- Creando Notificaciones ---');
  const notifTypes = ['ORDER_CREATED', 'ORDER_ACCEPTED', 'ORDER_DELIVERED', 'FLASH_DEAL_ACTIVE', 'NEW_REVIEW'];
  for (let i = 0; i < 15; i++) {
    const minorista = minoristas[i % minoristas.length];
    await prisma.notification.create({
      data: {
        userId: minorista.id,
        type: notifTypes[i % notifTypes.length] as any,
        title: 'Notificaci�n de Demo',
        message: 'Esta es una notificaci�n de ejemplo para la demo.',
        isRead: i > 8,
        createdAt: new Date(Date.now() - randomInt(1, 7) * 86400000),
      },
    });
  }

  // =============================================
  // 14. CUPONES DEMO
  // =============================================
  console.log('--- Creando Cupones Demo ---');
  
  // Cup�n Global de Bienvenida (10% OFF)
  await prisma.coupon.create({
    data: {
      code: 'BIENVENIDO',
      description: 'Descuento de bienvenida para nuevos minoristas',
      type: 'PERCENTAGE',
      value: 10,
      minOrderAmount: 5000,
      maxDiscount: 2000,
      startsAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 dias
      targetRoles: [Role.MINORISTA],
      isActive: true,
    }
  });

  // Cup�n de Mayorista Especifico (Fijo $5000)
  if (mayoristas.length > 0) {
    await prisma.coupon.create({
      data: {
        code: 'MAYORISTA20',
        description: 'Descuento especial del mayorista',
        wholesalerId: mayoristas[0].id,
        type: 'FIXED_AMOUNT',
        value: 5000,
        minOrderAmount: 20000,
        startsAt: new Date(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 dias
        targetRoles: [Role.MINORISTA],
        isActive: true,
      }
    });
  }

  console.log('  ? Cupones demo creados');

  // =============================================
  // 15. ACTIVITY LOGS (historial de auditoria)
  // =============================================
  console.log('--- Creando Activity Logs ---');
  const actions: { name: string, entity: string | null }[] = [
    { name: 'LOGIN', entity: 'UserProfile' },
    { name: 'ORDER_CREATED', entity: 'Order' },
    { name: 'ORDER_STATUS_CHANGE', entity: 'Order' },
    { name: 'COUPON_CREATED', entity: 'Coupon' },
    { name: 'FLASH_DEAL_CREATED', entity: 'FlashDeal' },
    { name: 'REVIEW_SUBMITTED', entity: 'Review' },
    { name: 'REGISTER', entity: 'UserProfile' },
    { name: 'ROLE_CHANGED', entity: 'UserProfile' },
  ];

  const logData = [];
  for (let i = 0; i < 100; i++) {
    const action = actions[randomInt(0, actions.length - 1)];
    const date = new Date(Date.now() - randomInt(0, 30) * 86400000 - randomInt(0, 86400000));
    
    let user;
    if (i % 10 === 0) user = admin;
    else if (i % 3 === 0) user = fabricas[randomInt(0, fabricas.length - 1)];
    else if (i % 2 === 0) user = mayoristas[randomInt(0, mayoristas.length - 1)];
    else user = minoristas[randomInt(0, minoristas.length - 1)];

    logData.push({
      userId: user.id || (user as any).id,
      userRole: (user as any).role || Role.ADMIN,
      action: action.name,
      entity: action.entity,
      entityId: 'demo-id-' + randomInt(1000, 9999),
      details: JSON.stringify({ note: 'Actividad generada por seed', data: randomInt(1, 100) }),
      ipAddress: `192.168.1.${randomInt(1, 254)}`,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/Demo',
      createdAt: date,
    });
  }

  await prisma.activityLog.createMany({ data: logData });
  console.log('  ? 100 logs de actividad creados');

  // =============================================
  // 16. DELIVERY CONFIG (Actualizaci�n de repartos)
  // =============================================
  console.log('--- Configurando Repartos ---');
  if (mayoristas.length >= 5) {
    await prisma.userProfile.updateMany({
      where: { id: { in: mayoristas.slice(0, 3).map(m => m.id) } },
      data: {
        offersDelivery: true,
        deliveryCost: null,
        defaultDeliveryRadius: 15,
      },
    });

    await prisma.userProfile.updateMany({
      where: { id: { in: mayoristas.slice(3, 5).map(m => m.id) } },
      data: {
        offersDelivery: true,
        deliveryCost: 1500,
        defaultDeliveryRadius: 25,
      },
    });
    console.log('  ? Configuraci�n de repartos aplicada');
  }

  // =============================================
  // 17. VOICE MODULE CONFIG (MiLocal Habla)
  // =============================================
  console.log('--- Configurando MiLocal Habla ---');
  const voiceConfigs = [
    { key: "VOICE_MAX_TRANSCRIPTION_LENGTH", value: "500", type: "NUMBER" },
  ];

  for (const cfg of voiceConfigs) {
    await prisma.systemConfig.upsert({
      where: { key: cfg.key },
      update: { value: cfg.value, type: cfg.type },
      create: { key: cfg.key, value: cfg.value, type: cfg.type },
    });
  }
  console.log('  ? Configuraci�n de Voz inicializada');

  // =============================================
  // 18. FLASH DEALS (Pivote Ofertas Mayoristas Puntuales)
  // =============================================
  console.log('--- Creando Flash Deals de Demo ---');

  // Limpiar datos previos de deals y reservas
  await (prisma as any).adSlot?.deleteMany?.();
  await (prisma as any).dealReservation?.deleteMany?.();

  const ahora = new Date();
  // Funci�n auxiliar para crear fechas relativas
  const horasDesde = (h: number) => { const d = new Date(ahora); d.setHours(d.getHours() + h); return d; };

  // Deals por categor�a del calendario semanal
  const flashDealsSeed = [
    // PREMIUM - Gaseosas/Bebidas
    {
      productName: 'Coca-Cola', categoryName: 'Bebidas y Gaseosas',
      promoPrice: 3200, stockLimit: 240, isPremium: true,
      startsAt: horasDesde(-1), expiresAt: horasDesde(10),
    },
    // PREMIUM - Gaseosas/Bebidas
    {
      productName: 'Sprite', categoryName: 'Bebidas y Gaseosas',
      promoPrice: 2800, stockLimit: 180, isPremium: true,
      startsAt: horasDesde(-2), expiresAt: horasDesde(8),
    },
    // SECONDARY - Gaseosas/Bebidas
    {
      productName: 'Fanta Naranja', categoryName: 'Bebidas y Gaseosas',
      promoPrice: 2600, stockLimit: 120, isPremium: false,
      startsAt: horasDesde(-3), expiresAt: horasDesde(12),
    },
    // SECONDARY - L�cteos
    {
      productName: 'Leche Entera', categoryName: 'L�cteos y quesos',
      promoPrice: 980, stockLimit: 360, isPremium: false,
      startsAt: horasDesde(-1), expiresAt: horasDesde(6),
    },
    // PREMIUM - L�cteos
    {
      productName: 'Yogur Natural', categoryName: 'L�cteos y quesos',
      promoPrice: 1250, stockLimit: 200, isPremium: true,
      startsAt: horasDesde(0), expiresAt: horasDesde(14),
    },
    // SECONDARY - L�cteos
    {
      productName: 'Queso en Barra', categoryName: 'L�cteos y quesos',
      promoPrice: 3800, stockLimit: 80, isPremium: false,
      startsAt: horasDesde(-2), expiresAt: horasDesde(4),
    },
    // PREMIUM - Limpieza
    {
      productName: 'Lavandina Concentrada', categoryName: 'Limpieza del hogar',
      promoPrice: 780, stockLimit: 500, isPremium: true,
      startsAt: horasDesde(-1), expiresAt: horasDesde(9),
    },
    // SECONDARY - Limpieza
    {
      productName: 'Jab�n en Polvo', categoryName: 'Limpieza del hogar',
      promoPrice: 2100, stockLimit: 280, isPremium: false,
      startsAt: horasDesde(0), expiresAt: horasDesde(7),
    },
    // SECONDARY - Limpieza
    {
      productName: 'Detergente Lavavajillas', categoryName: 'Limpieza del hogar',
      promoPrice: 1450, stockLimit: 160, isPremium: false,
      startsAt: horasDesde(-4), expiresAt: horasDesde(5),
    },
    // PREMIUM - Snacks
    {
      productName: 'Papas Fritas Cl�sica', categoryName: 'Golosinas y snacks',
      promoPrice: 1800, stockLimit: 300, isPremium: true,
      startsAt: horasDesde(-1), expiresAt: horasDesde(11),
    },
    // SECONDARY - Snacks
    {
      productName: 'Man� con Chocolate', categoryName: 'Golosinas y snacks',
      promoPrice: 950, stockLimit: 200, isPremium: false,
      startsAt: horasDesde(-2), expiresAt: horasDesde(8),
    },
    // SECONDARY - Snacks (stock cr�tico para demostraci�n)
    {
      productName: 'Alfajor Triple', categoryName: 'Golosinas y snacks',
      promoPrice: 640, stockLimit: 18, isPremium: false,
      startsAt: horasDesde(-5), expiresAt: horasDesde(2),
    },
    // SECONDARY - Panificados (era PREMIUM incorrectamente - FIX-NEW-06)
    {
      productName: 'Pan de Mesa Integral', categoryName: 'Panaderia y pasteler�a',
      promoPrice: 1100, stockLimit: 150, isPremium: false,
      startsAt: horasDesde(-1), expiresAt: horasDesde(7),
    },
    // SECONDARY - Panificados
    {
      productName: 'Medialunas de Manteca', categoryName: 'Panaderia y pasteler�a',
      promoPrice: 880, stockLimit: 220, isPremium: false,
      startsAt: horasDesde(0), expiresAt: horasDesde(6),
    },
    // Surtidos mixtos
    {
      productName: 'Arroz Largo Fino', categoryName: 'Alimentos secos y envasados',
      promoPrice: 1650, stockLimit: 400, isPremium: false,
      startsAt: horasDesde(-2), expiresAt: horasDesde(16),
    },
    {
      productName: 'Aceite de Girasol', categoryName: 'Alimentos secos y envasados',
      promoPrice: 2200, stockLimit: 180, isPremium: false,
      startsAt: horasDesde(-1), expiresAt: horasDesde(11),
    },
    {
      productName: 'Champ� Multivitam�nico', categoryName: 'Perfumer�a y cuidado personal',
      promoPrice: 2850, stockLimit: 90, isPremium: false,
      startsAt: horasDesde(-3), expiresAt: horasDesde(9),
    },
    {
      productName: 'Desodorante Aerosol', categoryName: 'Perfumer�a y cuidado personal',
      promoPrice: 1980, stockLimit: 140, isPremium: false,
      startsAt: horasDesde(0), expiresAt: horasDesde(13),
    },
  ];

  let flashDealCount = 0;

  for (const seedDeal of flashDealsSeed) {
    if (mayoristas.length === 0 || allMasterProducts.length === 0) break;

    // Encontrar la categor�a
    const catId = catRecords[seedDeal.categoryName];
    if (!catId) continue;

    // Encontrar un producto matching por nombre aproximado o de la categor�a
    let product = allMasterProducts.find(p =>
      p.name.toLowerCase().includes(seedDeal.productName.toLowerCase().split(' ')[0])
    );
    // Si no matchea nombre, elegir uno de la categor�a
    if (!product) {
      product = allMasterProducts.find(p => p.categoryId === catId);
    }
    // Si sigue sin resultado, elegir cualquier producto activo
    if (!product) {
      product = allMasterProducts[Math.floor(Math.random() * allMasterProducts.length)];
    }

    const mayorista = mayoristas[flashDealCount % mayoristas.length];

    try {
      const deal = await prisma.flashDeal.create({
        data: {
          wholesalerId: mayorista.id,
          productId: product.id,
          promoPrice: seedDeal.promoPrice,
          stockLimit: seedDeal.stockLimit,
          startsAt: seedDeal.startsAt,
          expiresAt: seedDeal.expiresAt,
          isPremium: seedDeal.isPremium,
          isActive: true,
          displayPriority: seedDeal.isPremium ? 100 : 0,
          deliveryRadius: 25,
          targetRoles: ['MINORISTA'],
        },
      });

      // Crear AdSlot correspondiente
      await prisma.adSlot.create({
        data: {
          dealId: deal.id,
          slotType: seedDeal.isPremium ? 'PREMIUM' : 'SECONDARY',
          date: seedDeal.startsAt,
          categoryId: catId,
          status: 'ACTIVE',
          cost: seedDeal.isPremium ? 15000 : 8000,
        },
      });

      // Crear 1-3 reservas de demo si hay minoristas disponibles
      if (minoristas.length > 0) {
        const numReservas = randomInt(1, Math.min(3, minoristas.length));
        for (let r = 0; r < numReservas; r++) {
          const minorista = minoristas[r % minoristas.length];
          const qty = randomInt(5, 30);

          // Solo crear reserva si hay stock suficiente
          if (qty <= seedDeal.stockLimit) {
            await prisma.dealReservation.create({
              data: {
                dealId: deal.id,
                retailerId: minorista.id,
                quantity: qty,
                status: r === 0 ? 'CONFIRMED' : 'PENDING',
              },
            });
          }
        }
      }

      flashDealCount++;
    } catch (err) {
      console.warn(`  ? No se pudo crear deal "${seedDeal.productName}":`, (err as any).message?.slice(0, 80));
    }
  }

  console.log(`  ? ${flashDealCount} flash deals creados con slots y reservas de demo`);

  // =============================================
  // RESUMEN FINAL
  // =============================================
  console.log('\n========================================');
  console.log('? SEED MASIVO COMPLETADO');
  console.log('========================================');
  console.log(`?? Admin:          1`);
  console.log(`?? F�bricas:       ${fabricas.length}`);
  console.log(`?? Mayoristas:     ${mayoristas.length}`);
  console.log(`?? Minoristas:     ${minoristas.length}`);
  console.log(`?? Productos:      ${allMasterProducts.length}`);
  console.log(`?? Pedidos:        ${orderCount}`);
  console.log(`?? Factory Orders: ${factoryOrderCount}`);
  console.log('========================================');
}

main()
  .catch((e) => {
    console.error('? Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
