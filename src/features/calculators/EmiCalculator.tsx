'use client';

import { useMemo, useState } from 'react';
import { Button, Card, Input, Segmented } from '@/components/ui/primitives';
import { amortizationSchedule, annualizeSchedule, calculateEmi, nonnegative } from './financial';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const money = (value: number) => rupees.format(value);

interface NumberSliderProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  step: number;
  sliderStep?: number;
  onChange: (value: number) => void;
}

function NumberSlider({ label, value, min = 0, max, step, sliderStep, onChange }: NumberSliderProps) {
  function edit(raw: string) {
    onChange(Math.min(max, Math.max(min, nonnegative(Number(raw)))));
  }

  return (
    <div className="space-y-1">
      <Input label={label} type="number" inputMode="decimal" min={min} max={max} step={step}
        value={value} onChange={(event) => edit(event.target.value)} />
      <input className="h-8 w-full accent-[var(--action)]" type="range" aria-label={`${label} slider`}
        min={min} max={max} step={sliderStep ?? step} value={value} onChange={(event) => edit(event.target.value)}
        disabled={max === min} />
    </div>
  );
}

export function EmiCalculator({ initialPrice }: { initialPrice?: number }) {
  const [price, setPrice] = useState(initialPrice ?? 6250000);
  const [downPayment, setDownPayment] = useState(Math.round((initialPrice ?? 6250000) * 0.2));
  const [annualRatePercent, setRate] = useState(8.5);
  const [tenureMonths, setTenureMonths] = useState(240);
  const [schedule, setSchedule] = useState<'annual' | 'monthly'>('annual');
  const principal = price - downPayment;
  const tenureYears = tenureMonths / 12;
  const result = calculateEmi({ principal, annualRatePercent, tenureYears });
  const monthly = useMemo(() => amortizationSchedule({ principal, annualRatePercent, tenureYears }),
    [principal, annualRatePercent, tenureYears]);
  const payments = schedule === 'annual' ? annualizeSchedule(monthly) : monthly;
  const principalShare = result.totalPayment > 0 ? Math.min(100, principal / result.totalPayment * 100) : 0;

  return (
    <section className="space-y-5" aria-labelledby="emi-heading">
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-3 p-4 sm:p-5">
          <h2 className="text-lg font-semibold" id="emi-heading">Home loan EMI</h2>
          <NumberSlider label="Property price (₹)" value={price} max={Math.max(initialPrice ?? 0, 250000000)} step={1} sliderStep={1}
            onChange={(value) => { setPrice(value); setDownPayment((current) => Math.min(current, value)); }} />
          <div className="grid gap-3 sm:grid-cols-2">
            <NumberSlider label="Down payment (₹)" value={downPayment} max={price} step={1} onChange={setDownPayment} />
            <NumberSlider label="Loan principal (₹)" value={principal} max={price} step={1} onChange={(value) => setDownPayment(price - value)} />
            <NumberSlider label="Annual interest rate (%)" value={annualRatePercent} max={30} step={0.01} sliderStep={0.05} onChange={setRate} />
            <NumberSlider label="Loan tenure (months)" value={tenureMonths} min={1} max={480} step={1} onChange={(value) => setTenureMonths(Math.round(value))} />
          </div>
        </Card>
        <Card className="space-y-4 bg-[var(--sage)] p-4 sm:p-5">
          <h3 className="text-base font-semibold">Estimated monthly EMI</h3>
          <p className="break-words text-3xl font-bold text-[var(--heading)]" data-testid="monthly-emi">{money(result.monthlyEmi)}</p>
          <p className="text-sm">{Math.floor(tenureMonths / 12)} years, {tenureMonths % 12} months</p>
          <div className="flex flex-wrap items-center gap-5">
            <div className="grid h-28 w-28 shrink-0 place-items-center rounded-full print:hidden" aria-hidden="true"
              style={{ background: result.totalPayment ? `conic-gradient(var(--accent) 0 ${principalShare}%, #a8bed4 ${principalShare}% 100%)` : 'var(--border)' }}>
              <div className="h-16 w-16 rounded-full bg-[var(--sage)]" />
            </div>
            <dl className="min-w-0 space-y-2 text-sm">
              <div><dt className="inline">Principal </dt><dd className="inline font-semibold">{money(principal)}</dd></div>
              <div><dt className="inline">Total interest </dt><dd className="inline font-semibold">{money(result.totalInterest)}</dd></div>
              <div><dt className="inline">Total repayment </dt><dd className="inline font-semibold">{money(result.totalPayment)}</dd></div>
            </dl>
          </div>
        </Card>
      </div>
      {payments.length > 0 && (
        <Card className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold">Amortization schedule</h3>
            <div className="no-print flex flex-wrap gap-2">
              <Segmented label="Schedule frequency" options={[{ value: 'annual', label: 'Annual' }, { value: 'monthly', label: 'Monthly' }] as const}
                value={schedule} onChange={setSchedule} />
              <Button variant="secondary" type="button" onClick={() => window.print()}>Print / Save PDF</Button>
            </div>
          </div>
          <div className="max-h-[32rem] overflow-auto print:max-h-none print:overflow-visible"
            role="region" tabIndex={0} aria-label={`${schedule} amortization schedule`}>
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="sticky top-0 bg-[var(--canvas)] print:static">
                <tr>{[schedule === 'annual' ? 'Year' : 'Month', 'Payment', 'Principal', 'Interest', 'Balance'].map((label) =>
                  <th key={label} scope="col" className="p-2">{label}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {payments.map((row) => <tr key={row.period} className="print:break-inside-avoid">
                  <th scope="row" className="p-2 font-medium">{row.period}</th>
                  {[row.payment, row.principal, row.interest, row.balance].map((value, index) =>
                    <td key={index} className="whitespace-nowrap p-2 tabular-nums">{money(value)}</td>)}
                </tr>)}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </section>
  );
}
