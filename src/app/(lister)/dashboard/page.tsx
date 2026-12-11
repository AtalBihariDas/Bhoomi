import { ListerOverview } from '@/features/lister/ListerOverview';
import { requirePage } from '@/lib/auth/require-page';

export const metadata = {
  title: 'Lister Dashboard | Bhoomi',
  description: 'Track your property listings, views, inquiries, and upcoming visits.',
};

export default async function DashboardPage() {
  await requirePage('/dashboard');
  return <ListerOverview />;
}
