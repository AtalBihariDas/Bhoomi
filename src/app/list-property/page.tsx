import React from 'react';
import { ListingWizard } from '@/components/wizard/ListingWizard';

export const metadata = {
  title: 'Post Property Free | Bhoomi Pan-India Marketplace',
  description: 'List your flat, apartment, villa, commercial office or plot for sale or rent on Bhoomi.',
};

export default function ListPropertyPage() {
  return (
    <div className="py-6">
      <ListingWizard />
    </div>
  );
}
