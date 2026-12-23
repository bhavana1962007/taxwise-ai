import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  formatINR,
  formatINRCompact,
  STATUTORY_LIMITS,
  TaxComparisonResult,
  TaxProfileInput,
} from '../lib/taxEngine';

interface OverviewViewProps {
  comparison: TaxComparisonResult;
  onUpdateProfile: (patch: Partial<TaxProfileInput>) => void;
  onNavigate: (tab: 'calculator' | 'advisor' | 'reports' | 'guide') => void;
  onResetDefaults: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  comparison,
  onUpdateProfile,
  onNavigate,
  onResetDefaults,
}) => {
  const { input, oldRegime, newRegime, recommended, annualSavings, monthlySavings } = comparison;

  const regimeChartData = [
    {
      metric: 'Taxable Income',
      'New Regime': newRegime.totalTaxableIncome,
      'Old Regime': oldRegime.totalTaxableIncome,
    },
    {
      metric: 'Total Deductions',
      'New Regime': newRegime.totalDeductions,
      'Old Regime': oldRegime.totalDeductions,
    },
    {
      metric: 'Total Tax Liability',
      'New Regime': newRegime.totalTaxLiability,
      'Old Regime': oldRegime.totalTaxLiability,
    },
  ];

  const keyDeductions = [
    {
      label: 'Section 80C',
      detail: 'PPF, ELSS, EPF, LIC',
      value: input.sec80C,
      cap: STATUTORY_LIMITS.SEC_80C,
      regime: 'Old only',
    },
    {
      label: 'Section 80CCD(1B)',
      detail: 'Self NPS contribution',
      value: input.sec80CCD1B,
      cap: STATUTORY_LIMITS.SEC_80CCD1B,
      regime: 'Old only',
    },
    {
      label: 'Section 80D',
      detail: 'Health insurance (Self + Parents)',
      value: input.sec80DSelf + input.sec80DParents,
      cap: comparison.sec80DSelfCap + comparison.sec80DParentsCap,
      regime: 'Old only',
    },
    {
      label: 'Section 24(b)',
      detail: 'Home loan interest',
      value: input.homeLoanInterest24b,
      cap: STATUTORY_LIMITS.SEC_24B_SELF_OCCUPIED,
      regime: 'Old only',
    },
    {
      label: 'Section 80CCD(2)',
      detail: 'Employer NPS (up to 14% basic)',
      value: input.sec80CCD2,
      cap: comparison.sec80CCD2NewCap || 1,
      regime: 'Both regimes',
    },
  ];

  const winnerLabel =
    recommended === 'new'
      ? 'New Tax Regime'
      : recommended === 'old'
      ? 'Old Tax Regime'
      : 'Both Regimes Equal';

  const bestTakeHome =
    recommended === 'old' ? oldRegime.monthlyTakeHome : newRegime.monthlyTakeHome;

  return (
    <div className="space-y-8">
      {/* Primary Verdict Anchor */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-slate-500">
              FY 2025–26 · AY 2026–27 · Deterministic comparison
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              {recommended === 'equal'
                ? 'Both tax regimes result in the same tax liability'
                : `${winnerLabel} saves you ${formatINR(annualSavings)} this year`}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {recommended === 'new'
                ? `That is ${formatINR(monthlySavings)} higher take-home pay each month compared with the Old Regime.${
                    comparison.breakevenExtraDeductions !== null
                      ? ` You would need about ${formatINR(comparison.breakevenExtraDeductions)} in additional Old-Regime deductions to overtake the New Regime.`
                      : ' Under current income, the New Regime remains lower even with ₹20L in extra deductions.'
                  }`
                : recommended === 'old'
                ? `Your current deductions of ${formatINR(oldRegime.totalDeductions)} outweigh the New Regime's lower slabs, saving ${formatINR(monthlySavings)} per month.`
                : 'Adjust your income or deductions below to compare scenarios across both regimes.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get AI Savings Plan
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Edit Income & Deductions
            </button>
          </div>
        </div>

        {/* 4-column hairline KPI strip */}
        <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-slate-500">Gross Total Income</p>
            <p className="mt-1 text-xl font-mono font-semibold text-slate-900 tabular-nums">
              {formatINR(newRegime.grossTotalIncome)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {input.isSalaried ? 'Salaried taxpayer' : 'Non-salaried'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">New Regime Tax</p>
            <p
              className={`mt-1 text-xl font-mono font-semibold tabular-nums ${
                recommended === 'new' ? 'text-teal-700' : 'text-slate-900'
              }`}
            >
              {formatINR(newRegime.totalTaxLiability)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {newRegime.effectiveTaxRate}% effective rate{recommended === 'new' ? ' · Lower' : ''}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Old Regime Tax</p>
            <p
              className={`mt-1 text-xl font-mono font-semibold tabular-nums ${
                recommended === 'old' ? 'text-teal-700' : 'text-slate-900'
              }`}
            >
              {formatINR(oldRegime.totalTaxLiability)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {oldRegime.effectiveTaxRate}% effective rate{recommended === 'old' ? ' · Lower' : ''}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Best Monthly Take-Home</p>
            <p className="mt-1 text-xl font-mono font-semibold text-slate-900 tabular-nums">
              {formatINR(bestTakeHome)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {formatINR(recommended === 'old' ? oldRegime.annualTakeHome : newRegime.annualTakeHome)} / yr
            </p>
          </div>
        </div>
      </section>

      {/* Chart + Interactive What-If Sliders */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Regime Comparison Breakdown</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                FY 2025–26 taxable income, allowed deductions, and final tax liability (INR)
              </p>
            </div>
          </div>
          <div className="flex-1 min-h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regimeChartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="metric"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v: number) => formatINRCompact(v)}
                  tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip
                  formatter={(value: unknown) => formatINR(Number(value) || 0)}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
                <Bar dataKey="New Regime" fill="#0f766e" radius={[4, 4, 0, 0]} maxBarSize={48} />
                <Bar dataKey="Old Regime" fill="#334155" radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">What-If Deduction Explorer</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust major deductions to test regime breakeven live
              </p>
            </div>
            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <div className="space-y-5 flex-1">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">Section 80C (Old)</span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {formatINR(input.sec80C)} / ₹1.5L
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={STATUTORY_LIMITS.SEC_80C}
                step={5000}
                value={Math.min(input.sec80C, STATUTORY_LIMITS.SEC_80C)}
                onChange={(e) => onUpdateProfile({ sec80C: Number(e.target.value) })}
                className="w-full tax-slider"
                aria-label="Section 80C deduction slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">Self NPS 80CCD(1B) (Old)</span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {formatINR(input.sec80CCD1B)} / ₹50k
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={STATUTORY_LIMITS.SEC_80CCD1B}
                step={5000}
                value={Math.min(input.sec80CCD1B, STATUTORY_LIMITS.SEC_80CCD1B)}
                onChange={(e) => onUpdateProfile({ sec80CCD1B: Number(e.target.value) })}
                className="w-full tax-slider"
                aria-label="Section 80CCD(1B) slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">Home Loan Interest 24(b) (Old)</span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {formatINR(input.homeLoanInterest24b)} / ₹2L
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={STATUTORY_LIMITS.SEC_24B_SELF_OCCUPIED}
                step={10000}
                value={Math.min(input.homeLoanInterest24b, STATUTORY_LIMITS.SEC_24B_SELF_OCCUPIED)}
                onChange={(e) => onUpdateProfile({ homeLoanInterest24b: Number(e.target.value) })}
                className="w-full tax-slider"
                aria-label="Section 24(b) slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">Employer NPS 80CCD(2) (Both)</span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {formatINR(input.sec80CCD2)} / {formatINRCompact(comparison.sec80CCD2NewCap)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(comparison.sec80CCD2NewCap, 10000)}
                step={5000}
                value={Math.min(input.sec80CCD2, Math.max(comparison.sec80CCD2NewCap, 10000))}
                onChange={(e) => onUpdateProfile({ sec80CCD2: Number(e.target.value) })}
                className="w-full tax-slider"
                aria-label="Section 80CCD(2) slider"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Employer NPS reduces taxable income even under the New Regime (up to 14% of basic salary).
              </p>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-600">Current tax difference</span>
            <span className="font-mono font-semibold text-teal-700 tabular-nums">
              {winnerLabel} · {formatINR(annualSavings)} saved
            </span>
          </div>
        </section>
      </div>

      {/* Computation Ledger & Deduction Utilization */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Tax Computation Statement</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Side-by-side line items rounded per Sections 288A & 288B
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-2.5 px-6 text-left font-medium">Component</th>
                  <th className="py-2.5 px-4 text-right font-medium">New Regime</th>
                  <th className="py-2.5 px-6 text-right font-medium">Old Regime</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-6 text-slate-700">Normal Income (Gross)</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(newRegime.normalIncomeGross)}
                  </td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(oldRegime.normalIncomeGross)}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-6 text-slate-700">Standard Deduction u/s 16(ia)</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                    -{formatINR(newRegime.standardDeduction)}
                  </td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-600">
                    -{formatINR(oldRegime.standardDeduction)}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-6 text-slate-700">Other Exemptions & Deductions</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                    -{formatINR(newRegime.totalDeductions - newRegime.standardDeduction)}
                  </td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-600">
                    -{formatINR(oldRegime.totalDeductions - oldRegime.standardDeduction)}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/60 font-medium">
                  <td className="py-2.5 px-6 text-slate-900">Taxable Normal Income</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(newRegime.taxableNormalIncome)}
                  </td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(oldRegime.taxableNormalIncome)}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-6 text-slate-700">Income Tax on Slabs</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(newRegime.slabTax)}
                  </td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(oldRegime.slabTax)}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-6 text-slate-700">Rebate u/s 87A & Marginal Relief</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-teal-700">
                    -{formatINR(newRegime.rebate87A + newRegime.marginalRelief87A)}
                  </td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums text-teal-700">
                    -{formatINR(oldRegime.rebate87A + oldRegime.marginalRelief87A)}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-6 text-slate-700">Equity Capital Gains Tax (111A/112A)</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(newRegime.capitalGainsTax)}
                  </td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(oldRegime.capitalGainsTax)}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-6 text-slate-700">Surcharge</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(newRegime.surcharge)}
                  </td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(oldRegime.surcharge)}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-6 text-slate-700">Health & Education Cess (4%)</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(newRegime.healthEducationCess)}
                  </td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-900">
                    {formatINR(oldRegime.healthEducationCess)}
                  </td>
                </tr>
                <tr className="bg-slate-50 font-semibold border-t border-slate-200">
                  <td className="py-3 px-6 text-slate-900">Total Tax Liability</td>
                  <td
                    className={`py-3 px-4 text-right font-mono tabular-nums ${
                      recommended === 'new' ? 'text-teal-700' : 'text-slate-900'
                    }`}
                  >
                    {formatINR(newRegime.totalTaxLiability)}
                  </td>
                  <td
                    className={`py-3 px-6 text-right font-mono tabular-nums ${
                      recommended === 'old' ? 'text-teal-700' : 'text-slate-900'
                    }`}
                  >
                    {formatINR(oldRegime.totalTaxLiability)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900">Deduction Headroom</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-6">
            Claimed amounts relative to statutory FY 2025–26 limits
          </p>
          <div className="space-y-5">
            {keyDeductions.map((item) => {
              const pct = Math.min(100, Math.round((item.value / item.cap) * 100));
              const overCap = item.value > item.cap;
              return (
                <div key={item.label}>
                  <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
                    <div className="min-w-0">
                      <span className="font-medium text-slate-900">{item.label}</span>
                      <span className="text-slate-400 mx-1.5">·</span>
                      <span className="text-slate-500">{item.regime}</span>
                    </div>
                    <span
                      className={`font-mono tabular-nums shrink-0 ${
                        overCap ? 'text-amber-700 font-medium' : 'text-slate-700'
                      }`}
                    >
                      {formatINR(item.value)} / {formatINRCompact(item.cap)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        overCap
                          ? 'bg-amber-600'
                          : item.regime === 'Both regimes'
                          ? 'bg-teal-700'
                          : 'bg-slate-700'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {item.detail}
                    {overCap ? ' · Capped at statutory maximum' : ''}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Slab-by-Slab Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[newRegime, oldRegime].map((reg) => (
          <div key={reg.regime} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-baseline justify-between gap-4">
              <h3 className="text-sm font-semibold text-slate-900">{reg.label} Slab Breakdown</h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                Taxable: {formatINR(reg.taxableNormalIncome)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500">
                    <th className="py-2 px-6 text-left font-medium">Income Band</th>
                    <th className="py-2 px-3 text-right font-medium">Rate</th>
                    <th className="py-2 px-3 text-right font-medium">Income in Band</th>
                    <th className="py-2 px-6 text-right font-medium">Tax</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reg.slabs.map((slab) => (
                    <tr key={slab.range}>
                      <td className="py-2 px-6 text-slate-700 whitespace-nowrap">{slab.range}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-500">
                        {slab.rate}%
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatINR(slab.taxableAmount)}
                      </td>
                      <td className="py-2 px-6 text-right font-mono tabular-nums text-slate-900 font-medium">
                        {formatINR(slab.tax)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};
