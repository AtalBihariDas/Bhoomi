'use client';

import { useState } from 'react';
import { Calculator, IndianRupee, Ruler } from 'lucide-react';
import { Card, Input, Segmented, Select } from '@/components/ui/primitives';
import { formatIndianNumber, formatIndianPrice } from '@/lib/formatters';
import type { AreaUnit } from '@/types';
import { convertArea } from './area';
import { calculateAffordability, calculateEmi } from './financial';

const toolTabs = [
  { value: 'emi', label: 'EMI Calculator', icon: <Calculator size={16} aria-hidden="true" /> },
  { value: 'affordability', label: 'Affordability', icon: <IndianRupee size={16} aria-hidden="true" /> },
  { value: 'area', label: 'Area Converter', icon: <Ruler size={16} aria-hidden="true" /> },
] as const;

const areaUnits: { value: AreaUnit; label: string }[] = [
  { value: 'sq_ft', label: 'Square Feet (sq.ft)' },
  { value: 'sq_yard', label: 'Square Yards (Gaj — 9 sq.ft)' },
  { value: 'guntha', label: 'Guntha (MH/KA — 1,089 sq.ft)' },
  { value: 'acre', label: 'Acre (43,560 sq.ft)' },
  { value: 'marla', label: 'Marla (PB/HR — 272.25 sq.ft)' },
];

export function PropertyTools() {
  const [tab, setTab] = useState<(typeof toolTabs)[number]['value']>('emi');

  // EMI state
  const [loanAmount, setLoanAmount] = useState(5000000);
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);

  // Affordability state
  const [monthlyIncome, setMonthlyIncome] = useState(150000);
  const [existingEmis, setExistingEmis] = useState(15000);
  const [affRate, setAffRate] = useState(8.5);
  const [affTenure, setAffTenure] = useState(20);
  const [downPayment, setDownPayment] = useState(1500000);

  // Area converter state
  const [areaAmount, setAreaAmount] = useState(1000);
  const [fromUnit, setFromUnit] = useState<AreaUnit>('sq_ft');
  const [toUnit, setToUnit] = useState<AreaUnit>('sq_yard');

  const emi = calculateEmi({ principal: loanAmount, annualRatePercent: interestRate, tenureYears });
  const aff = calculateAffordability({
    monthlyIncome,
    existingEmis,
    annualRatePercent: affRate,
    tenureYears: affTenure,
    downPayment,
  });
  const converted = convertArea(Math.max(0, areaAmount), fromUnit, toUnit);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Property Tools & Calculators</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Plan home loans, estimate budget eligibility, and convert Indian land measurement units.
          </p>
        </div>
        <Segmented label="Property tool" options={toolTabs} value={tab} onChange={setTab} />
      </div>

      {tab === 'emi' && (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card className="space-y-4 p-5">
            <h2 className="text-base font-semibold text-[var(--heading)]">Home Loan Details</h2>
            <Input
              label="Loan amount (₹)"
              type="number"
              min={100000}
              step={50000}
              value={loanAmount}
              onChange={(e) => setLoanAmount(Number(e.target.value) || 0)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Interest rate (% p.a.)"
                type="number"
                min={1}
                max={25}
                step={0.1}
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value) || 0)}
              />
              <Input
                label="Loan tenure (years)"
                type="number"
                min={1}
                max={35}
                value={tenureYears}
                onChange={(e) => setTenureYears(Number(e.target.value) || 0)}
              />
            </div>
          </Card>

          <Card className="flex flex-col justify-between space-y-4 bg-[var(--sage)] p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Estimated Monthly EMI
              </p>
              <p className="mt-1 text-3xl font-bold text-[var(--heading)]">
                ₹{formatIndianNumber(emi.monthlyEmi)}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-4 border-t border-[var(--border)] pt-4 text-sm">
              <div>
                <dt className="text-[var(--muted)]">Principal</dt>
                <dd className="font-semibold text-[var(--heading)]">{formatIndianPrice(loanAmount)}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Total Interest</dt>
                <dd className="font-semibold text-[var(--heading)]">{formatIndianPrice(emi.totalInterest)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[var(--muted)]">Total Payable</dt>
                <dd className="font-semibold text-[var(--heading)]">{formatIndianPrice(emi.totalPayment)}</dd>
              </div>
            </dl>
          </Card>
        </div>
      )}

      {tab === 'affordability' && (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card className="space-y-4 p-5">
            <h2 className="text-base font-semibold text-[var(--heading)]">Income & Down Payment</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Net monthly income (₹)"
                type="number"
                min={0}
                step={5000}
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(Number(e.target.value) || 0)}
              />
              <Input
                label="Existing monthly EMIs (₹)"
                type="number"
                min={0}
                step={1000}
                value={existingEmis}
                onChange={(e) => setExistingEmis(Number(e.target.value) || 0)}
              />
              <Input
                label="Interest rate (% p.a.)"
                type="number"
                min={1}
                max={25}
                step={0.1}
                value={affRate}
                onChange={(e) => setAffRate(Number(e.target.value) || 0)}
              />
              <Input
                label="Tenure (years)"
                type="number"
                min={1}
                max={35}
                value={affTenure}
                onChange={(e) => setAffTenure(Number(e.target.value) || 0)}
              />
            </div>
            <Input
              label="Available down payment (₹)"
              type="number"
              min={0}
              step={50000}
              value={downPayment}
              onChange={(e) => setDownPayment(Number(e.target.value) || 0)}
            />
          </Card>

          <Card className="flex flex-col justify-between space-y-4 bg-[var(--sage)] p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Estimated Property Budget
              </p>
              <p className="mt-1 text-3xl font-bold text-[var(--heading)]">
                {formatIndianPrice(aff.maxPropertyBudget)}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-4 border-t border-[var(--border)] pt-4 text-sm">
              <div>
                <dt className="text-[var(--muted)]">Max Loan Eligibility</dt>
                <dd className="font-semibold text-[var(--heading)]">{formatIndianPrice(aff.maxLoanAmount)}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Comfortable Monthly EMI</dt>
                <dd className="font-semibold text-[var(--heading)]">₹{formatIndianNumber(aff.maxMonthlyEmi)}</dd>
              </div>
            </dl>
          </Card>
        </div>
      )}

      {tab === 'area' && (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card className="space-y-4 p-5">
            <h2 className="text-base font-semibold text-[var(--heading)]">Indian Land Area Converter</h2>
            <Input
              label="Area value"
              type="number"
              min={0}
              step="any"
              value={areaAmount}
              onChange={(e) => setAreaAmount(Number(e.target.value) || 0)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="From unit" value={fromUnit} onChange={(e) => setFromUnit(e.target.value as AreaUnit)}>
                {areaUnits.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </Select>
              <Select label="To unit" value={toUnit} onChange={(e) => setToUnit(e.target.value as AreaUnit)}>
                {areaUnits.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </Select>
            </div>
          </Card>

          <Card className="space-y-4 bg-[var(--sage)] p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Converted Area</p>
              <p className="mt-1 text-3xl font-bold text-[var(--heading)]">
                {converted.toLocaleString('en-IN', { maximumFractionDigits: 4 })}{' '}
                <span className="text-base font-medium text-[var(--muted)]">{toUnit.replace('_', ' ')}</span>
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-4 text-sm">
              {areaUnits.map((u) => (
                <div key={u.value}>
                  <dt className="text-[var(--muted)]">{u.label}</dt>
                  <dd className="font-semibold text-[var(--heading)]">
                    {convertArea(Math.max(0, areaAmount), fromUnit, u.value).toLocaleString('en-IN', {
                      maximumFractionDigits: 3,
                    })}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="border-t border-[var(--border)] pt-3 text-xs text-[var(--muted)]">
              Regional units (such as Guntha and Marla) vary by state across India. Calculations above use standard
              Maharashtra/Karnataka Guntha (1,089 sq.ft) and Punjab/Haryana Marla (272.25 sq.ft) factors.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
