import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Cloud,
  CloudOff,
  Compass,
  Download,
  Eye,
  EyeOff,
  Home,
  Menu,
  Moon,
  Search,
  ShieldAlert,
  Sparkles,
  Sun,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS } from './data/achievementsAndEditions';
import {
  ARENA_CREATIONS,
  CAPTURE_REGIONS,
  DARK_AEONS,
  PENANCE_DOSSIER,
} from './data/arenaAndSuperbosses';
import { BESTIARY_META } from './data/bestiaryMeta';
import {
  AEONS,
  CELESTIAL_WEAPONS,
  getCrestName,
  getSigilName,
} from './data/celestialsAndAeons';
import { ITEMS_META } from './data/itemsMeta';
import {
  AL_BHED_PRIMERS,
  JECHT_SPHERES,
  RONSO_RAGES,
} from './data/partyMixesBlitzball';
import {
  evaluateGate,
  getPlaystyleSummary,
  getProgressLabel,
  PLAYSTYLE_META,
  TOTAL_TRACKABLES,
} from './data/progressIds';
import { WALKTHROUGH_STEPS } from './data/walkthrough';
import { useCompanion } from './hooks/useCompanion';
import { useGuideProgress } from './hooks/useGuideProgress';
import { useModalDialog } from './hooks/useModalDialog';
import { getScrollBehavior } from './lib/scroll';
import { SEARCH_DOCUMENTS, searchDocuments } from './lib/search';
import { ensureSearchCatalogsLoaded } from './lib/searchCatalogLoader';
import { resolveSpoilerText } from './lib/spoiler';
import { THEME_MIRROR_KEY } from './lib/storage';
import type {
  NavigationTarget,
  PlaystyleMode,
  SearchDocument,
  ViewId,
} from './types/guide';
import { AuthModal } from './components/AuthModal';
import { BackupModal } from './components/BackupModal';
import { CommandPalette } from './components/CommandPalette';
import { SyncConflictModal } from './components/SyncConflictModal';
import { PyreflySphereCrest } from './components/ui/PyreflySphereCrest';
import { ViewBoundary } from './components/ui/ViewBoundary';
import { FarplaneHubView } from './components/views/FarplaneHubView';

const WalkthroughView = lazy(() =>
  import('./components/views/WalkthroughView').then((m) => ({
    default: m.WalkthroughView,
  })),
);
const CelestialsAndAeonsView = lazy(() =>
  import('./components/views/CelestialsAndAeonsView').then((m) => ({
    default: m.CelestialsAndAeonsView,
  })),
);
const PartyAndOverdrivesView = lazy(() =>
  import('./components/views/PartyAndOverdrivesView').then((m) => ({
    default: m.PartyAndOverdrivesView,
  })),
);
const ArenaAndDarkAeonsView = lazy(() =>
  import('./components/views/ArenaAndDarkAeonsView').then((m) => ({
    default: m.ArenaAndDarkAeonsView,
  })),
);
const CodexAndShopsView = lazy(() =>
  import('./components/views/CodexAndShopsView').then((m) => ({
    default: m.CodexAndShopsView,
  })),
);
const TrophiesAndEditionsView = lazy(() =>
  import('./components/views/TrophiesAndEditionsView').then((m) => ({
    default: m.TrophiesAndEditionsView,
  })),
);

const PORTAL_HUB_URL = 'https://appl3tree.github.io/FF-Guides/';
const PLAYSTYLE_OPTIONS: readonly PlaystyleMode[] = ['story', 'platinum', '100%'];
const CREST_BY_CHECK_ID = new Map(
  CELESTIAL_WEAPONS.map((w) => [w.crestCheckId, w]),
);
const SIGIL_BY_CHECK_ID = new Map(
  CELESTIAL_WEAPONS.map((w) => [w.sigilCheckId, w]),
);

interface NavItem {
  id: ViewId;
  label: string;
  badge: string;
}

interface ActiveDeepLink {
  targetId?: string;
  subTab?: string;
  searchQuery?: string;
  nonce: number;
}

function ViewFallback({ name }: { name: string }) {
  return (
    <div className="ff10-window p-6 text-center text-sm text-ink-secondary">
      Loading {name}...
    </div>
  );
}

export default function App() {
  const {
    state,
    user,
    firebaseEnabled,
    syncStatus,
    syncError,
    conflict,
    toggleChecked,
    updatePreferences,
    updateNotes,
    replaceState,
    resetProgress,
    resolveConflict,
    signInWithGoogle,
    signInWithEmail,
    createAccount,
    sendResetEmail,
    signOutUser,
  } = useGuideProgress();

  const { companion, setPlaystyle, toggleFocusMode, publishTelemetry } =
    useCompanion();

  const [activeView, setActiveView] = useState<ViewId>('hub');
  const [deepLink, setDeepLink] = useState<ActiveDeepLink>({ nonce: 0 });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const mobileDrawerRef = useRef<HTMLDivElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);

  const { theme, spoilerSafe, namingPlatform, sphereGridMode } =
    state.preferences;

  const hasConflict = Boolean(conflict);
  const anyOverlayOpen =
    hasConflict || searchOpen || authModalOpen || backupModalOpen || mobileMenuOpen;

  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  useModalDialog({
    open: mobileMenuOpen,
    containerRef: mobileDrawerRef,
    onClose: closeMobileMenu,
  });

  // Scope inert strictly to the app shell (never document.body) so password-manager
  // extension popups appended to <body>/<html> stay clickable while modals are open.
  useEffect(() => {
    const el = shellRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (!el) return;
    el.inert = anyOverlayOpen;
  }, [anyOverlayOpen]);

  const resolveConflictLabel = useCallback(
    (id: string, isSafe: boolean) => {
      const crestWeapon = CREST_BY_CHECK_ID.get(id);
      if (crestWeapon) {
        return `${getCrestName(crestWeapon, namingPlatform)} (${crestWeapon.heroName})`;
      }
      const sigilWeapon = SIGIL_BY_CHECK_ID.get(id);
      if (sigilWeapon) {
        return `${getSigilName(sigilWeapon, namingPlatform)} (${sigilWeapon.heroName})`;
      }
      return getProgressLabel(id, isSafe);
    },
    [namingPlatform],
  );

  // Auto-close mobile drawer when viewport widens into desktop layout (>= 1024px)
  useEffect(() => {
    if (
      !mobileMenuOpen ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }
    const mql = window.matchMedia('(min-width: 1024px)');
    if (mql.matches) {
      setMobileMenuOpen(false);
      return;
    }
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileMenuOpen(false);
    };
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleChange);
      return () => mql.removeEventListener('change', handleChange);
    }
    return undefined;
  }, [mobileMenuOpen]);

  // Modal Stacking Hygiene: immediately close sibling overlays when a SyncConflict arrives
  useEffect(() => {
    if (!conflict) return;
    setSearchOpen(false);
    setAuthModalOpen(false);
    setBackupModalOpen(false);
    setMobileMenuOpen(false);
  }, [conflict]);

  // Single owner of DOM theme class + pre-paint theme mirror
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.dataset.theme = 'light';
    } else {
      root.classList.add('dark');
      root.dataset.theme = 'dark';
    }
    try {
      localStorage.setItem(THEME_MIRROR_KEY, theme);
    } catch {
      // Ignore storage quota or private mode restrictions
    }
  }, [theme]);

  // Global Ctrl/Cmd+K shortcut for Command Palette (blocked during SyncConflict or AuthModal)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (conflict || authModalOpen) return;
        e.preventDefault();
        setSearchOpen((prev) => {
          const next = !prev;
          if (next) {
            setBackupModalOpen(false);
            setMobileMenuOpen(false);
          }
          return next;
        });
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [conflict, authModalOpen]);

  const openSearchModal = useCallback(() => {
    if (conflict) return;
    setAuthModalOpen(false);
    setBackupModalOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(true);
  }, [conflict]);

  const openBackupModal = useCallback(() => {
    if (conflict) return;
    setSearchOpen(false);
    setAuthModalOpen(false);
    setMobileMenuOpen(false);
    setBackupModalOpen(true);
  }, [conflict]);

  const openAuthModal = useCallback(() => {
    if (conflict) return;
    setSearchOpen(false);
    setBackupModalOpen(false);
    setMobileMenuOpen(false);
    setAuthModalOpen(true);
  }, [conflict]);

  const toggleMobileDrawer = useCallback(() => {
    if (conflict) return;
    setSearchOpen(false);
    setAuthModalOpen(false);
    setBackupModalOpen(false);
    setMobileMenuOpen((prev) => !prev);
  }, [conflict]);

  const orderedSteps = useMemo(
    () => [...WALKTHROUGH_STEPS].sort((a, b) => a.order - b.order),
    [],
  );

  const playstyleSummary = useMemo(
    () => getPlaystyleSummary(companion.playstyle, state.checked),
    [companion.playstyle, state.checked],
  );

  const true100Summary = useMemo(
    () => getPlaystyleSummary('100%', state.checked),
    [state.checked],
  );

  const currentStep = useMemo(
    () => orderedSteps.find((s) => !state.checked[s.checkId]) ?? null,
    [orderedSteps, state.checked],
  );

  const nextGate = useMemo(() => {
    for (const step of orderedSteps) {
      if (!step.gate) continue;
      const res = evaluateGate(step.gate, companion.playstyle, state.checked);
      if (!res.isSafe) {
        return {
          stepId: step.id,
          stepOrder: step.order,
          title: resolveSpoilerText(
            step.gate.title,
            step.gate.spoilerTitle,
            spoilerSafe,
            false,
          ),
          remaining: res.remainingIds.length,
          isPermanentPonr: step.gate.isPermanentPonr,
        };
      }
    }
    return null;
  }, [orderedSteps, state.checked, companion.playstyle, spoilerSafe]);

  // Publish local-only telemetry for the FF-Guides Portal Hub
  useEffect(() => {
    const currentLabel = currentStep
      ? `Stop #${String(currentStep.order).padStart(2, '0')} · ${currentStep.title}`
      : `All ${orderedSteps.length} Pilgrimage Stops Cleared`;
    const nextCutoff = nextGate
      ? `${nextGate.title} (${nextGate.remaining} remaining)`
      : 'All Pilgrimage Cutoff Gates Cleared';
    publishTelemetry(currentLabel, nextCutoff);
  }, [currentStep, nextGate, orderedSteps.length, publishTelemetry]);

  const navItems: readonly NavItem[] = useMemo(() => {
    const stepsDone = orderedSteps.filter((s) => state.checked[s.checkId] === true).length;
    const celestialsDone = CELESTIAL_WEAPONS.filter(
      (w) =>
        state.checked[w.checkId] === true &&
        state.checked[w.crestCheckId] === true &&
        state.checked[w.sigilCheckId] === true,
    ).length;
    const aeonsDone = AEONS.filter((a) => state.checked[a.checkId] === true).length;
    const partyDone =
      AL_BHED_PRIMERS.filter((p) => state.checked[p.checkId] === true).length +
      JECHT_SPHERES.filter((j) => state.checked[j.checkId] === true).length +
      RONSO_RAGES.filter((r) => state.checked[r.checkId] === true).length;
    const partyTotal =
      AL_BHED_PRIMERS.length + JECHT_SPHERES.length + RONSO_RAGES.length;
    const arenaDone =
      CAPTURE_REGIONS.filter((c) => state.checked[c.checkId] === true).length +
      ARENA_CREATIONS.filter((a) => state.checked[a.checkId] === true).length +
      DARK_AEONS.filter((d) => state.checked[d.checkId] === true).length +
      (state.checked[PENANCE_DOSSIER.checkId] === true ? 1 : 0);
    const arenaTotal =
      CAPTURE_REGIONS.length + ARENA_CREATIONS.length + DARK_AEONS.length + 1;
    const achDone = ACHIEVEMENTS.filter((a) => state.checked[a.checkId] === true).length;

    return [
      { id: 'hub', label: 'Farplane Hub', badge: `${playstyleSummary.percent}%` },
      { id: 'walkthrough', label: 'Walkthrough', badge: `${stepsDone}/${orderedSteps.length}` },
      {
        id: 'celestials',
        label: 'Weapons & Aeons',
        badge: `${celestialsDone + aeonsDone}/${CELESTIAL_WEAPONS.length + AEONS.length}`,
      },
      { id: 'party', label: 'Party, Mix & Primers', badge: `${partyDone}/${partyTotal}` },
      { id: 'arena', label: 'Arena & Endgame', badge: `${arenaDone}/${arenaTotal}` },
      {
        id: 'codex',
        label: 'Bestiary & Items',
        badge: `${BESTIARY_META.totalEntries + ITEMS_META.totalEntries}`,
      },
      { id: 'trophies', label: 'Trophies & Editions', badge: `${achDone}/${ACHIEVEMENTS.length}` },
    ];
  }, [orderedSteps, state.checked, playstyleSummary.percent]);

  const handleNavigate = useCallback((target: NavigationTarget) => {
    setActiveView(target.view);
    setMobileMenuOpen(false);

    if (target.targetId || target.subTab || target.searchQuery) {
      setDeepLink((prev) => ({
        targetId: target.targetId,
        subTab: target.subTab,
        searchQuery: target.searchQuery,
        nonce: prev.nonce + 1,
      }));
    } else {
      setDeepLink((prev) => ({ nonce: prev.nonce + 1 }));
      window.scrollTo({ top: 0, behavior: getScrollBehavior() });
      window.requestAnimationFrame(() => {
        document.getElementById('main-content')?.focus({ preventScroll: true });
      });
    }
  }, []);

  const handleSearchSelect = useCallback(
    (doc: SearchDocument) => {
      handleNavigate({
        view: doc.view,
        subTab: doc.subTab,
        targetId: doc.targetId,
      });
    },
    [handleNavigate],
  );

  const syncBadgeLabel = useMemo(() => {
    if (!firebaseEnabled) return 'Saved on This Device';
    if (syncStatus === 'conflict') return 'Choose a Save';
    if (syncStatus === 'syncing') return 'Saving…';
    if (syncStatus === 'synced' && user) return 'Saved to Your Account';
    if (syncStatus === 'error') return 'Cloud Save Unavailable';
    return 'Cloud Account';
  }, [firebaseEnabled, syncStatus, user]);

  function renderNavIcon(id: ViewId) {
    switch (id) {
      case 'hub':
        return <Home className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case 'walkthrough':
        return <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case 'celestials':
        return <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case 'party':
        return <Users className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case 'arena':
        return <Swords className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case 'codex':
        return <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case 'trophies':
        return <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />;
    }
  }

  const renderSidebar = (idPrefix: string) => (
    <div className="space-y-4">
      {/* Playstyle Selector & Live True 100% Meter */}
      <div className="ff10-window space-y-3 p-3.5">
        <div className="space-y-1.5">
          <label
            htmlFor={`${idPrefix}-playstyle`}
            className="block font-display text-[11px] font-bold uppercase tracking-widest text-aqua"
          >
            Playstyle
          </label>
          <select
            id={`${idPrefix}-playstyle`}
            value={companion.playstyle}
            onChange={(e) => setPlaystyle(e.target.value as PlaystyleMode)}
            className="ff10-select w-full text-xs"
          >
            {PLAYSTYLE_OPTIONS.map((mode) => {
              const s = getPlaystyleSummary(mode, state.checked);
              return (
                <option key={mode} value={mode}>
                  {PLAYSTYLE_META[mode].shortLabel} — {s.completed}/{s.total}
                </option>
              );
            })}
          </select>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-ink-muted">
              {PLAYSTYLE_META[companion.playstyle].shortLabel}
            </span>
            <span className="font-bold text-ink">
              {playstyleSummary.completed}/{playstyleSummary.total} ({playstyleSummary.percent}%)
            </span>
          </div>
          <progress
            className="ff10-progress"
            value={playstyleSummary.completed}
            max={Math.max(playstyleSummary.total, 1)}
            aria-label="Active playstyle completion"
          />
          <p className="text-right font-mono text-[11px] text-ink-muted">
            True 100% Total: {true100Summary.completed}/{TOTAL_TRACKABLES}
          </p>
        </div>

        <div className="space-y-1.5 border-t ff10-divider pt-2.5 text-xs">
          <button
            type="button"
            onClick={() =>
              updatePreferences({
                namingPlatform:
                  namingPlatform === 'ps-steam' ? 'xbox-switch' : 'ps-steam',
              })
            }
            className="ff10-btn w-full justify-between py-1.5 text-xs"
          >
            <span className="text-ink-muted">Crests:</span>
            <span className="font-mono font-bold text-ink">
              {namingPlatform === 'ps-steam' ? 'PS / Steam' : 'Xbox / Switch'}
            </span>
          </button>
          <button
            type="button"
            onClick={() =>
              updatePreferences({
                sphereGridMode: sphereGridMode === 'standard' ? 'expert' : 'standard',
              })
            }
            className="ff10-btn w-full justify-between py-1.5 text-xs"
          >
            <span className="text-ink-muted">Grid:</span>
            <span className="font-mono font-bold text-ink">
              {sphereGridMode === 'standard' ? 'Standard (860)' : 'Expert (805)'}
            </span>
          </button>
        </div>
      </div>

      <nav aria-label="Guide sections" className="ff10-window p-2.5">
        <p className="px-2 pb-2 font-display text-[11px] font-bold uppercase tracking-widest text-aqua">
          Guide Sections
        </p>
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleNavigate({ view: item.id })}
                  aria-current={isActive ? 'page' : undefined}
                  className={`ff10-nav-item ${isActive ? 'ff10-nav-item-active' : ''}`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {renderNavIcon(item.id)}
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                    {item.badge}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Next PONR / Dark Aeon Gate Radar */}
      <div className={`ff10-window space-y-2 p-3.5 ${nextGate ? '' : ''}`}>
        <div className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-widest text-ponr">
          {nextGate ? (
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-aqua" aria-hidden="true" />
          )}
          <span>{nextGate ? 'Next Cutoff' : 'All Cutoffs Clear'}</span>
        </div>
        {nextGate ? (
          <>
            <p className="text-xs font-semibold leading-snug text-ink">
              {nextGate.title}
            </p>
            <p className="font-mono text-[11px] text-ink-muted">
              Stop #{String(nextGate.stepOrder).padStart(2, '0')} · {nextGate.remaining}{' '}
              item{nextGate.remaining === 1 ? '' : 's'} left
            </p>
            <button
              type="button"
              onClick={() =>
                handleNavigate({ view: 'walkthrough', targetId: nextGate.stepId })
              }
              className="ff10-btn w-full py-1.5 text-xs"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-ponr" aria-hidden="true" />
              <span>Go to Cutoff</span>
            </button>
          </>
        ) : (
          <p className="text-xs text-ink-secondary">
            You’ve checked every cutoff for your playstyle.
          </p>
        )}
      </div>
    </div>
  );

  return (
    <>
      <div ref={shellRef} className="min-h-screen">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-sky-950 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white focus:ring-2 focus:ring-cyan-300"
        >
          Skip to main content
        </a>
        {/* Sticky Top Command Bar */}
        <header className="ff10-header sticky top-0 z-30 px-3 py-2.5 sm:px-5">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                disabled={hasConflict}
                onClick={toggleMobileDrawer}
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                className="ff10-rail-btn lg:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>

              <a
                href={PORTAL_HUB_URL}
                rel="noopener noreferrer"
                className="ff10-rail-btn"
                title="Return to The Crystal Archive — All Final Fantasy Guides"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">All Guides</span>
              </a>

              <button
                type="button"
                onClick={() => handleNavigate({ view: 'hub' })}
                className="flex min-w-0 items-center gap-2 text-left"
              >
                <PyreflySphereCrest className="h-8 w-8 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold tracking-wide text-white sm:text-base">
                    Final Fantasy X HD
                  </p>
                  <p className="hidden truncate font-mono text-[11px] text-cyan-200 md:block">
                    Spira Pyrefly 100% · {playstyleSummary.completed}/{playstyleSummary.total} (
                    {playstyleSummary.percent}%)
                  </p>
                </div>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                disabled={hasConflict}
                onClick={openSearchModal}
                className="ff10-rail-btn"
                aria-label="Open global guide search"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="hidden rounded bg-sky-950/90 px-1 font-mono text-[10px] text-cyan-200 md:inline">
                  Ctrl K
                </kbd>
              </button>

              <button
                type="button"
                disabled={hasConflict}
                onClick={() => updatePreferences({ spoilerSafe: !spoilerSafe })}
                className={`ff10-rail-btn ${spoilerSafe ? 'ff10-rail-btn-active' : ''}`}
                aria-pressed={spoilerSafe}
                aria-label={spoilerSafe ? 'Spoiler-Safe mode enabled' : 'Spoilers revealed'}
              >
                {spoilerSafe ? (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {spoilerSafe ? 'Spoiler-Safe' : 'Spoilers On'}
                </span>
              </button>

              <button
                type="button"
                disabled={hasConflict}
                onClick={() =>
                  updatePreferences({ theme: theme === 'dark' ? 'light' : 'dark' })
                }
                className="ff10-rail-btn"
                aria-label={`Switch to ${theme === 'dark' ? 'Besaid Light' : 'Pyrefly Dark'} theme`}
              >
                {theme === 'dark' ? (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden xl:inline">
                  {theme === 'dark' ? 'Light' : 'Dark'}
                </span>
              </button>

              <button
                type="button"
                disabled={hasConflict}
                onClick={openBackupModal}
                className="ff10-rail-btn"
                aria-label="Open backup and notes"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Backup</span>
              </button>

              <button
                type="button"
                disabled={hasConflict}
                onClick={openAuthModal}
                className={`ff10-rail-btn ${user ? 'ff10-rail-btn-active' : ''}`}
                aria-label="Open cloud account settings"
              >
                {firebaseEnabled ? (
                  <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{syncBadgeLabel}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Desktop 2-Column Layout */}
        <div className="mx-auto grid max-w-[1440px] gap-6 px-3 py-5 sm:px-5 lg:grid-cols-[264px_minmax(0,1fr)]">
          <aside className="hidden lg:block" aria-label="Guide navigation sidebar">
            <div className="sticky top-[4.5rem]">{renderSidebar('desktop')}</div>
          </aside>

          <main id="main-content" tabIndex={-1} className="min-w-0 outline-none">
            {activeView === 'hub' && (
              <ViewBoundary viewName="Farplane Hub">
                <FarplaneHubView
                  checked={state.checked}
                  onToggleChecked={toggleChecked}
                  playstyle={companion.playstyle}
                  onChangePlaystyle={setPlaystyle}
                  namingPlatform={namingPlatform}
                  onChangeNamingPlatform={(next) =>
                    updatePreferences({ namingPlatform: next })
                  }
                  sphereGridMode={sphereGridMode}
                  onChangeSphereGridMode={(next) =>
                    updatePreferences({ sphereGridMode: next })
                  }
                  spoilerSafe={spoilerSafe}
                  notes={state.notes}
                  onUpdateNotes={updateNotes}
                  onNavigate={handleNavigate}
                />
              </ViewBoundary>
            )}

            {activeView === 'walkthrough' && (
              <ViewBoundary viewName="Pilgrimage Walkthrough">
                <Suspense fallback={<ViewFallback name="Pilgrimage Walkthrough" />}>
                  <WalkthroughView
                    checked={state.checked}
                    onToggleChecked={toggleChecked}
                    playstyle={companion.playstyle}
                    namingPlatform={namingPlatform}
                    focusMode={companion.focusMode}
                    onToggleFocusMode={toggleFocusMode}
                    spoilerSafe={spoilerSafe}
                    onNavigate={handleNavigate}
                    targetId={deepLink.targetId}
                    navNonce={deepLink.nonce}
                  />
                </Suspense>
              </ViewBoundary>
            )}

            {activeView === 'celestials' && (
              <ViewBoundary viewName="Celestials & Aeons">
                <Suspense fallback={<ViewFallback name="Celestials & Aeons" />}>
                  <CelestialsAndAeonsView
                    checked={state.checked}
                    onToggleChecked={toggleChecked}
                    namingPlatform={namingPlatform}
                    onChangeNamingPlatform={(next) =>
                      updatePreferences({ namingPlatform: next })
                    }
                    sphereGridMode={sphereGridMode}
                    onChangeSphereGridMode={(next) =>
                      updatePreferences({ sphereGridMode: next })
                    }
                    onNavigate={handleNavigate}
                    targetId={deepLink.targetId}
                    subTab={deepLink.subTab}
                    navNonce={deepLink.nonce}
                  />
                </Suspense>
              </ViewBoundary>
            )}

            {activeView === 'party' && (
              <ViewBoundary viewName="Party, Overdrives & Blitzball">
                <Suspense fallback={<ViewFallback name="Party, Overdrives & Blitzball" />}>
                  <PartyAndOverdrivesView
                    checked={state.checked}
                    onToggleChecked={toggleChecked}
                    onNavigate={handleNavigate}
                    targetId={deepLink.targetId}
                    subTab={deepLink.subTab}
                    navNonce={deepLink.nonce}
                  />
                </Suspense>
              </ViewBoundary>
            )}

            {activeView === 'arena' && (
              <ViewBoundary viewName="Monster Arena & Dark Aeons">
                <Suspense fallback={<ViewFallback name="Monster Arena & Dark Aeons" />}>
                  <ArenaAndDarkAeonsView
                    checked={state.checked}
                    onToggleChecked={toggleChecked}
                    sphereGridMode={sphereGridMode}
                    onChangeSphereGridMode={(next) =>
                      updatePreferences({ sphereGridMode: next })
                    }
                    onNavigate={handleNavigate}
                    targetId={deepLink.targetId}
                    subTab={deepLink.subTab}
                    navNonce={deepLink.nonce}
                  />
                </Suspense>
              </ViewBoundary>
            )}

            {activeView === 'codex' && (
              <ViewBoundary viewName="Bestiary, Items & Shops">
                <Suspense fallback={<ViewFallback name="Bestiary, Items & Shops" />}>
                  <CodexAndShopsView
                    checked={state.checked}
                    onToggleChecked={toggleChecked}
                    namingPlatform={namingPlatform}
                    spoilerSafe={spoilerSafe}
                    onNavigate={handleNavigate}
                    targetId={deepLink.targetId}
                    subTab={deepLink.subTab}
                    searchQuery={deepLink.searchQuery}
                    navNonce={deepLink.nonce}
                  />
                </Suspense>
              </ViewBoundary>
            )}

            {activeView === 'trophies' && (
              <ViewBoundary viewName="Trophies & Editions">
                <Suspense fallback={<ViewFallback name="Trophies & Editions" />}>
                  <TrophiesAndEditionsView
                    checked={state.checked}
                    onToggleChecked={toggleChecked}
                    namingPlatform={namingPlatform}
                    onChangeNamingPlatform={(next) =>
                      updatePreferences({ namingPlatform: next })
                    }
                    spoilerSafe={spoilerSafe}
                    onNavigate={handleNavigate}
                    targetId={deepLink.targetId}
                    subTab={deepLink.subTab}
                    navNonce={deepLink.nonce}
                  />
                </Suspense>
              </ViewBoundary>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && !hasConflict && (
        <div
          className="ff10-modal-backdrop justify-start p-0 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeMobileMenu();
          }}
        >
          <div
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Guide navigation"
            tabIndex={-1}
            className="h-full w-80 max-w-[88vw] overflow-y-auto bg-canvas p-4 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-sm font-bold text-ink">
                Final Fantasy X HD
              </span>
              <button
                type="button"
                onClick={closeMobileMenu}
                aria-label="Close navigation menu"
                className="ff10-btn p-1.5"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {renderSidebar('mobile')}
          </div>
        </div>
      )}

      <AuthModal
        open={authModalOpen && !hasConflict}
        onClose={() => setAuthModalOpen(false)}
        user={user}
        firebaseEnabled={firebaseEnabled}
        syncStatus={syncStatus}
        syncError={syncError}
        onSignInGoogle={signInWithGoogle}
        onSignInEmail={signInWithEmail}
        onCreateAccount={createAccount}
        onSendReset={sendResetEmail}
        onSignOut={signOutUser}
      />

      <BackupModal
        open={backupModalOpen && !hasConflict}
        sessionUid={user?.uid ?? null}
        state={state}
        onClose={() => setBackupModalOpen(false)}
        onReplaceState={replaceState}
        onUpdateNotes={updateNotes}
        onResetProgress={resetProgress}
      />

      <CommandPalette
        open={searchOpen && !hasConflict}
        spoilerSafe={spoilerSafe}
        onClose={() => setSearchOpen(false)}
        onSelect={handleSearchSelect}
        searchFn={searchDocuments}
        onEnsureFullCatalog={ensureSearchCatalogsLoaded}
        catalogTotalEntries={
          SEARCH_DOCUMENTS.length +
          BESTIARY_META.totalEntries +
          ITEMS_META.totalEntries +
          317
        }
      />

      <SyncConflictModal
        conflict={conflict}
        syncError={syncError}
        spoilerSafe={spoilerSafe}
        resolveLabel={resolveConflictLabel}
        onResolve={resolveConflict}
        onSignOut={signOutUser}
      />
    </>
  );
}
