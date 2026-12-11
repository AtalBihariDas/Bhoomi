import ListerDashboard from '@/features/lister/ListerDashboard';
import { requirePage } from '@/lib/auth/require-page';

export default async function DashboardPage() {
  await requirePage('/dashboard');
  return <ListerDashboard />;
}
