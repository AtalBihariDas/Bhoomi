import AdminDashboard from '@/features/admin/AdminDashboard';
import { requirePage } from '@/lib/auth/require-page';

export default async function AdminPage() {
  await requirePage('/admin', true);
  return <AdminDashboard />;
}
