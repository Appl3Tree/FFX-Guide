import { useMemo, useRef, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  ShieldAlert,
  Sparkles,
  StickyNote,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../../data/achievementsAndEditions';
import {
  ARENA_CREATIONS,
  CAPTURE_REGIONS,
  DARK_AEONS,
  PENANCE_DOSSIER,
} from '../../data/arenaAndSuperbosses';
import { BESTIARY_META } from '../../data/bestiaryMeta';
import {
  AEONS,
  CELESTIAL_WEAPONS,
  getCrestName,
  getSigilName,
} from '../../data/celestialsAndAeons';
import { ITEMS_META } from '../../data/itemsMeta';
import {
  AL_BHED_PRIMERS,
  JECHT_SPHERES,
  RIKKU_MIXES,
  RONSO_RAGES,
} from '../../data/partyMixesBlitzball';
import {
  evaluateGate,
  getPlaystyleSummary,
  getProgressLabel,
  PLAYSTYLE_META,
  TOTAL_TRACKABLES,
} from '../../data/progressIds';
import { WALKTHROUGH_STEPS } from '../../data/walkthrough';
import { resolveSpoilerText } from '../../lib/spoiler';
import { MAX_NOTES_LENGTH } from '../../lib/storage';
import type {
  NamingPlatform,
  NavigationTarget,
  PlaystyleMode,
  SphereGridMode,
} from '../../types/guide';
import { SpoilerText } from '../SpoilerText';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { PilgrimageRoutePonrSchematic } from '../ui/PilgrimageRoutePonrSchematic';
import { PyreflySphereCrest } from '../ui/PyreflySphereCrest';

export interface FarplaneHubViewProps {
  checked: Record<string, boolean>;
  onToggleChecked: (id: string, value?: boolean) => void;
  playstyle: PlaystyleMode;
  onChangePlaystyle: (mode: PlaystyleMode) => void;
  namingPlatform: NamingPlatform;
  onChangeNamingPlatform: (platform: NamingPlatform) => void;
  sphereGridMode: SphereGridMode;
  onChangeSphereGridMode: (mode: SphereGridMode) => void;
  spoilerSafe: boolean;
  notes: string;
  onUpdateNotes: (notes: string) => void;
  onNavigate: (target: NavigationTarget) => void;
}

const PLAYSTYLE_ORDER: readonly PlaystyleMode[] = ['story', 'platinum', '100%'];

interface CriticalWatchCard {
  readonly id: string;
  readonly title: string;
  readonly cutoff: string;
  readonly ids: readonly string[];
  readonly target: NavigationTarget;
  readonly ctaLabel: string;
}

const CRITICAL_WATCH_CARDS: readonly CriticalWatchCard[] = [
  {
    id: 'watch-permanent-primers',
    title: '4 Permanent Primers (XIX–XXII)',
    cutoff: 'Al Bhed Home (Stop 13) & Bevelle Temple (Stop 14) — 1-Time Areas!',
    ids: ['primer-19', 'primer-20', 'primer-21', 'primer-22'],
    target: { view: 'party', subTab: 'primers', targetId: 'primer-19' },
    ctaLabel: 'Open 26 Al Bhed Primers',
  },
  {
    id: 'watch-wantz-durren',
    title: 'Wantz & Durren Cutoffs',
    cutoff: 'Speak to Wantz on Mt. Gagazet (Stop 17) & hire Durren before "Sin" (Stop 19)',
    ids: ['pickup-wantz-gagazet', 'pickup-durren-blitz'],
    target: { view: 'walkthrough', targetId: 'step-17' },
    ctaLabel: 'Jump to Stop 17 Cutoff',
  },
  {
    id: 'watch-cloister-anima',
    title: '6 Cloister Destruction Spheres → Anima',
    cutoff: 'Missing Besaid or Macalania on Visit 1 triggers Dark Valefor / Dark Shiva!',
    ids: [
      'cloister-besaid',
      'cloister-kilika',
      'cloister-djose',
      'cloister-macalania',
      'cloister-bevelle',
      'cloister-zanarkand',
    ],
    target: { view: 'celestials', subTab: 'aeons', targetId: 'aeon-anima' },
    ctaLabel: 'Open Anima & 8 Aeons',
  },
  {
    id: 'watch-dark-aeon-guards',
    title: 'Dark Aeon Backtrack Guards',
    cutoff: 'Sun Crest (Dark Bahamut), Valefor Energy Blast & Besaid Jecht Sphere (Dark Valefor)',
    ids: ['crest-sun', 'pickup-valefor-energy-blast', 'jecht-02'],
    target: { view: 'walkthrough', targetId: 'step-18' },
    ctaLabel: 'Jump to Sun Crest Trap',
  },
];

const CREST_BY_CHECK_ID = new Map(
  CELESTIAL_WEAPONS.map((w) => [w.crestCheckId, w]),
);
const SIGIL_BY_CHECK_ID = new Map(
  CELESTIAL_WEAPONS.map((w) => [w.sigilCheckId, w]),
);

export function FarplaneHubView({
  checked,
  onToggleChecked,
  playstyle,
  onChangePlaystyle,
  namingPlatform,
  onChangeNamingPlatform,
  sphereGridMode,
  onChangeSphereGridMode,
  spoilerSafe,
  notes,
  onUpdateNotes,
  onNavigate,
}: FarplaneHubViewProps) {
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function handlePlaystyleKeyDown(
    e: KeyboardEvent<HTMLButtonElement>,
    idx: number,
  ) {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % PLAYSTYLE_ORDER.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + PLAYSTYLE_ORDER.length) % PLAYSTYLE_ORDER.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = PLAYSTYLE_ORDER.length - 1;
    }
    if (nextIdx === null) return;
    e.preventDefault();
    const target = PLAYSTYLE_ORDER[nextIdx];
    if (target) {
      onChangePlaystyle(target);
      radioRefs.current[nextIdx]?.focus();
    }
  }

  const summaries = useMemo(
    () => ({
      story: getPlaystyleSummary('story', checked),
      platinum: getPlaystyleSummary('platinum', checked),
      '100%': getPlaystyleSummary('100%', checked),
    }),
    [checked],
  );

  const activeSummary = summaries[playstyle];

  const activeStop = useMemo(
    () =>
      WALKTHROUGH_STEPS.find((s) => !checked[s.checkId]) ??
      WALKTHROUGH_STEPS[WALKTHROUGH_STEPS.length - 1],
    [checked],
  );

  const allStepsCleared = useMemo(
    () => WALKTHROUGH_STEPS.every((s) => checked[s.checkId] === true),
    [checked],
  );

  const nextPonrGate = useMemo(() => {
    for (const step of WALKTHROUGH_STEPS) {
      if (!step.gate) continue;
      const evalRes = evaluateGate(step.gate, playstyle, checked);
      if (!evalRes.isSafe) {
        return { step, gate: step.gate, evalRes };
      }
    }
    return null;
  }, [checked, playstyle]);

  const sectionStats = useMemo(() => {
    const stepsDone = WALKTHROUGH_STEPS.filter(
      (s) => checked[s.checkId] === true,
    ).length;
    const celestialsDone = CELESTIAL_WEAPONS.filter(
      (w) =>
        checked[w.checkId] === true &&
        checked[w.crestCheckId] === true &&
        checked[w.sigilCheckId] === true,
    ).length;
    const aeonsDone = AEONS.filter((a) => checked[a.checkId] === true).length;
    const primersDone = AL_BHED_PRIMERS.filter(
      (p) => checked[p.checkId] === true,
    ).length;
    const jechtDone = JECHT_SPHERES.filter(
      (j) => checked[j.checkId] === true,
    ).length;
    const ragesDone = RONSO_RAGES.filter(
      (r) => checked[r.checkId] === true,
    ).length;
    const capturesDone = CAPTURE_REGIONS.filter(
      (r) => checked[r.checkId] === true,
    ).length;
    const arenaDone = ARENA_CREATIONS.filter(
      (a) => checked[a.checkId] === true,
    ).length;
    const darkDone = DARK_AEONS.filter((d) => checked[d.checkId] === true).length;
    const penanceDone = checked[PENANCE_DOSSIER.checkId] === true;
    const achDone = ACHIEVEMENTS.filter(
      (a) => checked[a.checkId] === true,
    ).length;

    return {
      stepsDone,
      celestialsDone,
      aeonsDone,
      primersDone,
      jechtDone,
      ragesDone,
      capturesDone,
      arenaDone,
      darkDone,
      penanceDone,
      achDone,
    };
  }, [checked]);

  function resolveWatchLabel(id: string): string {
    const crestWeapon = CREST_BY_CHECK_ID.get(id);
    if (crestWeapon) {
      return `${getCrestName(crestWeapon, namingPlatform)} (${crestWeapon.heroName})`;
    }
    const sigilWeapon = SIGIL_BY_CHECK_ID.get(id);
    if (sigilWeapon) {
      return `${getSigilName(sigilWeapon, namingPlatform)} (${sigilWeapon.heroName})`;
    }
    return getProgressLabel(id, spoilerSafe);
  }

  return (
    <div className="space-y-5">
      {/* Hero Spira Pyrefly Command Window */}
      <section className="ff10-window overflow-hidden">
        <div className="ff10-window-header ff10-window-header-hero px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <PyreflySphereCrest className="h-14 w-14 shrink-0" />
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-200">
                  Spira Pyrefly Companion · International &amp; HD Remaster
                </p>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  Final Fantasy X HD · Zero-Missable 100% Guide
                </h1>
              </div>
            </div>

            {activeStop && (
              <button
                type="button"
                onClick={() =>
                  onNavigate({ view: 'walkthrough', targetId: activeStop.id })
                }
                className="ff10-btn-primary px-4 py-2.5 text-sm"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>
                  {allStepsCleared
                    ? 'Review All 26 Stops'
                    : `Resume Stop ${String(activeStop.order).padStart(2, '0')}`}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4 p-5">
          {/* Active Stop Summary + Next PONR / Dark Aeon Gate */}
          <div className="grid gap-4 lg:grid-cols-2">
            {activeStop && (
              <div className="ff10-panel flex flex-col justify-between gap-3 p-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`ff10-pill era-${activeStop.act}`}>
                      {activeStop.act.replace('-', ' ').toUpperCase()}
                    </span>
                    <span className="font-mono text-xs font-bold text-aqua">
                      {allStepsCleared
                        ? 'PILGRIMAGE COMPLETE · 26/26 STOPS'
                        : `ACTIVE STOP #${String(activeStop.order).padStart(2, '0')} OF 26`}
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    <SpoilerText
                      safeText={activeStop.title}
                      spoilerText={activeStop.spoilerTitle}
                      spoilerSafe={spoilerSafe}
                    />
                  </h2>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    <SpoilerText
                      safeText={activeStop.summary}
                      spoilerText={activeStop.spoilerSummary}
                      spoilerSafe={spoilerSafe}
                    />
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t ff10-divider pt-3">
                  <span className="font-mono text-xs text-ink-muted">
                    {activeStop.location}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({ view: 'walkthrough', targetId: activeStop.id })
                    }
                    className="ff10-btn-secondary py-1.5 text-xs"
                  >
                    <span>Open Stop #{String(activeStop.order).padStart(2, '0')}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Next PONR / Dark Aeon Guard Gate Card */}
            {nextPonrGate ? (
              <div
                className={`flex flex-col justify-between gap-3 rounded-lg p-4 ${
                  nextPonrGate.gate.isPermanentPonr
                    ? 'ff10-ponr-card'
                    : 'ff10-gate-pending'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {nextPonrGate.gate.isPermanentPonr ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#be123c] px-2.5 py-0.5 text-xs font-bold text-white">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Next Point of No Return</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-800 px-2.5 py-0.5 text-xs font-bold text-white dark:bg-amber-300 dark:text-slate-950">
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>NEXT DARK AEON / GUARD GATE</span>
                      </span>
                    )}
                    <span className="font-mono text-xs font-bold text-ink">
                      Stop #{String(nextPonrGate.step.order).padStart(2, '0')} ·{' '}
                      {nextPonrGate.evalRes.remainingIds.length} Remaining
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    {resolveSpoilerText(
                      nextPonrGate.gate.title,
                      nextPonrGate.gate.spoilerTitle,
                      spoilerSafe,
                      false,
                    )}
                  </h2>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    <SpoilerText
                      safeText={nextPonrGate.gate.warning}
                      spoilerText={nextPonrGate.gate.spoilerWarning}
                      spoilerSafe={spoilerSafe}
                    />
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t ff10-divider pt-3">
                  <span className="font-mono text-xs text-ink-secondary">
                    {nextPonrGate.evalRes.completedIds.length}/
                    {nextPonrGate.evalRes.totalScoped} gate checks cleared
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        view: 'walkthrough',
                        targetId: nextPonrGate.step.id,
                      })
                    }
                    className="ff10-btn-danger py-1.5 text-xs"
                  >
                    <span>Inspect Gate</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="ff10-gate-safe flex flex-col justify-between gap-3 rounded-lg p-4">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-2.5 py-0.5 text-xs font-bold text-white dark:bg-cyan-400 dark:text-slate-950">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>ALL 10 GUARD GATES CLEARED</span>
                  </span>
                  <h2 className="font-display text-lg font-bold text-ink">
                    Zero Permanent Missables &amp; Zero Dark Aeon Traps Remaining
                  </h2>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    Every one-time Al Bhed Primer, Wantz &amp; Durren flag, Cloister Destruction
                    Sphere, Sun Crest chest, and Dark Aeon guard check is safely secured.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Playstyle Radiogroup Selector + Live Overall Meter */}
          <div className="ff10-panel-muted space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-aqua">
                  Playstyle Completion Target
                </h2>
                <p className="text-xs text-ink-muted">
                  Switch scopes any time — your checklist never loses items.
                </p>
              </div>
              <div className="text-right font-mono text-xs">
                <span className="font-bold text-ink">
                  {activeSummary.completed} / {activeSummary.total} ({activeSummary.percent}%)
                </span>
                <span className="ml-2 text-ink-muted">
                  · All Objectives: {summaries['100%'].completed}/{TOTAL_TRACKABLES}
                </span>
              </div>
            </div>

            <progress
              className="ff10-progress"
              value={activeSummary.completed}
              max={Math.max(activeSummary.total, 1)}
              aria-label={`${PLAYSTYLE_META[playstyle].label} completion progress`}
            />

            <div
              role="radiogroup"
              aria-label="Select playthrough completion scope"
              className="grid gap-2.5 md:grid-cols-3"
            >
              {PLAYSTYLE_ORDER.map((mode, idx) => {
                const meta = PLAYSTYLE_META[mode];
                const sum = summaries[mode];
                const selected = playstyle === mode;
                return (
                  <button
                    key={mode}
                    ref={(el) => {
                      radioRefs.current[idx] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => onChangePlaystyle(mode)}
                    onKeyDown={(e) => handlePlaystyleKeyDown(e, idx)}
                    className={`flex flex-col gap-1.5 rounded-md border p-3 text-left transition-colors ${
                      selected
                        ? 'border-teal-700 bg-teal-500/15 dark:border-cyan-400 dark:bg-cyan-500/20'
                        : 'ff10-panel hover:border-sky-900/70 dark:hover:border-cyan-300/75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-ink">
                        {meta.label}
                      </span>
                      <span className="font-mono text-xs font-bold text-aqua">
                        {sum.completed}/{sum.total}
                      </span>
                    </div>
                    <p className="text-xs leading-snug text-ink-secondary">
                      {meta.tagline}
                    </p>
                    <progress
                      className="ff10-progress ff10-progress-sm"
                      value={sum.completed}
                      max={Math.max(sum.total, 1)}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Platform Crest/Sigil Naming & Sphere Grid Selectors */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Crest & Sigil Naming Toggle */}
            <div className="ff10-panel space-y-2.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-pyrefly">
                    Crest &amp; Sigil Naming Edition
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    5 of 7 Heroes swap Roman vs. Wu Xing planet names between PS/Steam and
                    Xbox/Switch!
                  </p>
                </div>
                <span className="ff10-pill ff10-pill-celestial">
                  {namingPlatform === 'ps-steam' ? 'PS / Steam' : 'Xbox / Switch'}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={namingPlatform === 'ps-steam'}
                  onClick={() => onChangeNamingPlatform('ps-steam')}
                  className={
                    namingPlatform === 'ps-steam'
                      ? 'ff10-btn-primary py-1.5 text-xs'
                      : 'ff10-btn py-1.5 text-xs'
                  }
                >
                  PS / Steam (Roman: Jupiter · Venus · Saturn · Mars · Mercury)
                </button>
                <button
                  type="button"
                  aria-pressed={namingPlatform === 'xbox-switch'}
                  onClick={() => onChangeNamingPlatform('xbox-switch')}
                  className={
                    namingPlatform === 'xbox-switch'
                      ? 'ff10-btn-primary py-1.5 text-xs'
                      : 'ff10-btn py-1.5 text-xs'
                  }
                >
                  Xbox / Switch (Wu Xing: Mercury · Mars · Jupiter · Saturn · Venus)
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] font-mono text-ink-secondary">
                {CELESTIAL_WEAPONS.slice(2).map((w) => (
                  <span key={w.id} className="ff10-pill ff10-pill-sphere">
                    {w.heroName}: {getCrestName(w, namingPlatform).replace(' Crest', '')}
                  </span>
                ))}
              </div>
            </div>

            {/* Sphere Grid Mode Selector */}
            <div className="ff10-panel space-y-2.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-aqua">
                    Sphere Grid Selection
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    Syncs node counts across the Sphere Grid schematic and stat-maxing tables.
                  </p>
                </div>
                <span className="ff10-pill ff10-pill-aqua">
                  {sphereGridMode === 'standard' ? '860 / 775 Nodes' : '805 / 720 Nodes'}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={sphereGridMode === 'standard'}
                  onClick={() => onChangeSphereGridMode('standard')}
                  className={
                    sphereGridMode === 'standard'
                      ? 'ff10-btn-primary py-1.5 text-xs'
                      : 'ff10-btn py-1.5 text-xs'
                  }
                >
                  Standard Grid (860 total · 775 editable)
                </button>
                <button
                  type="button"
                  aria-pressed={sphereGridMode === 'expert'}
                  onClick={() => onChangeSphereGridMode('expert')}
                  className={
                    sphereGridMode === 'expert'
                      ? 'ff10-btn-primary py-1.5 text-xs'
                      : 'ff10-btn py-1.5 text-xs'
                  }
                >
                  Expert Grid (805 total · 720 editable)
                </button>
              </div>

              <p className="text-xs text-ink-muted">
                {sphereGridMode === 'standard'
                  ? 'Standard Grid maximizes endgame stat headroom (55 more nodes than Expert) and guides classic hero roles.'
                  : 'Expert Grid enables early cross-classing (Kimahri Steal, Yuna Black Magic) and trims 55 nodes off Perfect Sphere Master.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Critical Missable & Dark Aeon Watch Cards */}
      <section className="ff10-window overflow-hidden">
        <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-rose-300" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-white">
              Critical Missable &amp; Dark Aeon Watchlist
            </h2>
          </div>
          <span className="font-mono text-xs text-cyan-200">
            Live Quick-Check Controls
          </span>
        </div>

        <div className="grid gap-4 p-5 md:grid-cols-2">
          {CRITICAL_WATCH_CARDS.map((card) => {
            const clearedCount = card.ids.filter((id) => checked[id] === true).length;
            const allClear = clearedCount === card.ids.length;
            return (
              <div
                key={card.id}
                className={`flex flex-col justify-between gap-3 rounded-lg p-4 ${
                  allClear ? 'ff10-gate-safe' : 'ff10-panel'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-ink">
                        {card.title}
                      </h3>
                      <p className="text-xs text-ink-secondary">{card.cutoff}</p>
                    </div>
                    <span
                      className={`ff10-pill shrink-0 ${
                        allClear ? 'recovery-revisitable' : 'recovery-permanent-missable'
                      }`}
                    >
                      {clearedCount}/{card.ids.length}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {card.ids.map((id) => (
                      <CheckBoxRow
                        key={id}
                        id={`hub-watch-${card.id}-${id}`}
                        checked={checked[id] === true}
                        onToggle={() => onToggleChecked(id)}
                        label={resolveWatchLabel(id)}
                        compact
                      />
                    ))}
                  </div>
                </div>

                <div className="flex justify-end border-t ff10-divider pt-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate(card.target)}
                    className="ff10-btn py-1 text-xs"
                  >
                    <span>{card.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Spira Pilgrimage Route & 10 PONR / Dark Aeon Schematic */}
      <section className="ff10-window overflow-hidden">
        <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-cyan-300" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-white">
              Pilgrimage Route &amp; 10 PONR / Dark Aeon Guard Schematic
            </h2>
          </div>
          <span className="font-mono text-xs text-cyan-200">
            Click any Act or Gate card to jump straight to that Walkthrough stop
          </span>
        </div>
        <div className="p-4">
          <PilgrimageRoutePonrSchematic
            checked={checked}
            playstyle={playstyle}
            spoilerSafe={spoilerSafe}
            onJumpToStep={(stepId) =>
              onNavigate({ view: 'walkthrough', targetId: stepId })
            }
          />
        </div>
      </section>

      {/* 6 Section Command Cards */}
      <section aria-label="Guide sections overview" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate({ view: 'walkthrough' })}
          className="ff10-window flex flex-col justify-between gap-3 p-4 text-left transition-colors hover:border-cyan-400"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
                <Compass className="h-4 w-4 text-aqua" aria-hidden="true" />
                <span>Pilgrimage Walkthrough</span>
              </span>
              <span className="font-mono text-xs font-bold text-aqua">
                {sectionStats.stepsDone}/{WALKTHROUGH_STEPS.length}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              26 chronological stops across Acts 1–3 with Focus Mode, all 6 Cloisters of Trials,
              inline shops, boss tactics, and 10 missable &amp; Dark Aeon gates.
            </p>
          </div>
          <progress
            className="ff10-progress ff10-progress-sm"
            value={sectionStats.stepsDone}
            max={WALKTHROUGH_STEPS.length}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ view: 'celestials' })}
          className="ff10-window flex flex-col justify-between gap-3 p-4 text-left transition-colors hover:border-cyan-400"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
                <Sparkles className="h-4 w-4 text-pyrefly" aria-hidden="true" />
                <span>Celestials, Aeons &amp; Grid</span>
              </span>
              <span className="font-mono text-xs font-bold text-pyrefly">
                {sectionStats.celestialsDone}/7 · {sectionStats.aeonsDone}/8
              </span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              Celestial Mirror quest, 7 Celestial Weapons with live Roman/Wu Xing Crest &amp; Sigil
              names, 8 Aeons &amp; Yojimbo Zanmato math, plus Don Tonberry AP &amp; stat-maxing.
            </p>
          </div>
          <progress
            className="ff10-progress ff10-progress-sm ff10-progress-pyrefly"
            value={sectionStats.celestialsDone + sectionStats.aeonsDone}
            max={15}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ view: 'party' })}
          className="ff10-window flex flex-col justify-between gap-3 p-4 text-left transition-colors hover:border-cyan-400"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
                <Users className="h-4 w-4 text-aqua" aria-hidden="true" />
                <span>Party, Mixes &amp; Primers</span>
              </span>
              <span className="font-mono text-xs font-bold text-aqua">
                {sectionStats.primersDone}/26 · {sectionStats.ragesDone}/12
              </span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              7 Heroes, 17 Overdrive Modes, {sectionStats.jechtDone}/10 Jecht Spheres, 12 Ronso
              Rages, searchable {RIKKU_MIXES.length} Rikku Mixes, 26 Al Bhed Primers, and Blitzball
              recruits.
            </p>
          </div>
          <progress
            className="ff10-progress ff10-progress-sm"
            value={sectionStats.primersDone + sectionStats.jechtDone + sectionStats.ragesDone}
            max={48}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ view: 'arena' })}
          className="ff10-window flex flex-col justify-between gap-3 p-4 text-left transition-colors hover:border-cyan-400"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
                <Swords className="h-4 w-4 text-ponr" aria-hidden="true" />
                <span>Arena, Dark Aeons &amp; Penance</span>
              </span>
              <span className="font-mono text-xs font-bold text-aqua">
                {sectionStats.capturesDone}/13 · {sectionStats.darkDone}/8
              </span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              102 fiend captures across 13 regions, {sectionStats.arenaDone}/35 Arena Creations,
              all 8 Dark Aeon strategies, and Penance ({sectionStats.penanceDone ? 'Defeated' : '12M HP'}).
            </p>
          </div>
          <progress
            className="ff10-progress ff10-progress-sm"
            value={sectionStats.capturesDone + sectionStats.arenaDone + sectionStats.darkDone + (sectionStats.penanceDone ? 1 : 0)}
            max={57}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ view: 'codex' })}
          className="ff10-window flex flex-col justify-between gap-3 p-4 text-left transition-colors hover:border-cyan-400"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
                <BookOpen className="h-4 w-4 text-aqua" aria-hidden="true" />
                <span>Bestiary, Items &amp; Shops</span>
              </span>
              <span className="font-mono text-xs font-bold text-aqua">
                {BESTIARY_META.totalEntries} · {ITEMS_META.totalEntries}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              {BESTIARY_META.totalEntries} fiends &amp; bosses ({BESTIARY_META.bribeCount} bribes),{' '}
              {ITEMS_META.totalEntries} items &amp; spheres, 127 Auto-Abilities (25 curated
              endgame), full Spira shop directory, O’aka XXIII tiers, Wantz 4-slot shop, and
              Omega Ruins 12 chests.
            </p>
          </div>
          <span className="font-mono text-[11px] font-semibold text-aqua">
            Open Codex &amp; Spira Shops →
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ view: 'trophies' })}
          className="ff10-window flex flex-col justify-between gap-3 p-4 text-left transition-colors hover:border-cyan-400"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
                <Trophy className="h-4 w-4 text-pyrefly" aria-hidden="true" />
                <span>34 Trophies &amp; Editions</span>
              </span>
              <span className="font-mono text-xs font-bold text-pyrefly">
                {sectionStats.achDone}/{ACHIEVEMENTS.length}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              Full 34 PS/Steam Trophy checklist (1P / 5G / 8S / 20B), Xbox 33 (495G) &amp; Switch
              matrix, Wu Xing table, and Steam F1–F5 achievement-safe boosters.
            </p>
          </div>
          <progress
            className="ff10-progress ff10-progress-sm ff10-progress-pyrefly"
            value={sectionStats.achDone}
            max={ACHIEVEMENTS.length}
            aria-hidden="true"
          />
        </button>
      </section>

      {/* Run Scratchpad Notes */}
      <section className="ff10-window overflow-hidden">
        <div className="ff10-window-header flex items-center justify-between gap-2 px-5 py-3">
          <div className="flex items-center gap-2">
            <StickyNote className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-white">
              Pilgrimage Scratchpad Notes
            </h2>
          </div>
          <span className="font-mono text-xs text-cyan-200">
            {notes.length} / {MAX_NOTES_LENGTH.toLocaleString('en-US')} chars
          </span>
        </div>
        <div className="p-4">
          <label htmlFor="hub-scratchpad" className="sr-only">
            Pilgrimage run notes
          </label>
          <textarea
            id="hub-scratchpad"
            rows={4}
            maxLength={MAX_NOTES_LENGTH}
            value={notes}
            onChange={(e) => onUpdateNotes(e.target.value)}
            placeholder="Track O’aka donations, current Lightning Dodge streak, remaining region captures, or Blitzball contract turns..."
            className="ff10-input resize-y font-sans text-sm"
          />
        </div>
      </section>
    </div>
  );
}
