import React, { useState } from 'react';
import { Loader2, Send, ThumbsDown, ThumbsUp } from 'lucide-react';
import { formatINR, TaxComparisonResult, TaxProfileInput } from '../lib/taxEngine';
import { REGIME_COMPARISON_QUESTIONS } from '../lib/taxGuideData';

export interface AiRecommendation {
  title: string;
  section: string;
  priority: 'High' | 'Medium' | 'Low';
  appliesTo: 'New Regime' | 'Old Regime' | 'Both Regimes';
  estimatedAnnualSaving: number;
  actionStep: string;
  rationale: string;
}

export interface AiOptimizationPlan {
  executiveSummary: string;
  keyTradeoff: string;
  recommendations: AiRecommendation[];
  governanceNote: string;
  computedBasis?: {
    recommended: 'old' | 'new' | 'equal';
    annualSavings: number;
    oldTax: number;
    newTax: number;
  };
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AdvisorViewProps {
  profile: TaxProfileInput;
  comparison: TaxComparisonResult;
  plan: AiOptimizationPlan | null;
  onPlanGenerated: (plan: AiOptimizationPlan) => void;
  ratings: Record<string, 'helpful' | 'not_relevant'>;
  onRateRecommendation: (rec: AiRecommendation, rating: 'helpful' | 'not_relevant') => Promise<void>;
  isAuthenticated: boolean;
}

export const AdvisorView: React.FC<AdvisorViewProps> = ({
  profile,
  comparison,
  plan,
  onPlanGenerated,
  ratings,
  onRateRecommendation,
  isAuthenticated,
}) => {
  const [isLoadingPlan, setIsLoadingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const generatePlan = async () => {
    setIsLoadingPlan(true);
    setPlanError(null);
    try {
      const response = await fetch('/api/tax/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate tax-saving recommendations.');
      }
      onPlanGenerated(data);
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Unable to reach the AI advisor.');
    } finally {
      setIsLoadingPlan(false);
    }
  };

  const askQuestion = async (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 3 || isAsking) return;

    const nextHistory = [...messages, { role: 'user' as const, content: trimmed }];
    setMessages(nextHistory);
    setQuestion('');
    setIsAsking(true);
    setChatError(null);

    try {
      const response = await fetch('/api/tax/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          history: messages.slice(-6),
          profile,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not get an explanation.');
      }
      setMessages([...nextHistory, { role: 'assistant', content: data.answer }]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to answer right now.');
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            AI Tax Optimisation Advisor
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Generate prioritized tax-saving strategies from your anonymized FY 2025–26 computation and rate their relevance.
          </p>
        </div>
        <button
          type="button"
          onClick={generatePlan}
          disabled={isLoadingPlan}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isLoadingPlan && <Loader2 className="w-4 h-4 animate-spin" />}
          {isLoadingPlan ? 'Analyzing profile...' : plan ? 'Refresh Recommendations' : 'Generate Savings Plan'}
        </button>
      </div>

      {/* Snapshot Context Line */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 border-y border-slate-200 py-3">
        <span>
          Gross Income <strong className="font-mono text-slate-900 tabular-nums">{formatINR(comparison.newRegime.grossTotalIncome)}</strong>
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>
          New Tax <strong className="font-mono text-slate-900 tabular-nums">{formatINR(comparison.newRegime.totalTaxLiability)}</strong>
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>
          Old Tax <strong className="font-mono text-slate-900 tabular-nums">{formatINR(comparison.oldRegime.totalTaxLiability)}</strong>
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>
          Lower Regime: <strong className="text-teal-700">{comparison.recommended === 'new' ? 'New' : comparison.recommended === 'old' ? 'Old' : 'Equal'}</strong>
        </span>
      </div>

      {planError && (
        <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
          {planError}
        </div>
      )}

      {/* Recommendations Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        {!plan && !isLoadingPlan && (
          <div className="py-10 text-center max-w-lg mx-auto space-y-3">
            <h2 className="text-base font-semibold text-slate-900">No savings plan generated yet</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Click Generate Savings Plan to evaluate your deductions, employer NPS headroom, HRA exemption, and capital gains using FY 2025–26 rules. Only anonymized numeric figures are sent to the AI model.
            </p>
            <button
              type="button"
              onClick={generatePlan}
              className="mt-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              Generate Savings Plan
            </button>
          </div>
        )}

        {isLoadingPlan && (
          <div className="space-y-4 py-4">
            <div className="h-4 bg-slate-100 rounded w-3/4 animate-pulse" />
            <div className="h-4 bg-slate-100 rounded w-1/2 animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-32 bg-slate-50 border border-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          </div>
        )}

        {plan && !isLoadingPlan && (
          <div className="space-y-6">
            <div className="space-y-2 pb-5 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">Executive Summary</h2>
              <p className="text-sm text-slate-700 leading-relaxed">{plan.executiveSummary}</p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Key tradeoff: {plan.keyTradeoff}
              </p>
            </div>

            <div className="divide-y divide-slate-200">
              {plan.recommendations.map((rec) => {
                const key = rec.title;
                const currentRating = ratings[key];
                return (
                  <article key={rec.title} className="py-5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-500">
                          {rec.section} · {rec.appliesTo} · {rec.priority} priority
                        </p>
                        <h3 className="text-sm font-semibold text-slate-900 mt-0.5">{rec.title}</h3>
                      </div>
                      <div className="text-left sm:text-right shrink-0">
                        <p className="text-[11px] text-slate-500">Est. annual saving</p>
                        <p className="text-sm font-mono font-semibold text-teal-700 tabular-nums">
                          {rec.estimatedAnnualSaving > 0
                            ? formatINR(rec.estimatedAnnualSaving)
                            : 'Structural'}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{rec.rationale}</p>
                    <p className="text-xs text-slate-600">
                      <span className="font-medium text-slate-800">Next step:</span> {rec.actionStep}
                    </p>
                    <div className="pt-1 flex items-center gap-3 text-xs">
                      <span className="text-slate-500">Was this relevant?</span>
                      <button
                        type="button"
                        onClick={() => onRateRecommendation(rec, 'helpful')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                          currentRating === 'helpful'
                            ? 'bg-teal-50 border-teal-300 text-teal-800 font-medium'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        Helpful
                      </button>
                      <button
                        type="button"
                        onClick={() => onRateRecommendation(rec, 'not_relevant')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                          currentRating === 'not_relevant'
                            ? 'bg-slate-100 border-slate-400 text-slate-900 font-medium'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        Not relevant
                      </button>
                      {!isAuthenticated && currentRating && (
                        <span className="text-[11px] text-slate-500">
                          Saved locally · Sign in to store feedback history
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
              {plan.governanceNote}
            </div>
          </div>
        )}
      </section>

      {/* Concept & Scenario Q&A */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Ask About Your Tax Scenario</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Answers cite FY 2025–26 Income Tax Act sections and reference your current computed numbers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {REGIME_COMPARISON_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => askQuestion(q)}
              disabled={isAsking}
              className="text-left px-3 py-1.5 text-xs text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {messages.length > 0 && (
          <div className="space-y-4 border-t border-slate-100 pt-4 max-h-[420px] overflow-y-auto pr-1">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={
                  msg.role === 'user'
                    ? 'ml-auto max-w-2xl bg-slate-900 text-white rounded-xl px-4 py-2.5 text-sm'
                    : 'max-w-3xl bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed'
                }
              >
                {msg.content}
              </div>
            ))}
            {isAsking && (
              <div className="inline-flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Preparing explanation...
              </div>
            )}
          </div>
        )}

        {chatError && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {chatError}
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(question);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about Section 87A, HRA calculation, 80CCD(2), capital gains..."
            className="flex-1 px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          />
          <button
            type="submit"
            disabled={isAsking || question.trim().length < 3}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Ask
          </button>
        </form>
      </section>
    </div>
  );
};
