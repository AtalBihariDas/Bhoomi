export interface EmiInput {
  principal: number;
  annualRatePercent: number;
  tenureYears: number;
}

export interface EmiResult {
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
}

function finitePositive(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function calculateEmi({ principal, annualRatePercent, tenureYears }: EmiInput): EmiResult {
  const safePrincipal = finitePositive(principal);
  const safeTenure = finitePositive(tenureYears);
  const safeRate = finitePositive(annualRatePercent);

  if (safePrincipal === 0 || safeTenure === 0) {
    return { monthlyEmi: 0, totalInterest: 0, totalPayment: 0 };
  }
  const months = Math.max(1, Math.round(safeTenure * 12));
  if (safeRate === 0) {
    const monthlyEmi = Math.round(safePrincipal / months);
    return { monthlyEmi, totalInterest: 0, totalPayment: Math.round(safePrincipal) };
  }
  const r = safeRate / 12 / 100;
  const factor = Math.pow(1 + r, months);
  if (!Number.isFinite(factor) || factor <= 1) {
    return { monthlyEmi: 0, totalInterest: 0, totalPayment: 0 };
  }
  const emi = (safePrincipal * r * factor) / (factor - 1);
  const totalPayment = emi * months;
  const totalInterest = Math.max(0, totalPayment - safePrincipal);
  return {
    monthlyEmi: Math.round(emi),
    totalInterest: Math.round(totalInterest),
    totalPayment: Math.round(totalPayment),
  };
}

export interface AffordabilityInput {
  monthlyIncome: number;
  existingEmis: number;
  annualRatePercent: number;
  tenureYears: number;
  downPayment: number;
}

export interface AffordabilityResult {
  maxMonthlyEmi: number;
  maxLoanAmount: number;
  maxPropertyBudget: number;
}

export function calculateAffordability({
  monthlyIncome,
  existingEmis,
  annualRatePercent,
  tenureYears,
  downPayment,
}: AffordabilityInput): AffordabilityResult {
  const safeIncome = finitePositive(monthlyIncome);
  const safeExisting = finitePositive(existingEmis);
  const safeTenure = finitePositive(tenureYears);
  const safeRate = finitePositive(annualRatePercent);
  const safeDownPayment = Math.round(finitePositive(downPayment));

  if (safeIncome === 0 || safeTenure === 0) {
    return { maxMonthlyEmi: 0, maxLoanAmount: 0, maxPropertyBudget: safeDownPayment };
  }
  // Standard Indian lending guideline: up to 50% of gross monthly income minus existing EMIs.
  const maxMonthlyEmi = Math.max(0, Math.round(safeIncome * 0.5 - safeExisting));
  if (maxMonthlyEmi === 0) {
    return { maxMonthlyEmi: 0, maxLoanAmount: 0, maxPropertyBudget: safeDownPayment };
  }
  const months = Math.max(1, Math.round(safeTenure * 12));
  let maxLoanAmount = 0;
  if (safeRate === 0) {
    maxLoanAmount = maxMonthlyEmi * months;
  } else {
    const r = safeRate / 12 / 100;
    const factor = Math.pow(1 + r, months);
    maxLoanAmount = Number.isFinite(factor) && factor > 1
      ? Math.round((maxMonthlyEmi * (factor - 1)) / (r * factor))
      : maxMonthlyEmi * months;
  }
  return {
    maxMonthlyEmi,
    maxLoanAmount,
    maxPropertyBudget: maxLoanAmount + safeDownPayment,
  };
}
