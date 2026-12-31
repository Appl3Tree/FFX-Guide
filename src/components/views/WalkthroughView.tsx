import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Compass,
  Eye,
  Filter,
  RotateCcw,
  Search,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Sun,
  Swords,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../../data/achievementsAndEditions';
import {
  CELESTIAL_WEAPONS,
  getCrestName,
  getSigilName,
} from '../../data/celestialsAndAeons';
import { AL_BHED_PRIMERS, JECHT_SPHERES } from '../../data/partyMixesBlitzball';
import { evaluateGate, getProgressLabel } from '../../data/progressIds';
import { WALKTHROUGH_STEPS } from '../../data/walkthrough';
import { useTargetHighlight } from '../../hooks/useTargetHighlight';
import { useWakeLock } from '../../hooks/useWakeLock';
import { getScrollBehavior } from '../../lib/scroll';
import { registerExtraSearchDocuments } from '../../lib/search';
import type {
  BestiaryEntry,
  NamingPlatform,
  NavigationTarget,
  PilgrimageAct,
  PlaystyleMode,
  StepPickup,
  WalkthroughStep,
} from '../../types/guide';
import { SpoilerText } from '../SpoilerText';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { PreCutoffGateCard } from '../ui/PreCutoffGateCard';
import { RecoveryBadge } from '../ui/RecoveryBadge';

export interface WalkthroughViewProps {
  checked: Record<string, boolean>;
  onToggleChecked: (id: string, value?: boolean) => void;
  playstyle: PlaystyleMode;
  namingPlatform: NamingPlatform;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  spoilerSafe: boolean;
  onNavigate: (target: NavigationTarget) => void;
  targetId?: string;
  navNonce?: number;
}

type ActFilter = 'all' | PilgrimageAct;

const PRIMER_BY_ID = new Map(AL_BHED_PRIMERS.map((p) => [p.id, p]));
const JECHT_BY_ID = new Map(JECHT_SPHERES.map((j) => [j.id, j]));
const ACHIEVEMENT_BY_ID = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));
const CREST_WEAPON_BY_ID = new Map(
  CELESTIAL_WEAPONS.map((w) => [w.crestCheckId, w]),
);
const SIGIL_WEAPON_BY_ID = new Map(
  CELESTIAL_WEAPONS.map((w) => [w.sigilCheckId, w]),
);

const PRIORITY_CLASS: Record<'essential' | 'recommended' | 'optional', string> =
  {
    essential: 'recovery-permanent-missable',
    recommended: 'recovery-revisitable',
    optional: 'recovery-automatic',
  };

function formatPickupLabel(
  pickup: StepPickup,
  namingPlatform: NamingPlatform,
): string {
  const crestWeapon = CREST_WEAPON_BY_ID.get(pickup.id);
  if (crestWeapon) {
    return `${getCrestName(crestWeapon, namingPlatform)} (${crestWeapon.heroName} — ${crestWeapon.weaponName})`;
  }
  const sigilWeapon = SIGIL_WEAPON_BY_ID.get(pickup.id);
  if (sigilWeapon) {
    return `${getSigilName(sigilWeapon, namingPlatform)} (${sigilWeapon.heroName} — ${sigilWeapon.weaponName})`;
  }
  return pickup.label;
}

export function WalkthroughView({
  checked,
  onToggleChecked,
  playstyle,
  namingPlatform,
  focusMode,
  onToggleFocusMode,
  spoilerSafe,
  onNavigate,
  targetId,
  navNonce,
}: WalkthroughViewProps) {
  const [actFilter, setActFilter] = useState<ActFilter>('all');
  const [uncheckedOnly, setUncheckedOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [focusedStepId, setFocusedStepId] = useState<string | null>(null);
  const [enemyMap, setEnemyMap] = useState<ReadonlyMap<
    string,
    BestiaryEntry
  > | null>(null);
  const [enemyLoading, setEnemyLoading] = useState(false);
  const [enemyError, setEnemyError] = useState(false);
  const enemyLoadInFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const wakeLock = useWakeLock(focusMode);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const ensureEnemiesLoaded = useCallback(() => {
    if (enemyMap || enemyLoadInFlightRef.current) return;
    enemyLoadInFlightRef.current = true;
    setEnemyLoading(true);
    setEnemyError(false);
    void import('../../data/bestiaryEncyclopedia')
      .then((mod) => {
        mod.registerBestiarySearchDocuments(registerExtraSearchDocuments);
        if (mountedRef.current) {
          setEnemyMap(mod.BESTIARY_ID_MAP);
          setEnemyLoading(false);
        }
      })
      .catch(() => {
        if (mountedRef.current) {
          setEnemyError(true);
          setEnemyLoading(false);
        }
      })
      .finally(() => {
        enemyLoadInFlightRef.current = false;
      });
  }, [enemyMap]);

  const activeUncheckedStep = useMemo(
    () =>
      WALKTHROUGH_STEPS.find((s) => !checked[s.checkId]) ?? WALKTHROUGH_STEPS[0],
    [checked],
  );

  function handleToggleFocusMode() {
    setFocusedStepId(null);
    onToggleFocusMode();
  }

  function handleToggleStepComplete(step: WalkthroughStep) {
    const becomingChecked = checked[step.checkId] !== true;
    if (becomingChecked && focusedStepId === step.id) {
      setFocusedStepId(null);
    }
    onToggleChecked(step.checkId);
  }

  function jumpFocusToStep(stepId: string | null) {
    setFocusedStepId(stepId);
    const targetStep =
      (stepId
        ? WALKTHROUGH_STEPS.find((s) => s.id === stepId)
        : activeUncheckedStep) ?? WALKTHROUGH_STEPS[0];
    if (targetStep && typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        const el = document.getElementById(targetStep.id);
        if (el) {
          el.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' });
          const heading = el.querySelector<HTMLElement>('h2');
          if (heading) {
            heading.tabIndex = -1;
            heading.focus({ preventScroll: true });
          }
        }
      });
    }
  }

  // Ensure deep-linked step is never hidden by active filters
  useEffect(() => {
    if (!targetId) return;
    setActFilter('all');
    setUncheckedOnly(false);
    setQuery('');
    if (WALKTHROUGH_STEPS.some((s) => s.id === targetId)) {
      setFocusedStepId(targetId);
    }
  }, [targetId, navNonce]);

  const resolveGateLabel = useCallback(
    (id: string, isSafe: boolean) => {
      const crestWeapon = CREST_WEAPON_BY_ID.get(id);
      if (crestWeapon) {
        return `${getCrestName(crestWeapon, namingPlatform)} (${crestWeapon.heroName})`;
      }
      const sigilWeapon = SIGIL_WEAPON_BY_ID.get(id);
      if (sigilWeapon) {
        return `${getSigilName(sigilWeapon, namingPlatform)} (${sigilWeapon.heroName})`;
      }
      return getProgressLabel(id, isSafe);
    },
    [namingPlatform],
  );

  const visibleSteps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (focusMode && !q) {
      const targetFocus =
        (focusedStepId
          ? WALKTHROUGH_STEPS.find((s) => s.id === focusedStepId)
          : undefined) ?? activeUncheckedStep;
      return targetFocus ? [targetFocus] : WALKTHROUGH_STEPS;
    }

    return WALKTHROUGH_STEPS.filter((step) => {
      if (actFilter !== 'all' && step.act !== actFilter) return false;
      if (uncheckedOnly && checked[step.checkId] === true) return false;
      if (!q) return true;
      const haystack = [
        `stop ${step.order}`,
        step.title,
        !spoilerSafe ? (step.spoilerTitle ?? '') : '',
        step.location,
        step.chapter,
        step.summary,
        !spoilerSafe ? (step.spoilerSummary ?? '') : '',
        step.cloisterName ?? '',
        ...step.pickups.map((p) => formatPickupLabel(p, namingPlatform)),
        ...(step.bosses ?? []).map(
          (b) =>
            `${b.name} ${!spoilerSafe ? (b.spoilerName ?? '') : ''} ${b.steal ?? ''}`,
        ),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [
    actFilter,
    uncheckedOnly,
    query,
    focusMode,
    focusedStepId,
    activeUncheckedStep,
    checked,
    spoilerSafe,
    namingPlatform,
  ]);

  useTargetHighlight(
    targetId,
    navNonce,
    !targetId || visibleSteps.some((s) => s.id === targetId),
  );

  const completedStops = WALKTHROUGH_STEPS.filter(
    (s) => checked[s.checkId] === true,
  ).length;

  function handleJumpStripClick(step: WalkthroughStep) {
    setActFilter('all');
    setUncheckedOnly(false);
    setQuery('');
    if (focusMode) {
      setFocusedStepId(step.id);
    }
    onNavigate({ view: 'walkthrough', targetId: step.id });
  }

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <section className="ff10-window overflow-hidden">
        <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Compass className="h-5 w-5 text-cyan-300" aria-hidden="true" />
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                Walkthrough (26 Stops)
              </h1>
              <p className="text-xs text-sky-100">
                Follow the story in order, find useful gear, and check what to do before you leave each area.
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold text-cyan-200">
            {completedStops} / {WALKTHROUGH_STEPS.length} Stops Cleared
          </span>
        </div>

        <div className="space-y-3 p-4">
          {/* Act Filters + Focus Mode + Wake Lock + Unchecked Only + Search */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['all', `All (${WALKTHROUGH_STEPS.length})`],
                ['act-1', 'Act 1 (11)'],
                ['act-2', 'Act 2 (7)'],
                ['act-3', 'Act 3 (8)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={!focusMode && actFilter === id}
                onClick={() => {
                  setActFilter(id);
                  if (focusMode) handleToggleFocusMode();
                }}
                className={
                  !focusMode && actFilter === id
                    ? 'ff10-btn-primary py-1.5 text-xs'
                    : 'ff10-btn py-1.5 text-xs'
                }
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              aria-pressed={focusMode}
              onClick={handleToggleFocusMode}
              className={
                focusMode
                  ? 'ff10-btn-secondary py-1.5 text-xs'
                  : 'ff10-btn py-1.5 text-xs'
              }
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{focusMode ? 'Focus Mode: ON (1 Stop)' : 'Focus Mode'}</span>
            </button>

            {focusMode && wakeLock.status === 'active' && (
              <span
                role="status"
                className="ff10-pill recovery-revisitable inline-flex items-center gap-1"
                title="The screen stays awake while Focus Mode is on"
              >
                <Sun className="h-3 w-3" aria-hidden="true" />
                <span>Screen Awake</span>
              </span>
            )}

            {focusMode && wakeLock.status === 'error' && (
              <span role="status" className="ff10-pill ff10-pill-celestial">
                Can’t Keep the Screen Awake
              </span>
            )}

            <button
              type="button"
              aria-pressed={uncheckedOnly}
              onClick={() => setUncheckedOnly((prev) => !prev)}
              className={
                uncheckedOnly
                  ? 'ff10-btn-secondary py-1.5 text-xs'
                  : 'ff10-btn py-1.5 text-xs'
              }
            >
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unchecked Only</span>
            </button>

            <div className="relative min-w-[200px] flex-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter stops, cloisters, bosses, pickups, primers..."
                aria-label="Filter walkthrough stops"
                className="ff10-input py-1.5 pl-8 text-xs"
              />
            </div>
          </div>

          {/* 26-Stop Compact Jump Strip */}
          <div className="ff10-panel-muted p-2.5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-ink-muted">
              <div className="flex flex-wrap items-center gap-3">
                <span>Jump to Stop</span>
                <span className="inline-flex items-center gap-1.5 font-normal">
                  <span
                    className="h-2 w-2 rounded-full bg-rose-600 dark:bg-rose-400"
                    aria-hidden="true"
                  />
                  <span>Point of No Return</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-normal">
                  <span
                    className="h-2 w-2 rounded-full bg-violet-600 dark:bg-violet-300"
                    aria-hidden="true"
                  />
                  <span>Harder to Get Later</span>
                </span>
              </div>
              <span>Click any # to jump</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {WALKTHROUGH_STEPS.map((step) => {
                const done = checked[step.checkId] === true;
                const hasPonr = Boolean(step.gate?.isPermanentPonr);
                const hasDarkAeonGate = step.gate?.recovery === 'dark-aeon-gated';
                const gateSafe = step.gate
                  ? evaluateGate(step.gate, playstyle, checked).isSafe
                  : true;
                const showPonrDot = !done && hasPonr && !gateSafe;
                const showDarkAeonDot = !done && !showPonrDot && hasDarkAeonGate && !gateSafe;
                const gateNote = showPonrDot
                  ? ' · Point of No Return'
                  : showDarkAeonDot
                    ? ' · Harder to Get Later'
                    : '';
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => handleJumpStripClick(step)}
                    title={`Stop #${String(step.order).padStart(2, '0')}: ${step.title}${gateNote}`}
                    className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
                      done
                        ? 'border-teal-700/40 bg-teal-50 text-teal-900 hover:border-teal-700/70 dark:border-cyan-400/35 dark:bg-cyan-950/55 dark:text-cyan-200 dark:hover:border-cyan-400/70'
                        : 'ff10-panel text-ink hover:border-cyan-400/70'
                    }`}
                  >
                    {showPonrDot && (
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600 dark:bg-rose-400"
                        aria-hidden="true"
                      />
                    )}
                    {showDarkAeonDot && (
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-violet-600 dark:bg-violet-300"
                        aria-hidden="true"
                      />
                    )}
                    <span>#{String(step.order).padStart(2, '0')}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Walkthrough Stop Cards */}
      {visibleSteps.length === 0 ? (
        <div className="ff10-window p-6 text-center text-sm text-ink-secondary">
          No walkthrough stops match your current filter.{' '}
          <button
            type="button"
            onClick={() => {
              setActFilter('all');
              setUncheckedOnly(false);
              setQuery('');
              if (focusMode) handleToggleFocusMode();
            }}
            className="ff10-btn-primary ml-2 py-1 text-xs"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        visibleSteps.map((step) => {
          const linkedPrimers = (step.linkedPrimerIds ?? [])
            .map((id) => PRIMER_BY_ID.get(id))
            .filter((p): p is NonNullable<typeof p> => Boolean(p));
          const linkedJechts = (step.linkedJechtSphereIds ?? [])
            .map((id) => JECHT_BY_ID.get(id))
            .filter((j): j is NonNullable<typeof j> => Boolean(j));
          const linkedAchievements = (step.linkedAchievementIds ?? [])
            .map((id) => ACHIEVEMENT_BY_ID.get(id))
            .filter((a): a is NonNullable<typeof a> => Boolean(a));
          const linkedEnemyIds = step.linkedEnemyIds ?? [];
          const canSteal = step.order === 1 || step.order >= 8;
          const canCapture = step.order >= 16;
          const isAirshipRoute = step.act === 'act-3';
          const gateEval = step.gate
            ? evaluateGate(step.gate, playstyle, checked)
            : undefined;
          const pickupsCleared = step.pickups.filter(
            (p) => checked[p.id] === true,
          ).length;
          const cloisterPickup = step.pickups.find((p) =>
            p.id.startsWith('cloister-'),
          );

          return (
            <article
              key={step.id}
              id={step.id}
              className="ff10-window scroll-mt-36 overflow-hidden lg:scroll-mt-24"
            >
              {/* Stop Header */}
              <div className="ff10-window-header px-5 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`ff10-pill era-${step.act}`}>
                      {step.act.replace('-', ' ').toUpperCase()}
                    </span>
                    <span className="font-mono text-xs font-bold text-cyan-200">
                      STOP {String(step.order).padStart(2, '0')} / 26
                    </span>
                    <span className="text-xs text-sky-100">· {step.chapter}</span>
                    {step.isOneTimeArea && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#be123c] px-2 py-0.5 text-[11px] font-bold text-white">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        One-Time Area
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs text-sky-100">
                    {step.location}
                  </span>
                </div>

                <h2 className="mt-1.5 font-display text-xl font-bold text-white">
                  <SpoilerText
                    safeText={step.title}
                    spoilerText={step.spoilerTitle}
                    spoilerSafe={spoilerSafe}
                  />
                </h2>
                <p className="mt-0.5 text-xs text-cyan-100">
                  Milestone: {step.recommendedMilestone}
                </p>
              </div>

              <div className="space-y-4 p-5">
                {/* Master Stop Completion CheckBox (enforces active PONR / Guard Gate) */}
                <CheckBoxRow
                  id={`wt-${step.checkId}`}
                  checked={checked[step.checkId] === true}
                  disabled={
                    Boolean(gateEval && !gateEval.isSafe) &&
                    checked[step.checkId] !== true
                  }
                  disabledReason={
                    gateEval && !gateEval.isSafe
                      ? `Check the ${gateEval.remainingIds.length} remaining ${
                          gateEval.remainingIds.length === 1 ? 'item' : 'items'
                        } under “Before You Advance” first.`
                      : undefined
                  }
                  onToggle={() => handleToggleStepComplete(step)}
                  monoTag={`STOP ${String(step.order).padStart(2, '0')}`}
                  label={
                    <SpoilerText
                      safeText={`Mark Stop ${step.order} Complete: ${step.title}`}
                      spoilerText={
                        step.spoilerTitle
                          ? `Mark Stop ${step.order} Complete: ${step.spoilerTitle}`
                          : undefined
                      }
                      spoilerSafe={spoilerSafe}
                    />
                  }
                  subtitle={
                    <SpoilerText
                      safeText={step.summary}
                      spoilerText={step.spoilerSummary}
                      spoilerSafe={spoilerSafe}
                    />
                  }
                />

                {/* Step-by-Step Directions */}
                <div className="ff10-panel-muted space-y-2 p-3.5">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wide text-aqua">
                    What to Do
                  </h3>
                  <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-ink-secondary">
                    {step.directions.map((dir, i) => (
                      <li key={i}>{dir}</li>
                    ))}
                  </ol>
                  {step.editionNote && (
                    <p className="mt-2 rounded border border-sky-800/35 bg-sky-500/10 px-3 py-2 text-xs text-ink dark:border-cyan-300/35">
                      <strong className="font-semibold">Edition Note:</strong>{' '}
                      {step.editionNote}
                    </p>
                  )}
                </div>

                {/* Collapsible Step-by-Step Cloister of Trials Box */}
                {step.cloisterName && step.cloisterSteps && (
                  <details className="ff10-details" open={!cloisterPickup || checked[cloisterPickup.id] !== true}>
                    <summary>
                      <span className="flex flex-wrap items-center gap-2">
                        <Sparkles className="h-4 w-4 text-pyrefly" aria-hidden="true" />
                        <span>{step.cloisterName} — Step-by-Step Solution</span>
                        {step.destructionSphereReward && (
                          <span className="rounded-md border border-amber-600/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-ink dark:border-amber-300/40 dark:text-amber-200">
                            Destruction Sphere: {step.destructionSphereReward}
                          </span>
                        )}
                      </span>
                      <ChevronDown
                        className="ff10-details-chevron h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="space-y-3 p-3.5">
                      {cloisterPickup && (
                        <CheckBoxRow
                          id={`wt-cloister-${step.id}-${cloisterPickup.id}`}
                          checked={checked[cloisterPickup.id] === true}
                          onToggle={() => onToggleChecked(cloisterPickup.id)}
                          compact
                          monoTag="TRIAL TREASURE"
                          label={cloisterPickup.label}
                          badge={
                            <RecoveryBadge
                              status={cloisterPickup.recovery}
                              compact
                            />
                          }
                          subtitle={cloisterPickup.note ?? cloisterPickup.location}
                        />
                      )}
                      <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-ink-secondary">
                        {step.cloisterSteps.map((cStep, idx) => (
                          <li key={idx}>{cStep}</li>
                        ))}
                      </ol>
                    </div>
                  </details>
                )}

                {/* Pickups Checklist (Real Interactive CheckBoxRows on Canonical IDs) */}
                {step.pickups.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold uppercase tracking-wide text-ink">
                        Items &amp; Things to Do ({pickupsCleared}/{step.pickups.length})
                      </h3>
                    </div>
                    <div className="grid gap-2 md:grid-cols-2">
                      {step.pickups.map((pickup) => (
                        <CheckBoxRow
                          key={pickup.id}
                          id={`wt-pickup-${step.id}-${pickup.id}`}
                          checked={checked[pickup.id] === true}
                          onToggle={() => onToggleChecked(pickup.id)}
                          compact
                          label={
                            <SpoilerText
                              safeText={formatPickupLabel(pickup, namingPlatform)}
                              spoilerText={pickup.spoilerLabel}
                              spoilerSafe={spoilerSafe}
                            />
                          }
                          badge={
                            <RecoveryBadge status={pickup.recovery} compact />
                          }
                          subtitle={
                            <span>
                              <strong>{pickup.location}</strong>
                              {pickup.note && (
                                <>
                                  {' — '}
                                  <SpoilerText
                                    safeText={pickup.note}
                                    spoilerText={pickup.spoilerNote}
                                    spoilerSafe={spoilerSafe}
                                  />
                                </>
                              )}
                            </span>
                          }
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Inline Town Shops */}
                {step.inlineShops && step.inlineShops.length > 0 && (
                  <details className="ff10-details">
                    <summary>
                      <span className="flex items-center gap-2">
                        <ShoppingBag className="h-4 w-4 text-pyrefly" aria-hidden="true" />
                        <span>
                          Town &amp; Merchant Shops ({step.inlineShops.length})
                        </span>
                      </span>
                      <ChevronDown
                        className="ff10-details-chevron h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="space-y-3 p-3.5">
                      {step.inlineShops.map((shop, sIdx) => (
                        <div key={sIdx} className="ff10-panel space-y-2 p-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="font-display text-sm font-bold text-ink">
                                {shop.town}
                              </h4>
                              <p className="text-ink-muted">{shop.shopKinds}</p>
                            </div>
                            {shop.targetShopId && (
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigate({
                                    view: 'codex',
                                    subTab: 'shops',
                                    targetId: shop.targetShopId,
                                  })
                                }
                                className="ff10-btn py-1 text-[11px]"
                              >
                                <span>Full Shop Directory</span>
                                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                          {shop.cutoffWarning && (
                            <p className="rounded border border-rose-700/50 bg-rose-500/10 px-2.5 py-1.5 font-semibold text-ponr">
                              {shop.cutoffWarning}
                            </p>
                          )}
                          <ul className="space-y-1.5">
                            {shop.recommendedBuys.map((buy, bIdx) => (
                              <li
                                key={bIdx}
                                className="flex flex-wrap items-center justify-between gap-2 border-t ff10-divider pt-1.5"
                              >
                                <div>
                                  <span className="font-semibold text-ink">
                                    {buy.name}
                                  </span>{' '}
                                  <span className="font-mono text-aqua">
                                    ({buy.cost})
                                  </span>
                                  <p className="text-ink-secondary">{buy.note}</p>
                                </div>
                                <span
                                  className={`ff10-pill ${PRIORITY_CLASS[buy.priority]}`}
                                >
                                  {buy.priority}
                                </span>
                              </li>
                            ))}
                          </ul>
                          {shop.tip && (
                            <p className="text-ink-muted">
                              <strong className="text-ink">Tip:</strong> {shop.tip}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </details>
                )}

                {/* Inline Boss Tactics, Steals, Drops, Overkill & Ronso Rages */}
                {step.bosses && step.bosses.length > 0 && (
                  <details className="ff10-details">
                    <summary>
                      <span className="flex items-center gap-2">
                        <Swords className="h-4 w-4 text-ponr" aria-hidden="true" />
                        <span>
                          Boss Stats &amp; Tips ({step.bosses.length})
                        </span>
                      </span>
                      <ChevronDown
                        className="ff10-details-chevron h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="space-y-3 p-3.5">
                      {step.bosses.map((boss) => (
                        <div
                          key={boss.id}
                          className="ff10-boss-card space-y-2 rounded-lg p-3.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="font-display text-base font-bold text-ink">
                              <SpoilerText
                                safeText={boss.name}
                                spoilerText={boss.spoilerName}
                                spoilerSafe={spoilerSafe}
                              />
                            </h4>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="ff10-pill ff10-pill-sphere font-mono">
                                HP {boss.hp}
                              </span>
                              {boss.overkillThreshold && (
                                <span className="ff10-pill ff10-pill-celestial font-mono">
                                  Overkill {boss.overkillThreshold}
                                </span>
                              )}
                              <RecoveryBadge status={boss.recovery} compact />
                            </div>
                          </div>

                          <div className="grid gap-1.5 sm:grid-cols-2">
                            <p className="text-ink-secondary">
                              <strong className="text-ink">Weakness:</strong>{' '}
                              <SpoilerText
                                safeText={boss.weaknesses}
                                spoilerText={boss.spoilerWeaknesses}
                                spoilerSafe={spoilerSafe}
                              />
                            </p>
                            {boss.recommendedParty && (
                              <p className="text-ink-secondary">
                                <strong className="text-ink">Party:</strong>{' '}
                                {boss.recommendedParty}
                              </p>
                            )}
                            {canSteal && boss.id !== 'boss-extractor' && boss.steal && (
                              <p className="text-ink-secondary">
                                <strong className="text-aqua">Steal:</strong>{' '}
                                {boss.steal}
                              </p>
                            )}
                            {boss.drop && (
                              <p className="text-ink-secondary">
                                <strong className="text-ink">Drop:</strong>{' '}
                                {boss.drop}
                              </p>
                            )}
                            {boss.ronsoRages && boss.ronsoRages.length > 0 && (
                              <p className="text-ink-secondary sm:col-span-2">
                                <strong className="text-pyrefly">
                                  Ronso Rages to Learn:
                                </strong>{' '}
                                {boss.ronsoRages.join(', ')}
                              </p>
                            )}
                          </div>

                          <p className="leading-relaxed text-ink-secondary">
                            <strong className="text-ink">Tactics:</strong>{' '}
                            <SpoilerText
                              safeText={boss.tactics}
                              spoilerText={boss.spoilerTactics}
                              spoilerSafe={spoilerSafe}
                            />
                          </p>

                          {boss.missableWarning && (
                            <p className="rounded border border-rose-700/50 bg-rose-500/10 px-2.5 py-1.5 font-semibold text-ponr">
                              {boss.missableWarning}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </details>
                )}

                {/* Lazy Inline Stop Area Enemies & Encounters (222/222 linked, dynamic import ONLY on expand) */}
                {linkedEnemyIds.length > 0 && (
                  <details
                    className="ff10-details"
                    onToggle={(e) => {
                      if (e.currentTarget.open) {
                        ensureEnemiesLoaded();
                      }
                    }}
                  >
                    <summary>
                      <span className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-aqua" aria-hidden="true" />
                        <span>
                          Enemies in This Area ({linkedEnemyIds.length})
                        </span>
                      </span>
                      <ChevronDown
                        className="ff10-details-chevron h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="space-y-2 p-3.5">
                      {enemyLoading && !enemyMap && (
                        <p role="status" className="text-xs text-ink-muted">
                          Loading enemies…
                        </p>
                      )}
                      {enemyError && !enemyMap && (
                        <div
                          role="alert"
                          className="ff10-ponr-card flex flex-wrap items-center justify-between gap-2 p-3 text-xs"
                        >
                          <span>
                            Couldn’t load the enemy list.
                          </span>
                          <button
                            type="button"
                            onClick={ensureEnemiesLoaded}
                            className="ff10-btn-primary py-1 text-xs"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Retry</span>
                          </button>
                        </div>
                      )}
                      {enemyMap && (
                        <div className="grid gap-2 md:grid-cols-2">
                          {linkedEnemyIds.map((eid) => {
                            const enemy = enemyMap.get(eid);
                            if (!enemy) return null;
                            const safeName = enemy.spoilerSafeName ?? enemy.name;
                            // The Bestiary combines Belgemine’s first Ifrit duel with later fights.
                            const isMiihenIfrit = step.order === 5 && enemy.id === 'boss-aeon-ifrit';
                            const hp = isMiihenIfrit ? '3,500' : enemy.hp;
                            const drop = isMiihenIfrit ? 'Echo Ring (win) or Seeker’s Ring (loss)' : enemy.drop;
                            const safeTactics = isAirshipRoute
                              ? enemy.spoilerSafeTactics ?? enemy.tactics
                              : undefined;
                            return (
                              <div
                                key={enemy.id}
                                className="ff10-panel flex flex-col justify-between gap-2 p-3 text-xs"
                              >
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                                    <span className="font-display text-sm font-bold text-ink">
                                      <SpoilerText
                                        safeText={safeName}
                                        spoilerText={
                                          enemy.spoilerSafeName
                                            ? enemy.name
                                            : undefined
                                        }
                                        spoilerSafe={spoilerSafe}
                                      />
                                    </span>
                                    <span className="font-mono text-[11px] font-bold text-aqua">
                                      HP {hp}
                                      {enemy.mp ? ` · MP ${enemy.mp}` : ''}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    {enemy.ap !== undefined && (
                                      <span className="ff10-pill ff10-pill-sphere font-mono">
                                        AP {enemy.ap.toLocaleString()}
                                        {enemy.overkillAp
                                          ? ` / ${enemy.overkillAp.toLocaleString()} on Overkill`
                                          : ''}
                                      </span>
                                    )}
                                    {enemy.gil !== undefined && enemy.gil > 0 && (
                                      <span className="ff10-pill ff10-pill-sphere font-mono">
                                        {enemy.gil.toLocaleString()} Gil
                                      </span>
                                    )}
                                    {canCapture && enemy.captureRegion && (
                                      <span className="ff10-pill ff10-pill-aqua">
                                        Capture: {enemy.captureRegion}
                                      </span>
                                    )}
                                    {step.order >= 3 && enemy.ronsoRage && (
                                      <span className="ff10-pill ff10-pill-celestial">
                                        Ronso Rage: {enemy.ronsoRage}
                                      </span>
                                    )}
                                  </div>
                                  {enemy.weaknesses && (
                                    <p className="text-ink-secondary">
                                      <strong className="text-aqua">Weak:</strong>{' '}
                                      {enemy.weaknesses}
                                    </p>
                                  )}
                                  {enemy.resistances && (
                                    <p className="text-ink-secondary">
                                      <strong className="text-ink">Resist/Immune:</strong>{' '}
                                      {enemy.resistances}
                                    </p>
                                  )}
                                  {drop && (
                                    <p className="text-ink-secondary">
                                      <strong className="text-ink">Drop:</strong>{' '}
                                      {drop}
                                    </p>
                                  )}
                                  {canSteal && enemy.id !== 'boss-extractor' && enemy.steal && (
                                    <p className="text-ink-secondary">
                                      <strong className="text-ink">Steal:</strong>{' '}
                                      {enemy.steal}
                                    </p>
                                  )}
                                  {isAirshipRoute && enemy.bribe && (
                                    <p className="text-ink-secondary">
                                      <strong className="text-pyrefly">Bribe:</strong>{' '}
                                      {enemy.bribe}
                                    </p>
                                  )}
                                  {safeTactics && (
                                    <p className="text-ink-muted">
                                      <SpoilerText
                                        safeText={safeTactics}
                                        spoilerText={
                                          enemy.spoilerSafeTactics
                                            ? enemy.tactics
                                            : undefined
                                        }
                                        spoilerSafe={spoilerSafe}
                                      />
                                    </p>
                                  )}
                                </div>
                                <div className="flex justify-end border-t ff10-divider pt-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onNavigate({
                                        view: 'codex',
                                        subTab: 'bestiary',
                                        targetId: enemy.id,
                                      })
                                    }
                                    className="ff10-btn py-0.5 text-[11px]"
                                  >
                                    <span>Bestiary Entry</span>
                                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </details>
                )}

                {/* Inline Stop Al Bhed Primers */}
                {linkedPrimers.length > 0 && (
                  <details className="ff10-details">
                    <summary>
                      <span className="flex items-center gap-2">
                        <ShieldAlert className="h-4 w-4 text-pyrefly" aria-hidden="true" />
                        <span>
                          Al Bhed Primers ({linkedPrimers.length})
                        </span>
                      </span>
                      <ChevronDown
                        className="ff10-details-chevron h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="space-y-2 p-3.5">
                      {linkedPrimers.map((primer) => (
                        <div key={primer.id} className="ff10-panel p-2.5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <CheckBoxRow
                                id={`wt-primer-${step.id}-${primer.id}`}
                                checked={checked[primer.checkId] === true}
                                onToggle={() => onToggleChecked(primer.checkId)}
                                compact
                                monoTag={`VOL. ${primer.numeral} · ${primer.letterMapping}`}
                                label={`Al Bhed Primer Vol. ${primer.numeral} (${primer.location})`}
                                badge={
                                  <RecoveryBadge
                                    status={primer.recovery}
                                    compact
                                  />
                                }
                                subtitle={
                                  <span>
                                    {primer.exactSpot}
                                    {primer.cutoffNote && (
                                      <> — {primer.cutoffNote}</>
                                    )}
                                  </span>
                                }
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({
                                  view: 'party',
                                  subTab: 'primers',
                                  targetId: primer.id,
                                })
                              }
                              className="ff10-btn shrink-0 py-1 text-[11px]"
                            >
                              <span>Primers</span>
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </details>
                )}

                {/* Inline Stop Jecht Spheres */}
                {linkedJechts.length > 0 && (
                  <details className="ff10-details">
                    <summary>
                      <span className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-aqua" aria-hidden="true" />
                        <span>Jecht Spheres ({linkedJechts.length})</span>
                      </span>
                      <ChevronDown
                        className="ff10-details-chevron h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="space-y-2 p-3.5">
                      {linkedJechts.map((sphere) => (
                        <div key={sphere.id} className="ff10-panel p-2.5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <CheckBoxRow
                                id={`wt-jecht-${step.id}-${sphere.id}`}
                                checked={checked[sphere.checkId] === true}
                                onToggle={() => onToggleChecked(sphere.checkId)}
                                compact
                                monoTag={`#${String(sphere.no).padStart(2, '0')}`}
                                label={sphere.name}
                                badge={
                                  <RecoveryBadge
                                    status={sphere.recovery}
                                    compact
                                  />
                                }
                                subtitle={
                                  <span>
                                    <strong>{sphere.location}:</strong>{' '}
                                    {sphere.exactSpot}
                                    {isAirshipRoute && sphere.darkAeonWarning && (
                                      <> — {sphere.darkAeonWarning}</>
                                    )}
                                  </span>
                                }
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({
                                  view: 'party',
                                  subTab: 'heroes',
                                  targetId: sphere.id,
                                })
                              }
                              className="ff10-btn shrink-0 py-1 text-[11px]"
                            >
                              <span>Jecht Spheres</span>
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </details>
                )}

                {/* Inline Stop Trophies */}
                {linkedAchievements.length > 0 && (
                  <details className="ff10-details">
                    <summary>
                      <span className="flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-pyrefly" aria-hidden="true" />
                        <span>Trophies at This Stop ({linkedAchievements.length})</span>
                      </span>
                      <ChevronDown
                        className="ff10-details-chevron h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="space-y-2 p-3.5">
                      {linkedAchievements.map((ach) => {
                        const isSpoilerTrophy =
                          ach.id === 'ach-the-eternal-calm' ||
                          ach.id === 'ach-overcoming-the-past' ||
                          ach.id === 'ach-destination-of-hatred';
                        return (
                          <div key={ach.id} className="ff10-panel p-2.5">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <CheckBoxRow
                                  id={`wt-ach-${step.id}-${ach.id}`}
                                  checked={checked[ach.checkId] === true}
                                  onToggle={() => onToggleChecked(ach.checkId)}
                                  compact
                                  monoTag={`${ach.grade.toUpperCase()}${
                                    ach.xboxGamerscore
                                      ? ` · ${ach.xboxGamerscore}G`
                                      : ' · PS/Steam'
                                  }`}
                                  label={ach.name}
                                  badge={
                                    <RecoveryBadge status={ach.recovery} compact />
                                  }
                                  subtitle={
                                    <span>
                                      {!isSpoilerTrophy && <>{ach.description} </>}
                                      <strong className="text-ink">Tip:</strong>{' '}
                                      <SpoilerText
                                        safeText={ach.spoilerSafeTip ?? ach.roadmapTip}
                                        spoilerText={
                                          isSpoilerTrophy || ach.spoilerSafeTip
                                            ? `${ach.description} ${ach.roadmapTip}`
                                            : undefined
                                        }
                                        spoilerSafe={spoilerSafe}
                                      />
                                    </span>
                                  }
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigate({
                                    view: 'trophies',
                                    subTab: 'trophies',
                                    targetId: ach.id,
                                  })
                                }
                                className="ff10-btn shrink-0 py-1 text-[11px]"
                              >
                                <span>Trophies</span>
                                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </details>
                )}

                {/* Pre-Cutoff / Permanent PONR Gate Card */}
                {step.gate && (
                  <PreCutoffGateCard
                    gate={step.gate}
                    playstyle={playstyle}
                    checked={checked}
                    spoilerSafe={spoilerSafe}
                    evaluation={gateEval}
                    resolveLabel={resolveGateLabel}
                    onToggleChecked={onToggleChecked}
                  />
                )}
              </div>
            </article>
          );
        })
      )}

      {/* Focus Mode Bottom Navigation Bar */}
      {focusMode &&
        !query.trim() &&
        visibleSteps.length === 1 &&
        visibleSteps[0] &&
        (() => {
          const currentFocus = visibleSteps[0];
          const currentIdx = WALKTHROUGH_STEPS.findIndex(
            (s) => s.id === currentFocus.id,
          );
          const prevStep =
            currentIdx > 0 ? WALKTHROUGH_STEPS[currentIdx - 1] : null;
          const nextStep =
            currentIdx >= 0 && currentIdx < WALKTHROUGH_STEPS.length - 1
              ? WALKTHROUGH_STEPS[currentIdx + 1]
              : null;
          const isViewingNonActive =
            Boolean(activeUncheckedStep) &&
            currentFocus.id !== activeUncheckedStep.id;

          return (
            <nav
              aria-label="Focus Mode stop navigation"
              className="ff10-window flex flex-wrap items-center justify-between gap-2 p-3.5"
            >
              <button
                type="button"
                disabled={!prevStep}
                onClick={() => {
                  if (prevStep) jumpFocusToStep(prevStep.id);
                }}
                className="ff10-btn py-1.5 text-xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {prevStep
                    ? `Previous Stop (#${String(prevStep.order).padStart(2, '0')})`
                    : 'First Stop'}
                </span>
              </button>

              {isViewingNonActive && activeUncheckedStep && (
                <button
                  type="button"
                  onClick={() => jumpFocusToStep(null)}
                  className="ff10-btn-secondary py-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Return to Active Stop (#
                    {String(activeUncheckedStep.order).padStart(2, '0')})
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={!nextStep}
                onClick={() => {
                  if (nextStep) jumpFocusToStep(nextStep.id);
                }}
                className="ff10-btn-primary py-1.5 text-xs"
              >
                <span>
                  {nextStep
                    ? `Preview Next Stop (#${String(nextStep.order).padStart(2, '0')})`
                    : 'Final Stop'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </nav>
          );
        })()}
    </div>
  );
}
