import React, { useMemo, useState } from 'react';
import { Download, Printer, Trash2, Upload } from 'lucide-react';
import { formatINR, TaxComparisonResult, TaxProfileInput } from '../lib/taxEngine';

export interface SavedScenarioDoc {
  id: string;
  ownerId: string;
  title: string;
  notes?: string;
  financialYear: '2025-26';
  recommendedRegime: 'old' | 'new' | 'equal';
  grossIncome: number;
  oldTax: number;
  newTax: number;
  annualSavings: number;
  profile: TaxProfileInput;
  createdAt?: { seconds: number } | string | null;
}

export interface FeedbackDoc {
  id: string;
  recommendationTitle: string;
  section: string;
  rating: 'helpful' | 'not_relevant';
}

interface ReportsViewProps {
  comparison: TaxComparisonResult;
  scenarios: SavedScenarioDoc[];
  feedbackList: FeedbackDoc[];
  isLoadingScenarios: boolean;
  isAuthenticated: boolean;
  userEmail: string | null;
  onSignIn: () => void;
  onLoadScenario: (profile: TaxProfileInput) => void;
  onDeleteScenario: (id: string) => Promise<void>;
  onOpenSaveModal: () => void;
}

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  comparison,
  scenarios,
  feedbackList,
  isLoadingScenarios,
  isAuthenticated,
  userEmail,
  onSignIn,
  onLoadScenario,
  onDeleteScenario,
  onOpenSaveModal,
}) => {
  const [search, setSearch] = useState('');
  const [regimeFilter, setRegimeFilter] = useState<'all' | 'new' | 'old'>('all');

  const filteredScenarios = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scenarios.filter((s) => {
      if (regimeFilter !== 'all' && s.recommendedRegime !== regimeFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        (s.notes || '').toLowerCase().includes(q)
      );
    });
  }, [scenarios, search, regimeFilter]);

  const handleDownloadCsv = () => {
    const { newRegime, oldRegime } = comparison;
    const rows: Array<Array<string | number>> = [
      ['FY 2025-26 Tax Comparison Report'],
      ['Component', 'New Regime (INR)', 'Old Regime (INR)'],
      ['Gross Total Income', newRegime.grossTotalIncome, oldRegime.grossTotalIncome],
      ['Normal Income Gross', newRegime.normalIncomeGross, oldRegime.normalIncomeGross],
      ['Standard Deduction', newRegime.standardDeduction, oldRegime.standardDeduction],
      ['Total Deductions', newRegime.totalDeductions, oldRegime.totalDeductions],
      ['Taxable Normal Income', newRegime.taxableNormalIncome, oldRegime.taxableNormalIncome],
      ['Income Tax on Slabs', newRegime.slabTax, oldRegime.slabTax],
      ['Rebate u/s 87A', newRegime.rebate87A, oldRegime.rebate87A],
      ['Marginal Relief u/s 87A', newRegime.marginalRelief87A, oldRegime.marginalRelief87A],
      ['Capital Gains Tax (111A/112A)', newRegime.capitalGainsTax, oldRegime.capitalGainsTax],
      ['Surcharge', newRegime.surcharge, oldRegime.surcharge],
      ['Health & Education Cess (4%)', newRegime.healthEducationCess, oldRegime.healthEducationCess],
      ['Total Tax Liability', newRegime.totalTaxLiability, oldRegime.totalTaxLiability],
      ['Effective Tax Rate (%)', newRegime.effectiveTaxRate, oldRegime.effectiveTaxRate],
      ['Annual Take-Home', newRegime.annualTakeHome, oldRegime.annualTakeHome],
      ['Monthly Take-Home', newRegime.monthlyTakeHome, oldRegime.monthlyTakeHome],
      [],
      ['Recommended Regime', comparison.recommended.toUpperCase()],
      ['Annual Savings (INR)', comparison.annualSavings],
    ];

    const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tax-saving-report-fy2025-26.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const helpfulCount = feedbackList.filter((f) => f.rating === 'helpful').length;
  const totalFeedback = feedbackList.length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Saved Scenarios & Reports
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Export your FY 2025–26 tax computation statement or revisit saved calculations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Save Current Scenario
          </button>
        </div>
      </div>

      {/* Print-ready statement (also visible nicely on screen as current report summary) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Current FY 2025–26 Summary Statement
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              AY 2026–27 · Generated {new Date().toLocaleDateString('en-IN')}
              {userEmail ? ` · ${userEmail}` : ''}
            </p>
          </div>
          <p className="text-xs font-medium text-teal-700">
            {comparison.recommended === 'equal'
              ? 'Both regimes equal'
              : `${comparison.recommended === 'new' ? 'New' : 'Old'} Regime saves ${formatINR(comparison.annualSavings)}`}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
          <div>
            <p className="text-xs text-slate-500">Gross Total Income</p>
            <p className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
              {formatINR(comparison.newRegime.grossTotalIncome)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">New Regime Tax</p>
            <p className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
              {formatINR(comparison.newRegime.totalTaxLiability)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Old Regime Tax</p>
            <p className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
              {formatINR(comparison.oldRegime.totalTaxLiability)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Deductions Allowed (Old)</p>
            <p className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
              {formatINR(comparison.oldRegime.totalDeductions)}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50/70 text-slate-500">
                <th className="py-2 px-3 text-left font-medium">Section</th>
                <th className="py-2 px-3 text-left font-medium">Deduction Item</th>
                <th className="py-2 px-3 text-right font-medium">Claimed</th>
                <th className="py-2 px-3 text-right font-medium">New Allowed</th>
                <th className="py-2 px-3 text-right font-medium">Old Allowed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparison.oldRegime.deductionBreakdown.map((row, idx) => {
                const newRow = comparison.newRegime.deductionBreakdown[idx];
                return (
                  <tr key={row.section}>
                    <td className="py-2 px-3 font-mono text-slate-700 whitespace-nowrap">{row.section}</td>
                    <td className="py-2 px-3 text-slate-700">{row.label}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                      {formatINR(row.claimed)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                      {formatINR(newRow ? newRow.allowed : 0)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                      {formatINR(row.allowed)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Saved Scenarios History (Firestore) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Saved Scenario History</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare previous calculations across salary changes or deduction plans
            </p>
          </div>
          {isAuthenticated && scenarios.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search scenarios..."
                className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
              />
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                {(['all', 'new', 'old'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setRegimeFilter(opt)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      regimeFilter === opt
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt === 'all' ? 'All' : opt === 'new' ? 'New' : 'Old'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {!isAuthenticated && (
          <div className="py-8 text-center space-y-3 border-t border-slate-100">
            <p className="text-sm font-medium text-slate-900">
              Sign in with Google to save and manage tax scenarios across sessions
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Your saved calculations and AI recommendation ratings are stored privately under your account.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
          </div>
        )}

        {isAuthenticated && isLoadingScenarios && (
          <div className="space-y-2 py-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 bg-slate-50 rounded-lg animate-pulse" />
            ))}
          </div>
        )}

        {isAuthenticated && !isLoadingScenarios && scenarios.length === 0 && (
          <div className="py-8 text-center space-y-3 border-t border-slate-100">
            <p className="text-sm text-slate-600">No tax scenarios saved yet.</p>
            <button
              type="button"
              onClick={onOpenSaveModal}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              Save First Scenario
            </button>
          </div>
        )}

        {isAuthenticated && !isLoadingScenarios && scenarios.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50/70 text-slate-500">
                  <th className="py-2.5 px-3 text-left font-medium">Scenario</th>
                  <th className="py-2.5 px-3 text-right font-medium">Gross Income</th>
                  <th className="py-2.5 px-3 text-right font-medium">New Tax</th>
                  <th className="py-2.5 px-3 text-right font-medium">Old Tax</th>
                  <th className="py-2.5 px-3 text-left font-medium">Winner & Saving</th>
                  <th className="py-2.5 px-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredScenarios.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-3">
                      <p className="font-medium text-slate-900">{item.title}</p>
                      {item.notes && <p className="text-slate-500 mt-0.5 truncate max-w-xs">{item.notes}</p>}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatINR(item.grossIncome)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatINR(item.newTax)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatINR(item.oldTax)}
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {item.recommendedRegime === 'equal'
                        ? 'Equal'
                        : `${item.recommendedRegime === 'new' ? 'New' : 'Old'} · ${formatINR(item.annualSavings)}`}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onLoadScenario(item.profile)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50 rounded cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteScenario(item.id)}
                          className="inline-flex items-center gap-1 p-1.5 text-slate-400 hover:text-rose-700 rounded cursor-pointer"
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredScenarios.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      No saved scenarios match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* AI Recommendation Evaluation Summary (Objective 4) */}
      {isAuthenticated && totalFeedback > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 no-print">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900">AI Recommendation Evaluation Log</h2>
            <p className="text-xs font-mono text-slate-600 tabular-nums">
              {helpfulCount}/{totalFeedback} marked helpful ({Math.round((helpfulCount / totalFeedback) * 100)}%)
            </p>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {feedbackList.slice(0, 10).map((fb) => (
              <div key={fb.id} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <span className="font-medium text-slate-900">{fb.recommendationTitle}</span>
                  <span className="text-slate-400 mx-1.5">·</span>
                  <span className="text-slate-500">{fb.section}</span>
                </div>
                <span className={fb.rating === 'helpful' ? 'text-teal-700 font-medium' : 'text-slate-500'}>
                  {fb.rating === 'helpful' ? 'Helpful' : 'Not relevant'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
