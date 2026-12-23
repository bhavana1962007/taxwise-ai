export type AgeGroup = 'below60' | 'senior60to79' | 'super80plus';
export type EmployerType = 'private' | 'government';

export interface TaxProfileInput {
  financialYear: '2025-26';
  ageGroup: AgeGroup;
  isSalaried: boolean;
  isMetro: boolean;
  employerType: EmployerType;
  // Income heads
  annualSalary: number; // Gross annual salary (incl. basic, HRA, special allowance)
  basicSalary: number; // Used for HRA & 80CCD(2) cap
  hraReceived: number;
  rentPaidAnnual: number;
  businessFreelanceIncome: number; // Net taxable profits / freelance income
  rentalIncome: number; // Gross annual rent received (before 30% std ded)
  interestOtherIncome: number; // FD, savings, dividends, other sources
  savingsAccountInterest: number; // Subset for 80TTA / 80TTB
  stcgEquity111A: number; // Listed equity STCG @ 20%
  ltcgEquity112A: number; // Listed equity LTCG @ 12.5% above 1.25L
  // Deductions
  sec80C: number; // EPF, PPF, ELSS, LIC, tuition fees (cap 1.5L)
  sec80CCD1B: number; // Self NPS contribution (cap 50k)
  sec80CCD2: number; // Employer NPS contribution (14% New, 10%/14% Old)
  sec80DSelf: number; // Health insurance self/family (cap 25k / 50k senior)
  sec80DParents: number; // Health insurance parents (cap 25k / 50k senior parents)
  parentsAreSenior: boolean;
  sec80E: number; // Education loan interest (no statutory cap)
  sec80G: number; // Eligible donations (net deductible amount)
  homeLoanInterest24b: number; // Self-occupied housing loan interest (cap 2L)
  professionalTax: number; // u/s 16(iii), cap 2.5k
  otherExemptions: number; // LTA / Section 10 allowances applicable in Old regime
}

export interface SlabRow {
  range: string;
  rate: number;
  taxableAmount: number;
  tax: number;
}

export interface DeductionItem {
  section: string;
  label: string;
  claimed: number;
  allowed: number;
  cap: number | null;
  oldEligible: boolean;
  newEligible: boolean;
}

export interface RegimeResult {
  regime: 'old' | 'new';
  label: string;
  grossTotalIncome: number;
  normalIncomeGross: number;
  specialCapitalGains: number;
  standardDeduction: number;
  hraExemption: number;
  totalDeductions: number;
  taxableNormalIncome: number;
  taxableSpecialIncome: number;
  totalTaxableIncome: number;
  slabs: SlabRow[];
  slabTax: number;
  rebate87A: number;
  marginalRelief87A: number;
  taxAfterRebate: number;
  capitalGainsTax: number;
  stcgTax: number;
  ltcgTax: number;
  baseTaxBeforeSurcharge: number;
  surcharge: number;
  surchargeRate: number;
  surchargeMarginalRelief: number;
  healthEducationCess: number;
  totalTaxLiability: number;
  effectiveTaxRate: number; // % of grossTotalIncome
  annualTakeHome: number; // grossTotalIncome - totalTaxLiability
  monthlyTakeHome: number;
  deductionBreakdown: DeductionItem[];
}

export interface TaxComparisonResult {
  input: TaxProfileInput;
  oldRegime: RegimeResult;
  newRegime: RegimeResult;
  recommended: 'old' | 'new' | 'equal';
  annualSavings: number;
  monthlySavings: number;
  hraComputed: number;
  sec80CCD2NewCap: number;
  sec80CCD2OldCap: number;
  sec80DSelfCap: number;
  sec80DParentsCap: number;
  sec80TTCap: number;
  breakevenExtraDeductions: number | null; // Extra Old-only deductions needed for Old to beat New (null if Old already wins or impossible)
}

export const STATUTORY_LIMITS = {
  STANDARD_DEDUCTION_NEW: 75_000,
  STANDARD_DEDUCTION_OLD: 50_000,
  SEC_80C: 150_000,
  SEC_80CCD1B: 50_000,
  SEC_80D_SELF_NORMAL: 25_000,
  SEC_80D_SELF_SENIOR: 50_000,
  SEC_80D_PARENTS_NORMAL: 25_000,
  SEC_80D_PARENTS_SENIOR: 50_000,
  SEC_24B_SELF_OCCUPIED: 200_000,
  SEC_80TTA: 10_000,
  SEC_80TTB: 50_000,
  PROFESSIONAL_TAX: 2_500,
  LTCG_112A_EXEMPTION: 125_000,
  REBATE_87A_NEW_LIMIT: 1_200_000,
  REBATE_87A_NEW_MAX: 60_000,
  REBATE_87A_OLD_LIMIT: 500_000,
  REBATE_87A_OLD_MAX: 12_500,
} as const;

export const DEFAULT_TAX_PROFILE: TaxProfileInput = {
  financialYear: '2025-26',
  ageGroup: 'below60',
  isSalaried: true,
  isMetro: true,
  employerType: 'private',
  annualSalary: 1_850_000,
  basicSalary: 925_000,
  hraReceived: 370_000,
  rentPaidAnnual: 360_000,
  businessFreelanceIncome: 120_000,
  rentalIncome: 0,
  interestOtherIncome: 45_000,
  savingsAccountInterest: 15_000,
  stcgEquity111A: 40_000,
  ltcgEquity112A: 150_000,
  sec80C: 150_000,
  sec80CCD1B: 50_000,
  sec80CCD2: 0,
  sec80DSelf: 25_000,
  sec80DParents: 35_000,
  parentsAreSenior: true,
  sec80E: 0,
  sec80G: 0,
  homeLoanInterest24b: 120_000,
  professionalTax: 2_400,
  otherExemptions: 25_000,
};

export const SAMPLE_PROFILES: Array<{ id: string; label: string; subtitle: string; data: TaxProfileInput }> = [
  {
    id: 'early-career',
    label: 'Early-Career Salaried',
    subtitle: '₹12.5L CTC · Zero tax in New Regime',
    data: {
      ...DEFAULT_TAX_PROFILE,
      annualSalary: 1_250_000,
      basicSalary: 625_000,
      hraReceived: 250_000,
      rentPaidAnnual: 180_000,
      businessFreelanceIncome: 0,
      interestOtherIncome: 18_000,
      savingsAccountInterest: 8_000,
      stcgEquity111A: 0,
      ltcgEquity112A: 0,
      sec80C: 90_000,
      sec80CCD1B: 0,
      sec80DSelf: 15_000,
      sec80DParents: 0,
      parentsAreSenior: false,
      homeLoanInterest24b: 0,
      otherExemptions: 0,
    },
  },
  {
    id: 'mid-career',
    label: 'Mid-Career Optimizer',
    subtitle: '₹18.5L Salary + Freelance + Home Loan',
    data: DEFAULT_TAX_PROFILE,
  },
  {
    id: 'high-deduction-senior',
    label: 'Senior Deduction-Heavy',
    subtitle: '₹28L Salary · Max 80C, NPS, 80D, 24(b), HRA',
    data: {
      ...DEFAULT_TAX_PROFILE,
      ageGroup: 'senior60to79',
      annualSalary: 2_800_000,
      basicSalary: 1_400_000,
      hraReceived: 560_000,
      rentPaidAnnual: 600_000,
      businessFreelanceIncome: 0,
      interestOtherIncome: 85_000,
      savingsAccountInterest: 45_000,
      stcgEquity111A: 0,
      ltcgEquity112A: 100_000,
      sec80C: 150_000,
      sec80CCD1B: 50_000,
      sec80CCD2: 140_000,
      sec80DSelf: 50_000,
      sec80DParents: 50_000,
      parentsAreSenior: true,
      sec80E: 80_000,
      sec80G: 25_000,
      homeLoanInterest24b: 200_000,
      professionalTax: 2_500,
      otherExemptions: 60_000,
    },
  },
];

function safeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value);
}

export function sanitizeTaxProfile(raw: TaxProfileInput): TaxProfileInput {
  return {
    ...raw,
    financialYear: '2025-26',
    annualSalary: safeNonNegative(raw.annualSalary),
    basicSalary: safeNonNegative(raw.basicSalary),
    hraReceived: safeNonNegative(raw.hraReceived),
    rentPaidAnnual: safeNonNegative(raw.rentPaidAnnual),
    businessFreelanceIncome: safeNonNegative(raw.businessFreelanceIncome),
    rentalIncome: safeNonNegative(raw.rentalIncome),
    interestOtherIncome: safeNonNegative(raw.interestOtherIncome),
    savingsAccountInterest: safeNonNegative(raw.savingsAccountInterest),
    stcgEquity111A: safeNonNegative(raw.stcgEquity111A),
    ltcgEquity112A: safeNonNegative(raw.ltcgEquity112A),
    sec80C: safeNonNegative(raw.sec80C),
    sec80CCD1B: safeNonNegative(raw.sec80CCD1B),
    sec80CCD2: safeNonNegative(raw.sec80CCD2),
    sec80DSelf: safeNonNegative(raw.sec80DSelf),
    sec80DParents: safeNonNegative(raw.sec80DParents),
    sec80E: safeNonNegative(raw.sec80E),
    sec80G: safeNonNegative(raw.sec80G),
    homeLoanInterest24b: safeNonNegative(raw.homeLoanInterest24b),
    professionalTax: safeNonNegative(raw.professionalTax),
    otherExemptions: safeNonNegative(raw.otherExemptions),
  };
}

export function computeHRAExemption(input: TaxProfileInput): number {
  if (!input.isSalaried || input.hraReceived <= 0 || input.rentPaidAnnual <= 0 || input.basicSalary <= 0) {
    return 0;
  }
  const actualHRA = input.hraReceived;
  const rentMinusTenPercent = Math.max(0, input.rentPaidAnnual - 0.1 * input.basicSalary);
  const metroCap = (input.isMetro ? 0.5 : 0.4) * input.basicSalary;
  return Math.round(Math.min(actualHRA, rentMinusTenPercent, metroCap));
}

function computeSlabs(
  taxableIncome: number,
  brackets: Array<{ limit: number; rate: number; label: string }>
): { slabs: SlabRow[]; totalTax: number } {
  let prevLimit = 0;
  let totalTax = 0;
  const slabs: SlabRow[] = [];

  for (const bracket of brackets) {
    const taxableInBand = Math.max(0, Math.min(taxableIncome, bracket.limit) - prevLimit);
    const bandTax = Math.round(taxableInBand * bracket.rate);
    slabs.push({
      range: bracket.label,
      rate: Math.round(bracket.rate * 100),
      taxableAmount: taxableInBand,
      tax: bandTax,
    });
    totalTax += bandTax;
    prevLimit = bracket.limit;
  }

  return { slabs, totalTax };
}

function getNewRegimeBrackets() {
  return [
    { limit: 400_000, rate: 0, label: '₹0 – ₹4,00,000' },
    { limit: 800_000, rate: 0.05, label: '₹4,00,001 – ₹8,00,000' },
    { limit: 1_200_000, rate: 0.1, label: '₹8,00,001 – ₹12,00,000' },
    { limit: 1_600_000, rate: 0.15, label: '₹12,00,001 – ₹16,00,000' },
    { limit: 2_000_000, rate: 0.2, label: '₹16,00,001 – ₹20,00,000' },
    { limit: 2_400_000, rate: 0.25, label: '₹20,00,001 – ₹24,00,000' },
    { limit: Infinity, rate: 0.3, label: 'Above ₹24,00,000' },
  ];
}

function getOldRegimeBrackets(ageGroup: AgeGroup) {
  if (ageGroup === 'super80plus') {
    return [
      { limit: 500_000, rate: 0, label: '₹0 – ₹5,00,000' },
      { limit: 1_000_000, rate: 0.2, label: '₹5,00,001 – ₹10,00,000' },
      { limit: Infinity, rate: 0.3, label: 'Above ₹10,00,000' },
    ];
  }
  if (ageGroup === 'senior60to79') {
    return [
      { limit: 300_000, rate: 0, label: '₹0 – ₹3,00,000' },
      { limit: 500_000, rate: 0.05, label: '₹3,00,001 – ₹5,00,000' },
      { limit: 1_000_000, rate: 0.2, label: '₹5,00,001 – ₹10,00,000' },
      { limit: Infinity, rate: 0.3, label: 'Above ₹10,00,000' },
    ];
  }
  return [
    { limit: 250_000, rate: 0, label: '₹0 – ₹2,50,000' },
    { limit: 500_000, rate: 0.05, label: '₹2,50,001 – ₹5,00,000' },
    { limit: 1_000_000, rate: 0.2, label: '₹5,00,001 – ₹10,00,000' },
    { limit: Infinity, rate: 0.3, label: 'Above ₹10,00,000' },
  ];
}

function computeSurchargeWithRelief(
  totalTaxableIncome: number,
  normalTaxAfterRebate: number,
  cgTax: number,
  regime: 'old' | 'new'
): { surcharge: number; rate: number; marginalRelief: number } {
  const baseTax = normalTaxAfterRebate + cgTax;
  if (baseTax <= 0 || totalTaxableIncome <= 5_000_000) {
    return { surcharge: 0, rate: 0, marginalRelief: 0 };
  }

  let normalRate = 0;
  let threshold = 5_000_000;
  let prevRate = 0;

  if (totalTaxableIncome > 50_000_000) {
    normalRate = regime === 'new' ? 0.25 : 0.37;
    threshold = 50_000_000;
    prevRate = 0.25;
  } else if (totalTaxableIncome > 20_000_000) {
    normalRate = 0.25;
    threshold = 20_000_000;
    prevRate = 0.15;
  } else if (totalTaxableIncome > 10_000_000) {
    normalRate = 0.15;
    threshold = 10_000_000;
    prevRate = 0.1;
  } else {
    normalRate = 0.1;
    threshold = 5_000_000;
    prevRate = 0;
  }

  // Surcharge on special-rate equity CG (111A/112A) capped at 15%
  const cgRate = Math.min(normalRate, 0.15);
  const rawSurcharge = Math.round(normalTaxAfterRebate * normalRate + cgTax * cgRate);

  // Approximate marginal relief near threshold boundaries
  const excessIncome = totalTaxableIncome - threshold;
  const approxPrevSurcharge = Math.round(normalTaxAfterRebate * prevRate + cgTax * Math.min(prevRate, 0.15));
  const incrementalTax = rawSurcharge - approxPrevSurcharge;
  const maxAllowedIncrease = excessIncome;

  if (excessIncome >= 0 && incrementalTax > maxAllowedIncrease) {
    const marginalRelief = Math.round(incrementalTax - maxAllowedIncrease);
    return {
      surcharge: Math.max(0, rawSurcharge - marginalRelief),
      rate: Math.round(normalRate * 100),
      marginalRelief,
    };
  }

  return { surcharge: rawSurcharge, rate: Math.round(normalRate * 100), marginalRelief: 0 };
}

function buildRegimeResult(input: TaxProfileInput, regime: 'old' | 'new'): RegimeResult {
  const netRentalIncome = Math.round(input.rentalIncome * 0.7); // 30% statutory standard deduction u/s 24(a)
  const normalIncomeGross =
    input.annualSalary + input.businessFreelanceIncome + netRentalIncome + input.interestOtherIncome;
  const specialCapitalGains = input.stcgEquity111A + input.ltcgEquity112A;
  const grossTotalIncome = normalIncomeGross + specialCapitalGains;

  const stcgTax = Math.round(input.stcgEquity111A * 0.2);
  const taxableLTCG = Math.max(0, input.ltcgEquity112A - STATUTORY_LIMITS.LTCG_112A_EXEMPTION);
  const ltcgTax = Math.round(taxableLTCG * 0.125);
  const capitalGainsTax = stcgTax + ltcgTax;

  const standardDeduction = input.isSalaried
    ? regime === 'new'
      ? STATUTORY_LIMITS.STANDARD_DEDUCTION_NEW
      : STATUTORY_LIMITS.STANDARD_DEDUCTION_OLD
    : 0;

  const hraComputed = computeHRAExemption(input);
  const hraExemption = regime === 'old' ? hraComputed : 0;
  const profTaxAllowed = regime === 'old' && input.isSalaried ? Math.min(input.professionalTax, STATUTORY_LIMITS.PROFESSIONAL_TAX) : 0;
  const otherExemptAllowed = regime === 'old' && input.isSalaried ? input.otherExemptions : 0;

  const sec80CAllowed = regime === 'old' ? Math.min(input.sec80C, STATUTORY_LIMITS.SEC_80C) : 0;
  const sec80CCD1BAllowed = regime === 'old' ? Math.min(input.sec80CCD1B, STATUTORY_LIMITS.SEC_80CCD1B) : 0;

  const sec80CCD2NewCap = input.isSalaried ? Math.round(input.basicSalary * 0.14) : 0;
  const sec80CCD2OldCap = input.isSalaried
    ? Math.round(input.basicSalary * (input.employerType === 'government' ? 0.14 : 0.1))
    : 0;
  const sec80CCD2Cap = regime === 'new' ? sec80CCD2NewCap : sec80CCD2OldCap;
  const sec80CCD2Allowed = input.isSalaried ? Math.min(input.sec80CCD2, sec80CCD2Cap) : 0;

  const sec80DSelfCap =
    input.ageGroup === 'below60' ? STATUTORY_LIMITS.SEC_80D_SELF_NORMAL : STATUTORY_LIMITS.SEC_80D_SELF_SENIOR;
  const sec80DParentsCap = input.parentsAreSenior
    ? STATUTORY_LIMITS.SEC_80D_PARENTS_SENIOR
    : STATUTORY_LIMITS.SEC_80D_PARENTS_NORMAL;
  const sec80DAllowed =
    regime === 'old'
      ? Math.min(input.sec80DSelf, sec80DSelfCap) + Math.min(input.sec80DParents, sec80DParentsCap)
      : 0;

  const sec80EAllowed = regime === 'old' ? input.sec80E : 0;
  const sec80GAllowed = regime === 'old' ? input.sec80G : 0;
  const sec24bAllowed = regime === 'old' ? Math.min(input.homeLoanInterest24b, STATUTORY_LIMITS.SEC_24B_SELF_OCCUPIED) : 0;

  const sec80TTCap =
    input.ageGroup === 'below60' ? STATUTORY_LIMITS.SEC_80TTA : STATUTORY_LIMITS.SEC_80TTB;
  const sec80TTAllowed =
    regime === 'old' ? Math.min(input.savingsAccountInterest, sec80TTCap) : 0;

  const deductionBreakdown: DeductionItem[] = [
    {
      section: '16(ia)',
      label: 'Standard Deduction',
      claimed: input.isSalaried ? (regime === 'new' ? 75_000 : 50_000) : 0,
      allowed: standardDeduction,
      cap: regime === 'new' ? 75_000 : 50_000,
      oldEligible: true,
      newEligible: true,
    },
    {
      section: '10(13A)',
      label: 'HRA Exemption',
      claimed: hraComputed,
      allowed: hraExemption,
      cap: hraComputed || null,
      oldEligible: true,
      newEligible: false,
    },
    {
      section: '16(iii)',
      label: 'Professional Tax',
      claimed: input.professionalTax,
      allowed: profTaxAllowed,
      cap: STATUTORY_LIMITS.PROFESSIONAL_TAX,
      oldEligible: true,
      newEligible: false,
    },
    {
      section: '10',
      label: 'LTA / Other Exemptions',
      claimed: input.otherExemptions,
      allowed: otherExemptAllowed,
      cap: null,
      oldEligible: true,
      newEligible: false,
    },
    {
      section: '80C',
      label: 'PPF, ELSS, EPF, LIC, Tuition',
      claimed: input.sec80C,
      allowed: sec80CAllowed,
      cap: STATUTORY_LIMITS.SEC_80C,
      oldEligible: true,
      newEligible: false,
    },
    {
      section: '80CCD(1B)',
      label: 'Self NPS Contribution',
      claimed: input.sec80CCD1B,
      allowed: sec80CCD1BAllowed,
      cap: STATUTORY_LIMITS.SEC_80CCD1B,
      oldEligible: true,
      newEligible: false,
    },
    {
      section: '80CCD(2)',
      label: 'Employer NPS Contribution',
      claimed: input.sec80CCD2,
      allowed: sec80CCD2Allowed,
      cap: sec80CCD2Cap || null,
      oldEligible: true,
      newEligible: true,
    },
    {
      section: '80D',
      label: 'Health Insurance (Self + Parents)',
      claimed: input.sec80DSelf + input.sec80DParents,
      allowed: sec80DAllowed,
      cap: sec80DSelfCap + sec80DParentsCap,
      oldEligible: true,
      newEligible: false,
    },
    {
      section: '24(b)',
      label: 'Home Loan Interest (Self-Occupied)',
      claimed: input.homeLoanInterest24b,
      allowed: sec24bAllowed,
      cap: STATUTORY_LIMITS.SEC_24B_SELF_OCCUPIED,
      oldEligible: true,
      newEligible: false,
    },
    {
      section: '80E',
      label: 'Education Loan Interest',
      claimed: input.sec80E,
      allowed: sec80EAllowed,
      cap: null,
      oldEligible: true,
      newEligible: false,
    },
    {
      section: '80G',
      label: 'Eligible Donations',
      claimed: input.sec80G,
      allowed: sec80GAllowed,
      cap: null,
      oldEligible: true,
      newEligible: false,
    },
    {
      section: input.ageGroup === 'below60' ? '80TTA' : '80TTB',
      label: input.ageGroup === 'below60' ? 'Savings Interest' : 'Senior Deposit Interest',
      claimed: input.savingsAccountInterest,
      allowed: sec80TTAllowed,
      cap: sec80TTCap,
      oldEligible: true,
      newEligible: false,
    },
  ];

  const totalDeductions = Math.min(
    normalIncomeGross,
    deductionBreakdown.reduce((sum, item) => sum + item.allowed, 0)
  );
  const taxableNormalIncome = Math.max(0, normalIncomeGross - totalDeductions);
  // Section 288A rounding to nearest ₹10
  const roundedNormalTaxable = Math.floor(taxableNormalIncome / 10) * 10;
  const totalTaxableIncome = roundedNormalTaxable + taxableLTCG + input.stcgEquity111A;

  const brackets =
    regime === 'new' ? getNewRegimeBrackets() : getOldRegimeBrackets(input.ageGroup);
  const { slabs, totalTax: slabTax } = computeSlabs(roundedNormalTaxable, brackets);

  let rebate87A = 0;
  let marginalRelief87A = 0;

  if (regime === 'new') {
    if (roundedNormalTaxable <= STATUTORY_LIMITS.REBATE_87A_NEW_LIMIT) {
      rebate87A = Math.min(slabTax, STATUTORY_LIMITS.REBATE_87A_NEW_MAX);
    } else {
      const excessOver12L = roundedNormalTaxable - STATUTORY_LIMITS.REBATE_87A_NEW_LIMIT;
      if (slabTax > excessOver12L) {
        marginalRelief87A = slabTax - excessOver12L;
      }
    }
  } else {
    if (roundedNormalTaxable <= STATUTORY_LIMITS.REBATE_87A_OLD_LIMIT) {
      rebate87A = Math.min(slabTax, STATUTORY_LIMITS.REBATE_87A_OLD_MAX);
    }
  }

  const taxAfterRebate = Math.max(0, slabTax - rebate87A - marginalRelief87A);
  const baseTaxBeforeSurcharge = taxAfterRebate + capitalGainsTax;

  const { surcharge, rate: surchargeRate, marginalRelief: surchargeMarginalRelief } =
    computeSurchargeWithRelief(totalTaxableIncome, taxAfterRebate, capitalGainsTax, regime);

  const healthEducationCess = Math.round((baseTaxBeforeSurcharge + surcharge) * 0.04);
  const rawTotalTax = baseTaxBeforeSurcharge + surcharge + healthEducationCess;
  // Section 288B rounding to nearest ₹10
  const totalTaxLiability = Math.round(rawTotalTax / 10) * 10;

  const effectiveTaxRate =
    grossTotalIncome > 0 ? Number(((totalTaxLiability / grossTotalIncome) * 100).toFixed(2)) : 0;
  const annualTakeHome = Math.max(0, grossTotalIncome - totalTaxLiability);

  return {
    regime,
    label: regime === 'new' ? 'New Tax Regime' : 'Old Tax Regime',
    grossTotalIncome,
    normalIncomeGross,
    specialCapitalGains,
    standardDeduction,
    hraExemption,
    totalDeductions,
    taxableNormalIncome: roundedNormalTaxable,
    taxableSpecialIncome: input.stcgEquity111A + taxableLTCG,
    totalTaxableIncome,
    slabs,
    slabTax,
    rebate87A,
    marginalRelief87A,
    taxAfterRebate,
    capitalGainsTax,
    stcgTax,
    ltcgTax,
    baseTaxBeforeSurcharge,
    surcharge,
    surchargeRate,
    surchargeMarginalRelief,
    healthEducationCess,
    totalTaxLiability,
    effectiveTaxRate,
    annualTakeHome,
    monthlyTakeHome: Math.round(annualTakeHome / 12),
    deductionBreakdown,
  };
}

function solveBreakevenExtraDeductions(input: TaxProfileInput, newTax: number, oldTax: number): number | null {
  if (oldTax <= newTax) return 0;
  if (newTax === 0 && input.stcgEquity111A === 0 && input.ltcgEquity112A <= 125_000) {
    // Old would have to bring taxable income to <= 5L
    const oldBase = buildRegimeResult(input, 'old');
    const needed = Math.max(0, oldBase.taxableNormalIncome - 500_000);
    return needed > 0 ? needed : null;
  }

  let low = 0;
  let high = 2_000_000;
  const maxTest = buildRegimeResult({ ...input, otherExemptions: input.otherExemptions + high }, 'old');
  if (maxTest.totalTaxLiability > newTax) return null;

  for (let i = 0; i < 24; i++) {
    const mid = Math.round((low + high) / 2);
    const trial = buildRegimeResult({ ...input, otherExemptions: input.otherExemptions + mid }, 'old');
    if (trial.totalTaxLiability <= newTax) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return Math.ceil(high / 1000) * 1000;
}

export function compareTaxRegimes(rawInput: TaxProfileInput): TaxComparisonResult {
  const input = sanitizeTaxProfile(rawInput);
  const oldRegime = buildRegimeResult(input, 'old');
  const newRegime = buildRegimeResult(input, 'new');

  const diff = oldRegime.totalTaxLiability - newRegime.totalTaxLiability;
  const recommended: 'old' | 'new' | 'equal' =
    diff > 0 ? 'new' : diff < 0 ? 'old' : 'equal';
  const annualSavings = Math.abs(diff);

  const sec80CCD2NewCap = input.isSalaried ? Math.round(input.basicSalary * 0.14) : 0;
  const sec80CCD2OldCap = input.isSalaried
    ? Math.round(input.basicSalary * (input.employerType === 'government' ? 0.14 : 0.1))
    : 0;

  return {
    input,
    oldRegime,
    newRegime,
    recommended,
    annualSavings,
    monthlySavings: Math.round(annualSavings / 12),
    hraComputed: computeHRAExemption(input),
    sec80CCD2NewCap,
    sec80CCD2OldCap,
    sec80DSelfCap:
      input.ageGroup === 'below60' ? STATUTORY_LIMITS.SEC_80D_SELF_NORMAL : STATUTORY_LIMITS.SEC_80D_SELF_SENIOR,
    sec80DParentsCap: input.parentsAreSenior
      ? STATUTORY_LIMITS.SEC_80D_PARENTS_SENIOR
      : STATUTORY_LIMITS.SEC_80D_PARENTS_NORMAL,
    sec80TTCap:
      input.ageGroup === 'below60' ? STATUTORY_LIMITS.SEC_80TTA : STATUTORY_LIMITS.SEC_80TTB,
    breakevenExtraDeductions: solveBreakevenExtraDeductions(
      input,
      newRegime.totalTaxLiability,
      oldRegime.totalTaxLiability
    ),
  };
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  return inrFormatter.format(Math.round(amount || 0));
}

export function formatINRCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 10_000_000) return `${sign}₹${(abs / 10_000_000).toFixed(2)}Cr`;
  if (abs >= 100_000) return `${sign}₹${(abs / 100_000).toFixed(2)}L`;
  if (abs >= 1_000) return `${sign}₹${(abs / 1_000).toFixed(1)}k`;
  return `${sign}₹${Math.round(abs)}`;
}
