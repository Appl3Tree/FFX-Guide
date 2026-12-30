import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  ArrowUpRight,
  Filter,
  Gamepad2,
  Monitor,
  Search,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  EDITION_DELTAS,
} from '../../data/achievementsAndEditions';
import { CELESTIAL_WEAPONS } from '../../data/celestialsAndAeons';
import { useTargetHighlight } from '../../hooks/useTargetHighlight';
import type {
  AchievementGrade,
  NamingPlatform,
  NavigationTarget,
} from '../../types/guide';
import { SpoilerText } from '../SpoilerText';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { RecoveryBadge } from '../ui/RecoveryBadge';

export interface TrophiesAndEditionsViewProps {
  checked: Record<string, boolean>;
  onToggleChecked: (id: string, value?: boolean) => void;
  namingPlatform: NamingPlatform;
  onChangeNamingPlatform: (platform: NamingPlatform) => void;
  spoilerSafe: boolean;
  onNavigate: (target: NavigationTarget) => void;
  targetId?: string;
  subTab?: string;
  navNonce?: number;
}

type TrophyTab = 'trophies' | 'editions';
type GradeFilter = 'all' | AchievementGrade;

const TABS: readonly { readonly id: TrophyTab; readonly label: string }[] = [
  { id: 'trophies', label: '34 Trophies & Achievements' },
  { id: 'editions', label: 'Platform Matrix & PC Boosters' },
];

const SPOILER_TROPHY_IDS = new Set([
  'ach-the-eternal-calm',
  'ach-overcoming-the-past',
  'ach-destination-of-hatred',
]);

const PC_BOOSTERS: readonly {
  readonly key: string;
  readonly name: string;
  readonly effect: string;
  readonly achievementSafe: string;
}[] = [
  {
    key: 'F1',
    name: 'Game Speed (2× / 4× Turbo)',
    effect: 'Accelerates world traversal, battles, and Arena farming loops.',
    achievementSafe: '100% Steam Achievement-Safe',
  },
  {
    key: 'F2',
    name: 'Supercharge',
    effect: 'Full HP, Full MP, and Max Overdrive gauge in battle.',
    achievementSafe: '100% Steam Achievement-Safe',
  },
  {
    key: 'F3',
    name: 'Encounter Rate (Normal / More / Off)',
    effect: 'Boosts spawns for 102 Captures or disables encounters cleanly.',
    achievementSafe: '100% Steam Achievement-Safe',
  },
  {
    key: 'F4',
    name: 'Auto-Battle',
    effect: 'Repeats basic Attack automatically during quick Sphere farming.',
    achievementSafe: '100% Steam Achievement-Safe',
  },
  {
    key: 'F5',
    name: 'Hide / Toggle HUD',
    effect: 'Hides on-screen interface overlays for clean screenshots.',
    achievementSafe: '100% Steam Achievement-Safe',
  },
  {
    key: 'ESC Menu',
    name: 'Parameter Tools (Max Gil / Max Items / All Skills)',
    effect:
      'Optional PC Remaster utility menu — confirmed NOT to disable Steam achievements.',
    achievementSafe: '100% Steam Achievement-Safe',
  },
];

function normalizeSubTab(raw?: string): TrophyTab {
  if (raw === 'editions') return 'editions';
  return 'trophies';
}

export function TrophiesAndEditionsView({
  checked,
  onToggleChecked,
  namingPlatform,
  onChangeNamingPlatform,
  spoilerSafe,
  onNavigate,
  targetId,
  subTab,
  navNonce,
}: TrophiesAndEditionsViewProps) {
  const [activeTab, setActiveTab] = useState<TrophyTab>(() =>
    normalizeSubTab(subTab),
  );
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('all');
  const [missableOnly, setMissableOnly] = useState(false);
  const [uncheckedOnly, setUncheckedOnly] = useState(false);
  const [query, setQuery] = useState('');

  const tabBaseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (subTab) {
      setActiveTab(normalizeSubTab(subTab));
    }
    if (targetId) {
      setGradeFilter('all');
      setMissableOnly(false);
      setUncheckedOnly(false);
      setQuery('');
    }
  }, [subTab, targetId, navNonce]);

  useTargetHighlight(
    targetId,
    navNonce,
    !subTab || activeTab === normalizeSubTab(subTab),
  );

  function handleSelectTab(next: TrophyTab) {
    setActiveTab(next);
    setGradeFilter('all');
    setMissableOnly(false);
    setUncheckedOnly(false);
    setQuery('');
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

  const gradeCounts = useMemo(
    () => ({
      platinum: ACHIEVEMENTS.filter((a) => a.grade === 'platinum').length,
      gold: ACHIEVEMENTS.filter((a) => a.grade === 'gold').length,
      silver: ACHIEVEMENTS.filter((a) => a.grade === 'silver').length,
      bronze: ACHIEVEMENTS.filter((a) => a.grade === 'bronze').length,
      xboxTotalG: ACHIEVEMENTS.reduce(
        (sum, a) => sum + (a.xboxGamerscore ?? 0),
        0,
      ),
      xboxCount: ACHIEVEMENTS.filter((a) => !a.psSteamOnly).length,
    }),
    [],
  );

  const filteredAchievements = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ACHIEVEMENTS.filter((ach) => {
      if (gradeFilter !== 'all' && ach.grade !== gradeFilter) return false;
      if (
        missableOnly &&
        ach.recovery !== 'permanent-missable' &&
        ach.recovery !== 'dark-aeon-gated'
      ) {
        return false;
      }
      if (uncheckedOnly && checked[ach.checkId] === true) return false;
      if (!q) return true;
      const isSpoiler = SPOILER_TROPHY_IDS.has(ach.id);
      const searchableDesc =
        spoilerSafe && isSpoiler ? (ach.spoilerSafeTip ?? '') : ach.description;
      const searchableTip =
        spoilerSafe && ach.spoilerSafeTip
          ? ach.spoilerSafeTip
          : ach.roadmapTip;
      return [
        ach.name,
        ach.grade,
        searchableDesc,
        searchableTip,
        ach.cutoffNote ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [gradeFilter, missableOnly, uncheckedOnly, query, checked, spoilerSafe]);

  const unlockedCount = ACHIEVEMENTS.filter(
    (a) => checked[a.checkId] === true,
  ).length;

  return (
    <div className="space-y-5">
      {/* Header & Roving Tablist */}
      <section className="ff10-window overflow-hidden">
        <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                34 Trophies, Platform Matrix &amp; PC Boosters
              </h1>
              <p className="text-xs text-sky-100">
                PS3/PS4/PS5/Vita &amp; Steam (34: {gradeCounts.platinum}P /{' '}
                {gradeCounts.gold}G / {gradeCounts.silver}S /{' '}
                {gradeCounts.bronze}B) · Xbox ({gradeCounts.xboxCount} /{' '}
                {gradeCounts.xboxTotalG}G share) · Switch (0)
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold text-cyan-200">
            {unlockedCount} / {ACHIEVEMENTS.length} Unlocked
          </span>
        </div>

        <div className="p-4">
          <div
            role="tablist"
            aria-label="Trophies and Platform Matrix sections"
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

      {/* TAB 1: 34 Trophies & Achievements */}
      {activeTab === 'trophies' && (
        <div
          id={`${tabBaseId}-panel-trophies`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-trophies`}
          className="space-y-4"
        >
          <section className="ff10-window space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', `All (${ACHIEVEMENTS.length})`],
                  ['platinum', `Platinum (${gradeCounts.platinum})`],
                  ['gold', `Gold (${gradeCounts.gold})`],
                  ['silver', `Silver (${gradeCounts.silver})`],
                  ['bronze', `Bronze (${gradeCounts.bronze})`],
                ] as const
              ).map(([g, label]) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={gradeFilter === g}
                  onClick={() => setGradeFilter(g)}
                  className={
                    gradeFilter === g
                      ? 'ff10-btn-primary py-1.5 text-xs'
                      : 'ff10-btn py-1.5 text-xs'
                  }
                >
                  {label}
                </button>
              ))}

              <button
                type="button"
                aria-pressed={missableOnly}
                onClick={() => setMissableOnly((v) => !v)}
                className={
                  missableOnly
                    ? 'ff10-btn-secondary py-1.5 text-xs'
                    : 'ff10-btn py-1.5 text-xs'
                }
              >
                <span>Missable / Dark Aeon</span>
              </button>

              <button
                type="button"
                aria-pressed={uncheckedOnly}
                onClick={() => setUncheckedOnly((v) => !v)}
                className={
                  uncheckedOnly
                    ? 'ff10-btn-secondary py-1.5 text-xs'
                    : 'ff10-btn py-1.5 text-xs'
                }
              >
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remaining</span>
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
                  placeholder="Search trophies, Master Linguist, Penance, Sphere Master..."
                  aria-label="Filter Trophies & Achievements"
                  className="ff10-input py-1.5 pl-8 text-xs"
                />
              </div>
            </div>
          </section>

          <div className="grid gap-3 md:grid-cols-2">
            {filteredAchievements.map((ach) => {
              const isSpoiler = SPOILER_TROPHY_IDS.has(ach.id);
              const safeSummary = isSpoiler
                ? (ach.spoilerSafeTip ??
                  'Story milestone trophy (boss name hidden in Spoiler-Safe mode).')
                : `${ach.description} — ${ach.spoilerSafeTip ?? ach.roadmapTip}`;
              const fullSummary = `${ach.description} — ${ach.roadmapTip}`;

              return (
                <article
                  key={ach.id}
                  id={ach.id}
                  className="ff10-window scroll-mt-36 space-y-2 p-4 text-xs lg:scroll-mt-24"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <CheckBoxRow
                        id={`trophy-chk-${ach.checkId}`}
                        checked={checked[ach.checkId] === true}
                        onToggle={() => onToggleChecked(ach.checkId)}
                        monoTag={`${ach.grade.toUpperCase()}${
                          ach.xboxGamerscore
                            ? ` · ${ach.xboxGamerscore}G`
                            : ' · PS/Steam'
                        }`}
                        label={ach.name}
                        badge={<RecoveryBadge status={ach.recovery} compact />}
                        subtitle={
                          <SpoilerText
                            safeText={safeSummary}
                            spoilerText={
                              isSpoiler || ach.spoilerSafeTip
                                ? fullSummary
                                : undefined
                            }
                            spoilerSafe={spoilerSafe}
                          />
                        }
                      />
                    </div>
                  </div>

                  {(ach.cutoffNote || ach.linkedView) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {ach.cutoffNote ? (
                        <p className="min-w-0 flex-1 text-ponr">
                          <strong>Watch:</strong> {ach.cutoffNote}
                        </p>
                      ) : (
                        <span />
                      )}
                      {ach.linkedView && ach.linkedView !== 'trophies' && (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({ view: ach.linkedView! })
                          }
                          className="ff10-btn shrink-0 py-1 text-[11px]"
                        >
                          <span>Open Guide Tab</span>
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Platform Matrix, Wu Xing Naming & PC Boosters */}
      {activeTab === 'editions' && (
        <div
          id={`${tabBaseId}-panel-editions`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-editions`}
          className="space-y-5"
        >
          {/* Platform Achievement Summary Cards */}
          <section className="grid gap-4 md:grid-cols-3">
            <div className="ff10-window space-y-1.5 p-4 text-xs">
              <p className="font-mono text-[11px] font-bold uppercase text-aqua">
                PlayStation &amp; Steam PC
              </p>
              <h2 className="font-display text-lg font-bold text-ink">
                34 FFX Trophies / Achievements
              </h2>
              <p className="text-ink-secondary">
                1 Platinum, 5 Gold, 8 Silver, 20 Bronze. Standalone list on PS3/PS4/PS5/Vita;
                bundled inside Steam’s 69-achievement FFX/X-2 HD Remaster list (34 FFX + 35
                FFX-2). Uses Roman Crest/Sigil names.
              </p>
            </div>
            <div className="ff10-window space-y-1.5 p-4 text-xs">
              <p className="font-mono text-[11px] font-bold uppercase text-pyrefly">
                Xbox One &amp; Xbox Series X|S
              </p>
              <h2 className="font-display text-lg font-bold text-ink">
                33 FFX Achievements · 495G
              </h2>
              <p className="text-ink-secondary">
                Omits the Platinum meta-trophy; contributes 33 achievements (495G) inside the
                67-achievement / 1,000G FFX/X-2 HD bundle (34 FFX-2 = 505G). Uses Wu Xing
                Crest/Sigil names!
              </p>
            </div>
            <div className="ff10-window space-y-1.5 p-4 text-xs">
              <p className="font-mono text-[11px] font-bold uppercase text-aqua">
                Nintendo Switch
              </p>
              <h2 className="font-display text-lg font-bold text-ink">
                0 Platform Achievements
              </h2>
              <p className="text-ink-secondary">
                Full International / HD Remaster content (Dark Aeons, Penance, Expert Grid,
                arranged/original OST) with Wu Xing Crest/Sigil names — track all 209 objectives
                cleanly right here!
              </p>
            </div>
          </section>

          {/* Wu Xing vs Roman Crest & Sigil Naming Matrix */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  Crest &amp; Sigil Naming Matrix (PS/Steam Roman vs. Xbox/Switch Wu Xing)
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeNamingPlatform(
                    namingPlatform === 'ps-steam' ? 'xbox-switch' : 'ps-steam',
                  )
                }
                className="ff10-rail-btn py-1 text-xs"
              >
                Active: {namingPlatform === 'ps-steam' ? 'PS / Steam' : 'Xbox / Switch'} (Swap)
              </button>
            </div>
            <div className="overflow-x-auto p-4">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b ff10-divider font-mono text-[11px] uppercase text-ink-muted">
                    <th className="py-2 pr-3">Hero</th>
                    <th className="py-2 pr-3">Celestial Weapon</th>
                    <th className="py-2 pr-3">PS / Steam (Roman)</th>
                    <th className="py-2">Xbox / Switch (Wu Xing)</th>
                  </tr>
                </thead>
                <tbody>
                  {CELESTIAL_WEAPONS.map((w) => {
                    const swapped = w.crestNamePs !== w.crestNameXboxSwitch;
                    return (
                      <tr key={w.id} className="border-b ff10-divider">
                        <td className="py-2 pr-3 font-bold text-ink">
                          {w.heroName}
                        </td>
                        <td className="py-2 pr-3 text-ink-secondary">
                          {w.weaponName}
                        </td>
                        <td
                          className={`py-2 pr-3 font-mono ${
                            namingPlatform === 'ps-steam'
                              ? 'font-bold text-aqua'
                              : 'text-ink-secondary'
                          }`}
                        >
                          {w.crestNamePs} &amp; {w.sigilNamePs}
                        </td>
                        <td
                          className={`py-2 font-mono ${
                            namingPlatform === 'xbox-switch'
                              ? 'font-bold text-pyrefly'
                              : 'text-ink-secondary'
                          }`}
                        >
                          {w.crestNameXboxSwitch} &amp; {w.sigilNameXboxSwitch}
                          {!swapped && (
                            <span className="ml-2 text-[10px] text-ink-muted">
                              (identical)
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* PC Steam Built-In Boosters (Achievement-Safe!) */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <Monitor className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  Steam PC Built-In Boosters (F1–F5 &amp; ESC — Achievement-Safe!)
                </h2>
              </div>
              <span className="ff10-pill recovery-revisitable">
                Zero Achievement Lockouts
              </span>
            </div>
            <div className="overflow-x-auto p-4">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b ff10-divider font-mono text-[11px] uppercase text-ink-muted">
                    <th className="py-2 pr-3">Hotkey</th>
                    <th className="py-2 pr-3">Booster</th>
                    <th className="py-2 pr-3">Effect</th>
                    <th className="py-2">Steam Status</th>
                  </tr>
                </thead>
                <tbody>
                  {PC_BOOSTERS.map((b) => (
                    <tr key={b.key} className="border-b ff10-divider">
                      <td className="py-2 pr-3 font-mono font-bold text-pyrefly">
                        {b.key}
                      </td>
                      <td className="py-2 pr-3 font-semibold text-ink">
                        {b.name}
                      </td>
                      <td className="py-2 pr-3 text-ink-secondary">
                        {b.effect}
                      </td>
                      <td className="py-2 font-mono text-aqua">
                        {b.achievementSafe}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Edition Deltas (HD Remaster vs PS2 Original) */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex items-center gap-2 px-5 py-3">
              <Gamepad2 className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-white">
                Edition &amp; Balance Deltas ({EDITION_DELTAS.length})
              </h2>
            </div>
            <div className="space-y-3 p-5 text-xs">
              {EDITION_DELTAS.map((delta) => (
                <article key={delta.id} className="ff10-panel-muted space-y-2 p-4">
                  <h3 className="font-display text-base font-bold text-ink">
                    {delta.topic}
                  </h3>
                  <div className="grid gap-2 md:grid-cols-3">
                    <div className="ff10-panel p-2.5">
                      <p className="font-mono text-[10px] font-bold uppercase text-aqua">
                        PS / Steam HD
                      </p>
                      <p className="mt-1 text-ink-secondary">{delta.psSteamHd}</p>
                    </div>
                    <div className="ff10-panel p-2.5">
                      <p className="font-mono text-[10px] font-bold uppercase text-pyrefly">
                        Xbox / Switch HD
                      </p>
                      <p className="mt-1 text-ink-secondary">
                        {delta.xboxSwitchHd}
                      </p>
                    </div>
                    <div className="ff10-panel p-2.5">
                      <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                        PS2 Original
                      </p>
                      <p className="mt-1 text-ink-secondary">
                        {delta.ps2Original}
                      </p>
                    </div>
                  </div>
                  <p className="text-ink">
                    <strong>Impact:</strong> {delta.impactNote}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
