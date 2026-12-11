'use client';

import { useState } from 'react';
import { Button, Card, Input, Select } from '@/components/ui/primitives';
import {
  AREA_CONVENTIONS, AREA_CONVENTION_OPTIONS, AREA_UNITS, AREA_UNIT_OPTIONS, sqFtFactor, unitConventions,
  type AreaConvention, type AreaUnit,
} from './area';
import { nonnegative } from './financial';

export function AreaUnitFields({ unit, convention, onChange }: {
  unit: AreaUnit;
  convention: AreaConvention;
  onChange: (unit: AreaUnit, convention: AreaConvention) => void;
}) {
  const options = unitConventions(unit);
  return <>
    <Select label="Area unit" value={unit} onChange={(event) => {
      const nextUnit = event.target.value as AreaUnit;
      onChange(nextUnit, unitConventions(nextUnit)[0]);
    }}>
      {AREA_UNIT_OPTIONS.map((value) => <option key={value} value={value}>{AREA_UNITS[value]}</option>)}
    </Select>
    {options[0] !== 'standard' && (
      <Select label="Local convention" value={convention} onChange={(event) => onChange(unit, event.target.value as AreaConvention)}>
        {options.map((value) => <option key={value} value={value}>{AREA_CONVENTIONS[value].label}</option>)}
      </Select>
    )}
  </>;
}

export interface AreaPrefill {
  amount?: number;
  unit?: AreaUnit;
  convention?: AreaConvention;
}

export function AreaConverter({ initial }: { initial?: AreaPrefill }) {
  const [amount, setAmount] = useState(initial?.amount ?? 1000);
  const [unit, setUnit] = useState<AreaUnit>(initial?.unit ?? 'sq_ft');
  const [convention, setConvention] = useState<AreaConvention>(initial?.convention ?? 'standard');
  const [outputConvention, setOutputConvention] = useState<AreaConvention>(initial?.convention ?? 'standard');
  const [custom, setCustom] = useState(false);
  const [customFactor, setCustomFactor] = useState(1);
  const [customLabel, setCustomLabel] = useState('Local unit');
  const [copyStatus, setCopyStatus] = useState('');
  const factor = custom ? customFactor : sqFtFactor(unit, convention) ?? 0;
  const squareFeet = amount * factor;
  const results = AREA_UNIT_OPTIONS.flatMap((resultUnit) => {
    const factor = sqFtFactor(resultUnit, outputConvention);
    if (!factor || (outputConvention === 'standard' && unitConventions(resultUnit)[0] !== 'standard')) return [];
    return [{ label: AREA_UNITS[resultUnit], value: new Intl.NumberFormat('en-IN', { maximumSignificantDigits: 9 }).format(squareFeet / factor) }];
  });
  const output = results.map(({ value, label }) => `${value} ${label}`).join('\n');
  const valid = factor > 0 && Number.isFinite(squareFeet);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${amount} ${custom ? customLabel : AREA_UNITS[unit]}\n${AREA_CONVENTIONS[outputConvention].label}\n${output}`);
      setCopyStatus('Results copied.');
    } catch {
      setCopyStatus('Select the results to copy them.');
    }
  }

  return (
    <section className="grid gap-5 lg:grid-cols-2" aria-labelledby="area-heading">
      <Card className="space-y-4 p-4 sm:p-5">
        <h2 id="area-heading" className="text-lg font-semibold">Indian land area converter</h2>
        <Input label="Area value" type="number" inputMode="decimal" step="any" min={0} value={amount}
          onChange={(event) => setAmount(nonnegative(Number(event.target.value)))} />
        <label className="flex min-h-10 items-center gap-2 text-sm">
          <input type="checkbox" checked={custom} onChange={(event) => setCustom(event.target.checked)} /> Use a custom input factor
        </label>
        {custom ? <>
          <Input label="Custom unit name" value={customLabel} maxLength={60} onChange={(event) => setCustomLabel(event.target.value)} />
          <Input label="Square feet per custom unit" type="number" inputMode="decimal" min={0} step="any" value={customFactor}
            onChange={(event) => setCustomFactor(nonnegative(Number(event.target.value)))} />
        </> : <AreaUnitFields unit={unit} convention={convention} onChange={(nextUnit, nextConvention) => {
          setUnit(nextUnit);
          setConvention(nextConvention);
          if (nextConvention !== 'standard') setOutputConvention(nextConvention);
        }} />}
        <p className="text-sm">Traditional units vary by district and survey. Use the convention recorded on the deed. Custom factors apply only in this calculator.</p>
        <a className="text-sm font-semibold text-[var(--action)] underline" href="/land-area-sources">Conversion factors and sources</a>
      </Card>
      <Card className="space-y-4 bg-[var(--sage)] p-4 sm:p-5">
        <Select label="Regional units to display" value={outputConvention} onChange={(event) => setOutputConvention(event.target.value as AreaConvention)}>
          {AREA_CONVENTION_OPTIONS.map((value) => <option key={value} value={value}>{AREA_CONVENTIONS[value].label}</option>)}
        </Select>
        {valid ? <>
          <dl className="grid grid-cols-2 gap-3">
            {results.map(({ label, value }) => <div key={label} className="min-w-0 border-b border-[var(--border)] pb-2">
              <dt className="text-xs">{label}</dt><dd className="break-words font-semibold tabular-nums">{value}</dd>
            </div>)}
          </dl>
          <Button variant="secondary" onClick={copy}>Copy results</Button>
          <p role="status" className="text-sm">{copyStatus}</p>
        </> : <p role="status">Enter a positive factor and a value within the supported range.</p>}
      </Card>
    </section>
  );
}
