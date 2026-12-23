import React, { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BookOpen,
  Calculator,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  X,
} from 'lucide-react';
import {
  compareTaxRegimes,
  DEFAULT_TAX_PROFILE,
  formatINR,
  TaxProfileInput,
} from './lib/taxEngine';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from './lib/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OverviewView } from './components/OverviewView';
import { CalculatorView } from './components/CalculatorView';
import { AiOptimizationPlan, AiRecommendation, AdvisorView } from './components/AdvisorView';
import { FeedbackDoc, ReportsView, SavedScenarioDoc } from './components/ReportsView';
import { GuideView } from './components/GuideView';

type NavTab = 'overview' | 'calculator' | 'advisor' | 'reports' | 'guide';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'calculator', label: 'Calculator', icon: Calculator },
  { id: 'advisor', label: 'AI Advisor', icon: Sparkles },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'guide', label: 'Tax Guide', icon: BookOpen },
];

const TAB_TITLES: Record<NavTab, string> = {
  overview: 'Overview',
  calculator: 'Calculator',
  advisor: 'AI Advisor',
  reports: 'Reports',
  guide: 'Tax Guide',
};

function MainApp() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [profile, setProfile] = useState<TaxProfileInput>(DEFAULT_TAX_PROFILE);
  const [plan, setPlan] = useState<AiOptimizationPlan | null>(null);
  const [ratings, setRatings] = useState<Record<string, 'helpful' | 'not_relevant'>>({});

  // Firebase Auth & Data state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [scenarios, setScenarios] = useState<SavedScenarioDoc[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackDoc[]>([]);
  const [isLoadingScenarios, setIsLoadingScenarios] = useState(false);

  // Save Scenario modal state
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [scenarioTitle, setScenarioTitle] = useState('');
  const [scenarioNotes, setScenarioNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const comparison = useMemo(() => compareTaxRegimes(profile), [profile]);

  // Boot connectivity check & auth listener
  useEffect(() => {
    void testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        const userRef = doc(db, 'users', nextUser.uid);
        try {
          const existingSnap = await getDoc(userRef);
          const safeDisplayName = (nextUser.displayName || 'Taxpayer').trim().slice(0, 120) || 'Taxpayer';
          const safeEmail = (nextUser.email || '').trim().slice(0, 200);
          if (!existingSnap.exists()) {
            await setDoc(userRef, {
              uid: nextUser.uid,
              displayName: safeDisplayName,
              email: safeEmail,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else if (existingSnap.data().displayName !== safeDisplayName) {
            await updateDoc(userRef, {
              displayName: safeDisplayName,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.error('Could not sync user profile:', err);
        }
      } else {
        setScenarios([]);
        setFeedbackList([]);
      }
    });
    return unsubscribe;
  }, []);

  // Load saved scenarios and feedback when authenticated
  useEffect(() => {
    if (!authReady || !user?.uid) return;
    let cancelled = false;

    const loadUserData = async () => {
      setIsLoadingScenarios(true);
      try {
        const scenQuery = query(
          collection(db, 'taxScenarios'),
          where('ownerId', '==', user.uid),
          limit(50)
        );
        const scenSnap = await getDocs(scenQuery);
        if (!cancelled) {
          const items = scenSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SavedScenarioDoc, 'id'>),
          }));
          items.sort((a, b) => {
            const ta =
              typeof a.createdAt === 'string'
                ? Date.parse(a.createdAt)
                : (a.createdAt?.seconds ?? 0) * 1000;
            const tb =
              typeof b.createdAt === 'string'
                ? Date.parse(b.createdAt)
                : (b.createdAt?.seconds ?? 0) * 1000;
            return tb - ta;
          });
          setScenarios(items);
        }
      } catch (err) {
        if (!cancelled) {
          handleFirestoreError(err, OperationType.LIST, 'taxScenarios');
        }
      } finally {
        if (!cancelled) setIsLoadingScenarios(false);
      }

      try {
        const fbSnap = await getDocs(
          query(collection(db, 'aiFeedback'), where('ownerId', '==', user.uid), limit(50))
        );
        if (!cancelled) {
          const items = fbSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FeedbackDoc, 'id'>),
          }));
          setFeedbackList(items);
          const ratingMap: Record<string, 'helpful' | 'not_relevant'> = {};
          items.forEach((it) => {
            ratingMap[it.recommendationTitle] = it.rating;
          });
          setRatings((prev) => ({ ...ratingMap, ...prev }));
        }
      } catch (err) {
        console.error('Failed loading feedback:', err);
      }
    };

    void loadUserData();
    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleUpdateProfile = (patch: Partial<TaxProfileInput>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const handleOpenSaveModal = () => {
    setSaveMessage(null);
    if (!user) {
      void handleSignIn();
      return;
    }
    setScenarioTitle(
      `FY 2025–26 Plan (${formatINR(comparison.newRegime.grossTotalIncome)})`
    );
    setScenarioNotes('');
    setSaveModalOpen(true);
  };

  const handleSaveScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !scenarioTitle.trim()) return;

    setIsSaving(true);
    setSaveMessage(null);

    const payload = {
      ownerId: user.uid,
      title: scenarioTitle.trim().slice(0, 120),
      notes: scenarioNotes.trim().slice(0, 500),
      financialYear: '2025-26' as const,
      recommendedRegime: comparison.recommended,
      grossIncome: comparison.newRegime.grossTotalIncome,
      oldTax: comparison.oldRegime.totalTaxLiability,
      newTax: comparison.newRegime.totalTaxLiability,
      annualSavings: comparison.annualSavings,
      profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const ref = await addDoc(collection(db, 'taxScenarios'), payload);
      setScenarios((prev) => [
        {
          id: ref.id,
          ...payload,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setSaveModalOpen(false);
      setSaveMessage('Scenario saved to your account.');
      setTimeout(() => setSaveMessage(null), 3500);
    } catch (err) {
      setSaveMessage('Could not save scenario right now. Please try again.');
      handleFirestoreError(err, OperationType.CREATE, 'taxScenarios');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteScenario = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'taxScenarios', id));
      setScenarios((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `taxScenarios/${id}`);
    }
  };

  const handleRateRecommendation = async (
    rec: AiRecommendation,
    rating: 'helpful' | 'not_relevant'
  ) => {
    setRatings((prev) => ({ ...prev, [rec.title]: rating }));
    if (!user) return;
    const payload = {
      ownerId: user.uid,
      recommendationTitle: rec.title.slice(0, 160),
      section: rec.section.slice(0, 40),
      rating,
      createdAt: serverTimestamp(),
    };
    try {
      const ref = await addDoc(collection(db, 'aiFeedback'), payload);
      setFeedbackList((prev) => [
        {
          id: ref.id,
          recommendationTitle: payload.recommendationTitle,
          section: payload.section,
          rating,
        },
        ...prev,
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'aiFeedback');
    }
  };

  const navigateTo = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap">
            Tax Saving Assistant
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          {user ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-900 truncate">
                  {user.displayName || 'Signed in'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              className="w-full px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Sign in with Google
            </button>
          )}
          <p className="text-[11px] text-slate-400 leading-snug">
            FY 2025–26 · Planning guidance only
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-display font-bold text-sm text-slate-900">
                Tax Saving Assistant
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-500"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg whitespace-nowrap ${
                      active ? 'bg-teal-50 text-teal-800' : 'text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Sign out ({user.displayName || user.email})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="w-full px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg"
                >
                  Sign in with Google
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">FY 2025–26</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {TAB_TITLES[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {saveMessage && (
              <span className="hidden md:inline text-xs font-medium text-teal-700">
                {saveMessage}
              </span>
            )}
            <button
              type="button"
              onClick={handleOpenSaveModal}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? 'Save Scenario' : 'Sign in to Save'}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8 max-w-6xl w-full mx-auto">
          {authError && (
            <div className="mb-6 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5">
              {authError}
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewView
              comparison={comparison}
              onUpdateProfile={handleUpdateProfile}
              onNavigate={(tab) => navigateTo(tab)}
              onResetDefaults={() => setProfile(DEFAULT_TAX_PROFILE)}
            />
          )}

          {activeTab === 'calculator' && (
            <CalculatorView
              profile={profile}
              comparison={comparison}
              onUpdateProfile={handleUpdateProfile}
              onReplaceProfile={setProfile}
              onNavigateOverview={() => navigateTo('overview')}
            />
          )}

          {activeTab === 'advisor' && (
            <AdvisorView
              profile={profile}
              comparison={comparison}
              plan={plan}
              onPlanGenerated={setPlan}
              ratings={ratings}
              onRateRecommendation={handleRateRecommendation}
              isAuthenticated={Boolean(user)}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              comparison={comparison}
              scenarios={scenarios}
              feedbackList={feedbackList}
              isLoadingScenarios={isLoadingScenarios}
              isAuthenticated={Boolean(user)}
              userEmail={user?.email || null}
              onSignIn={handleSignIn}
              onLoadScenario={(loadedProfile) => {
                setProfile(loadedProfile);
                navigateTo('overview');
              }}
              onDeleteScenario={handleDeleteScenario}
              onOpenSaveModal={handleOpenSaveModal}
            />
          )}

          {activeTab === 'guide' && <GuideView />}
        </main>

        <footer className="px-4 sm:px-8 py-6 border-t border-slate-200 bg-white no-print">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <span>Tax Saving Assistant · FY 2025–26 (AY 2026–27)</span>
            <span>Educational tax planning estimates. Consult a Chartered Accountant before filing.</span>
          </div>
        </footer>
      </div>

      {/* Save Scenario Modal */}
      {saveModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Save Tax Scenario</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Stores your FY 2025–26 inputs and comparison summary privately in your account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSaveModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close save dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveScenario} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">Scenario title</span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={scenarioTitle}
                  onChange={(e) => setScenarioTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700">Notes (optional)</span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={scenarioNotes}
                  onChange={(e) => setScenarioNotes(e.target.value)}
                  placeholder="e.g. With employer NPS restructure"
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 resize-none"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSaveModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !scenarioTitle.trim()}
                  className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {isSaving ? 'Saving...' : 'Save Scenario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
