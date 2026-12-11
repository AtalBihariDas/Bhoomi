import { describe, expect, it } from 'vitest';
import { calculateAffordability, calculateEmi } from '@/features/calculators/financial';

describe('Financial calculators', () => {
  it('calculates standard home loan EMI accurately', () => {
    const result = calculateEmi({
      principal: 5000000,
      annualRatePercent: 8.5,
      tenureYears: 20,
    });
    expect(result.monthlyEmi).toBe(43391);
    expect(result.totalPayment).toBeGreaterThan(10000000);
    expect(result.totalInterest).toBeGreaterThan(5000000);
  });

  it('handles zero interest and zero principal safely', () => {
    expect(calculateEmi({ principal: 0, annualRatePercent: 8.5, tenureYears: 20 })).toEqual({
      monthlyEmi: 0,
      totalInterest: 0,
      totalPayment: 0,
    });
    expect(calculateEmi({ principal: 1200000, annualRatePercent: 0, tenureYears: 10 })).toEqual({
      monthlyEmi: 10000,
      totalInterest: 0,
      totalPayment: 1200000,
    });
  });

  it('calculates home affordability with existing EMIs and down payment', () => {
    const aff = calculateAffordability({
      monthlyIncome: 150000,
      existingEmis: 15000,
      annualRatePercent: 8.5,
      tenureYears: 20,
      downPayment: 1500000,
    });
    expect(aff.maxMonthlyEmi).toBe(60000);
    expect(aff.maxLoanAmount).toBeGreaterThan(6000000);
    expect(aff.maxPropertyBudget).toBe(aff.maxLoanAmount + 1500000);
  });

  it('returns only down payment when existing EMIs exceed 50% of income', () => {
    const aff = calculateAffordability({
      monthlyIncome: 80000,
      existingEmis: 50000,
      annualRatePercent: 8.5,
      tenureYears: 20,
      downPayment: 500000,
    });
    expect(aff.maxMonthlyEmi).toBe(0);
    expect(aff.maxLoanAmount).toBe(0);
    expect(aff.maxPropertyBudget).toBe(500000);
  });

  it('guards against NaN, Infinity, and negative boundary inputs', () => {
    expect(calculateEmi({ principal: Number.NaN, annualRatePercent: 8.5, tenureYears: 20 })).toEqual({
      monthlyEmi: 0,
      totalInterest: 0,
      totalPayment: 0,
    });
    expect(calculateEmi({ principal: -500000, annualRatePercent: Number.POSITIVE_INFINITY, tenureYears: 10 })).toEqual({
      monthlyEmi: 0,
      totalInterest: 0,
      totalPayment: 0,
    });
    expect(
      calculateAffordability({
        monthlyIncome: Number.NaN,
        existingEmis: -1000,
        annualRatePercent: 0,
        tenureYears: 0,
        downPayment: Number.POSITIVE_INFINITY,
      })
    ).toEqual({
      maxMonthlyEmi: 0,
      maxLoanAmount: 0,
      maxPropertyBudget: 0,
    });
  });
});
