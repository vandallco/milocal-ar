import { getActivityStats } from '@/app/actions/activity-logs';
import AdminLogsView from './AdminLogsView';

export const dynamic = 'force-dynamic';

export default async function AdminLogsPage() {
  const stats = await getActivityStats();

  return <AdminLogsView initialStats={stats} />;
}

