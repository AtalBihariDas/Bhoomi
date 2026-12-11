'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, Input, Segmented } from '@/components/ui/primitives';
import { calculateAffordability, nonnegative, rentalAffordability } from './financial';
import { money } from './EmiCalculator';

export function AffordabilityCalculator() {
  const [mode, setMode] = useState<'buy' | 'rent'>('buy');
  const [values, setValues] = useState({
    monthlyIncome: 100000, monthlyExpenses: 30000, existingEmis: 0, monthlyHousingCosts: 0,
    downPayment: 1000000, availableSavings: 150000, emergencySavings: 0, upfrontCosts: 0,
    annualRatePercent: 8.5, tenureYears: 20, depositMonths: 2,
  });

  function field(key: keyof typeof values, label: string, max = 9999999999, step = 1) {
    return <Input label={label} type="number" inputMode="decimal" value={values[key]} min={0} max={max} step={step}
      onChange={(event) => setValues({ ...values, [key]: Math.min(max, nonnegative(Number(event.target.value))) })} />;
  }

  const purchase = calculateAffordability(values);
  const rental = rentalAffordability(values);
  const budget = mode === 'buy' ? purchase.maxPropertyBudget : rental.maxRent;
  const search = mode === 'buy'
    ? `/properties?type=buy&maxPrice=${Math.min(budget, 9999999999)}`
    : `/properties?type=rent&maxMonthlyRent=${Math.min(budget, 9999999999)}&maxDeposit=${Math.min(rental.maxDeposit, 9999999999)}`;

  return (
    <section className="grid gap-5 lg:grid-cols-2" aria-labelledby="affordability-heading">
      <Card className="space-y-4 p-4 sm:p-5">
        <h2 id="affordability-heading" className="text-lg font-semibold">Housing affordability</h2>
        <Segmented label="Affordability mode" options={[{ value: 'buy', label: 'Purchase' }, { value: 'rent', label: 'Rent' }] as const}
          value={mode} onChange={setMode} />
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          {field('monthlyIncome', 'Net monthly income (₹)')}
          {field('monthlyExpenses', 'Monthly living expenses (₹)')}
          {field('existingEmis', 'Existing monthly EMIs (₹)')}
          {field('monthlyHousingCosts', 'Other monthly housing costs (₹)')}
          {mode === 'buy' ? <>
            {field('downPayment', 'Cash available toward purchase (₹)')}
            {field('annualRatePercent', 'Annual interest rate (%)', 30, 0.01)}
            {field('tenureYears', 'Loan tenure (years)', 40)}
          </> : <>
            {field('availableSavings', 'Cash available toward move-in (₹)')}
            {field('depositMonths', 'Expected deposit (months of rent)', 24, 0.5)}
          </>}
          {field('emergencySavings', 'Emergency savings to keep (₹)')}
          {field('upfrontCosts', mode === 'buy' ? 'Other upfront purchase costs (₹)' : 'Other move-in costs (₹)')}
        </div>
      </Card>
      <Card className="space-y-4 bg-[var(--sage)] p-4 sm:p-5">
        <div><h3 className="font-semibold">{mode === 'buy' ? 'Estimated maximum property budget' : 'Estimated affordable monthly rent'}</h3>
          <p className="mt-1 break-words text-3xl font-bold">{money(budget)}</p></div>
        <dl className="space-y-2 text-sm">
          {mode === 'buy' ? <>
            <div><dt>Estimated affordable monthly EMI</dt><dd className="font-semibold">{money(purchase.maxMonthlyEmi)}</dd></div>
            <div><dt>Estimated loan principal</dt><dd className="font-semibold">{money(purchase.maxLoanAmount)}</dd></div>
          </> : <div><dt>Available for security deposit</dt><dd className="font-semibold">{money(rental.maxDeposit)}</dd></div>}
        </dl>
        <p className="text-sm">Planning estimate. Lender approval depends on the lender’s criteria and your circumstances.</p>
        <p className="text-sm">{mode === 'buy'
          ? 'The estimate allocates up to half your take-home income to all EMIs, then checks what remains after expenses and housing costs.'
          : 'The estimate allocates up to 30% of take-home income to housing, then checks expenses and cash available for the deposit.'}</p>
        {budget > 0 && <Link href={search} prefetch={false} className="ui-button ui-button-primary whitespace-normal">Find properties within my budget</Link>}
      </Card>
    </section>
  );
}
