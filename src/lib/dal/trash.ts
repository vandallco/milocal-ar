import { prisma } from './catalog';

/**
 * Trash DAL - Functions for managing soft-deleted entities
 * These functions bypass the softDeleteMiddleware by using $queryRaw or 
 * by being handled explicitly if we were using extensions. 
 * Since we are using middleware, we might need to handle the 'deletedAt' filter.
 */

export async function getDeletedProducts() {
  // To get deleted products, we must bypass the middleware filter.
  // One way with middleware is to use findMany but the middleware will add deletedAt: null.
  // We can't easily bypass middleware in $use unless we add a custom flag in the query.
  // For simplicity and following common patterns, we use queryRaw for "trash" operations.
  
  return prisma.$queryRaw`SELECT * FROM "MasterProduct" WHERE "deletedAt" IS NOT NULL`;
}

export async function restoreProduct(id: string) {
  return prisma.masterProduct.update({
    where: { id, deletedAt: { not: null } } as any, // Bypass middleware if it checks where
    data: { deletedAt: null }
  });
}

export async function permanentDeleteProduct(id: string) {
  // Use a raw query to bypass middleware 'update' conversion
  return prisma.$executeRaw`DELETE FROM "MasterProduct" WHERE "id" = ${id}`;
}

