import { PropertyTools } from '@/features/calculators/PropertyTools';

export const metadata = {
  title: 'Property Tools | Bhoomi',
  description: 'EMI calculator, home affordability estimator, and Indian land area unit converter.',
};

export default function ToolsPage() {
  return (
    <div className="page-shell py-8">
      <PropertyTools />
    </div>
  );
}
