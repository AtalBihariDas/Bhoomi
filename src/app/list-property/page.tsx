import { requirePage } from '@/lib/auth/require-page';
import { ListingWizard } from '@/features/lister/ListingWizard';

export const metadata = {
  title: 'Post Property Free | Bhoomi Pan-India Marketplace',
  description: 'List your flat, apartment, villa, commercial office or plot for sale or rent on Bhoomi.',
};

export default async function ListPropertyPage() {
  await requirePage('/list-property');
  return (
    <div className="py-6">
      <ListingWizard />
    </div>
  );
}
