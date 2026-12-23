export interface DeductionReferenceRow {
  section: string;
  title: string;
  eligibleItems: string;
  statutoryLimit: string;
  oldRegime: boolean;
  newRegime: boolean;
}

export const NEW_REGIME_SLABS_FY2526 = [
  { band: '₹0 – ₹4,00,000', rate: '0%', maxBandTax: '₹0' },
  { band: '₹4,00,001 – ₹8,00,000', rate: '5%', maxBandTax: '₹20,000' },
  { band: '₹8,00,001 – ₹12,00,000', rate: '10%', maxBandTax: '₹40,000' },
  { band: '₹12,00,001 – ₹16,00,000', rate: '15%', maxBandTax: '₹60,000' },
  { band: '₹16,00,001 – ₹20,00,000', rate: '20%', maxBandTax: '₹80,000' },
  { band: '₹20,00,001 – ₹24,00,000', rate: '25%', maxBandTax: '₹1,00,000' },
  { band: 'Above ₹24,00,000', rate: '30%', maxBandTax: '30% of excess' },
];

export const OLD_REGIME_SLABS_FY2526 = [
  { band: '₹0 – ₹2,50,000 (₹3L Sr / ₹5L Super Sr)', rate: '0%', maxBandTax: '₹0' },
  { band: '₹2,50,001 – ₹5,00,000', rate: '5%', maxBandTax: '₹12,500' },
  { band: '₹5,00,001 – ₹10,00,000', rate: '20%', maxBandTax: '₹1,00,000' },
  { band: 'Above ₹10,00,000', rate: '30%', maxBandTax: '30% of excess' },
];

export const DEDUCTION_REFERENCE: DeductionReferenceRow[] = [
  {
    section: '16(ia)',
    title: 'Standard Deduction',
    eligibleItems: 'Salaried employees and pensioners (no receipts needed).',
    statutoryLimit: '₹75,000 (New) / ₹50,000 (Old)',
    oldRegime: true,
    newRegime: true,
  },
  {
    section: '80CCD(2)',
    title: 'Employer NPS Contribution',
    eligibleItems: 'Employer contribution deposited to your Tier-1 NPS account.',
    statutoryLimit: '14% of Basic (New) / 10% Pvt or 14% Govt (Old)',
    oldRegime: true,
    newRegime: true,
  },
  {
    section: '10(13A)',
    title: 'House Rent Allowance (HRA)',
    eligibleItems: 'Minimum of actual HRA, rent minus 10% basic, or 50%/40% basic.',
    statutoryLimit: 'Formula-based',
    oldRegime: true,
    newRegime: false,
  },
  {
    section: '80C',
    title: 'Specified Investments & Expenses',
    eligibleItems: 'EPF, PPF, ELSS mutual funds, 5-year tax-saver FD, LIC, home loan principal, tuition fees.',
    statutoryLimit: '₹1,50,000 combined',
    oldRegime: true,
    newRegime: false,
  },
  {
    section: '80CCD(1B)',
    title: 'Self NPS Contribution',
    eligibleItems: 'Voluntary contribution to NPS Tier-1 over and above Section 80C.',
    statutoryLimit: '₹50,000',
    oldRegime: true,
    newRegime: false,
  },
  {
    section: '80D',
    title: 'Health Insurance & Preventive Checkup',
    eligibleItems: 'Mediclaim premiums for self/family and parents, incl. ₹5,000 preventive checkup.',
    statutoryLimit: '₹25k/₹50k Self + ₹25k/₹50k Parents',
    oldRegime: true,
    newRegime: false,
  },
  {
    section: '24(b)',
    title: 'Home Loan Interest',
    eligibleItems: 'Interest paid on housing loan for a self-occupied residential property.',
    statutoryLimit: '₹2,00,000',
    oldRegime: true,
    newRegime: false,
  },
  {
    section: '80E',
    title: 'Education Loan Interest',
    eligibleItems: 'Interest paid on higher-education loan for up to 8 assessment years.',
    statutoryLimit: 'No statutory cap',
    oldRegime: true,
    newRegime: false,
  },
  {
    section: '80G',
    title: 'Eligible Charitable Donations',
    eligibleItems: '50% or 100% deduction for approved funds and registered NGOs (with/without qualifying cap).',
    statutoryLimit: '50%–100% of eligible sum',
    oldRegime: true,
    newRegime: false,
  },
  {
    section: '80TTA / 80TTB',
    title: 'Deposit Interest Deduction',
    eligibleItems: 'Savings account interest (<60 yrs) or savings + FD/RD interest (60+ yrs).',
    statutoryLimit: '₹10,000 / ₹50,000 (Senior)',
    oldRegime: true,
    newRegime: false,
  },
  {
    section: '111A & 112A',
    title: 'Listed Equity Capital Gains',
    eligibleItems: 'Special rates apply identically in both regimes; 87A rebate does not apply.',
    statutoryLimit: 'STCG 20% · LTCG 12.5% (>₹1.25L)',
    oldRegime: true,
    newRegime: true,
  },
];

export const REGIME_COMPARISON_QUESTIONS = [
  'Why is ₹12.75L tax-free for salaried taxpayers under FY 2025–26 New Regime?',
  'How does marginal relief u/s 87A work if my taxable income is ₹12,20,000?',
  'Should I move my employer contribution to NPS under Section 80CCD(2)?',
  'When does the Old Tax Regime actually beat the New Tax Regime?',
];

export const CURRICULUM_MODULES = [
  {
    number: '01',
    title: 'Tax Planning Concepts',
    detail: 'Old vs. New Regime slabs (FY 2025–26), income heads, Section 87A rebate, and AI concept explainer.',
  },
  {
    number: '02',
    title: 'Income & Deduction Analysis',
    detail: 'Plain-English NLP extraction into structured inputs with statutory limits across 80C, 80D, HRA, and 24(b).',
  },
  {
    number: '03',
    title: 'Deterministic Computation & Web API',
    detail: 'Rule-based FY 2025–26 tax engine shared across React client and Express backend with Cloud Firestore.',
  },
  {
    number: '04',
    title: 'Optimisation & Recommendation Evaluation',
    detail: 'Visual comparison charts, breakeven deduction solver, AI recommendations, and relevance ratings.',
  },
  {
    number: '05',
    title: 'Auth, Reporting & AI Governance',
    detail: 'Google Sign-In, saved scenario history, CSV & printable reports, and PII-minimized AI prompts.',
  },
];
