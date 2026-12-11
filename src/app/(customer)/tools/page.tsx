import { PropertyTools } from '@/features/calculators/PropertyTools';
import { AREA_UNIT_OPTIONS, unitConventions, type AreaConvention, type AreaUnit } from '@/features/calculators/area';

export const metadata = {
  title: 'Property Tools | Bhoomi',
  description: 'EMI calculator, home affordability estimator, and Indian land area unit converter.',
};

type Query = Record<string, string | string[] | undefined>;

export default async function ToolsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const tab = query.tool === 'area' || query.tool === 'affordability' ? query.tool : 'emi';
  const price = typeof query.price === 'string' ? Number(query.price) : NaN;
  const amount = typeof query.area === 'string' ? Number(query.area) : NaN;
  const unit = AREA_UNIT_OPTIONS.find((unit) => unit === query.unit as AreaUnit) ?? 'sq_ft';
  const valid = unitConventions(unit);
  const requested = query.convention as AreaConvention;
  const convention = valid.includes(requested) ? requested : valid[0];

  return (
    <div className="page-shell py-8">
      <PropertyTools key={[tab, price, amount, unit, convention].join(':')} initialTab={tab}
        initialPrice={Number.isFinite(price) && price >= 0 && price <= 9999999999 ? price : undefined}
        initialArea={{ amount: Number.isFinite(amount) && amount >= 0 ? amount : undefined, unit, convention }} />
    </div>
  );
}
