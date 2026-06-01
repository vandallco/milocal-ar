import React from 'react';

// Iconos de categoría simplificados
const FrozenIcon = () => <span className="text-2xl">�"️</span>;
const PantryIcon = () => <span className="text-2xl">�Y��</span>;
const BottleIcon = () => <span className="text-2xl">�Y��</span>;
const SodaIcon = () => <span className="text-2xl">�Y��</span>;
const BabyIcon = () => <span className="text-2xl">�Y'�</span>;
const CheeseIcon = () => <span className="text-2xl">�Y�?</span>;
const BroomIcon = () => <span className="text-2xl">�Y��</span>;
const PawIcon = () => <span className="text-2xl">�Y��</span>;

export const CATEGORY_STRUCTURE = [
  { name: "Alimentos congelados", icon: <FrozenIcon />, subcategories: ["Alimentos de soja", "Carnes", "Empanadas y tartas", "Hamburguesas", "Helados", "Otros alimentos congelados", "Pescados y mariscos", "Pizzas", "Rebozados", "Vegetales"] },
  { name: "Almacén", icon: <PantryIcon />, subcategories: ["Aceites", "Aceitunas y encurtidos", "Aderezos y especias", "Arroces, legumbres y semillas", "Conservas", "Desayuno y merienda", "Frutas secas", "Golosinas y chocolates", "Harinas y pastas", "Panificados", "Para preparar", "Snacks"] },
  { name: "Bebidas con alcohol", icon: <BottleIcon />, subcategories: ["Aperitivos", "Bebidas blancas, licores y whisky", "Cervezas", "Espumantes", "Sidras y otros", "Vinos"] },
  { name: "Bebidas sin alcohol", icon: <SodaIcon />, subcategories: ["A base de hierbas", "Aguas", "Aguas saborizadas", "Cervezas y sidras sin alcohol", "Gaseosas", "Isotónicas y energizantes", "Jugos", "Soda"] },
  { name: "Bebés", icon: <BabyIcon />, subcategories: ["Alimentación", "Higiene y accesorios"] },
  { name: "Frescos", icon: <CheeseIcon />, subcategories: ["Carnicería / pollería", "Comidas elaboradas", "Fiambrería", "Frutas", "Huevos", "Levaduras y grasas", "Lácteos", "Pastas y tapas", "Pescadería", "Verduras"] },
  { name: "Limpieza", icon: <BroomIcon />, subcategories: ["Accesorios de limpieza", "Desodorantes y desinfectantes de ambientes", "Insecticidas", "Lavandinas", "Limpieza de la cocina", "Limpieza de la ropa", "Limpieza de pisos y muebles", "Limpieza del baño", "Limpieza del calzado", "Papeles"] },
  { name: "Mascotas", icon: <PawIcon />, subcategories: ["Alimento para Perros", "Alimento para Gatos", "Accesorios"] },
];

