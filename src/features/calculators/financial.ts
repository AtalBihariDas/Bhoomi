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

export function nonnegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function loanMonths(years: number) {
  return Math.min(600, Math.round(nonnegative(years) * 12));
}

function annuityFactor(ratePercent: number, months: number) {
  const rate = nonnegative(ratePercent) / 1200;
  return rate === 0 ? months : -Math.expm1(-months * Math.log1p(rate)) / rate;
}

export function calculateEmi({ principal, annualRatePercent, tenureYears }: EmiInput): EmiResult {
  const loan = nonnegative(principal);
  const months = loanMonths(tenureYears);
  const payment = months > 0 ? loan / annuityFactor(annualRatePercent, months) : 0;
  const total = payment * months;
  return {
    monthlyEmi: Math.round(payment),
    totalInterest: Math.round(Math.max(0, total - loan)),
    totalPayment: Math.round(total),
  };
}

export interface PaymentRow {
  period: number;
  payment: number;
  interest: number;
  principal: number;
  balance: number;
}

export function amortizationSchedule(input: EmiInput): PaymentRow[] {
  const months = loanMonths(input.tenureYears);
  let balance = nonnegative(input.principal);
  if (!months || !balance) return [];
  const rate = nonnegative(input.annualRatePercent) / 1200;
  const regularPayment = balance / annuityFactor(input.annualRatePercent, months);
  return Array.from({ length: months }, (_, index) => {
    const interest = balance * rate;
    const principal = index === months - 1 ? balance : Math.min(balance, Math.max(0, regularPayment - interest));
    balance -= principal;
    return { period: index + 1, payment: interest + principal, interest, principal, balance };
  });
}

export function annualizeSchedule(monthly: PaymentRow[]): PaymentRow[] {
  const annual: PaymentRow[] = [];
  for (const month of monthly) {
    const period = Math.ceil(month.period / 12);
    const existing = annual[period - 1];
    if (existing) {
      existing.interest += month.interest;
      existing.principal += month.principal;
      existing.payment += month.payment;
      existing.balance = month.balance;
    } else {
      annual.push({ ...month, period });
    }
  }
  return annual;
}

interface CashFlow {
  monthlyIncome: number;
  existingEmis: number;
  monthlyExpenses?: number;
  monthlyHousingCosts?: number;
}

export interface AffordabilityInput extends CashFlow {
  annualRatePercent: number;
  tenureYears: number;
  downPayment: number;
  emergencySavings?: number;
  upfrontCosts?: number;
}

export interface AffordabilityResult {
  maxMonthlyEmi: number;
  maxLoanAmount: number;
  maxPropertyBudget: number;
}

function disposableIncome(input: CashFlow) {
  return nonnegative(input.monthlyIncome) - nonnegative(input.existingEmis)
    - nonnegative(input.monthlyExpenses ?? 0) - nonnegative(input.monthlyHousingCosts ?? 0);
}

export function calculateAffordability(input: AffordabilityInput): AffordabilityResult {
  const cash = Math.floor(Math.max(0, nonnegative(input.downPayment)
    - nonnegative(input.emergencySavings ?? 0) - nonnegative(input.upfrontCosts ?? 0)));
  const months = loanMonths(input.tenureYears);
  const debtLimit = nonnegative(input.monthlyIncome) * 0.5 - nonnegative(input.existingEmis);
  const maxMonthlyEmi = months ? Math.floor(Math.max(0, Math.min(debtLimit, disposableIncome(input)))) : 0;
  const maxLoanAmount = Math.floor(maxMonthlyEmi * annuityFactor(input.annualRatePercent, months));
  return { maxMonthlyEmi, maxLoanAmount, maxPropertyBudget: maxLoanAmount + cash };
}

export function rentalAffordability(input: CashFlow & {
  availableSavings: number;
  emergencySavings: number;
  upfrontCosts: number;
  depositMonths: number;
}) {
  const maxDeposit = Math.floor(Math.max(0, nonnegative(input.availableSavings)
    - nonnegative(input.emergencySavings) - nonnegative(input.upfrontCosts)));
  const cap = nonnegative(input.monthlyIncome) * 0.3 - nonnegative(input.monthlyHousingCosts ?? 0);
  const depositMonths = nonnegative(input.depositMonths);
  const depositLimit = depositMonths ? maxDeposit / depositMonths : Infinity;
  const maxRent = Math.floor(Math.max(0, Math.min(cap, disposableIncome(input), depositLimit)));
  return { maxRent, maxDeposit };
}
