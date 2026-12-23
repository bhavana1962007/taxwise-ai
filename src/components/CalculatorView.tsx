import React, { useState } from 'react';
import { Loader2, ArrowRight } from 'lucide-react';
import {
  AgeGroup,
  EmployerType,
  formatINR,
  SAMPLE_PROFILES,
  STATUTORY_LIMITS,
  TaxComparisonResult,
  TaxProfileInput,
} from '../lib/taxEngine';

interface CalculatorViewProps {
  profile: TaxProfileInput;
  comparison: TaxComparisonResult;
  onUpdateProfile: (patch: Partial<TaxProfileInput>) => void;
  onReplaceProfile: (next: TaxProfileInput) => void;
  onNavigateOverview: () => void;
}

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint?: string;
  capNote?: string;
}

const NumberField: React.FC<NumberFieldProps> = ({ label, value, onChange, hint, capNote }) => (
  <label className="block space-y-1.5">
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      {capNote && <span className="text-[11px] text-slate-500 font-mono tabular-nums">{capNote}</span>}
    </div>
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono">
        ₹
      </span>
      <input
        type="number"
        min={0}
        step={1000}
        value={value === 0 ? '' : value}
        placeholder="0"
        onChange={(e) => {
          const parsed = Number(e.target.value);
          onChange(Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : 0);
        }}
        className="w-full pl-7 pr-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 transition-colors"
      />
    </div>
    {hint && <p className="text-[11px] text-slate-500 leading-snug">{hint}</p>}
  </label>
);

interface ParseFeedback {
  summary: string;
  assumptions: string[];
  flags: string[];
  appliedCount: number;
}

export const CalculatorView: React.FC<CalculatorViewProps> = ({
  profile,
  comparison,
  onUpdateProfile,
  onReplaceProfile,
  onNavigateOverview,
}) => {
  const [nlInput, setNlInput] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parseFeedback, setParseFeedback] = useState<ParseFeedback | null>(null);

  const handleParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nlInput.trim().length < 5) {
      setParseError('Enter a short description of your annual income and deductions.');
      return;
    }

    setIsParsing(true);
    setParseError(null);
    setParseFeedback(null);

    try {
      const response = await fetch('/api/tax/parse-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: nlInput.trim(), currentProfile: profile }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not parse your input.');
      }
      onReplaceProfile(data.updatedProfile);
      setParseFeedback({
        summary: data.summary,
        assumptions: data.assumptions || [],
        flags: data.flags || [],
        appliedCount: Array.isArray(data.appliedFields) ? data.appliedFields.length : 0,
      });
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse description right now.');
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header row + Live winner strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Income & Deduction Calculator
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Enter your FY 2025–26 figures manually or describe them in plain English below.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs border border-slate-200 bg-white rounded-lg px-4 py-2.5 shrink-0">
          <div>
            <span className="text-slate-500">New Tax</span>
            <p className="font-mono font-semibold text-slate-900 tabular-nums">
              {formatINR(comparison.newRegime.totalTaxLiability)}
            </p>
          </div>
          <div className="h-6 w-px bg-slate-200" />
          <div>
            <span className="text-slate-500">Old Tax</span>
            <p className="font-mono font-semibold text-slate-900 tabular-nums">
              {formatINR(comparison.oldRegime.totalTaxLiability)}
            </p>
          </div>
          <div className="h-6 w-px bg-slate-200" />
          <button
            type="button"
            onClick={onNavigateOverview}
            className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-800 font-medium whitespace-nowrap cursor-pointer"
          >
            Compare
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sample Profiles */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500 mr-1">Load sample profile:</span>
        {SAMPLE_PROFILES.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => {
              onReplaceProfile(sample.data);
              setParseFeedback(null);
            }}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            {sample.label}
          </button>
        ))}
      </div>

      {/* Natural Language AI Parser */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-3">
          <h2 className="text-base font-semibold text-slate-900">Describe Your Finances in Plain English</h2>
          <button
            type="button"
            onClick={() =>
              setNlInput(
                'I am 32, salaried at a private company earning ₹22 lakh CTC (basic ₹11L, HRA ₹4.4L). I pay ₹35,000/month rent in Mumbai, invest ₹1.5L in PPF/ELSS, ₹50k in NPS, ₹25k self health insurance and ₹45k for senior parents.'
              )
            }
            className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap text-left cursor-pointer"
          >
            Insert example text
          </button>
        </div>
        <form onSubmit={handleParse} className="space-y-3">
          <textarea
            rows={3}
            value={nlInput}
            onChange={(e) => setNlInput(e.target.value)}
            placeholder="Example: ₹16L annual salary, ₹2.5L freelance income, ₹25k monthly rent in a non-metro city, ₹1.5L in 80C, and ₹30k health insurance..."
            className="w-full p-3 text-sm text-slate-900 bg-slate-50/50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 resize-y"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              AI only extracts numeric fields into the form below. Final tax math runs in the deterministic FY 2025–26 engine.
            </p>
            <button
              type="submit"
              disabled={isParsing}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isParsing && <Loader2 className="w-4 h-4 animate-spin" />}
              {isParsing ? 'Extracting fields...' : 'Populate Calculator'}
            </button>
          </div>
        </form>

        {parseError && (
          <p className="mt-4 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {parseError}
          </p>
        )}

        {parseFeedback && (
          <div className="mt-4 pt-4 border-t border-slate-200 space-y-2 text-xs">
            <p className="text-slate-900 font-medium">
              Updated {parseFeedback.appliedCount} fields · {parseFeedback.summary}
            </p>
            {parseFeedback.assumptions.length > 0 && (
              <p className="text-slate-600">
                Assumptions: {parseFeedback.assumptions.join(' · ')}
              </p>
            )}
            {parseFeedback.flags.length > 0 && (
              <p className="text-amber-800">
                Notes to verify: {parseFeedback.flags.join(' · ')}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Structured Form Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Column 1: Profile + Income Heads */}
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-900">Taxpayer Profile</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">Age Group</span>
                <select
                  value={profile.ageGroup}
                  onChange={(e) => onUpdateProfile({ ageGroup: e.target.value as AgeGroup })}
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                >
                  <option value="below60">Below 60 years</option>
                  <option value="senior60to79">Senior Citizen (60–79)</option>
                  <option value="super80plus">Super Senior (80+)</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">Employer Category</span>
                <select
                  value={profile.employerType}
                  onChange={(e) => onUpdateProfile({ employerType: e.target.value as EmployerType })}
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                >
                  <option value="private">Private Sector (10% Old / 14% New NPS)</option>
                  <option value="government">Government (14% both regimes)</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap gap-6 pt-1 text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.isSalaried}
                  onChange={(e) => onUpdateProfile({ isSalaried: e.target.checked })}
                  className="w-4 h-4 accent-teal-700 rounded"
                />
                <span className="text-slate-700">Salaried / Pensioner</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.isMetro}
                  onChange={(e) => onUpdateProfile({ isMetro: e.target.checked })}
                  className="w-4 h-4 accent-teal-700 rounded"
                />
                <span className="text-slate-700">Metro city (50% HRA cap)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.parentsAreSenior}
                  onChange={(e) => onUpdateProfile({ parentsAreSenior: e.target.checked })}
                  className="w-4 h-4 accent-teal-700 rounded"
                />
                <span className="text-slate-700">Parents aged 60+</span>
              </label>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-900">Income Sources (Annual)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumberField
                label="Gross Annual Salary"
                value={profile.annualSalary}
                onChange={(v) => onUpdateProfile({ annualSalary: v })}
                hint="Total before standard deduction"
              />
              <NumberField
                label="Basic Salary + DA"
                value={profile.basicSalary}
                onChange={(v) => onUpdateProfile({ basicSalary: v })}
                hint="Used for HRA & 80CCD(2) cap"
              />
              <NumberField
                label="HRA Received"
                value={profile.hraReceived}
                onChange={(v) => onUpdateProfile({ hraReceived: v })}
                capNote={`Exempt: ${formatINR(comparison.hraComputed)}`}
              />
              <NumberField
                label="Annual Rent Paid"
                value={profile.rentPaidAnnual}
                onChange={(v) => onUpdateProfile({ rentPaidAnnual: v })}
              />
              <NumberField
                label="Business / Freelance Profit"
                value={profile.businessFreelanceIncome}
                onChange={(v) => onUpdateProfile({ businessFreelanceIncome: v })}
                hint="Net taxable profit after expenses"
              />
              <NumberField
                label="Gross Rental Income"
                value={profile.rentalIncome}
                onChange={(v) => onUpdateProfile({ rentalIncome: v })}
                hint="30% standard deduction u/s 24(a) auto-applied"
              />
              <NumberField
                label="Interest & Other Income"
                value={profile.interestOtherIncome}
                onChange={(v) => onUpdateProfile({ interestOtherIncome: v })}
                hint="FD interest, dividends, savings interest"
              />
              <NumberField
                label="Savings Account Interest"
                value={profile.savingsAccountInterest}
                onChange={(v) => onUpdateProfile({ savingsAccountInterest: v })}
                capNote={`Cap: ${formatINR(comparison.sec80TTCap)}`}
              />
              <NumberField
                label="Listed Equity STCG u/s 111A"
                value={profile.stcgEquity111A}
                onChange={(v) => onUpdateProfile({ stcgEquity111A: v })}
                capNote="Flat 20%"
              />
              <NumberField
                label="Listed Equity LTCG u/s 112A"
                value={profile.ltcgEquity112A}
                onChange={(v) => onUpdateProfile({ ltcgEquity112A: v })}
                capNote="12.5% > ₹1.25L"
              />
            </div>
          </section>
        </div>

        {/* Column 2: Deductions & Exemptions */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 h-fit">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Deductions & Exemptions</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Caps are enforced automatically. Standard deduction (₹75,000 New / ₹50,000 Old) is applied automatically for salaried taxpayers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberField
              label="Section 80C (PPF, ELSS, EPF, LIC)"
              value={profile.sec80C}
              onChange={(v) => onUpdateProfile({ sec80C: v })}
              capNote="Max ₹1.5L · Old"
            />
            <NumberField
              label="Section 80CCD(1B) Self NPS"
              value={profile.sec80CCD1B}
              onChange={(v) => onUpdateProfile({ sec80CCD1B: v })}
              capNote="Max ₹50k · Old"
            />
            <NumberField
              label="Section 80CCD(2) Employer NPS"
              value={profile.sec80CCD2}
              onChange={(v) => onUpdateProfile({ sec80CCD2: v })}
              capNote={`New Max ${formatINR(comparison.sec80CCD2NewCap)}`}
              hint="Allowed in both Old and New regimes"
            />
            <NumberField
              label="Section 24(b) Home Loan Interest"
              value={profile.homeLoanInterest24b}
              onChange={(v) => onUpdateProfile({ homeLoanInterest24b: v })}
              capNote={`Max ₹${STATUTORY_LIMITS.SEC_24B_SELF_OCCUPIED / 100_000}L · Old`}
            />
            <NumberField
              label="Section 80D Health (Self / Family)"
              value={profile.sec80DSelf}
              onChange={(v) => onUpdateProfile({ sec80DSelf: v })}
              capNote={`Max ${formatINR(comparison.sec80DSelfCap)} · Old`}
            />
            <NumberField
              label="Section 80D Health (Parents)"
              value={profile.sec80DParents}
              onChange={(v) => onUpdateProfile({ sec80DParents: v })}
              capNote={`Max ${formatINR(comparison.sec80DParentsCap)} · Old`}
            />
            <NumberField
              label="Section 80E Education Loan Interest"
              value={profile.sec80E}
              onChange={(v) => onUpdateProfile({ sec80E: v })}
              capNote="No cap · Old"
            />
            <NumberField
              label="Section 80G Eligible Donations"
              value={profile.sec80G}
              onChange={(v) => onUpdateProfile({ sec80G: v })}
              hint="Enter net deductible amount"
            />
            <NumberField
              label="Professional Tax u/s 16(iii)"
              value={profile.professionalTax}
              onChange={(v) => onUpdateProfile({ professionalTax: v })}
              capNote="Max ₹2,500 · Old"
            />
            <NumberField
              label="LTA & Other Sec 10 Exemptions"
              value={profile.otherExemptions}
              onChange={(v) => onUpdateProfile({ otherExemptions: v })}
              capNote="Old Regime"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
            <span>
              Total allowed deductions: <strong className="font-mono text-slate-900 tabular-nums">{formatINR(comparison.oldRegime.totalDeductions)}</strong> (Old) · <strong className="font-mono text-slate-900 tabular-nums">{formatINR(comparison.newRegime.totalDeductions)}</strong> (New)
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
