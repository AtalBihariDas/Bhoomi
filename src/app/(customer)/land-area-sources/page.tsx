import Link from 'next/link';
import { Card } from '@/components/ui/primitives';
import { AREA_CONVENTIONS, AREA_CONVENTION_OPTIONS, AREA_UNIT_OPTIONS, AREA_UNITS, sqFtFactor, unitConventions } from '@/features/calculators/area';

export const metadata = { title: 'Land Area References | Bhoomi' };

const references = {
  standard: [
    { title: 'NIST international foot definition', url: 'https://www.nist.gov/pml/us-surveyfoot' },
    { title: 'Acre definition', url: 'https://en.wikipedia.org/wiki/Acre' },
    { title: 'Decimal and cent definitions', url: 'https://en.wikipedia.org/wiki/Decimal_(unit)' },
  ],
  assam: [{ title: 'Bigha in Assam, with NEDFi conversion table reference', url: 'https://en.wikipedia.org/wiki/Bigha#Assam' }],
  bengal: [{ title: 'West Bengal Katha, Bigha and Chhatak', url: 'https://en.wikipedia.org/wiki/Katha_(unit)#West_Bengal' }],
  bihar_pucca: [{ title: 'Patna and Arrah Katha and Dhur', url: 'https://en.wikipedia.org/wiki/Katha_(unit)#Bihar' }],
  up_pucca: [{ title: 'Bigha and Biswa in Eastern Uttar Pradesh', url: 'https://en.wikipedia.org/wiki/Bigha#Uttar_Pradesh' }],
  marla_272_25: [
    { title: 'Marla reference', url: 'https://en.wikipedia.org/wiki/Marla_(unit)' },
    { title: 'Kanal reference', url: 'https://en.wikipedia.org/wiki/Kanal_(unit)' },
  ],
  marla_225: [{ title: 'Bhoomi’s existing 225 sq ft marla migration', url: 'https://github.com/AtalBihariDas/Bhoomi/blob/main/supabase/migrations/005_persistent_backend.sql#L15-L24' }],
  guntha_1089: [{ title: 'Guntha reference', url: 'https://en.wikipedia.org/wiki/Gunta' }],
  tamil_ground: [{ title: 'Chennai Ground reference', url: 'https://en.wikipedia.org/wiki/Ground_(unit)' }],
};

const decimal = new Intl.NumberFormat('en-IN', { maximumSignificantDigits: 12 });

export default function LandAreaSourcesPage() {
  return (
    <main className="page-shell space-y-4 py-8">
      <h1 className="section-title">Land area factors and sources</h1>
      <p className="max-w-3xl text-sm">Values are square feet per original unit. Regional entries identify specific conventions. Consult your deed or local land records when a measurement varies by district or survey.</p>
      <Link className="ui-button ui-button-secondary" href="/tools?tool=area">Back to area converter</Link>
      <div className="grid gap-4 md:grid-cols-2">
        {AREA_CONVENTION_OPTIONS.map((code) => {
          const convention = AREA_CONVENTIONS[code];
          const units = AREA_UNIT_OPTIONS.filter((unit) => code === 'standard'
            ? unitConventions(unit).includes('standard')
            : unit in convention.factors);
          return <Card key={code} className="space-y-3 p-4 sm:p-5">
            <h2 className="font-semibold">{convention.label}</h2>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              {units.map((unit) => <div key={unit}><dt>{AREA_UNITS[unit]}</dt><dd className="font-semibold">{decimal.format(sqFtFactor(unit, code) ?? 0)}</dd></div>)}
            </dl>
            <ul className="space-y-1 text-sm">
              {references[code].map(({ title, url }) => <li key={url}><a href={url} className="break-words text-[var(--action)] underline">{title}</a></li>)}
            </ul>
          </Card>;
        })}
      </div>
    </main>
  );
}
