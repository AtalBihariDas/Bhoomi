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

export function calculateEmi({ principal, annualRatePercent, tenureYears }: EmiInput): EmiResult {
  if (principal <= 0 || tenureYears <= 0) {
    return { monthlyEmi: 0, totalInterest: 0, totalPayment: 0 };
  }
  const months = Math.round(tenureYears * 12);
  if (annualRatePercent <= 0) {
    const monthlyEmi = Math.round(principal / months);
    return { monthlyEmi, totalInterest: 0, totalPayment: Math.round(principal) };
  }
  const r = annualRatePercent / 12 / 100;
  const factor = Math.pow(1 + r, months);
  const emi = (principal * r * factor) / (factor - 1);
  const totalPayment = emi * months;
  const totalInterest = Math.max(0, totalPayment - principal);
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
  if (monthlyIncome <= 0 || tenureYears <= 0) {
    return { maxMonthlyEmi: 0, maxLoanAmount: 0, maxPropertyBudget: Math.max(0, Math.round(downPayment)) };
  }
  // Standard Indian lending guideline: up to 50% of gross monthly income minus existing EMIs.
  const maxMonthlyEmi = Math.max(0, Math.round(monthlyIncome * 0.5 - Math.max(0, existingEmis)));
  if (maxMonthlyEmi === 0) {
    return { maxMonthlyEmi: 0, maxLoanAmount: 0, maxPropertyBudget: Math.max(0, Math.round(downPayment)) };
  }
  const months = Math.round(tenureYears * 12);
  let maxLoanAmount = 0;
  if (annualRatePercent <= 0) {
    maxLoanAmount = maxMonthlyEmi * months;
  } else {
    const r = annualRatePercent / 12 / 100;
    const factor = Math.pow(1 + r, months);
    maxLoanAmount = Math.round((maxMonthlyEmi * (factor - 1)) / (r * factor));
  }
  return {
    maxMonthlyEmi,
    maxLoanAmount,
    maxPropertyBudget: maxLoanAmount + Math.max(0, Math.round(downPayment)),
  };
}
