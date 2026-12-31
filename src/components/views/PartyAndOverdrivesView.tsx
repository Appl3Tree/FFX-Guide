import {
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
  BookOpen,
  FlaskConical,
  Search,
  ShieldAlert,
  Sparkles,
  Swords,
  Users,
} from 'lucide-react';
import { STATUS_EFFECTS } from '../../data/abilitiesAndStatuses';
import {
  BLITZBALL_MECHANICS,
  BLITZBALL_PRIZE_TABLES,
  BLITZBALL_TECHNIQUES,
} from '../../data/blitzballEncyclopedia';
import {
  AL_BHED_PRIMERS,
  BLITZBALL_GUIDE,
  BLITZBALL_RECRUITS,
  JECHT_SPHERES,
  LULU_FURY_SPELLS,
  OVERDRIVE_MODES,
  PARTY_HEROES,
  RIKKU_MIXES,
  RONSO_RAGES,
} from '../../data/partyMixesBlitzball';
import { useTargetHighlight } from '../../hooks/useTargetHighlight';
import type {
  BlitzballTechniqueEntry,
  NavigationTarget,
  RikkuMixCategory,
  StatusEffectEntry,
} from '../../types/guide';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { RecoveryBadge } from '../ui/RecoveryBadge';

export interface PartyAndOverdrivesViewProps {
  checked: Record<string, boolean>;
  onToggleChecked: (id: string, value?: boolean) => void;
  onNavigate: (target: NavigationTarget) => void;
  targetId?: string;
  subTab?: string;
  navNonce?: number;
}

type PartyTab = 'heroes' | 'rages' | 'mixes' | 'primers' | 'blitzball';
type MixFilter = 'all' | RikkuMixCategory;
type PrimerFilter = 'all' | 'missable' | 'unchecked';

const TABS: readonly { readonly id: PartyTab; readonly label: string }[] = [
  { id: 'heroes', label: '7 Heroes & Overdrives' },
  { id: 'rages', label: '12 Ronso Rages' },
  { id: 'mixes', label: '64 Rikku Mixes' },
  { id: 'primers', label: '26 Al Bhed Primers' },
  { id: 'blitzball', label: 'Blitzball & Durren' },
];

function normalizeSubTab(raw?: string): PartyTab {
  if (raw === 'rages') return 'rages';
  if (raw === 'mixes') return 'mixes';
  if (raw === 'primers') return 'primers';
  if (raw === 'blitzball') return 'blitzball';
  // 'heroes', 'jecht', 'modes' all render inside the Heroes & Overdrives tab
  return 'heroes';
}

export function PartyAndOverdrivesView({
  checked,
  onToggleChecked,
  onNavigate,
  targetId,
  subTab,
  navNonce,
}: PartyAndOverdrivesViewProps) {
  const [activeTab, setActiveTab] = useState<PartyTab>(() =>
    normalizeSubTab(subTab),
  );
  const [mixCategory, setMixCategory] = useState<MixFilter>('all');
  const [mixQuery, setMixQuery] = useState('');
  const [primerFilter, setPrimerFilter] = useState<PrimerFilter>('all');
  const [primerQuery, setPrimerQuery] = useState('');
  const [statusPolarity, setStatusPolarity] = useState<
    'all' | StatusEffectEntry['polarity']
  >('all');
  const [statusQuery, setStatusQuery] = useState('');
  const [blitzGroup, setBlitzGroup] = useState<
    'all' | BlitzballTechniqueEntry['group']
  >('all');
  const [blitzQuery, setBlitzQuery] = useState('');

  const tabBaseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (subTab) {
      setActiveTab(normalizeSubTab(subTab));
    }
    if (targetId) {
      setMixCategory('all');
      setMixQuery('');
      setPrimerFilter('all');
      setPrimerQuery('');
      setStatusPolarity('all');
      setStatusQuery('');
      setBlitzGroup('all');
      setBlitzQuery('');
    }
  }, [subTab, targetId, navNonce]);

  const filteredStatuses = useMemo(() => {
    const q = statusQuery.trim().toLowerCase();
    return STATUS_EFFECTS.filter((s) => {
      if (statusPolarity !== 'all' && s.polarity !== statusPolarity) {
        return false;
      }
      if (!q) return true;
      return [s.name, s.polarity, s.effect, s.cure, s.notes ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [statusPolarity, statusQuery]);

  const filteredBlitzTechs = useMemo(() => {
    const q = blitzQuery.trim().toLowerCase();
    return BLITZBALL_TECHNIQUES.filter((t) => {
      if (blitzGroup !== 'all' && t.group !== blitzGroup) return false;
      if (!q) return true;
      return [t.name, t.group, t.acquisition, t.effect, t.notes ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [blitzGroup, blitzQuery]);

  useTargetHighlight(
    targetId,
    navNonce,
    !subTab || activeTab === normalizeSubTab(subTab),
  );

  function handleSelectTab(next: PartyTab) {
    setActiveTab(next);
    setMixCategory('all');
    setMixQuery('');
    setPrimerFilter('all');
    setPrimerQuery('');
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

  const mixCounts = useMemo(
    () => ({
      recovery: RIKKU_MIXES.filter((m) => m.category === 'recovery').length,
      enhancement: RIKKU_MIXES.filter((m) => m.category === 'enhancement')
        .length,
      'non-elemental': RIKKU_MIXES.filter((m) => m.category === 'non-elemental')
        .length,
      elemental: RIKKU_MIXES.filter((m) => m.category === 'elemental').length,
    }),
    [],
  );

  const filteredMixes = useMemo(() => {
    const q = mixQuery.trim().toLowerCase();
    return RIKKU_MIXES.filter((mix) => {
      if (mixCategory !== 'all' && mix.category !== mixCategory) return false;
      if (!q) return true;
      return [
        `#${mix.no}`,
        mix.name,
        mix.category,
        mix.element ?? '',
        mix.effect,
        mix.primaryRecipe,
        ...(mix.altRecipes ?? []),
        mix.combatTip ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [mixCategory, mixQuery]);

  const filteredPrimers = useMemo(() => {
    const q = primerQuery.trim().toLowerCase();
    return AL_BHED_PRIMERS.filter((primer) => {
      if (
        primerFilter === 'missable' &&
        primer.recovery !== 'permanent-missable'
      ) {
        return false;
      }
      if (primerFilter === 'unchecked' && checked[primer.checkId] === true) {
        return false;
      }
      if (!q) return true;
      return [
        `vol ${primer.numeral}`,
        String(primer.no),
        primer.letterMapping,
        primer.location,
        primer.exactSpot,
        primer.cutoffNote ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [primerFilter, primerQuery, checked]);

  const jechtDone = JECHT_SPHERES.filter(
    (j) => checked[j.checkId] === true,
  ).length;
  const ragesDone = RONSO_RAGES.filter(
    (r) => checked[r.checkId] === true,
  ).length;
  const primersDone = AL_BHED_PRIMERS.filter(
    (p) => checked[p.checkId] === true,
  ).length;

  return (
    <div className="space-y-5">
      {/* Header & Roving Tablist */}
      <section className="ff10-window overflow-hidden">
        <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-cyan-300" aria-hidden="true" />
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                Party, Overdrives, 64 Mixes, 26 Primers &amp; Blitzball
              </h1>
              <p className="text-xs text-sky-100">
                7 Guardians, 17 Overdrive Modes, 10 Jecht Spheres, 12 Ronso Rages, 64 Rikku
                Mixes, 26 Al Bhed Primers &amp; top Blitzball recruits
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold text-cyan-200">
            {primersDone}/26 Primers · {jechtDone}/10 Jecht · {ragesDone}/12 Rages
          </span>
        </div>

        <div className="p-4">
          <div
            role="tablist"
            aria-label="Party, Overdrives, Mixes, Primers, and Blitzball sections"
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

      {/* TAB 1: 7 Heroes, Overdrives, Lulu Fury (19), 17 Modes & 10 Jecht Spheres */}
      {activeTab === 'heroes' && (
        <div
          id={`${tabBaseId}-panel-heroes`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-heroes`}
          className="space-y-5"
        >
          {/* 7 Party Heroes */}
          <div className="grid gap-4 lg:grid-cols-2">
            {PARTY_HEROES.map((hero) => (
              <article
                key={hero.id}
                id={hero.id}
                className="ff10-window scroll-mt-36 overflow-hidden lg:scroll-mt-24"
              >
                <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-white">
                      {hero.name} — {hero.role}
                    </h2>
                    <p className="text-xs text-sky-100">
                      {hero.overdriveCategory} · {hero.weaponType} / {hero.armorType}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        view: 'celestials',
                        subTab: 'weapons',
                        targetId: hero.celestialWeaponId,
                      })
                    }
                    className="ff10-rail-btn py-1 text-[11px]"
                  >
                    <span>Celestial</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>

                <div className="space-y-3 p-4 text-xs">
                  <div className="ff10-panel-muted space-y-1 p-3">
                    <p className="text-ink-secondary">
                      <strong className="text-ink">Joins:</strong> {hero.joinLocation}
                    </p>
                    <p className="text-ink-secondary">
                      <strong className="text-ink">Profile:</strong> {hero.statProfile}
                    </p>
                    <p className="text-ink-secondary">
                      <strong className="text-aqua">Sphere Grid Path:</strong>{' '}
                      {hero.sphereGridRole}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-xs font-bold uppercase tracking-wide text-pyrefly">
                      {hero.overdriveCategory} Overdrives ({hero.overdrives.length})
                    </h3>
                    {hero.overdrives.map((od) => (
                      <div key={od.id} className="ff10-panel space-y-1 p-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-semibold text-ink">
                            {od.order}. {od.name}
                          </span>
                          <RecoveryBadge status={od.recovery} compact />
                        </div>
                        <p className="text-ink-secondary">
                          <strong className="text-ink">Unlock:</strong>{' '}
                          {od.unlockRequirement}
                        </p>
                        <p className="text-ink-secondary">
                          <strong className="text-ink">Effect:</strong> {od.effect}
                        </p>
                        <p className="text-ink-muted">
                          <strong className="text-ink">Input:</strong>{' '}
                          {od.inputOrMechanic}
                        </p>
                        {od.cutoffNote && (
                          <p className="font-semibold text-ponr">{od.cutoffNote}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {hero.notes && (
                    <p className="text-ink-muted">
                      <strong className="text-ink">Note:</strong> {hero.notes}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Lulu 19 Fury Black Magic Spells */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  Lulu’s 19 Fury Spells (HD Remaster Max Casts)
                </h2>
              </div>
              <span className="font-mono text-xs text-cyan-200">
                Flare: 7 Max · Ultima: 4 Max · Tier 1–2: 16 Max
              </span>
            </div>
            <div className="grid gap-2 p-4 text-xs sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {LULU_FURY_SPELLS.map((spell) => (
                <div
                  key={spell.name}
                  className="ff10-panel-muted flex items-center justify-between gap-2 px-3 py-2"
                >
                  <div>
                    <span className="font-semibold text-ink">{spell.name}</span>
                    <span className="block text-[11px] text-ink-muted">
                      {spell.tier} · Rank {spell.rank}
                    </span>
                  </div>
                  <span className="ff10-pill ff10-pill-aqua font-mono">
                    {spell.maxCasts}×
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* 10 Jecht / Auron / Braska Spheres (Interactive Checkboxes!) */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <Swords className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  10 Jecht, Auron &amp; Braska Spheres (Bushido &amp; Messenger from the Past)
                </h2>
              </div>
              <span className="font-mono text-xs font-bold text-cyan-200">
                {jechtDone} / {JECHT_SPHERES.length} Collected
              </span>
            </div>
            <div className="space-y-3 p-5">
              <div className="ff10-ponr-card flex items-start gap-2 p-3 text-xs">
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-ponr"
                  aria-hidden="true"
                />
                <p className="leading-relaxed text-ink">
                  <strong>Dark Valefor Warning:</strong> Right after defeating Spherimorph in
                  Macalania Woods (Stop 10), backtrack all the way to Besaid Village to collect
                  Jecht Sphere #2 before Act 3 spawns Dark Valefor (800,000 HP) at the village
                  gate!
                </p>
              </div>
              <div className="grid gap-2.5 md:grid-cols-2">
                {JECHT_SPHERES.map((sphere) => (
                  <div
                    key={sphere.id}
                    id={sphere.id}
                    className="scroll-mt-36 lg:scroll-mt-24"
                  >
                    <CheckBoxRow
                      id={`party-jecht-${sphere.checkId}`}
                      checked={checked[sphere.checkId] === true}
                      onToggle={() => onToggleChecked(sphere.checkId)}
                      monoTag={`#${String(sphere.no).padStart(2, '0')}`}
                      label={sphere.name}
                      badge={<RecoveryBadge status={sphere.recovery} compact />}
                      subtitle={
                        <span>
                          <strong>{sphere.location}:</strong> {sphere.exactSpot}
                          {sphere.unlocksOverdrive && (
                            <>
                              {' · '}
                              <strong className="text-pyrefly">
                                Unlocks {sphere.unlocksOverdrive}
                              </strong>
                            </>
                          )}
                          {sphere.darkAeonWarning && (
                            <>
                              {' — '}
                              <strong className="text-ponr">
                                {sphere.darkAeonWarning}
                              </strong>
                            </>
                          )}
                        </span>
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 17 Overdrive Modes Table */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <h2 className="font-display text-lg font-bold text-white">
                All 17 HD Remaster Overdrive Modes
              </h2>
              <span className="font-mono text-xs text-cyan-200">
                Earning AP with Stoic and Comrade
              </span>
            </div>
            <div className="overflow-x-auto p-4">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b ff10-divider font-mono text-[11px] uppercase text-ink-muted">
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Mode</th>
                    <th className="py-2 pr-3">Trigger &amp; Formula</th>
                    <th className="py-2 pr-2 text-center">Tid</th>
                    <th className="py-2 pr-2 text-center">Yun</th>
                    <th className="py-2 pr-2 text-center">Aur</th>
                    <th className="py-2 pr-2 text-center">Kim</th>
                    <th className="py-2 pr-2 text-center">Wak</th>
                    <th className="py-2 pr-2 text-center">Lul</th>
                    <th className="py-2 text-center">Rik</th>
                  </tr>
                </thead>
                <tbody>
                  {OVERDRIVE_MODES.map((m) => (
                    <tr
                      key={m.id}
                      id={m.id}
                      className="scroll-mt-36 border-b ff10-divider align-top lg:scroll-mt-24"
                    >
                      <td className="py-2 pr-3 font-mono text-ink-muted">
                        {String(m.no).padStart(2, '0')}
                      </td>
                      <td className="py-2 pr-3 font-bold text-ink">{m.name}</td>
                      <td className="py-2 pr-3 text-ink-secondary">
                        <span className="font-medium text-ink">{m.trigger}</span> ·{' '}
                        <span className="font-mono text-aqua">{m.gaugeFormula}</span>
                        {m.notes && (
                          <span className="block text-[11px] text-ink-muted">
                            {m.notes}
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-2 text-center font-mono">
                        {m.turnsToLearn.tidus}
                      </td>
                      <td className="py-2 pr-2 text-center font-mono">
                        {m.turnsToLearn.yuna}
                      </td>
                      <td className="py-2 pr-2 text-center font-mono">
                        {m.turnsToLearn.auron}
                      </td>
                      <td className="py-2 pr-2 text-center font-mono">
                        {m.turnsToLearn.kimahri}
                      </td>
                      <td className="py-2 pr-2 text-center font-mono">
                        {m.turnsToLearn.wakka}
                      </td>
                      <td className="py-2 pr-2 text-center font-mono">
                        {m.turnsToLearn.lulu}
                      </td>
                      <td className="py-2 text-center font-mono">
                        {m.turnsToLearn.rikku}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Complete 44 Status Effects Reference */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  Complete Status Effects &amp; Battle States ({STATUS_EFFECTS.length})
                </h2>
              </div>
              <span className="font-mono text-xs text-cyan-200">
                10 Positive · 20 Negative · 1 Neutral · 13 Combat/Enemy
              </span>
            </div>
            <div className="space-y-3 p-4 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ['all', `All (${STATUS_EFFECTS.length})`],
                    ['positive', 'Positive (10)'],
                    ['negative', 'Negative (20)'],
                    ['neutral', 'Neutral (1)'],
                    ['combat', 'Combat & Properties (13)'],
                  ] as const
                ).map(([pol, label]) => (
                  <button
                    key={pol}
                    type="button"
                    aria-pressed={statusPolarity === pol}
                    onClick={() => setStatusPolarity(pol)}
                    className={
                      statusPolarity === pol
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
                    value={statusQuery}
                    onChange={(e) => setStatusQuery(e.target.value)}
                    placeholder="Search Curse, Zombie, Armor Break, Ribbon, Auto-Life..."
                    aria-label="Filter status effects"
                    className="ff10-input py-1.5 pl-8 text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-2 md:grid-cols-2">
                {filteredStatuses.map((st) => (
                  <article
                    key={st.id}
                    id={st.id}
                    className="ff10-panel scroll-mt-36 space-y-1 p-3 lg:scroll-mt-24"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <h3 className="font-display text-sm font-bold text-ink">
                        {st.name}
                      </h3>
                      <div className="flex flex-wrap gap-1">
                        <span
                          className={`ff10-pill uppercase ${
                            st.polarity === 'positive'
                              ? 'ff10-pill-aqua'
                              : st.polarity === 'negative'
                                ? 'recovery-permanent-missable'
                                : 'ff10-pill-sphere'
                          }`}
                        >
                          {st.polarity}
                        </span>
                        {st.ribbonBlocked !== undefined && (
                          <span
                            className={`ff10-pill ${
                              st.ribbonBlocked
                                ? 'ff10-pill-celestial'
                                : 'recovery-dark-aeon-gated'
                            }`}
                          >
                            {st.ribbonBlocked ? 'Ribbon Blocks' : 'Bypasses Ribbon'}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-ink-secondary">{st.effect}</p>
                    <p className="text-[11px] text-ink-muted">
                      <strong className="text-ink">Cure / Interaction:</strong>{' '}
                      {st.cure}
                    </p>
                    {st.notes && (
                      <p className="text-[11px] text-aqua">{st.notes}</p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: 12 Ronso Rages */}
      {activeTab === 'rages' && (
        <div
          id={`${tabBaseId}-panel-rages`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-rages`}
          className="space-y-4"
        >
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <Swords className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  Kimahri’s 12 Ronso Rages (Lancet Blue Magic)
                </h2>
              </div>
              <span className="font-mono text-xs font-bold text-cyan-200">
                {ragesDone} / {RONSO_RAGES.length} Learned
              </span>
            </div>
            <div className="space-y-3 p-5">
              <p className="ff10-panel-muted p-3 text-xs leading-relaxed text-ink-secondary">
                <strong className="text-ink">Zero Permanent Missables:</strong> Every Ronso Rage
                has an Airship-revisitable fiend or Arena learner. Use Kimahri’s Mt. Gagazet solo
                battle against <strong>Biran &amp; Yenke</strong> to batch-learn Thrust Kick,
                Doom, White Wind, and Mighty Guard early — and Lancet <strong>Omega Weapon</strong>{' '}
                or <strong>Nemesis</strong> for <strong>Nova</strong>!
              </p>

              <div className="grid gap-2.5 md:grid-cols-2">
                {RONSO_RAGES.map((rage) => {
                  const hasOmegaLearner = rage.learners.some((l) =>
                    /omega weapon/i.test(l),
                  );
                  return (
                    <div
                      key={rage.id}
                      id={rage.id}
                      className="scroll-mt-36 lg:scroll-mt-24"
                    >
                      <CheckBoxRow
                        id={`party-rage-${rage.checkId}`}
                        checked={checked[rage.checkId] === true}
                        onToggle={() => onToggleChecked(rage.checkId)}
                        monoTag={`#${String(rage.no).padStart(2, '0')} · R${rage.rank}`}
                        label={rage.name}
                        badge={
                          <span className="flex flex-wrap gap-1">
                            {rage.biranYenkeLearnable && (
                              <span className="ff10-pill ff10-pill-aqua">
                                Biran &amp; Yenke
                              </span>
                            )}
                            {hasOmegaLearner && (
                              <span className="ff10-pill ff10-pill-celestial">
                                Omega Weapon / Nemesis
                              </span>
                            )}
                            <RecoveryBadge status={rage.recovery} compact />
                          </span>
                        }
                        subtitle={
                          <span>
                            {rage.effect} ·{' '}
                            <strong className="text-ink">Learners:</strong>{' '}
                            {rage.learners.join(', ')} ({rage.earliestLocation})
                            {rage.notes && <> — {rage.notes}</>}
                          </span>
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: 64 Rikku Mixes */}
      {activeTab === 'mixes' && (
        <div
          id={`${tabBaseId}-panel-mixes`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-mixes`}
          className="space-y-4"
        >
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  All 64 Rikku Mix Recipes
                </h2>
              </div>
              <span className="font-mono text-xs text-cyan-200">
                Showing {filteredMixes.length} / {RIKKU_MIXES.length} Mixes
              </span>
            </div>

            <div className="space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ['all', `All (${RIKKU_MIXES.length})`],
                    ['recovery', `Recovery (${mixCounts.recovery})`],
                    ['enhancement', `Enhancement (${mixCounts.enhancement})`],
                    [
                      'non-elemental',
                      `Non-Elemental (${mixCounts['non-elemental']})`,
                    ],
                    ['elemental', `Elemental (${mixCounts.elemental})`],
                  ] as const
                ).map(([cat, label]) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={mixCategory === cat}
                    onClick={() => setMixCategory(cat)}
                    className={
                      mixCategory === cat
                        ? 'ff10-btn-primary py-1.5 text-xs'
                        : 'ff10-btn py-1.5 text-xs'
                    }
                  >
                    {label}
                  </button>
                ))}

                <div className="relative min-w-[210px] flex-1">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={mixQuery}
                    onChange={(e) => setMixQuery(e.target.value)}
                    placeholder="Search Trio of 9999, Hyper Mighty G, Ultra NulAll, ingredients..."
                    aria-label="Filter Rikku Mixes"
                    className="ff10-input py-1.5 pl-8 text-xs"
                  />
                </div>
              </div>

              {filteredMixes.length === 0 ? (
                <p className="py-8 text-center text-sm text-ink-muted">
                  No Rikku Mix matched your filter.
                </p>
              ) : (
                <div className="grid gap-2.5 md:grid-cols-2">
                  {filteredMixes.map((mix) => (
                    <article
                      key={mix.id}
                      id={mix.id}
                      className="ff10-panel scroll-mt-36 space-y-1.5 p-3.5 text-xs lg:scroll-mt-24"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-ink">
                          #{String(mix.no).padStart(2, '0')} · {mix.name}
                        </h3>
                        <span
                          className={`ff10-pill ${
                            mix.category === 'enhancement'
                              ? 'ff10-pill-celestial'
                              : mix.category === 'recovery'
                                ? 'ff10-pill-aqua'
                                : 'ff10-pill-sphere'
                          }`}
                        >
                          {mix.element
                            ? `${mix.category} · ${mix.element}`
                            : mix.category}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] font-bold text-aqua">
                        {mix.primaryRecipe}
                      </p>
                      {mix.altRecipes && mix.altRecipes.length > 0 && (
                        <p className="text-[11px] text-ink-muted">
                          <strong className="text-ink-secondary">Alt:</strong>{' '}
                          {mix.altRecipes.join(' | ')}
                        </p>
                      )}
                      <p className="leading-relaxed text-ink-secondary">
                        {mix.effect}
                      </p>
                      {mix.combatTip && (
                        <p className="rounded border border-sky-700/35 bg-sky-500/10 px-2.5 py-1.5 text-ink">
                          <strong>Tip:</strong> {mix.combatTip}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: 26 Al Bhed Primers */}
      {activeTab === 'primers' && (
        <div
          id={`${tabBaseId}-panel-primers`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-primers`}
          className="space-y-4"
        >
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  All 26 Al Bhed Primers (Master Linguist Trophy)
                </h2>
              </div>
              <span className="font-mono text-xs font-bold text-cyan-200">
                {primersDone} / {AL_BHED_PRIMERS.length} Collected
              </span>
            </div>

            <div className="space-y-3.5 p-4">
              {/* XIX-XXII Permanent Missable Alert + Compilation Sphere Recovery */}
              <div className="ff10-ponr-card flex items-start gap-2.5 p-3.5 text-xs">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-ponr"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-bold text-ink">
                    PERMANENT MISSABLE ALERT: Volumes XIX, XX, XXI (Al Bhed Home) &amp; XXII
                    (Bevelle Temple)
                  </p>
                  <p className="leading-relaxed text-ink-secondary">
                    Those 4 volumes sit inside one-time story areas that lock forever. If you
                    ever miss one on a playthrough, you can collect it on a quick New Game save
                    and import it back into your main save at any{' '}
                    <strong className="text-ink">Al Bhed Compilation Sphere</strong> (Rin’s
                    Travel Agencies, Besaid, Airship) to unlock 99× Underdog’s Secret from Rin
                    and the Master Linguist trophy!
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ['all', 'All 26'],
                    ['missable', 'Permanent Missable (4)'],
                    ['unchecked', 'Unchecked Only'],
                  ] as const
                ).map(([f, label]) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={primerFilter === f}
                    onClick={() => setPrimerFilter(f)}
                    className={
                      primerFilter === f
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
                    value={primerQuery}
                    onChange={(e) => setPrimerQuery(e.target.value)}
                    placeholder="Filter by numeral, letter, or location..."
                    aria-label="Filter Al Bhed Primers"
                    className="ff10-input py-1.5 pl-8 text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-2 md:grid-cols-2">
                {filteredPrimers.map((primer) => (
                  <div
                    key={primer.id}
                    id={primer.id}
                    className="scroll-mt-36 lg:scroll-mt-24"
                  >
                    <CheckBoxRow
                      id={`party-primer-${primer.checkId}`}
                      checked={checked[primer.checkId] === true}
                      onToggle={() => onToggleChecked(primer.checkId)}
                      monoTag={`VOL. ${primer.numeral} · ${primer.letterMapping}`}
                      label={`${primer.location}`}
                      badge={<RecoveryBadge status={primer.recovery} compact />}
                      subtitle={
                        <span>
                          {primer.exactSpot}
                          {primer.cutoffNote && (
                            <>
                              {' — '}
                              <strong className="text-ponr">
                                {primer.cutoffNote}
                              </strong>
                            </>
                          )}
                        </span>
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: Blitzball & Durren */}
      {activeTab === 'blitzball' && (
        <div
          id={`${tabBaseId}-panel-blitzball`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-blitzball`}
          className="space-y-5"
        >
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header px-5 py-3">
              <h2 className="font-display text-lg font-bold text-white">
                Blitzball Checkpoints, Wakka Reels &amp; Reset Data Strategy
              </h2>
            </div>

            <div className="space-y-4 p-5 text-xs">
              <div className="grid gap-3 md:grid-cols-2">
                <CheckBoxRow
                  id="party-pickup-jecht-shot"
                  checked={checked['pickup-jecht-shot'] === true}
                  onToggle={() => onToggleChecked('pickup-jecht-shot')}
                  monoTag="STRIKER TROPHY"
                  label="Learn Jecht Shot on the S.S. Winno"
                  badge={<RecoveryBadge status="revisitable" compact />}
                  subtitle={BLITZBALL_GUIDE.jechtShot}
                />
                <CheckBoxRow
                  id="party-pickup-durren-blitz"
                  checked={checked['pickup-durren-blitz'] === true}
                  onToggle={() => onToggleChecked('pickup-durren-blitz')}
                  monoTag="PRE-SIN CUTOFF"
                  label='Recruit Durren at Calm Lands Gorge Bottom (Before Selecting "Sin"!)'
                  badge={<RecoveryBadge status="permanent-missable" compact />}
                  subtitle='Selecting "Sin" on the Fahrenheit Airship permanently removes Durren from Spira! Sign him for at least 1 match if going for True 100%.'
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="ff10-panel-muted space-y-1.5 p-3.5">
                  <h3 className="font-display text-sm font-bold text-pyrefly">
                    Fastest 26-Game Wakka Reels &amp; Sigil Route
                  </h3>
                  <p className="leading-relaxed text-ink-secondary">
                    {BLITZBALL_GUIDE.wakkaRoadmap}
                  </p>
                </div>
                <div className="ff10-panel-muted space-y-1.5 p-3.5">
                  <h3 className="font-display text-sm font-bold text-aqua">
                    Manual A + Goalie Clock-Drain Strategy
                  </h3>
                  <p className="leading-relaxed text-ink-secondary">
                    {BLITZBALL_GUIDE.clockDrainCheese}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Top Free Agents & Recruits */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <h2 className="font-display text-lg font-bold text-white">
                Top Blitzball Free Agents &amp; Recruits ({BLITZBALL_RECRUITS.length})
              </h2>
              <span className="font-mono text-xs text-cyan-200">
                Brother · Wedge · Ropp · Jumal / Miyu / Nimrook
              </span>
            </div>
            <div className="grid gap-3 p-5 md:grid-cols-2">
              {BLITZBALL_RECRUITS.map((player) => (
                <article
                  key={player.id}
                  id={player.id}
                  className={`scroll-mt-36 space-y-2 rounded-lg p-3.5 text-xs lg:scroll-mt-24 ${
                    player.recovery === 'permanent-missable'
                      ? 'ff10-ponr-card'
                      : 'ff10-panel'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="ff10-pill ff10-pill-aqua font-mono">
                        {player.position}
                      </span>
                      <h3 className="font-display text-base font-bold text-ink">
                        {player.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-pyrefly">
                        {player.feePerGame} Gil/game
                      </span>
                      <RecoveryBadge status={player.recovery} compact />
                    </div>
                  </div>
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Location:</strong> {player.location} ·{' '}
                    <span className="font-mono text-aqua">
                      {player.bestLevelBracket}
                    </span>
                  </p>
                  <p className="text-ink-secondary">{player.keyStats}</p>
                  <div className="flex flex-wrap gap-1">
                    {player.keyTechs.map((tech) => (
                      <span key={tech} className="ff10-pill ff10-pill-sphere">
                        {tech}
                      </span>
                    ))}
                  </div>
                  {player.cutoffNote && (
                    <p className="font-semibold text-ponr">{player.cutoffNote}</p>
                  )}
                  {player.notes && (
                    <p className="text-ink-muted">{player.notes}</p>
                  )}
                </article>
              ))}
            </div>
          </section>

          {/* Blitzball Mechanics & Prize Probability Tables */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <h2 className="font-display text-lg font-bold text-white">
                Blitzball Mechanics, Techcopy Odds &amp; Prize Probability Tables
              </h2>
              <span className="font-mono text-xs text-cyan-200">
                50%–150% Defense RNG · 3 Key Techs · Scout Lv 1–3
              </span>
            </div>
            <div className="space-y-4 p-5 text-xs">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="ff10-panel-muted space-y-1.5 p-3.5">
                  <p className="text-ink-secondary">
                    <strong className="text-ink">8 Core Stats:</strong>{' '}
                    {BLITZBALL_MECHANICS.stats}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-aqua">50%–150% RNG:</strong>{' '}
                    {BLITZBALL_MECHANICS.rngRule}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-pyrefly">Techcopy Odds:</strong>{' '}
                    {BLITZBALL_MECHANICS.techcopyOdds}
                  </p>
                </div>
                <div className="ff10-panel-muted space-y-1.5 p-3.5">
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Key Tech System:</strong>{' '}
                    {BLITZBALL_MECHANICS.keyTechSystem}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Statuses &amp; Pile Venom:</strong>{' '}
                    {BLITZBALL_MECHANICS.statusesAndPileVenom}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Scout Levels:</strong>{' '}
                    {BLITZBALL_MECHANICS.scoutLevels}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b ff10-divider font-mono text-[11px] uppercase text-ink-muted">
                      <th className="py-2 pr-3">Competition</th>
                      <th className="py-2 pr-3">Placement</th>
                      <th className="py-2">Possible Prizes &amp; Odds</th>
                    </tr>
                  </thead>
                  <tbody>
                    {BLITZBALL_PRIZE_TABLES.map((row) => (
                      <tr
                        key={`${row.competition}-${row.placement}`}
                        className="border-b ff10-divider align-top"
                      >
                        <td className="py-2 pr-3 font-mono font-bold uppercase text-aqua">
                          {row.competition}
                        </td>
                        <td className="py-2 pr-3 font-bold text-ink">
                          {row.placement}
                        </td>
                        <td className="py-2 text-ink-secondary">{row.pool}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* All 60 Blitzball Techniques + Tech Find */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <h2 className="font-display text-lg font-bold text-white">
                All {BLITZBALL_TECHNIQUES.length} Blitzball Techniques (60 Techs + Tech Find)
              </h2>
              <span className="font-mono text-xs text-cyan-200">
                * = Deducted at Match Start
              </span>
            </div>
            <div className="space-y-3 p-4 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ['all', `All (${BLITZBALL_TECHNIQUES.length})`],
                    ['special-shot', 'Special Shots (5)'],
                    ['status-shot', 'Status Shots (9)'],
                    ['status-pass', 'Passes (9)'],
                    ['status-tackle', 'Tackles (9)'],
                    ['anti-status', 'Anti-Status (8)'],
                    ['passive', 'Passive (9)'],
                  ] as const
                ).map(([g, label]) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={blitzGroup === g}
                    onClick={() => setBlitzGroup(g)}
                    className={
                      blitzGroup === g
                        ? 'ff10-btn-primary py-1 text-xs'
                        : 'ff10-btn py-1 text-xs'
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
                    value={blitzQuery}
                    onChange={(e) => setBlitzQuery(e.target.value)}
                    placeholder="Search Jecht Shot 2, Sphere Shot, Golden Arm, Hi-Risk..."
                    aria-label="Filter Blitzball techniques"
                    className="ff10-input py-1.5 pl-8 text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-2 md:grid-cols-2">
                {filteredBlitzTechs.map((tech) => (
                  <article
                    key={tech.id}
                    id={tech.id}
                    className="ff10-panel scroll-mt-36 space-y-1 p-3 lg:scroll-mt-24"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <h3 className="font-display text-sm font-bold text-ink">
                        {tech.name}
                      </h3>
                      <div className="flex items-center gap-1.5">
                        {tech.hpCost !== undefined && (
                          <span className="ff10-pill ff10-pill-sphere font-mono">
                            HP Cost: {tech.hpCost}
                          </span>
                        )}
                        <span className="ff10-pill ff10-pill-aqua">
                          {tech.acquisition}
                        </span>
                      </div>
                    </div>
                    <p className="text-ink-secondary">{tech.effect}</p>
                    {tech.notes && (
                      <p className="text-[11px] text-ink-muted">{tech.notes}</p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
