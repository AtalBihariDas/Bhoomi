'use client';

import { useState } from 'react';
import { Calculator, IndianRupee, Ruler } from 'lucide-react';
import { Segmented } from '@/components/ui/primitives';
import { AffordabilityCalculator } from './AffordabilityCalculator';
import { AreaConverter, type AreaPrefill } from './AreaConverter';
import { EmiCalculator } from './EmiCalculator';

const toolTabs = [
  { value: 'emi', label: 'EMI', icon: <Calculator size={16} aria-hidden="true" /> },
  { value: 'affordability', label: 'Affordability', icon: <IndianRupee size={16} aria-hidden="true" /> },
  { value: 'area', label: 'Area converter', icon: <Ruler size={16} aria-hidden="true" /> },
] as const;

export type ToolTab = (typeof toolTabs)[number]['value'];

export function PropertyTools({ initialTab, initialPrice, initialArea }: {
  initialTab: ToolTab; initialPrice?: number; initialArea?: AreaPrefill;
}) {
  const [tab, setTab] = useState(initialTab);

  return (
    <main className="space-y-5" id="property-tools">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">Property Tools</h1>
        <Segmented label="Property tool" options={toolTabs} value={tab} onChange={setTab} className="no-print !flex-wrap" />
      </div>
      <div hidden={tab !== 'emi'}><EmiCalculator initialPrice={initialPrice} /></div>
      <div hidden={tab !== 'affordability'}><AffordabilityCalculator /></div>
      <div hidden={tab !== 'area'}><AreaConverter initial={initialArea} /></div>
    </main>
  );
}
