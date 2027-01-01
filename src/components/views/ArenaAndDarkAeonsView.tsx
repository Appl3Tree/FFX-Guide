import {
  Suspense,
  lazy,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Crosshair,
  Flame,
  Search,
  ShieldAlert,
  Swords,
} from 'lucide-react';
import {
  ARENA_CREATIONS,
  CAPTURE_REGIONS,
  DARK_AEONS,
  PENANCE_DOSSIER,
} from '../../data/arenaAndSuperbosses';
import { useTargetHighlight } from '../../hooks/useTargetHighlight';
import type { NavigationTarget, SphereGridMode } from '../../types/guide';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { RecoveryBadge } from '../ui/RecoveryBadge';

const LazyStatMaxAndBribePanel = lazy(() =>
  import('./StatMaxAndBribePanel').then((m) => ({
    default: m.StatMaxAndBribePanel,
  })),
);

export interface ArenaAndDarkAeonsViewProps {
  checked: Record<string, boolean>;
  onToggleChecked: (id: string, value?: boolean) => void;
  sphereGridMode: SphereGridMode;
  onChangeSphereGridMode: (mode: SphereGridMode) => void;
  onNavigate: (target: NavigationTarget) => void;
  targetId?: string;
  subTab?: string;
  navNonce?: number;
}

type ArenaTab = 'captures' | 'creations' | 'dark-aeons' | 'planner';
type CreationFilter = 'all' | 'area' | 'species' | 'original' | 'stat-farmer';

const TABS: readonly { readonly id: ArenaTab; readonly label: string }[] = [
  { id: 'captures', label: '13 Capture Regions (102 Fiends)' },
  { id: 'creations', label: '35 Arena Creations' },
  { id: 'dark-aeons', label: '8 Dark Aeons & Penance' },
  { id: 'planner', label: 'Stat-Max & Bribe Planner' },
];

const STAT_FARMER_IDS = new Set([
  'arena-one-eye',
  'arena-kottos',
  'arena-don-tonberry',
  'arena-juggernaut',
  'arena-tanket',
  'arena-fenrir',
  'arena-pteryx',
  'arena-hornet',
  'arena-vidatu',
  'arena-jumbo-flan',
  'arena-ironclad',
  'arena-earth-eater',
  'arena-greater-sphere',
  'arena-shinryu',
]);

function normalizeSubTab(raw?: string): ArenaTab {
  if (raw === 'creations') return 'creations';
  if (raw === 'dark-aeons' || raw === 'penance') return 'dark-aeons';
  if (raw === 'planner' || raw === 'stat-max' || raw === 'bribe') return 'planner';
  return 'captures';
}

export function ArenaAndDarkAeonsView({
  checked,
  onToggleChecked,
  sphereGridMode,
  onChangeSphereGridMode,
  onNavigate,
  targetId,
  subTab,
  navNonce,
}: ArenaAndDarkAeonsViewProps) {
  const [activeTab, setActiveTab] = useState<ArenaTab>(() =>
    normalizeSubTab(subTab),
  );
  const [plannerDeepLink, setPlannerDeepLink] = useState<{
    targetId?: string;
    nonce?: number;
  }>(() =>
    normalizeSubTab(subTab) === 'planner'
      ? { targetId, nonce: navNonce }
      : {},
  );
  const [creationFilter, setCreationFilter] = useState<CreationFilter>('all');
  const [creationQuery, setCreationQuery] = useState('');

  const tabBaseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (subTab) {
      const normalized = normalizeSubTab(subTab);
      setActiveTab(normalized);
      if (normalized === 'planner') {
        setPlannerDeepLink({ targetId, nonce: navNonce });
      } else {
        setPlannerDeepLink({});
      }
    }
    if (targetId) {
      setCreationFilter('all');
      setCreationQuery('');
    }
  }, [subTab, targetId, navNonce]);

  const targetIsPlanner =
    activeTab === 'planner' || normalizeSubTab(subTab) === 'planner';

  useTargetHighlight(
    targetId,
    navNonce,
    !targetIsPlanner && (!subTab || activeTab === normalizeSubTab(subTab)),
  );

  function handleSelectTab(next: ArenaTab) {
    setActiveTab(next);
    setPlannerDeepLink({});
    setCreationFilter('all');
    setCreationQuery('');
  }

  function handleTabKeyDown(
    e: KeyboardEvent<HTMLButtonElement>,
    idx: number,
  ) {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % TABS.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + TABS.length) % TABS.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = TABS.length - 1;
    }
    if (nextIdx === null) return;
    e.preventDefault();
    const target = TABS[nextIdx];
    if (target) {
      handleSelectTab(target.id);
      tabRefs.current[nextIdx]?.focus();
    }
  }

  const filteredCreations = useMemo(() => {
    const q = creationQuery.trim().toLowerCase();
    return ARENA_CREATIONS.filter((c) => {
      if (
        creationFilter === 'area' ||
        creationFilter === 'species' ||
        creationFilter === 'original'
      ) {
        if (c.category !== creationFilter) return false;
      } else if (creationFilter === 'stat-farmer') {
        if (!STAT_FARMER_IDS.has(c.id)) return false;
      }
      if (!q) return true;
      return [
        c.name,
        c.category,
        c.unlockCondition,
        c.unlockReward,
        c.drop,
        c.rareDrop ?? '',
        c.farmingPurpose ?? '',
        c.tactics,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [creationFilter, creationQuery]);

  const capturesDone = CAPTURE_REGIONS.filter(
    (r) => checked[r.checkId] === true,
  ).length;
  const creationsDone = ARENA_CREATIONS.filter(
    (a) => checked[a.checkId] === true,
  ).length;
  const darkDone = DARK_AEONS.filter((d) => checked[d.checkId] === true).length;
  const penanceDone = checked[PENANCE_DOSSIER.checkId] === true;

  return (
    <div className="space-y-5">
      {/* Header & Roving Tablist */}
      <section className="ff10-window overflow-hidden">
        <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Swords className="h-5 w-5 text-rose-300" aria-hidden="true" />
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                Monster Arena, 8 Dark Aeons &amp; Penance
              </h1>
              <p className="text-xs text-sky-100">
                102 fiend captures across 13 regions, 35 Arena Creations, 8 Dark Aeon groups,
                Penance, and the Sphere Grid Stat-Maxing &amp; Bribe Efficiency Planner
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold text-cyan-200">
            {capturesDone}/13 Regions · {creationsDone}/35 Arena · {darkDone}/8 Dark Aeons
          </span>
        </div>

        <div className="p-4">
          <div
            role="tablist"
            aria-label="Monster Arena, Dark Aeons, and Penance sections"
            className="flex flex-wrap gap-2"
          >
            {TABS.map((tab, idx) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`${tabBaseId}-tab-${tab.id}`}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${tabBaseId}-panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => handleSelectTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={
                    selected
                      ? 'ff10-btn-primary py-1.5 text-xs'
                      : 'ff10-btn py-1.5 text-xs'
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* TAB 1: 13 Capture Regions (102 Fiends) */}
      {activeTab === 'captures' && (
        <div
          id={`${tabBaseId}-panel-captures`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-captures`}
          className="space-y-4"
        >
          <div className="ff10-panel-muted p-4 text-xs leading-relaxed text-ink-secondary">
            <strong className="text-ink">
              Arena Directory vs. Map Geography Rules:
            </strong>{' '}
            The Monster Arena groups fiends strictly by its internal 13-region directory — NOT
            always the map screen you stood on! For example, <strong>Ogre</strong> &amp;{' '}
            <strong>Malboro</strong> count under <em>Calm Lands</em> (not Gagazet/Cavern),{' '}
            <strong>Garuda</strong> counts under <em>Mushroom Rock</em>, <strong>Simurgh</strong>{' '}
            spawns at the Djose crossroads, and <strong>Tonberry</strong> hides in the green rooms
            of Cavern of the Stolen Fayth. Put <strong>First Strike</strong> +{' '}
            <strong>Stonestrike / Deathstrike</strong> on your Capture weapons (both count as valid
            captures!).
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {CAPTURE_REGIONS.map((region) => (
              <article
                key={region.id}
                id={region.id}
                className="ff10-window scroll-mt-36 overflow-hidden lg:scroll-mt-24"
              >
                <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Crosshair className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                    <h2 className="font-display text-base font-bold text-white">
                      #{String(region.order).padStart(2, '0')} · {region.region} ({region.count})
                    </h2>
                  </div>
                  <span className="ff10-pill ff10-pill-celestial">
                    Unlocks {region.areaCreationName}
                  </span>
                </div>

                <div className="space-y-3 p-4 text-xs">
                  <CheckBoxRow
                    id={`arena-cap-${region.checkId}`}
                    checked={checked[region.checkId] === true}
                    onToggle={() => onToggleChecked(region.checkId)}
                    monoTag={`${region.count} FIENDS`}
                    label={`Complete ${region.region} Captures (1× Area / 10× Nemesis)`}
                    subtitle={`Unlock Prize: ${region.unlockReward}`}
                  />

                  <ul className="grid gap-1.5 sm:grid-cols-2">
                    {region.fiends.map((fiend) => (
                      <li
                        key={fiend.name}
                        className="ff10-panel-muted flex items-start justify-between gap-1.5 px-2.5 py-1.5"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-ink">
                            {fiend.name}
                          </span>
                          {fiend.rare && (
                            <span className="ml-1.5 rounded bg-amber-400 px-1 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                              RARE
                            </span>
                          )}
                          {fiend.spawnTip && (
                            <p className="mt-0.5 text-[11px] text-ink-muted">
                              {fiend.spawnTip}
                            </p>
                          )}
                        </div>
                        {fiend.enemyId && (
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({
                                view: 'codex',
                                subTab: 'bestiary',
                                targetId: fiend.enemyId,
                              })
                            }
                            aria-label={`View ${fiend.name} in Bestiary`}
                            className="ff10-btn shrink-0 px-1.5 py-0.5 text-[10px]"
                          >
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>

                  {region.notes && (
                    <p className="text-ink-muted">
                      <strong className="text-ink">Attribution Note:</strong>{' '}
                      {region.notes}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: 35 Arena Creations */}
      {activeTab === 'creations' && (
        <div
          id={`${tabBaseId}-panel-creations`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-creations`}
          className="space-y-4"
        >
          <section className="ff10-window p-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', `All (${ARENA_CREATIONS.length})`],
                  ['area', 'Area Conquest (13)'],
                  ['species', 'Species Conquest (14)'],
                  ['original', 'Original Creations (8)'],
                  ['stat-farmer', 'Stat-Sphere Farmers (14)'],
                ] as const
              ).map(([f, label]) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={creationFilter === f}
                  onClick={() => setCreationFilter(f)}
                  className={
                    creationFilter === f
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
                  value={creationQuery}
                  onChange={(e) => setCreationQuery(e.target.value)}
                  placeholder="Search One-Eye, Don Tonberry, Kottos, Nemesis, spheres..."
                  aria-label="Filter Arena Creations"
                  className="ff10-input py-1.5 pl-8 text-xs"
                />
              </div>
            </div>
          </section>

          <div className="grid gap-3 lg:grid-cols-2">
            {filteredCreations.map((c) => (
              <article
                key={c.id}
                id={c.id}
                className="ff10-window scroll-mt-36 space-y-2.5 p-4 text-xs lg:scroll-mt-24"
              >
                <CheckBoxRow
                  id={`arena-cr-${c.checkId}`}
                  checked={checked[c.checkId] === true}
                  onToggle={() => onToggleChecked(c.checkId)}
                  monoTag={`${c.category.toUpperCase()} · ${c.hp} HP`}
                  label={c.name}
                  badge={
                    STAT_FARMER_IDS.has(c.id) ? (
                      <span className="ff10-pill ff10-pill-celestial">
                        Farm Boss
                      </span>
                    ) : undefined
                  }
                  subtitle={
                    <span>
                      <strong>Unlock:</strong> {c.unlockCondition} ·{' '}
                      <strong className="text-pyrefly">Prize:</strong>{' '}
                      {c.unlockReward}
                    </span>
                  }
                />

                <div className="ff10-panel-muted space-y-1 p-3">
                  <p className="text-ink-secondary">
                    <strong className="text-aqua">Drop:</strong> {c.drop}
                    {c.rareDrop && ` (Rare: ${c.rareDrop})`}
                  </p>
                  {c.steal && (
                    <p className="text-ink-secondary">
                      <strong className="text-ink">Steal:</strong> {c.steal}
                    </p>
                  )}
                  {c.farmingPurpose && (
                    <p className="text-ink">
                      <strong className="text-pyrefly">Farm Loop:</strong>{' '}
                      {c.farmingPurpose}
                    </p>
                  )}
                  <p className="leading-relaxed text-ink-secondary">
                    <strong className="text-ink">Tactics:</strong> {c.tactics}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: 8 Dark Aeons & Penance */}
      {activeTab === 'dark-aeons' && (
        <div
          id={`${tabBaseId}-panel-dark-aeons`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-dark-aeons`}
          className="space-y-5"
        >
          {/* 8 Dark Aeons */}
          <div className="grid gap-4 lg:grid-cols-2">
            {DARK_AEONS.map((dark) => (
              <article
                key={dark.id}
                id={dark.id}
                className="ff10-window scroll-mt-36 overflow-hidden lg:scroll-mt-24"
              >
                <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
                    <h2 className="font-display text-base font-bold text-white">
                      #{dark.order} · {dark.name}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="ff10-pill ff10-pill-sphere font-mono">
                      HP {dark.hp}
                    </span>
                    {dark.fightsRequired > 1 && (
                      <span className="ff10-pill recovery-permanent-missable">
                        {dark.fightsRequired}× Wins
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5 p-4 text-xs">
                  <CheckBoxRow
                    id={`arena-dark-${dark.checkId}`}
                    checked={checked[dark.checkId] === true}
                    onToggle={() => onToggleChecked(dark.checkId)}
                    monoTag={`DARK AEON #${dark.order}`}
                    label={`Permanently Defeat ${dark.name}`}
                    badge={<RecoveryBadge status="dark-aeon-gated" compact />}
                    subtitle={`${dark.location} — ${dark.trigger}`}
                  />

                  {dark.blocksContent && (
                    <p className="rounded border border-purple-700/45 bg-purple-500/10 px-2.5 py-1.5 text-ink">
                      <strong>Blocks:</strong> {dark.blocksContent}
                    </p>
                  )}

                  <div className="ff10-panel-muted space-y-1.5 p-3">
                    <p className="text-ink-secondary">
                      <strong className="text-ponr">Key Threats:</strong>{' '}
                      {dark.keyThreats}
                    </p>
                    <p className="text-ink-secondary">
                      <strong className="text-aqua">Recommended Gear:</strong>{' '}
                      {dark.recommendedGear}
                    </p>
                    <p className="text-ink-secondary">
                      <strong className="text-pyrefly">Notable Drops:</strong>{' '}
                      {dark.notableDrops}
                    </p>
                    <p className="leading-relaxed text-ink-secondary">
                      <strong className="text-ink">Tactics:</strong>{' '}
                      {dark.tactics}
                    </p>
                    {dark.zanmatoNote && (
                      <p className="font-mono text-[11px] text-ink-muted">
                        Yojimbo: {dark.zanmatoNote}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* PENANCE (12,000,000 HP) ULTIMATE SUPERBOSS DOSSIER */}
          <article
            id={PENANCE_DOSSIER.id}
            className="ff10-window scroll-mt-36 overflow-hidden lg:scroll-mt-24"
          >
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <Flame className="h-5 w-5 text-rose-300" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Ultimate Superboss: {PENANCE_DOSSIER.name} (12,000,000 HP)
                  </h2>
                  <p className="text-xs text-sky-100">
                    Left &amp; Right Arms: {PENANCE_DOSSIER.armHp} · Unlocks Perseverance Trophy
                  </p>
                </div>
              </div>
              <span
                className={`ff10-pill ${
                  penanceDone
                    ? 'recovery-revisitable'
                    : 'recovery-permanent-missable'
                }`}
              >
                {penanceDone ? 'DEFEATED' : `${darkDone}/8 DARK AEONS`}
              </span>
            </div>

            <div className="space-y-4 p-5 text-xs">
              <CheckBoxRow
                id={`arena-${PENANCE_DOSSIER.checkId}`}
                checked={penanceDone}
                onToggle={() => onToggleChecked(PENANCE_DOSSIER.checkId)}
                monoTag="12,000,000 HP"
                label="Defeat Penance (Airship Superboss — Perseverance Gold Trophy)"
                badge={<RecoveryBadge status="revisitable" compact />}
                subtitle={PENANCE_DOSSIER.unlockCondition}
              />

              {/* Post-Penance Master Sphere Cutoff Warning */}
              <div className="ff10-ponr-card flex items-start gap-2.5 p-3.5">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-ponr"
                  aria-hidden="true"
                />
                <p className="leading-relaxed text-ink">
                  {PENANCE_DOSSIER.masterSphereCutoff}
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="ff10-boss-card space-y-2 rounded-lg p-4">
                  <h3 className="font-display text-sm font-bold text-aqua">
                    Phase 1 (12M → 9M) &amp; Arm Respawn Rhythm
                  </h3>
                  <p className="leading-relaxed text-ink-secondary">
                    {PENANCE_DOSSIER.phaseOne}
                  </p>
                  <h3 className="pt-1 font-display text-sm font-bold text-ponr">
                    Phase 2 (Below 9M HP) — Immolation &amp; Dispel!
                  </h3>
                  <p className="leading-relaxed text-ink-secondary">
                    {PENANCE_DOSSIER.phaseTwo}
                  </p>
                </div>

                <div className="ff10-panel-muted space-y-2.5 p-4">
                  <h3 className="font-display text-sm font-bold text-pyrefly">
                    Armor for 9,999 HP or Break HP Limit
                  </h3>
                  <p className="leading-relaxed text-ink">
                    <strong>Best Setup (9,999 HP):</strong>{' '}
                    {PENANCE_DOSSIER.optimalArmor9999}
                  </p>
                  <p className="leading-relaxed text-ink-secondary">
                    <strong className="text-ink">Break HP Limit Setup:</strong>{' '}
                    {PENANCE_DOSSIER.bhplAlternative}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Stat Minimums:</strong>{' '}
                    <span className="font-mono text-aqua">
                      {PENANCE_DOSSIER.statMinimums}
                    </span>
                  </p>
                  <p className="text-ink-muted">
                    <strong className="text-ink">Immunities:</strong>{' '}
                    {PENANCE_DOSSIER.immunities}
                  </p>
                </div>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* TAB 4: Stat-Maxing & Bribe Efficiency Planner */}
      {activeTab === 'planner' && (
        <div
          id={`${tabBaseId}-panel-planner`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-planner`}
        >
          <Suspense
            fallback={
              <div role="status" className="ff10-window p-8 text-center text-sm text-ink-secondary">
                Loading Sphere Grid Stat-Maxing &amp; Bribe Efficiency Planner...
              </div>
            }
          >
            <LazyStatMaxAndBribePanel
              sphereGridMode={sphereGridMode}
              onChangeSphereGridMode={onChangeSphereGridMode}
              onNavigate={onNavigate}
              targetId={plannerDeepLink.targetId}
              navNonce={plannerDeepLink.nonce}
            />
          </Suspense>
        </div>
      )}
    </div>
  );
}
