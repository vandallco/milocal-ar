import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('?? Iniciando Seed de Producci�n (M�nimo) - MiLocal.Ar...');

  // 1. Categor�as Esenciales
  console.log('--- Cargando categor�as esenciales ---');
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
    'Golosinas y snacks',
  ];

  for (const catName of CATEGORIES) {
    const existing = await prisma.category.findFirst({ where: { name: catName } });
    if (!existing) {
      await prisma.category.create({ data: { name: catName } });
    }
  }
  console.log('  ? Categor�as inicializadas');

  console.log('\n========================================');
  console.log('? SEED DE PRODUCCI�N COMPLETADO');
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
