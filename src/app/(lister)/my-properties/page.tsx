import ListerDashboard from '@/features/lister/ListerDashboard';
import { requirePage } from '@/lib/auth/require-page';

export const metadata = {
  title: 'My Properties | Bhoomi',
  description: 'Edit, pause, publish, and track version history for your property listings.',
};

export default async function MyPropertiesPage() {
  await requirePage('/my-properties');
  return <ListerDashboard />;
}
