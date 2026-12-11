import { ComparisonPage } from '@/features/customer/ComparisonPage';

export const metadata = { title: 'Compare Properties | Bhoomi' };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids } = await searchParams;
  return <ComparisonPage key={typeof ids === 'string' ? ids : ''} sharedIds={typeof ids === 'string' ? ids : undefined} />;
}
