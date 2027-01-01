import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calculator,
  ChevronDown,
  Coins,
  Grid,
  Search,
  Shield,
  Sparkles,
} from 'lucide-react';
import {
  ARENA_DROP_ODDS_NOTE,
  ARENA_SPHERE_FARMERS,
  BRIBE_EFFICIENCY_TABLE,
  BRIBE_MECHANICS,
  CLEAR_SPHERE_UNLOCK_NOTE,
  CLEAR_SPHERE_USAGE_NOTE,
  ENDGAME_ARMOR_LOADOUTS,
  LUCK_AND_AGILITY_THRESHOLDS,
  SPHERE_GRID_SPECS,
  STAT_MAX_PRESETS,
  computePresetFarmingPlan,
  type BribeRecommendation,
  type SphereGridVariantKey,
  type StatMaxPresetId,
} from '../../data/statMaxAndBribePlanner';
import { useTargetHighlight } from '../../hooks/useTargetHighlight';
import type { NavigationTarget, SphereGridMode } from '../../types/guide';

export interface StatMaxAndBribePanelProps {
  sphereGridMode: SphereGridMode;
  onChangeSphereGridMode: (mode: SphereGridMode) => void;
  onNavigate: (target: NavigationTarget) => void;
  targetId?: string;
  navNonce?: number;
}

type BribeMode = '10x' | '25x';
type BribeFilter = 'all' | 'bribe-best' | 'unlock-first' | 'bribe-only' | 'skip-bribe';

const RECOMMENDATION_META: Record<
  BribeRecommendation,
  { readonly label: string; readonly pillClass: string }
> = {
  'bribe-best': { label: 'Best Bribe Buy', pillClass: 'ff10-pill-aqua' },
  'unlock-first': { label: 'Grab Free Unlock 1st', pillClass: 'ff10-pill-celestial' },
  'bribe-only': { label: 'Bribe-Only Farm', pillClass: 'ff10-pill-sphere' },
  'skip-bribe': { label: 'Skip Bribe (Cheaper)', pillClass: 'recovery-permanent-missable' },
  'steal-only': { label: 'Cannot Bribe (Steal)', pillClass: 'ff10-pill-sphere' },
};

function formatGil(value: number | null): string {
  if (value == null) return '—';
  return `${value.toLocaleString()} Gil`;
}

export function StatMaxAndBribePanel({
  sphereGridMode,
  onChangeSphereGridMode,
  onNavigate,
  targetId,
  navNonce,
}: StatMaxAndBribePanelProps) {
  const [presetId, setPresetId] = useState<StatMaxPresetId>('hp-9999-balanced');
  const [bribeMode, setBribeMode] = useState<BribeMode>('25x');
  const [bribeFilter, setBribeFilter] = useState<BribeFilter>('all');
  const [bribeQuery, setBribeQuery] = useState('');
  const [gilLoopOpen, setGilLoopOpen] = useState(
    () => targetId === 'arena-kilika-gil-loop',
  );

  useEffect(() => {
    if (targetId === 'arena-kilika-gil-loop') {
      setGilLoopOpen(true);
    } else if (targetId === 'bribe-planner') {
      setBribeFilter('all');
      setBribeQuery('');
    }
  }, [targetId, navNonce]);

  useTargetHighlight(
    targetId,
    navNonce,
    targetId !== 'arena-kilika-gil-loop' || gilLoopOpen,
  );

  const gridKeys: readonly SphereGridVariantKey[] = ['standard', 'expert'];

  const grid = SPHERE_GRID_SPECS[sphereGridMode];
  const preset =
    STAT_MAX_PRESETS.find((entry) => entry.id === presetId) ?? STAT_MAX_PRESETS[0];

  const plan = useMemo(
    () => computePresetFarmingPlan(grid, preset),
    [grid, preset],
  );

  const filteredBribes = useMemo(() => {
    const q = bribeQuery.trim().toLowerCase();
    return BRIBE_EFFICIENCY_TABLE.filter((entry) => {
      if (bribeFilter === 'skip-bribe') {
        if (entry.recommendation !== 'skip-bribe' && entry.recommendation !== 'steal-only') {
          return false;
        }
      } else if (bribeFilter !== 'all' && entry.recommendation !== bribeFilter) {
        return false;
      }
      if (!q) return true;
      return [
        entry.itemName,
        entry.usedFor,
        entry.primaryTarget,
        entry.secondaryTargetNote ?? '',
        entry.cheaperAlternative,
        entry.missableNote ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [bribeFilter, bribeQuery]);

  return (
    <div className="space-y-5">
      {/* 1. Standard vs. Expert Sphere Grid Math & Build Budget Planner */}
      <section
        id="stat-max-planner"
        className="ff10-window scroll-mt-36 overflow-hidden lg:scroll-mt-24"
      >
        <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Calculator className="h-5 w-5 shrink-0 text-cyan-300" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Sphere Grid Stat-Maxing Planner (Standard vs. Expert)
              </h2>
              <p className="text-xs text-sky-100">
                Exact node counts, Clear Sphere rules, and Arena stat-sphere farming targets
              </p>
            </div>
          </div>
          <div
            role="group"
            aria-label="Choose Sphere Grid layout"
            className="flex flex-wrap gap-1.5"
          >
            {gridKeys.map((key) => {
              const spec = SPHERE_GRID_SPECS[key];
              const selected = sphereGridMode === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChangeSphereGridMode(key)}
                  className={
                    selected
                      ? 'ff10-btn-primary py-1 text-xs'
                      : 'ff10-btn py-1 text-xs'
                  }
                >
                  {key === 'standard' ? 'Standard' : 'Expert'} ({spec.editableNodes} editable)
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 p-4 text-xs">
          {/* Active Grid Breakdown */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="ff10-panel-muted p-3">
              <div className="font-mono text-[10px] uppercase text-ink-muted">Total Usable Nodes</div>
              <div className="mt-1 font-display text-lg font-bold text-ink">
                {grid.totalNodes}
              </div>
              <p className="mt-0.5 text-[11px] text-ink-secondary">
                {grid.editableNodes} editable + {grid.abilityNodes} fixed Ability nodes
              </p>
            </div>
            <div className="ff10-panel-muted p-3">
              <div className="font-mono text-[10px] uppercase text-ink-muted">Initial Layout</div>
              <div className="mt-1 font-display text-lg font-bold text-ink">
                {grid.nativeStatNodes} / {grid.emptyNodes}
              </div>
              <p className="mt-0.5 text-[11px] text-ink-secondary">
                {grid.nativeStatNodes} native stat + {grid.emptyNodes} empty nodes
              </p>
            </div>
            <div className="ff10-panel-muted p-3">
              <div className="font-mono text-[10px] uppercase text-ink-muted">Lock Spheres ({grid.lockNodes})</div>
              <div className="mt-1 font-mono text-sm font-bold text-aqua">
                Lv1:{grid.locks.lv1} · Lv2:{grid.locks.lv2} · Lv3:{grid.locks.lv3} · Lv4:{grid.locks.lv4}
              </div>
              <p className="mt-0.5 text-[11px] text-ink-secondary">
                All locks turn into usable empty nodes once opened
              </p>
            </div>
            <div className="ff10-panel-muted p-3">
              <div className="font-mono text-[10px] uppercase text-ink-muted">
                {plan.capacityLabel}
              </div>
              <div className="mt-1 font-display text-lg font-bold text-pyrefly">
                {plan.usedNodes} / {plan.capacityNodes}
              </div>
              <p className="mt-0.5 text-[11px] text-ink-secondary">
                {plan.remainingNodes} spare slot{plan.remainingNodes === 1 ? '' : 's'} remaining
              </p>
            </div>
          </div>

          <p className="text-ink-secondary leading-relaxed">
            <strong className="text-ink">{grid.label}:</strong> {grid.note}
          </p>

          {/* Build Preset Selector */}
          <div className="space-y-2">
            <div className="font-mono text-[11px] font-bold uppercase text-ink-muted">
              Choose Stat-Maxing Build Preset
            </div>
            <div
              role="group"
              aria-label="Stat-maxing build presets"
              className="flex flex-wrap gap-2"
            >
              {STAT_MAX_PRESETS.map((entry) => {
                const active = entry.id === preset.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPresetId(entry.id)}
                    className={
                      active
                        ? 'ff10-btn-primary py-1.5 text-xs'
                        : 'ff10-btn py-1.5 text-xs'
                    }
                  >
                    {entry.shortLabel}
                    {entry.recommended ? ' ★' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preset Budget Banner */}
          <div className="ff10-panel-muted space-y-2 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm text-ink">{preset.name}</strong>
              <span
                className={`ff10-pill ${
                  preset.requiresClearSpheres
                    ? 'ff10-pill-celestial'
                    : 'ff10-pill-aqua'
                }`}
              >
                {preset.requiresClearSpheres
                  ? 'Clear Spheres Required'
                  : '0 Clear Spheres Required'}
              </span>
            </div>
            <p className="text-ink-secondary leading-relaxed">{preset.summary}</p>
            <progress
              className="ff10-progress"
              value={plan.usedNodes}
              max={plan.capacityNodes}
              aria-label={`${plan.capacityLabel}: ${plan.usedNodes} of ${plan.capacityNodes}`}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
              <span>
                <strong className="text-ink">{plan.totalNewSpheresToFarm}</strong> new purple
                spheres to farm on {sphereGridMode === 'standard' ? 'Standard' : 'Expert'}
                {preset.requiresClearSpheres
                  ? ` (${preset.totalTargetNodes} total max-value nodes)`
                  : ' (keeping all native stat nodes intact)'}
              </span>
              <span>
                <strong className="text-ink">{plan.remainingNodes}</strong> spare slot
                {plan.remainingNodes === 1 ? '' : 's'} left
              </span>
            </div>
            <p className="text-[11px] text-ink-secondary">
              <strong className="text-pyrefly">Clear Sphere Rule:</strong>{' '}
              {preset.clearSphereNote} {CLEAR_SPHERE_UNLOCK_NOTE}
            </p>
          </div>

          {/* Per-Stat Node Target Grid */}
          <div className="grid gap-2.5 md:grid-cols-2">
            {preset.rows.map((row) => {
              const computed = plan.rowsByKey[row.statKey];
              return (
                <article
                  key={row.statKey}
                  className="ff10-panel flex flex-col justify-between gap-2 p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm text-ink">{row.stat}</strong>
                        <span className="ff10-pill ff10-pill-sphere font-mono">
                          Target {row.targetLabel}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-aqua">
                        {computed.nativeContributionNote}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          view: 'arena',
                          subTab: 'creations',
                          targetId: row.arenaCreationId,
                        })
                      }
                      className="ff10-btn shrink-0 px-2 py-1 text-[11px]"
                    >
                      {row.farmerName}
                      <ArrowUpRight className="ml-1 inline h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-ink-secondary leading-relaxed">{row.whyTarget}</p>
                  {row.activationSphereNote && (
                    <p className="text-[11px] text-pyrefly">{row.activationSphereNote}</p>
                  )}
                </article>
              );
            })}
          </div>
          <p className="text-[11px] text-ink-muted">{CLEAR_SPHERE_USAGE_NOTE}</p>
        </div>
      </section>

      {/* 2. Collapsible Agility / Luck Thresholds */}
      <details className="ff10-details ff10-window overflow-hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-5 py-3.5 font-display text-base font-bold text-ink">
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-aqua" aria-hidden="true" />
            Exact Agility (170) &amp; Luck / Evasion (85–230 / 290) Thresholds
          </span>
          <ChevronDown className="ff10-details-chevron h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        </summary>
        <div className="grid gap-3 p-4 text-xs md:grid-cols-2">
          {LUCK_AND_AGILITY_THRESHOLDS.map((entry) => (
            <article key={entry.id} className="ff10-panel-muted space-y-1.5 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-sm text-ink">
                  {entry.stat}: {entry.valueLabel}
                </strong>
                <span className="ff10-pill ff10-pill-celestial">{entry.benchmarkFoe}</span>
              </div>
              <p className="font-semibold text-aqua">{entry.effect}</p>
              <p className="text-ink-secondary leading-relaxed">{entry.detail}</p>
            </article>
          ))}
        </div>
      </details>

      {/* 3. Collapsible Endgame Armor Loadouts */}
      <details className="ff10-details ff10-window overflow-hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-5 py-3.5 font-display text-base font-bold text-ink">
          <span className="inline-flex items-center gap-2">
            <Shield className="h-4 w-4 shrink-0 text-pyrefly" aria-hidden="true" />
            Endgame 4-Slot Armor Loadouts (Why 9,999 HP Beats 99,999 HP)
          </span>
          <ChevronDown className="ff10-details-chevron h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        </summary>
        <div className="grid gap-3 p-4 text-xs lg:grid-cols-3">
          {ENDGAME_ARMOR_LOADOUTS.map((loadout) => (
            <article key={loadout.id} className="ff10-panel-muted flex flex-col gap-2 p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <strong className="text-sm text-ink">{loadout.name}</strong>
                <span
                  className={`ff10-pill ${
                    loadout.recommended ? 'ff10-pill-aqua' : 'ff10-pill-sphere'
                  }`}
                >
                  {loadout.hpTier}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {loadout.slots.map((slot) => (
                  <span key={slot} className="ff10-pill ff10-pill-celestial">
                    {slot}
                  </span>
                ))}
              </div>
              <p className="text-ink-secondary">
                <strong className="text-ink">Best For:</strong> {loadout.bestFor}
              </p>
              <p className="text-ink-secondary leading-relaxed">{loadout.whyItWorks}</p>
              <ul className="ff10-divider mt-auto space-y-1 pt-2 text-[11px] text-ink-secondary">
                {loadout.customizeMaterials.map((mat) => (
                  <li key={`${loadout.id}-${mat.ability}`}>
                    <strong className="text-ink">{mat.ability}:</strong> {mat.quantity}×{' '}
                    {mat.item} <span className="text-ink-muted">({mat.sourceHint})</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </details>

      {/* 4. Collapsible Arena Stat-Sphere, AP & Kilika / One-Eye / Mimic Gil Farms */}
      <details
        id="arena-kilika-gil-loop"
        open={gilLoopOpen}
        onToggle={(e) => setGilLoopOpen(e.currentTarget.open)}
        className="ff10-details ff10-window scroll-mt-36 overflow-hidden lg:scroll-mt-24"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-5 py-3.5 font-display text-base font-bold text-ink">
          <span className="inline-flex items-center gap-2">
            <Grid className="h-4 w-4 shrink-0 text-aqua" aria-hidden="true" />
            Monster Arena Sphere, AP &amp; Gil Farming Loop (Kilika Armor, One-Eye, Mimic)
          </span>
          <ChevronDown className="ff10-details-chevron h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        </summary>
        <div className="space-y-3 p-4 text-xs">
          <p className="text-ink-secondary">{ARENA_DROP_ODDS_NOTE}</p>
          <div className="grid gap-3 md:grid-cols-2">
            {ARENA_SPHERE_FARMERS.map((farm) => (
              <article key={farm.id} className="ff10-panel-muted space-y-1.5 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <strong className="text-sm text-ink">{farm.resourceName}</strong>
                    <p className="font-mono text-[11px] text-aqua">
                      {farm.farmerName} · {farm.arenaClass}
                    </p>
                  </div>
                  {farm.arenaCreationId ? (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          view: 'arena',
                          subTab: 'creations',
                          targetId: farm.arenaCreationId,
                        })
                      }
                      className="ff10-btn shrink-0 px-2 py-1 text-[11px]"
                    >
                      Open Arena
                      <ArrowUpRight className="ml-1 inline h-3 w-3" aria-hidden="true" />
                    </button>
                  ) : farm.enemyId ? (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          view: 'codex',
                          subTab: 'bestiary',
                          targetId: farm.enemyId,
                        })
                      }
                      className="ff10-btn shrink-0 px-2 py-1 text-[11px]"
                    >
                      Bestiary
                      <ArrowUpRight className="ml-1 inline h-3 w-3" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                <p className="text-ink-secondary">
                  <strong className="text-ink">Unlock:</strong> {farm.unlockCondition}
                </p>
                <p className="text-ink-secondary">
                  <strong className="text-pyrefly">Yield:</strong> {farm.yieldSummary}
                </p>
                <p className="text-ink-secondary leading-relaxed">{farm.quickTactic}</p>
                {farm.jumpstarts && farm.jumpstarts.length > 0 && (
                  <ul className="ff10-divider space-y-1 pt-2 text-[11px] text-ink-secondary">
                    {farm.jumpstarts.map((j) => (
                      <li key={j.label} className="flex flex-wrap items-center justify-between gap-1.5">
                        <span>
                          <strong className="text-ink">{j.label}:</strong> {j.rewardSource} →{' '}
                          {j.abilityCustomized} (sells {j.sellPriceGil.toLocaleString()} Gil each)
                        </span>
                        {j.arenaCreationId && (
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({
                                view: 'arena',
                                subTab: 'creations',
                                targetId: j.arenaCreationId,
                              })
                            }
                            className="ff10-btn shrink-0 px-1.5 py-0.5 text-[10px]"
                          >
                            Arena
                            <ArrowUpRight className="ml-0.5 inline h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </div>
      </details>

      {/* 5. Bribe & Steal Efficiency Table (24 Key Customization & Sphere Items) */}
      <section
        id="bribe-planner"
        className="ff10-window scroll-mt-36 overflow-hidden lg:scroll-mt-24"
      >
        <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Coins className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Bribe &amp; Steal Efficiency Table ({BRIBE_EFFICIENCY_TABLE.length} Key Items)
              </h2>
              <p className="text-xs text-sky-100">
                Compare 10× Max HP budget bribes (+1-Gil follow-up) vs. 25× guaranteed one-shots &amp;
                free Arena rewards
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Bribe pricing tier"
            className="flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              aria-pressed={bribeMode === '25x'}
              onClick={() => setBribeMode('25x')}
              className={bribeMode === '25x' ? 'ff10-btn-primary py-1 text-xs' : 'ff10-btn py-1 text-xs'}
            >
              25× One-Shot (100%)
            </button>
            <button
              type="button"
              aria-pressed={bribeMode === '10x'}
              onClick={() => setBribeMode('10x')}
              className={bribeMode === '10x' ? 'ff10-btn-primary py-1 text-xs' : 'ff10-btn py-1 text-xs'}
            >
              10× Budget + 1-Gil Trick
            </button>
          </div>
        </div>

        <div className="space-y-4 p-4 text-xs">
          {/* Bribe Formula Summary */}
          <div className="ff10-panel-muted space-y-2 p-3.5">
            <p className="font-semibold text-ink">{BRIBE_MECHANICS.headline}</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {BRIBE_MECHANICS.successLadder.map((tier) => (
                <div key={tier.label} className="ff10-panel p-2">
                  <div className="font-mono text-xs font-bold text-aqua">
                    {tier.label} → {tier.successPercent}%
                  </div>
                  <p className="mt-0.5 text-[11px] text-ink-secondary">{tier.note}</p>
                </div>
              ))}
            </div>
            <p className="text-ink-secondary leading-relaxed">
              <strong className="text-pyrefly">Cumulative 1-Gil Trick:</strong>{' '}
              {BRIBE_MECHANICS.cumulativeOneGilTrick}
            </p>
            <p className="text-[11px] text-ink-muted leading-relaxed">
              {BRIBE_MECHANICS.versionSplitNote} {BRIBE_MECHANICS.yieldVarianceNote}{' '}
              {BRIBE_MECHANICS.sleepTrapNote} {BRIBE_MECHANICS.maxGilCapNote}
            </p>
          </div>

          {/* Filters & Search */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['all', `All (${BRIBE_EFFICIENCY_TABLE.length})`],
                ['bribe-best', 'Best Bribe Buys'],
                ['unlock-first', 'Free Unlock 1st'],
                ['bribe-only', 'Bribe-Only Spheres'],
                ['skip-bribe', 'Skip Bribe / Steal'],
              ] as const
            ).map(([filterKey, label]) => (
              <button
                key={filterKey}
                type="button"
                aria-pressed={bribeFilter === filterKey}
                onClick={() => setBribeFilter(filterKey)}
                className={
                  bribeFilter === filterKey
                    ? 'ff10-btn-primary py-1.5 text-xs'
                    : 'ff10-btn py-1.5 text-xs'
                }
              >
                {label}
              </button>
            ))}

            <div className="relative min-w-[200px] flex-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={bribeQuery}
                onChange={(e) => setBribeQuery(e.target.value)}
                placeholder="Search item, Auto-Ability, or fiend (e.g. Chocobo Wing, Ghost, Lv. 4)..."
                aria-label="Filter Bribe efficiency table"
                className="ff10-input py-1.5 pl-8 text-xs"
              />
            </div>
          </div>

          {/* Responsive Bribe Cards */}
          <div className="grid gap-3 lg:grid-cols-2">
            {filteredBribes.map((entry) => {
              const rec = RECOMMENDATION_META[entry.recommendation];
              const cost = bribeMode === '10x' ? entry.cost10xGil : entry.cost25xGil;
              const avgYield = bribeMode === '10x' ? entry.avgYield10x : entry.avgYield25x;
              const gilPerItem =
                bribeMode === '10x' ? entry.gilPerItem10x : entry.gilPerItem25x;

              return (
                <article
                  key={entry.id}
                  className="ff10-panel flex flex-col gap-2 p-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-ink">
                        {entry.itemName}
                      </h3>
                      <p className="text-[11px] text-ink-muted">{entry.usedFor}</p>
                    </div>
                    <span className={`ff10-pill ${rec.pillClass}`}>{rec.label}</span>
                  </div>

                  {entry.maxHp !== null ? (
                    <div className="ff10-panel-muted grid gap-2 p-2.5 sm:grid-cols-3">
                      <div>
                        <div className="font-mono text-[10px] uppercase text-ink-muted">
                          Fiend (Max HP)
                        </div>
                        <div className="font-semibold text-ink">
                          {entry.primaryTarget} ({entry.maxHp.toLocaleString()})
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] uppercase text-ink-muted">
                          {bribeMode === '10x' ? '10× Budget Bid' : '25× Guaranteed'}
                        </div>
                        <div className="font-mono font-bold text-aqua">
                          {formatGil(cost)}
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] uppercase text-ink-muted">
                          Avg Yield / Unit Cost
                        </div>
                        <div className="font-mono font-bold text-pyrefly">
                          ~{avgYield}× ({formatGil(gilPerItem)}/ea)
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="ff10-panel-muted p-2.5 text-ink-secondary">
                      <strong className="text-ink">Bribe:</strong> {entry.primaryTarget}
                    </div>
                  )}

                  <p className="text-ink-secondary leading-relaxed">
                    <strong className="text-ink">Best Non-Bribe / Comparison:</strong>{' '}
                    {entry.cheaperAlternative}
                  </p>

                  {entry.secondaryTargetNote && (
                    <p className="text-[11px] text-ink-muted leading-relaxed">
                      <strong className="text-ink">Alternate Bribe Target:</strong>{' '}
                      {entry.secondaryTargetNote}
                    </p>
                  )}

                  {entry.missableNote && (
                    <p className="flex items-start gap-1.5 rounded border border-amber-600/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-ink">
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pyrefly"
                        aria-hidden="true"
                      />
                      <span>{entry.missableNote}</span>
                    </p>
                  )}

                  {(entry.enemyId || entry.alternativeArenaCreationId) && (
                    <div className="mt-auto flex flex-wrap gap-2 pt-1">
                      {entry.enemyId && (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({
                              view: 'codex',
                              subTab: 'bestiary',
                              targetId: entry.enemyId,
                            })
                          }
                          className="ff10-btn px-2.5 py-1 text-[11px]"
                        >
                          View {entry.primaryTarget} in Bestiary
                          <ArrowUpRight className="ml-1 inline h-3 w-3" aria-hidden="true" />
                        </button>
                      )}
                      {entry.alternativeArenaCreationId && (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({
                              view: 'arena',
                              subTab: 'creations',
                              targetId: entry.alternativeArenaCreationId,
                            })
                          }
                          className="ff10-btn px-2.5 py-1 text-[11px]"
                        >
                          Open Arena Alternative
                          <ArrowUpRight className="ml-1 inline h-3 w-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {filteredBribes.length === 0 && (
            <p className="ff10-panel-muted p-4 text-center text-ink-muted">
              No Bribe items match that filter and search query.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
