import { Prisma } from '@prisma/client';

/**
 * Prisma Middleware for Soft Delete
 * Intercepts find, update and delete operations for MasterProduct, Order and Category
 */
export const softDeleteMiddleware: Prisma.Middleware = async (params, next) => {
  const models = ['MasterProduct', 'Order', 'Category'];

  if (models.includes(params.model || '')) {
    // 1. Intercept Delete -> Turn into Update
    if (params.action === 'delete') {
      params.action = 'update';
      params.args['data'] = { deletedAt: new Date() };
    }
    if (params.action === 'deleteMany') {
      params.action = 'updateMany';
      if (params.args.data) {
        params.args.data['deletedAt'] = new Date();
      } else {
        params.args['data'] = { deletedAt: new Date() };
      }
    }

    // 2. Intercept Find -> Filter out deleted
    if (
      params.action === 'findUnique' ||
      params.action === 'findFirst' ||
      params.action === 'findMany' ||
      params.action === 'findFirstOrThrow' ||
      params.action === 'findUniqueOrThrow' ||
      params.action === 'count' ||
      params.action === 'aggregate' ||
      params.action === 'groupBy'
    ) {
      if (!params.args) params.args = {};
      if (!params.args.where) params.args.where = {};

      if (params.args.where.deletedAt === undefined) {
        params.args.where['deletedAt'] = null;
      }
    }

    // 3. Intercept Update -> Don't update deleted (optional but safe)
    if (params.action === 'update' || params.action === 'updateMany') {
        if (!params.args.where) params.args.where = {};
        if (params.args.where.deletedAt === undefined) {
          params.args.where['deletedAt'] = null;
        }
    }
  }

  return next(params);
};

