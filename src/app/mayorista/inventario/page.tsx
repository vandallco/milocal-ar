import { getWholesalerInventory } from '@/app/actions/mayorista-action';
import InventoryManagerView from './InventoryManagerView';
import { serialize } from '@/lib/serialize';
import { requireRole } from '@/lib/auth-helpers';


export const dynamic = 'force-dynamic';

export default async function InventoryPage() {
  const session = await requireRole('MAYORISTA');
  const result = await getWholesalerInventory();

  // TypeScript check for union type
  const hasMore = 'hasMore' in result ? result.hasMore : false;
  const nextCursor = 'nextCursor' in result ? result.nextCursor : null;

  return (
    <InventoryManagerView 
      initialInventory={serialize(result.data || [])} 
      initialHasMore={hasMore}
      initialNextCursor={nextCursor}
    />
  );
}


