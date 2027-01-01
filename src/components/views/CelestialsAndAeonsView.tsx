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
  BookOpen,
  Flame,
  Grid,
  Search,
  ShieldAlert,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  AEON_MECHANICS_NOTES,
  AEON_UNIQUE_ABILITIES,
  CHARACTER_GRID_PATHS,
  CORE_COMMANDS,
  CTB_FORMULAS,
  CTB_TICK_TABLE,
  SPHERE_CATALOG,
  SPHERE_GRID_ABILITIES,
} from '../../data/abilitiesAndStatuses';
import {
  AEONS,
  CELESTIAL_MIRROR_STEPS,
  CELESTIAL_WEAPONS,
  getCrestName,
  getSigilName,
  SPHERE_GRID_GUIDE,
  YOJIMBO_GUIDE,
} from '../../data/celestialsAndAeons';
import { useTargetHighlight } from '../../hooks/useTargetHighlight';
import type {
  NamingPlatform,
  NavigationTarget,
  SphereGridAbilityCategory,
  SphereGridMode,
} from '../../types/guide';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { RecoveryBadge } from '../ui/RecoveryBadge';
import { SphereGridEndgameSchematic } from '../ui/SphereGridEndgameSchematic';

export interface CelestialsAndAeonsViewProps {
  checked: Record<string, boolean>;
  onToggleChecked: (id: string, value?: boolean) => void;
  namingPlatform: NamingPlatform;
  onChangeNamingPlatform: (platform: NamingPlatform) => void;
  sphereGridMode: SphereGridMode;
  onChangeSphereGridMode: (mode: SphereGridMode) => void;
  onNavigate: (target: NavigationTarget) => void;
  targetId?: string;
  subTab?: string;
  navNonce?: number;
}

type CelestialTab = 'weapons' | 'aeons' | 'sphere-grid';

const TABS: readonly { readonly id: CelestialTab; readonly label: string }[] = [
  { id: 'weapons', label: '7 Celestial Weapons' },
  { id: 'aeons', label: '8 Aeons & Yojimbo' },
  { id: 'sphere-grid', label: 'Sphere Grid & Don Tonberry' },
];

const SCALING_LABELS: Record<'high-hp' | 'high-mp' | 'inverse-low-hp', string> = {
  'high-hp': 'High HP% Scaling',
  'high-mp': 'High MP% Scaling',
  'inverse-low-hp': 'Inverse Low HP% (50%–216.7%)',
};

function normalizeSubTab(raw?: string): CelestialTab {
  if (raw === 'aeons') return 'aeons';
  if (raw === 'sphere-grid') return 'sphere-grid';
  return 'weapons';
}

export function CelestialsAndAeonsView({
  checked,
  onToggleChecked,
  namingPlatform,
  onChangeNamingPlatform,
  sphereGridMode,
  onChangeSphereGridMode,
  onNavigate,
  targetId,
  subTab,
  navNonce,
}: CelestialsAndAeonsViewProps) {
  const [activeTab, setActiveTab] = useState<CelestialTab>(() =>
    normalizeSubTab(subTab),
  );
  const [abilityCat, setAbilityCat] = useState<
    'all' | SphereGridAbilityCategory
  >('all');
  const [abilityQuery, setAbilityQuery] = useState('');
  const [aeonTeachQuery, setAeonTeachQuery] = useState('');
  const tabBaseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (subTab) {
      setActiveTab(normalizeSubTab(subTab));
    }
    if (targetId) {
      setAbilityCat('all');
      setAbilityQuery('');
      setAeonTeachQuery('');
    }
  }, [subTab, targetId, navNonce]);

  const teachableAbilities = useMemo(
    () => SPHERE_GRID_ABILITIES.filter((a) => Boolean(a.aeonTeachItem)),
    [],
  );

  const filteredTeachable = useMemo(() => {
    const q = aeonTeachQuery.trim().toLowerCase();
    if (!q) return teachableAbilities;
    return teachableAbilities.filter((a) =>
      [a.name, a.category, a.aeonTeachItem ?? '', a.aeonDefaults ?? '', a.effect]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [aeonTeachQuery, teachableAbilities]);

  const filteredAbilities = useMemo(() => {
    const q = abilityQuery.trim().toLowerCase();
    return SPHERE_GRID_ABILITIES.filter((a) => {
      if (abilityCat !== 'all' && a.category !== abilityCat) return false;
      if (!q) return true;
      return [
        a.name,
        a.category,
        a.stdGrid,
        a.expGrid ?? '',
        a.aeonTeachItem ?? '',
        a.effect,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [abilityCat, abilityQuery]);

  useTargetHighlight(
    targetId,
    navNonce,
    !subTab || activeTab === normalizeSubTab(subTab),
  );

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
    const next = TABS[nextIdx];
    if (next) {
      setActiveTab(next.id);
      tabRefs.current[nextIdx]?.focus();
    }
  }

  const fullyAwakenedCount = CELESTIAL_WEAPONS.filter(
    (w) =>
      checked[w.checkId] === true &&
      checked[w.crestCheckId] === true &&
      checked[w.sigilCheckId] === true,
  ).length;
  const aeonsCleared = AEONS.filter((a) => checked[a.checkId] === true).length;

  return (
    <div className="space-y-5">
      {/* Header & Roving Tablist */}
      <section className="ff10-window overflow-hidden">
        <div className="ff10-window-header flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                7 Celestial Weapons, 8 Aeons &amp; Sphere Grid
              </h1>
              <p className="text-xs text-sky-100">
                Live PS/Steam vs. Xbox/Switch Crest &amp; Sigil names, Yojimbo Zanmato formulas,
                and Don Tonberry endgame stat-maxing
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="ff10-pill ff10-pill-celestial">
              {namingPlatform === 'ps-steam'
                ? 'PS / Steam (Roman)'
                : 'Xbox / Switch (Wu Xing)'}
            </span>
            <span className="font-mono text-xs font-bold text-cyan-200">
              {fullyAwakenedCount}/7 Full Weapons · {aeonsCleared}/8 Aeons
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div
            role="tablist"
            aria-label="Celestials, Aeons, and Sphere Grid sections"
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
                  onClick={() => setActiveTab(tab.id)}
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

          {/* Instant Platform Naming Switcher */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-ink-muted">
              Crest/Sigil Names:
            </span>
            <button
              type="button"
              aria-pressed={namingPlatform === 'ps-steam'}
              onClick={() => onChangeNamingPlatform('ps-steam')}
              className={
                namingPlatform === 'ps-steam'
                  ? 'ff10-btn-secondary py-1 text-xs'
                  : 'ff10-btn py-1 text-xs'
              }
            >
              PS / Steam
            </button>
            <button
              type="button"
              aria-pressed={namingPlatform === 'xbox-switch'}
              onClick={() => onChangeNamingPlatform('xbox-switch')}
              className={
                namingPlatform === 'xbox-switch'
                  ? 'ff10-btn-secondary py-1 text-xs'
                  : 'ff10-btn py-1 text-xs'
              }
            >
              Xbox / Switch
            </button>
          </div>
        </div>
      </section>

      {/* TAB 1: 7 Celestial Weapons */}
      {activeTab === 'weapons' && (
        <div
          id={`${tabBaseId}-panel-weapons`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-weapons`}
          className="space-y-5"
        >
          {/* 6-Step Celestial Mirror Quest + Remiem 5-Chest Race */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  6-Step Celestial Mirror Quest &amp; Remiem 5-Chest Race
                </h2>
              </div>
              <span className="font-mono text-xs text-cyan-200">
                Required to unseal &amp; upgrade all 7 Weapons
              </span>
            </div>

            <div className="space-y-4 p-5">
              <div className="grid gap-2.5 md:grid-cols-2">
                <CheckBoxRow
                  id="cel-pickup-celestial-mirror"
                  checked={checked['pickup-celestial-mirror'] === true}
                  onToggle={() => onToggleChecked('pickup-celestial-mirror')}
                  monoTag="KEY ITEM"
                  label="Forge the Celestial Mirror (Remiem -> Macalania Woods)"
                  badge={<RecoveryBadge status="revisitable" compact />}
                  subtitle="Cloudy Mirror from first Remiem Chocobo Race win -> reunite Macalania family -> Crystal Altar."
                />
                <CheckBoxRow
                  id="cel-pickup-remiem-5-chests"
                  checked={checked['pickup-remiem-5-chests'] === true}
                  onToggle={() => onToggleChecked('pickup-remiem-5-chests')}
                  monoTag="CHOCOBO MASTER"
                  label="Remiem Temple Chocobo Race: 5-Chest Win (Three Stars x60)"
                  badge={<RecoveryBadge status="revisitable" compact />}
                  subtitle="Open 5 chests and finish ahead of the opponent for the Chocobo Master trophy (0 pole hits also awards 60x Three Stars; 4 chests = 30x Pendulum, 3 chests = 30x Wings to Discovery)."
                />
              </div>

              <ol className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
                {CELESTIAL_MIRROR_STEPS.map((step) => (
                  <li key={step.order} className="ff10-panel-muted p-3 text-xs">
                    <p className="font-mono text-[11px] font-bold text-aqua">
                      STEP {step.order} · {step.location}
                    </p>
                    <h3 className="mt-0.5 font-display text-sm font-bold text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1 leading-relaxed text-ink-secondary">
                      {step.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* All 7 Celestial Weapon Cards */}
          <div className="space-y-4">
            {CELESTIAL_WEAPONS.map((w) => {
              const crestName = getCrestName(w, namingPlatform);
              const sigilName = getSigilName(w, namingPlatform);
              const stageCount =
                (checked[w.checkId] ? 1 : 0) +
                (checked[w.crestCheckId] ? 1 : 0) +
                (checked[w.sigilCheckId] ? 1 : 0);

              return (
                <article
                  key={w.id}
                  id={w.id}
                  className="ff10-window scroll-mt-36 overflow-hidden lg:scroll-mt-24"
                >
                  <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Swords className="h-4 w-4 text-amber-300" aria-hidden="true" />
                      <h2 className="font-display text-lg font-bold text-white">
                        {w.weaponName} — {w.heroName}
                      </h2>
                      <span className="ff10-pill ff10-pill-celestial">
                        {SCALING_LABELS[w.scalingType]}
                      </span>
                      {w.linkedAeon && (
                        <span className="ff10-pill ff10-pill-aqua">
                          Gives {w.linkedAeon} Break Damage Limit
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs font-bold text-cyan-200">
                      {stageCount}/3 Awakened
                    </span>
                  </div>

                  <div className="space-y-3.5 p-5">
                    {w.cutoffNote && (
                      <div className="ff10-ponr-card flex items-start gap-2 p-3 text-xs">
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0 text-ponr"
                          aria-hidden="true"
                        />
                        <p className="leading-relaxed text-ink">{w.cutoffNote}</p>
                      </div>
                    )}

                    {/* 3 Interactive Stage Checkboxes: Base Weapon, Crest, Sigil */}
                    <div className="grid gap-2.5 lg:grid-cols-3">
                      <CheckBoxRow
                        id={`cel-wpn-${w.checkId}`}
                        checked={checked[w.checkId] === true}
                        onToggle={() => onToggleChecked(w.checkId)}
                        monoTag="STAGE 1"
                        label={`Base Weapon: ${w.weaponName}`}
                        badge={<RecoveryBadge status={w.recovery} compact />}
                        subtitle={w.weaponLocation}
                      />
                      <CheckBoxRow
                        id={`cel-crest-${w.crestCheckId}`}
                        checked={checked[w.crestCheckId] === true}
                        onToggle={() => onToggleChecked(w.crestCheckId)}
                        monoTag="STAGE 2"
                        label={crestName}
                        badge={<RecoveryBadge status={w.crestRecovery} compact />}
                        subtitle={w.crestLocation}
                      />
                      <CheckBoxRow
                        id={`cel-sigil-${w.sigilCheckId}`}
                        checked={checked[w.sigilCheckId] === true}
                        onToggle={() => onToggleChecked(w.sigilCheckId)}
                        monoTag="STAGE 3"
                        label={sigilName}
                        badge={<RecoveryBadge status={w.sigilRecovery} compact />}
                        subtitle={w.sigilMethod}
                      />
                    </div>

                    {/* Abilities + Hidden Formula + Minigame Tactics */}
                    <div className="grid gap-3 lg:grid-cols-2">
                      <div className="ff10-panel-muted space-y-2 p-3.5 text-xs">
                        <div className="flex flex-wrap gap-1.5">
                          {w.abilities.map((ab) => (
                            <span key={ab} className="ff10-pill ff10-pill-sphere">
                              {ab}
                            </span>
                          ))}
                        </div>
                        <p className="leading-relaxed text-ink-secondary">
                          <strong className="text-ink">Hidden Damage Formula:</strong>{' '}
                          {w.hiddenFormula}
                        </p>
                      </div>

                      {w.minigameTips && (
                        <div className="ff10-panel space-y-1 p-3.5 text-xs">
                          <p className="font-display text-xs font-bold uppercase tracking-wide text-pyrefly">
                            Minigame &amp; Unlock Strategy
                          </p>
                          <p className="leading-relaxed text-ink-secondary">
                            {w.minigameTips}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: 8 Aeons & Yojimbo */}
      {activeTab === 'aeons' && (
        <div
          id={`${tabBaseId}-panel-aeons`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-aeons`}
          className="space-y-5"
        >
          <div className="grid gap-4 lg:grid-cols-2">
            {AEONS.map((aeon) => (
              <article
                key={aeon.id}
                id={aeon.id}
                className="ff10-window scroll-mt-36 overflow-hidden lg:scroll-mt-24"
              >
                <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Flame className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                    <h2 className="font-display text-base font-bold text-white">
                      #{aeon.no} · {aeon.name}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="ff10-pill ff10-pill-sphere">
                      {aeon.optional ? 'Optional Aeon' : 'Story Aeon'}
                    </span>
                    <RecoveryBadge status={aeon.recovery} compact />
                  </div>
                </div>

                <div className="space-y-3 p-4 text-xs">
                  <CheckBoxRow
                    id={`aeon-chk-${aeon.checkId}`}
                    checked={checked[aeon.checkId] === true}
                    onToggle={() => onToggleChecked(aeon.checkId)}
                    monoTag={`AEON #${aeon.no}`}
                    label={`Acquire ${aeon.name}`}
                    subtitle={`${aeon.templeOrLocation} — ${aeon.acquisition}`}
                  />

                  {aeon.id === 'aeon-valefor' && (
                    <CheckBoxRow
                      id="aeon-pickup-valefor-energy-blast"
                      checked={checked['pickup-valefor-energy-blast'] === true}
                      onToggle={() => onToggleChecked('pickup-valefor-energy-blast')}
                      compact
                      monoTag="2ND OVERDRIVE"
                      label="Valefor Energy Blast (Besaid Dog — Before Dark Valefor!)"
                      badge={<RecoveryBadge status="dark-aeon-gated" compact />}
                      subtitle={aeon.secondOverdriveNote}
                    />
                  )}

                  {aeon.id === 'aeon-yojimbo' && (
                    <CheckBoxRow
                      id="aeon-pickup-yojimbo-option-3"
                      checked={checked['pickup-yojimbo-option-3'] === true}
                      onToggle={() => onToggleChecked('pickup-yojimbo-option-3')}
                      compact
                      monoTag="PERMANENT CHOICE"
                      label='Select Option 3 ("To defeat the most powerful of enemies")'
                      badge={<RecoveryBadge status="permanent-missable" compact />}
                      subtitle="Permanently sets optimal ZanmatoRes (0.4 vs. superbosses, 0.8 vs. story/Arena) on this save file!"
                    />
                  )}

                  <div className="ff10-panel-muted space-y-1.5 p-3">
                    <p className="text-ink-secondary">
                      <strong className="text-ink">Element:</strong> {aeon.element}
                    </p>
                    <p className="text-ink-secondary">
                      <strong className="text-ink">Special Ability:</strong>{' '}
                      {aeon.specialAbility}
                    </p>
                    <p className="text-ink-secondary">
                      <strong className="text-ink">Overdrive:</strong>{' '}
                      {aeon.overdrive}
                      {aeon.secondOverdrive && ` | 2nd: ${aeon.secondOverdrive}`}
                    </p>
                    <p className="text-ink-secondary">
                      <strong className="text-pyrefly">Break Damage Limit:</strong>{' '}
                      {aeon.bdlSource}
                    </p>
                  </div>

                  {aeon.cutoffNote && (
                    <p className="rounded border border-rose-700/45 bg-rose-500/10 px-2.5 py-2 font-medium text-ponr">
                      {aeon.cutoffNote}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Yojimbo Haggling, Compatibility & Zanmato Payment Table */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  Yojimbo Haggling, Compatibility &amp; Zanmato Power-of-2 Table
                </h2>
              </div>
              <span className="font-mono text-xs text-cyan-200">
                Zanmato Triggers at Motivation ≥ {YOJIMBO_GUIDE.zanmatoThreshold}
              </span>
            </div>

            <div className="space-y-4 p-5 text-xs">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="ff10-panel-muted space-y-1.5 p-3.5">
                  <p className="font-display text-sm font-bold text-aqua">
                    Recommended Dialogue &amp; Optimal Haggling
                  </p>
                  <p className="text-ink">
                    <strong>Dialogue:</strong> {YOJIMBO_GUIDE.recommendedChoice}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Buffer Ask (190,350 Gil):</strong>{' '}
                    <span className="font-mono">{YOJIMBO_GUIDE.hagglePathStandard}</span>
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Exact Floor (178,931 Gil):</strong>{' '}
                    <span className="font-mono">{YOJIMBO_GUIDE.hagglePathAggressive}</span>
                  </p>
                  <p className="pt-1 font-mono text-[11px] text-aqua">
                    {YOJIMBO_GUIDE.formula}
                  </p>
                </div>

                <div className="ff10-panel-muted space-y-2 p-3.5">
                  <p className="font-display text-sm font-bold text-pyrefly">
                    Hidden Compatibility (0–255, starts at 128)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {YOJIMBO_GUIDE.compatibilityDeltas.map((row) => (
                      <span
                        key={row.action}
                        className={`ff10-pill ${
                          row.delta.startsWith('+')
                            ? 'recovery-revisitable'
                            : row.delta === '0'
                              ? 'ff10-pill-sphere'
                              : 'recovery-permanent-missable'
                        }`}
                      >
                        {row.action}: {row.delta}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b ff10-divider font-mono text-[11px] uppercase text-ink-muted">
                      <th className="py-2 pr-3">Payment (Power of 2)</th>
                      <th className="py-2 pr-3">Base Bonus</th>
                      <th className="py-2">Recommended Use Case</th>
                    </tr>
                  </thead>
                  <tbody>
                    {YOJIMBO_GUIDE.paymentBrackets.map((b) => (
                      <tr key={b.gil} className="border-b ff10-divider">
                        <td className="py-2 pr-3 font-mono font-bold text-pyrefly">
                          {b.gil.toLocaleString('en-US')} Gil
                        </td>
                        <td className="py-2 pr-3 font-mono font-bold text-aqua">
                          +{b.bonus}
                        </td>
                        <td className="py-2 text-ink-secondary">{b.useCase}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Aeon Unique Specials, KO Recovery & Hidden Equipment */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  Aeon Unique Abilities, KO Recovery &amp; Hidden Equipment
                </h2>
              </div>
              <span className="font-mono text-xs text-cyan-200">
                Summoner’s Soul (67 Teachable) · Aeon’s Soul Stat Growth
              </span>
            </div>
            <div className="space-y-4 p-5 text-xs">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="ff10-panel-muted space-y-1.5 p-3.5">
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Summoner’s Soul:</strong>{' '}
                    {AEON_MECHANICS_NOTES.summonersSoul}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Aeon’s Soul &amp; Battle Growth:</strong>{' '}
                    {AEON_MECHANICS_NOTES.aeonsSoulGrowth}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-aqua">Non-Teachable (18):</strong>{' '}
                    {AEON_MECHANICS_NOTES.nonTeachableSummary}
                  </p>
                </div>
                <div className="ff10-panel-muted space-y-1.5 p-3.5">
                  <p className="text-ink-secondary">
                    <strong className="text-pyrefly">Hidden Innate Equipment:</strong>{' '}
                    {AEON_MECHANICS_NOTES.hiddenEquipment}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Magus Sisters AI Pools:</strong>{' '}
                    {AEON_MECHANICS_NOTES.magusAiPools}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b ff10-divider font-mono text-[11px] uppercase text-ink-muted">
                      <th className="py-2 pr-3">Aeon</th>
                      <th className="py-2 pr-3">Unique Special (Rank)</th>
                      <th className="py-2 pr-3">Overdrive (Rank)</th>
                      <th className="py-2 pr-3">KO Recovery</th>
                      <th className="py-2">Effect</th>
                    </tr>
                  </thead>
                  <tbody>
                    {AEON_UNIQUE_ABILITIES.map((row) => (
                      <tr key={row.id} className="border-b ff10-divider align-top">
                        <td className="py-2 pr-3 font-bold text-ink">{row.aeon}</td>
                        <td className="py-2 pr-3 font-mono text-aqua">
                          {row.name} (R{row.rank})
                        </td>
                        <td className="py-2 pr-3 font-mono text-pyrefly">
                          {row.overdriveName} (R{row.overdriveRank})
                        </td>
                        <td className="py-2 pr-3 font-mono text-ink-secondary">
                          {row.koRecoveryBattles} battles
                        </td>
                        <td className="py-2 text-ink-secondary">{row.effect}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <details className="ff10-details">
                <summary>
                  <span className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-aqua" aria-hidden="true" />
                    <span>
                      All {teachableAbilities.length} Aeon Ability Teaching Costs
                      (Summoner’s Soul)
                    </span>
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">
                    Expand Table
                  </span>
                </summary>
                <div className="space-y-3 p-3.5">
                  <div className="relative max-w-md">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={aeonTeachQuery}
                      onChange={(e) => setAeonTeachQuery(e.target.value)}
                      placeholder="Filter by ability, item cost, or default Aeon..."
                      aria-label="Filter Aeon teachable abilities"
                      className="ff10-input py-1.5 pl-8 text-xs"
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b ff10-divider font-mono text-[11px] uppercase text-ink-muted">
                          <th className="py-2 pr-3">Ability</th>
                          <th className="py-2 pr-3">Type</th>
                          <th className="py-2 pr-3">Teach Item Cost</th>
                          <th className="py-2 pr-3">Default Aeons</th>
                          <th className="py-2">Effect</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTeachable.map((ab) => (
                          <tr
                            key={`teach-${ab.id}`}
                            className="border-b ff10-divider align-top"
                          >
                            <td className="py-2 pr-3 font-bold text-ink">
                              {ab.name}
                            </td>
                            <td className="py-2 pr-3 font-mono uppercase text-ink-muted">
                              {ab.category}
                            </td>
                            <td className="py-2 pr-3 font-mono font-bold text-pyrefly">
                              {ab.aeonTeachQty}× {ab.aeonTeachItem}
                            </td>
                            <td className="py-2 pr-3 text-aqua">
                              {ab.aeonDefaults ?? '—'}
                            </td>
                            <td className="py-2 text-ink-secondary">
                              {ab.effect}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </details>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: Sphere Grid & Don Tonberry */}
      {activeTab === 'sphere-grid' && (
        <div
          id={`${tabBaseId}-panel-sphere-grid`}
          role="tabpanel"
          aria-labelledby={`${tabBaseId}-tab-sphere-grid`}
          className="space-y-5"
        >
          {/* Interactive Sphere Grid Endgame Schematic */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <Grid className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  Endgame Stat-Maxing &amp; Arena Power Loop
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    view: 'arena',
                    subTab: 'planner',
                    targetId: 'stat-max-planner',
                  })
                }
                className="ff10-btn py-1 text-xs"
              >
                Open Full Stat-Max &amp; Bribe Planner →
              </button>
            </div>
            <div className="p-4">
              <SphereGridEndgameSchematic
                checked={checked}
                sphereGridMode={sphereGridMode}
                onChangeSphereGridMode={onChangeSphereGridMode}
                onNavigate={onNavigate}
              />
            </div>
          </section>

          {/* Standard vs Expert Comparison Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            {SPHERE_GRID_GUIDE.grids.map((grid) => {
              const active = sphereGridMode === grid.mode;
              return (
                <div
                  key={grid.mode}
                  className={`ff10-window space-y-2.5 p-4 text-xs ${
                    active ? 'ring-2 ring-cyan-400' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-ink">
                      {grid.label}
                    </h3>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeSphereGridMode(grid.mode)}
                      className={
                        active
                          ? 'ff10-btn-primary py-1 text-xs'
                          : 'ff10-btn py-1 text-xs'
                      }
                    >
                      {active ? 'Active Grid' : 'Select Grid'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 font-mono">
                    <span className="ff10-pill ff10-pill-aqua">
                      {grid.totalNodes} Total Nodes
                    </span>
                    <span className="ff10-pill ff10-pill-sphere">
                      {grid.editableNodes} Editable
                    </span>
                    <span className="ff10-pill ff10-pill-celestial">
                      {grid.abilityNodes} Abilities
                    </span>
                  </div>
                  <p className="text-ink-secondary">{grid.breakdown}</p>
                  <p className="leading-relaxed text-ink">{grid.bestFor}</p>
                </div>
              );
            })}
          </div>

          {/* Don Tonberry Overdrive->AP & Kottos 40x Red Spheres */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header px-5 py-3">
              <h2 className="font-display text-lg font-bold text-white">
                Don Tonberry 99 Sphere Level Trick &amp; Kottos 40× Red Sphere Refill
              </h2>
            </div>
            <div className="grid gap-3 p-5 text-xs md:grid-cols-2">
              <div className="ff10-panel-muted space-y-2 p-3.5">
                <p className="text-ink-secondary">
                  <strong className="text-ink">1. AP Weapon:</strong>{' '}
                  {SPHERE_GRID_GUIDE.donTonberrySetup.weapon}
                </p>
                <p className="text-ink-secondary">
                  <strong className="text-ink">2. Armor Setup:</strong>{' '}
                  {SPHERE_GRID_GUIDE.donTonberrySetup.armor}
                </p>
                <p className="text-ink-secondary">
                  <strong className="text-ink">3. Overdrive Modes:</strong>{' '}
                  {SPHERE_GRID_GUIDE.donTonberrySetup.overdriveModes}
                </p>
              </div>
              <div className="ff10-panel-muted space-y-2 p-3.5">
                <p className="text-ink-secondary">
                  <strong className="text-aqua">4. 2-Minute Battle Loop:</strong>{' '}
                  {SPHERE_GRID_GUIDE.donTonberrySetup.loop}
                </p>
                <p className="text-ink-secondary">
                  <strong className="text-pyrefly">5. Kottos 40× Red Spheres:</strong>{' '}
                  {SPHERE_GRID_GUIDE.donTonberrySetup.redSphereRefill}
                </p>
              </div>
            </div>
          </section>

          {/* Exact Penance & Dark Aeon Stat Caps Table */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <h2 className="font-display text-lg font-bold text-white">
                Exact Endgame Stat Caps &amp; Purple Sphere Sources
              </h2>
              <span className="font-mono text-xs text-cyan-200">
                Penance &amp; Dark Magus Sisters Ready
              </span>
            </div>
            <div className="space-y-3 p-5">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b ff10-divider font-mono text-[11px] uppercase text-ink-muted">
                      <th className="py-2 pr-3">Stat</th>
                      <th className="py-2 pr-3">Target Cap</th>
                      <th className="py-2 pr-3">Nodes</th>
                      <th className="py-2 pr-3">Arena Source</th>
                      <th className="py-2">Math &amp; Reasoning</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SPHERE_GRID_GUIDE.statMaxTargets.map((row) => (
                      <tr key={row.stat} className="border-b ff10-divider align-top">
                        <td className="py-2.5 pr-3 font-bold text-ink">
                          {row.stat}
                        </td>
                        <td className="py-2.5 pr-3 font-mono font-bold text-aqua">
                          {row.targetValue}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-ink-secondary">
                          {row.nodesNeeded}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-pyrefly">
                          {row.arenaSource}
                        </td>
                        <td className="py-2.5 leading-relaxed text-ink-secondary">
                          {row.mathNote}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="ff10-panel-muted p-3 text-xs leading-relaxed text-ink-secondary">
                <strong className="text-ink">Perfect Sphere Master Tip:</strong>{' '}
                {SPHERE_GRID_GUIDE.trophyTip}
              </p>
            </div>
          </section>

          {/* All 85 Sphere Grid Abilities (GameFAQs Complete Ability Table) */}
          <section className="ff10-window overflow-hidden">
            <div className="ff10-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  All {SPHERE_GRID_ABILITIES.length} Sphere Grid Abilities (MP, Rank, Power &amp; Aeon Cost)
                </h2>
              </div>
              <span className="font-mono text-xs text-cyan-200">
                22 Skill · 22 Special · 22 Wht Magic · 19 Blk Magic
              </span>
            </div>
            <div className="space-y-3 p-4 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ['all', `All (${SPHERE_GRID_ABILITIES.length})`],
                    ['skill', 'Skill (22)'],
                    ['special', 'Special (22)'],
                    ['wht-magic', 'Wht Magic (22)'],
                    ['blk-magic', 'Blk Magic (19)'],
                  ] as const
                ).map(([cat, label]) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={abilityCat === cat}
                    onClick={() => setAbilityCat(cat)}
                    className={
                      abilityCat === cat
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
                    value={abilityQuery}
                    onChange={(e) => setAbilityQuery(e.target.value)}
                    placeholder="Search Quick Hit, Hastega, Holy, Ultima, hero path, Aeon cost..."
                    aria-label="Filter Sphere Grid abilities"
                    className="ff10-input py-1.5 pl-8 text-xs"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b ff10-divider font-mono text-[11px] uppercase text-ink-muted">
                      <th className="py-2 pr-3">Ability</th>
                      <th className="py-2 pr-2">MP</th>
                      <th className="py-2 pr-2">Rank</th>
                      <th className="py-2 pr-3">Grid (Std / Exp)</th>
                      <th className="py-2 pr-3">Aeon Teach</th>
                      <th className="py-2">Effect</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAbilities.map((ab) => (
                      <tr
                        key={ab.id}
                        id={ab.id}
                        className="scroll-mt-36 border-b ff10-divider align-top lg:scroll-mt-24"
                      >
                        <td className="py-2 pr-3">
                          <span className="font-bold text-ink">{ab.name}</span>
                          {ab.edition === 'hd-int' && (
                            <span className="ff10-pill ff10-pill-celestial ml-1.5">
                              HD/Int
                            </span>
                          )}
                          {ab.flags && (
                            <span className="ml-1 font-mono text-[10px] text-ink-muted">
                              {ab.flags}
                            </span>
                          )}
                        </td>
                        <td className="py-2 pr-2 font-mono text-aqua">
                          {ab.mp}
                        </td>
                        <td className="py-2 pr-2 font-mono text-ink-secondary">
                          R{ab.rank}
                          {ab.power ? ` · P${ab.power}` : ''}
                        </td>
                        <td className="py-2 pr-3 text-ink-secondary">
                          {ab.stdGrid}
                          {ab.expGrid ? (
                            <span className="text-pyrefly"> / {ab.expGrid}</span>
                          ) : null}
                        </td>
                        <td className="py-2 pr-3 font-mono text-[11px] text-ink-secondary">
                          {ab.aeonTeachItem && ab.aeonTeachQty
                            ? `${ab.aeonTeachQty}× ${ab.aeonTeachItem}`
                            : 'No'}
                        </td>
                        <td className="py-2 leading-relaxed text-ink-secondary">
                          {ab.effect}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* 7 Default Character Sphere Grid Paths + 30 Spheres + CTB Tick Speed Table */}
          <div className="grid gap-4 lg:grid-cols-2">
            <details className="ff10-details">
              <summary>
                <span className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-pyrefly" aria-hidden="true" />
                  <span>
                    7 Default Character Sphere Grid Paths (S.Lv Milestones &amp; Expert)
                  </span>
                </span>
                <span className="font-mono text-[11px] text-ink-muted">
                  Expand
                </span>
              </summary>
              <div className="space-y-3 p-4 text-xs">
                {CHARACTER_GRID_PATHS.map((path) => (
                  <div key={path.heroId} className="ff10-panel space-y-1.5 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-ink">
                        {path.heroName} ({path.gridColor})
                      </h3>
                      <span className="font-mono text-[11px] text-aqua">
                        Flows into {path.flowsInto}
                      </span>
                    </div>
                    <p className="text-ink-muted">
                      <strong className="text-ink">Starts with:</strong>{' '}
                      {path.startingAbilities.join(', ')}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {path.orderedMilestones.map((m) => (
                        <span
                          key={`${path.heroId}-${m.ability}`}
                          className={`ff10-pill ${
                            m.hdOnly ? 'ff10-pill-celestial' : 'ff10-pill-sphere'
                          }`}
                        >
                          {m.ability} ({m.sLvNote})
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] text-ink-secondary">
                      <strong className="text-ink">Expert Grid:</strong>{' '}
                      {path.expertNotes}
                    </p>
                  </div>
                ))}
              </div>
            </details>

            <details className="ff10-details">
              <summary>
                <span className="flex items-center gap-2">
                  <Grid className="h-4 w-4 text-aqua" aria-hidden="true" />
                  <span>
                    All {SPHERE_CATALOG.length} Sphere Types, Core Commands &amp; CTB Tick Table
                  </span>
                </span>
                <span className="font-mono text-[11px] text-ink-muted">
                  Expand
                </span>
              </summary>
              <div className="space-y-4 p-4 text-xs">
                <div className="ff10-panel-muted space-y-1 p-3">
                  <p className="font-display text-sm font-bold text-aqua">
                    CTB Battle &amp; AP Formulas
                  </p>
                  <p className="font-mono text-[11px] text-ink">
                    {CTB_FORMULAS.ctbCounter}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Regen:</strong> {CTB_FORMULAS.regenTick}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-ink">AP Cap:</strong> {CTB_FORMULAS.apProgressionCap}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                  {CTB_TICK_TABLE.map((row) => (
                    <div
                      key={row.agilityRange}
                      className="ff10-panel p-2 text-center font-mono"
                    >
                      <div className="text-[10px] text-ink-muted">
                        AGI {row.agilityRange}
                      </div>
                      <div className="font-bold text-aqua">
                        Tick {row.tickSpeed}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-display text-sm font-bold text-ink">
                    All {SPHERE_CATALOG.length} Sphere Types
                  </h3>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {SPHERE_CATALOG.map((sp) => (
                      <div key={sp.id} className="ff10-panel p-2">
                        <div className="font-bold text-ink">{sp.name}</div>
                        <div className="text-[11px] text-ink-secondary">
                          {sp.effect}
                        </div>
                        <div className="text-[10px] text-ink-muted">
                          Source: {sp.primarySource}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-display text-sm font-bold text-ink">
                    Core, Sub, Aeon &amp; Boss Trigger Commands ({CORE_COMMANDS.length})
                  </h3>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {CORE_COMMANDS.map((cmd) => (
                      <div key={cmd.id} className="ff10-panel p-2">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-ink">{cmd.name}</span>
                          <span className="font-mono text-[10px] text-aqua">
                            {cmd.rank}
                          </span>
                        </div>
                        <div className="text-[11px] text-ink-secondary">
                          {cmd.effect}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </details>
          </div>
        </div>
      )}
    </div>
  );
}
