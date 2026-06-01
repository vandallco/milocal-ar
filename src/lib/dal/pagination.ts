/**
 * MiLocal.Ar Cursor-Based Pagination Utility
 */

export interface CursorPaginationResult<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export async function paginate<T>(
  model: any,
  params: { 
    where?: any; 
    orderBy?: any; 
    take?: number; 
    cursorField?: string;
    include?: any;
    select?: any;
  },
  cursor?: string
): Promise<CursorPaginationResult<T>> {
  const take = params.take || 25;
  const cursorField = params.cursorField || 'id';

  const query: any = {
    where: { ...params.where },
    orderBy: params.orderBy || { [cursorField]: 'asc' },
    take: take + 1, // Fetch one extra to check for hasMore
    include: params.include,
    select: params.select,
  };

  if (cursor) {
    query.where[cursorField] = {
      ...(query.where[cursorField] || {}),
      gt: cursor,
    };
  }

  const results = await model.findMany(query);
  
  const hasMore = results.length > take;
  const data = hasMore ? results.slice(0, take) : results;
  const lastItem = data[data.length - 1];
  const nextCursor = hasMore && lastItem ? lastItem[cursorField] : null;

  return {
    data,
    nextCursor,
    hasMore,
  };
}

