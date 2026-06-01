import WatchlistView from './WatchlistView';
import { requireAuth } from '@/lib/auth-helpers';

export default async function WatchlistPage() {
  await requireAuth();

  return <WatchlistView />;
}

