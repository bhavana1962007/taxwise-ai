import React, { useState } from 'react';
import {
  CURRICULUM_MODULES,
  DEDUCTION_REFERENCE,
  NEW_REGIME_SLABS_FY2526,
  OLD_REGIME_SLABS_FY2526,
} from '../lib/taxGuideData';

export const GuideView: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'both' | 'old'>('all');

  const rows = DEDUCTION_REFERENCE.filter((row) => {
    if (filter === 'both') return row.newRegime;
    if (filter === 'old') return !row.newRegime;
    return true;
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          FY 2025–26 Tax Guide & AI Governance
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Income tax slabs, eligible deductions, curriculum mapping, and safeguards for responsible AI tax planning.
        </p>
      </div>

      {/* Slabs comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">New Tax Regime Slabs (FY 2025–26)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Default regime · ₹75,000 standard deduction · Zero tax up to ₹12,00,000 taxable income via u/s 87A
            </p>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                <th className="py-2.5 px-6 text-left font-medium">Taxable Income Band</th>
                <th className="py-2.5 px-3 text-right font-medium">Rate</th>
                <th className="py-2.5 px-6 text-right font-medium">Max Band Tax</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {NEW_REGIME_SLABS_FY2526.map((s) => (
                <tr key={s.band}>
                  <td className="py-2.5 px-6 text-slate-800">{s.band}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">{s.rate}</td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-900">{s.maxBandTax}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Old Tax Regime Slabs (FY 2025–26)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Optional regime · ₹50,000 standard deduction · Rebate u/s 87A up to ₹5,00,000 taxable income
            </p>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500">
                <th className="py-2.5 px-6 text-left font-medium">Taxable Income Band</th>
                <th className="py-2.5 px-3 text-right font-medium">Rate</th>
                <th className="py-2.5 px-6 text-right font-medium">Max Band Tax</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {OLD_REGIME_SLABS_FY2526.map((s) => (
                <tr key={s.band}>
                  <td className="py-2.5 px-6 text-slate-800">{s.band}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">{s.rate}</td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-900">{s.maxBandTax}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-6 py-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
            Both regimes apply 4% Health & Education Cess on tax plus surcharge. Listed equity capital gains are taxed at 20% (STCG u/s 111A) and 12.5% above ₹1,25,000 (LTCG u/s 112A).
          </div>
        </section>
      </div>

      {/* Deductions reference table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Eligible Deduction Sections</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Statutory FY 2025–26 limits across Chapter VI-A, House Property, and Salary exemptions
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            {[
              { id: 'all' as const, label: 'All Sections' },
              { id: 'both' as const, label: 'Both Regimes' },
              { id: 'old' as const, label: 'Old Only' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                <th className="py-2.5 px-6 text-left font-medium">Section</th>
                <th className="py-2.5 px-3 text-left font-medium">Category & Eligibility</th>
                <th className="py-2.5 px-3 text-left font-medium">Statutory Limit</th>
                <th className="py-2.5 px-6 text-left font-medium">Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.section} className="hover:bg-slate-50/60">
                  <td className="py-3 px-6 font-mono font-medium text-slate-900 whitespace-nowrap">
                    {row.section}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-medium text-slate-900">{row.title}</p>
                    <p className="text-slate-500 mt-0.5">{row.eligibleItems}</p>
                  </td>
                  <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{row.statutoryLimit}</td>
                  <td className="py-3 px-6 text-slate-700 whitespace-nowrap">
                    {row.newRegime ? 'Old & New' : 'Old Regime only'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Curriculum Modules + AI Ethics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Course Curriculum Coverage</h2>
          <div className="divide-y divide-slate-100">
            {CURRICULUM_MODULES.map((mod) => (
              <div key={mod.number} className="py-3 first:pt-0 last:pb-0">
                <h3 className="text-sm font-medium text-slate-900">
                  {mod.number}. {mod.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{mod.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">AI Ethics, Privacy & Governance</h2>
          <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
            <p>
              <strong className="font-medium text-slate-900">Deterministic computation first:</strong> All slab math, rebates, surcharge, and cess are computed by a rule-based FY 2025–26 engine rather than generated by a language model.
            </p>
            <p>
              <strong className="font-medium text-slate-900">Data minimization:</strong> Prompts sent to the AI advisor contain only anonymized financial totals and statutory deduction categories—never your name, email, PAN, or account numbers. AI requests run statelessly with server-side storage disabled.
            </p>
            <p>
              <strong className="font-medium text-slate-900">Human evaluation & oversight:</strong> You can mark each AI recommendation as Helpful or Not relevant to track recommendation usefulness over time. Final tax filings should always be reviewed with a qualified Chartered Accountant or the official Income Tax e-Filing portal.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
