import type {
  GateEvaluation,
  PlaystyleMode,
  StepPonrGate,
} from '../types/guide';
import { ACHIEVEMENTS } from './achievementsAndEditions';
import {
  ARENA_CREATIONS,
  CAPTURE_REGIONS,
  DARK_AEONS,
  PENANCE_DOSSIER,
} from './arenaAndSuperbosses';
import { AEONS, CELESTIAL_WEAPONS } from './celestialsAndAeons';
import {
  AL_BHED_PRIMERS,
  JECHT_SPHERES,
  RONSO_RAGES,
} from './partyMixesBlitzball';
import { WALKTHROUGH_STEPS } from './walkthrough';

export const CLOISTER_DESTRUCTION_IDS = [
  'cloister-besaid',
  'cloister-kilika',
  'cloister-djose',
  'cloister-macalania',
  'cloister-bevelle',
  'cloister-zanarkand',
] as const;

export const ROUTE_EVENT_IDS = [
  'pickup-valefor-energy-blast',
  'pickup-jecht-shot',
  'pickup-oaka-10001',
  'pickup-celestial-mirror',
  'pickup-remiem-5-chests',
  'pickup-yojimbo-option-3',
  'pickup-wantz-gagazet',
  'pickup-durren-blitz',
  'pickup-omega-chests',
] as const;

const CLOISTER_LABELS: Readonly<Record<string, string>> = {
  'cloister-besaid': 'Besaid Cloister Destruction Sphere (Rod of Wisdom)',
  'cloister-kilika': 'Kilika Cloister Destruction Sphere (Red Armlet)',
  'cloister-djose': 'Djose Cloister Destruction Sphere (Magic Sphere)',
  'cloister-macalania': 'Macalania Cloister Destruction Sphere (Luck Sphere)',
  'cloister-bevelle': 'Bevelle Cloister Destruction Sphere (HP Sphere)',
  'cloister-zanarkand': 'Zanarkand Cloister Destruction Sphere (Magistral Rod)',
};

const ROUTE_EVENT_LABELS: Readonly<Record<string, string>> = {
  'pickup-valefor-energy-blast': 'Valefor 2nd Overdrive: Energy Blast (Besaid Dog)',
  'pickup-jecht-shot': 'Jecht Shot Challenge (S.S. Winno)',
  'pickup-oaka-10001': 'O’aka XXIII 10,001+ Gil Investment (-30% Discount)',
  'pickup-celestial-mirror': 'Celestial Mirror (Remiem -> Macalania Woods)',
  'pickup-remiem-5-chests': 'Remiem Chocobo Race: 5-Chest Win (Chocobo Master)',
  'pickup-yojimbo-option-3': 'Yojimbo Option 3 ("Most Powerful of Enemies")',
  'pickup-wantz-gagazet': 'Speak to Wantz on Mt. Gagazet (4-Slot Shop Flag)',
  'pickup-durren-blitz': 'Recruit Durren (Before Selecting "Sin")',
  'pickup-omega-chests': 'Omega Ruins 12-Chest RNG Challenge (Optional)',
};

function dedupe(ids: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

const STEP_IDS = WALKTHROUGH_STEPS.map((s) => s.checkId);
const PRIMER_IDS = AL_BHED_PRIMERS.map((p) => p.checkId);
const JECHT_IDS = JECHT_SPHERES.map((j) => j.checkId);
const CELESTIAL_WEAPON_IDS = CELESTIAL_WEAPONS.map((w) => w.checkId);
const CELESTIAL_CREST_IDS = CELESTIAL_WEAPONS.map((w) => w.crestCheckId);
const CELESTIAL_SIGIL_IDS = CELESTIAL_WEAPONS.map((w) => w.sigilCheckId);
const AEON_IDS = AEONS.map((a) => a.checkId);
const RAGE_IDS = RONSO_RAGES.map((r) => r.checkId);
const CAPTURE_IDS = CAPTURE_REGIONS.map((c) => c.checkId);
const ARENA_IDS = ARENA_CREATIONS.map((a) => a.checkId);
const DARK_AEON_IDS = DARK_AEONS.map((d) => d.checkId);
const ACHIEVEMENT_IDS = ACHIEVEMENTS.map((a) => a.checkId);

export const ALL_PROGRESS_IDS: readonly string[] = dedupe([
  ...STEP_IDS,
  ...PRIMER_IDS,
  ...JECHT_IDS,
  ...CLOISTER_DESTRUCTION_IDS,
  ...CELESTIAL_WEAPON_IDS,
  ...CELESTIAL_CREST_IDS,
  ...CELESTIAL_SIGIL_IDS,
  ...AEON_IDS,
  ...RAGE_IDS,
  ...CAPTURE_IDS,
  ...ARENA_IDS,
  ...DARK_AEON_IDS,
  PENANCE_DOSSIER.checkId,
  ...ACHIEVEMENT_IDS,
  ...ROUTE_EVENT_IDS,
]);

export const PROGRESS_ID_SET: ReadonlySet<string> = new Set(ALL_PROGRESS_IDS);
export const TOTAL_TRACKABLES: number = ALL_PROGRESS_IDS.length;

export interface PlaystyleMeta {
  readonly mode: PlaystyleMode;
  readonly label: string;
  readonly shortLabel: string;
  readonly tagline: string;
  readonly description: string;
}

export const PLAYSTYLE_META: Readonly<Record<PlaystyleMode, PlaystyleMeta>> = {
  story: {
    mode: 'story',
    label: 'Story & Missable-Safe',
    shortLabel: 'Story+',
    tagline: 'Zero permanent regrets on a main pilgrimage run',
    description:
      'Tracks all main story chapters, the 4 permanently missable Al Bhed Primers (XIX–XXII), all 6 Cloister Destruction Spheres, critical Dark Aeon traps (Besaid Energy Blast/Jecht Sphere, Sun Crest), Wantz, and O’aka.',
  },
  platinum: {
    mode: 'platinum',
    label: 'Platinum / 34 Trophies',
    shortLabel: 'Platinum',
    tagline: 'Full 34/34 PlayStation & Steam Trophy Roadmap',
    description:
      'Tracks every chapter, Primer, Jecht Sphere, Aeon, Celestial Weapon/Crest/Sigil, Ronso Rage, 102 Captures, 35 Arena Creations, 8 Dark Aeons, Penance, and all 34 Trophies (omits non-trophy Durren & Omega 12-chest RNG).',
  },
  '100%': {
    mode: '100%',
    label: 'True 100% Completion',
    shortLabel: 'True 100%',
    tagline: 'Every single trophy, recruit, and optional challenge',
    description:
      'Tracks all Platinum objectives PLUS non-trophy permanent missables and collector feats including Durren (pre-Sin Blitzball recruit) and the 1/240 Omega Ruins 12-Chest challenge.',
  },
};

export const STORY_IDS: readonly string[] = dedupe([
  ...WALKTHROUGH_STEPS.filter((s) => s.order <= 19 || s.order === 26).map(
    (s) => s.checkId,
  ),
  'primer-02',
  'primer-19',
  'primer-20',
  'primer-21',
  'primer-22',
  'jecht-01',
  'jecht-02',
  'jecht-10',
  ...CLOISTER_DESTRUCTION_IDS,
  'aeon-valefor',
  'aeon-ifrit',
  'aeon-ixion',
  'aeon-shiva',
  'aeon-bahamut',
  'aeon-yojimbo',
  'crest-moon',
  'crest-sun',
  'crest-kimahri',
  'pickup-valefor-energy-blast',
  'pickup-jecht-shot',
  'pickup-oaka-10001',
  'pickup-yojimbo-option-3',
  'pickup-wantz-gagazet',
]);

const NON_PLATINUM_ONLY_IDS: Readonly<Record<string, true>> = {
  'pickup-durren-blitz': true,
  'pickup-omega-chests': true,
};

export const PLATINUM_IDS: readonly string[] = ALL_PROGRESS_IDS.filter(
  (id) => !NON_PLATINUM_ONLY_IDS[id],
);

export const TRUE_100_IDS: readonly string[] = ALL_PROGRESS_IDS;

const PLAYSTYLE_SETS: Readonly<Record<PlaystyleMode, ReadonlySet<string>>> = {
  story: new Set(STORY_IDS),
  platinum: new Set(PLATINUM_IDS),
  '100%': new Set(TRUE_100_IDS),
};

export function getPlaystyleIds(mode: PlaystyleMode): readonly string[] {
  if (mode === 'story') return STORY_IDS;
  if (mode === 'platinum') return PLATINUM_IDS;
  return TRUE_100_IDS;
}

export interface PlaystyleSummary {
  readonly mode: PlaystyleMode;
  readonly label: string;
  readonly completed: number;
  readonly total: number;
  readonly percent: number;
}

export function getPlaystyleSummary(
  mode: PlaystyleMode,
  checked: Record<string, boolean>,
): PlaystyleSummary {
  const ids = getPlaystyleIds(mode);
  let completed = 0;
  for (const id of ids) {
    if (checked[id]) completed += 1;
  }
  const total = ids.length;
  const percent =
    total === 0 || completed === 0
      ? 0
      : completed >= total
        ? 100
        : Math.min(99, Math.max(1, Math.round((completed / total) * 100)));
  return {
    mode,
    label: PLAYSTYLE_META[mode].label,
    completed,
    total,
    percent,
  };
}

export function evaluateGate(
  gate: StepPonrGate,
  playstyle: PlaystyleMode,
  checked: Record<string, boolean>,
): GateEvaluation {
  const scopedSet = PLAYSTYLE_SETS[playstyle];
  const filtered = gate.requiredCheckIds.filter((id) => scopedSet.has(id));
  const activeIds = filtered.length > 0 ? filtered : gate.requiredCheckIds;

  const remainingIds: string[] = [];
  const completedIds: string[] = [];
  for (const id of activeIds) {
    if (checked[id]) {
      completedIds.push(id);
    } else {
      remainingIds.push(id);
    }
  }

  return {
    gateId: gate.id,
    remainingIds,
    completedIds,
    totalScoped: activeIds.length,
    isSafe: remainingIds.length === 0,
  };
}

// Precomputed spoiler-safe and full label maps for O(1) lookup
const SAFE_LABELS = new Map<string, string>();
const SPOILER_LABELS = new Map<string, string>();

for (const step of WALKTHROUGH_STEPS) {
  const prefix = `Step ${step.order}: `;
  SAFE_LABELS.set(step.checkId, `${prefix}${step.title}`);
  SPOILER_LABELS.set(
    step.checkId,
    `${prefix}${step.spoilerTitle ?? step.title}`,
  );
}

for (const primer of AL_BHED_PRIMERS) {
  const label = `Al Bhed Primer Vol. ${primer.numeral} (${primer.letterMapping}) · ${primer.location}`;
  SAFE_LABELS.set(primer.checkId, label);
  SPOILER_LABELS.set(primer.checkId, label);
}

for (const sphere of JECHT_SPHERES) {
  const label = `${sphere.name} · ${sphere.location}`;
  SAFE_LABELS.set(sphere.checkId, label);
  SPOILER_LABELS.set(sphere.checkId, label);
}

for (const [id, label] of Object.entries(CLOISTER_LABELS)) {
  SAFE_LABELS.set(id, label);
  SPOILER_LABELS.set(id, label);
}

for (const [id, label] of Object.entries(ROUTE_EVENT_LABELS)) {
  SAFE_LABELS.set(id, label);
  SPOILER_LABELS.set(id, label);
}

for (const weapon of CELESTIAL_WEAPONS) {
  const wLabel = `Celestial Weapon: ${weapon.weaponName} (${weapon.heroName})`;
  const cLabel =
    weapon.crestNamePs === weapon.crestNameXboxSwitch
      ? `${weapon.crestNamePs} (${weapon.heroName})`
      : `${weapon.crestNamePs} / ${weapon.crestNameXboxSwitch} (${weapon.heroName})`;
  const sLabel =
    weapon.sigilNamePs === weapon.sigilNameXboxSwitch
      ? `${weapon.sigilNamePs} (${weapon.heroName})`
      : `${weapon.sigilNamePs} / ${weapon.sigilNameXboxSwitch} (${weapon.heroName})`;
  SAFE_LABELS.set(weapon.checkId, wLabel);
  SPOILER_LABELS.set(weapon.checkId, wLabel);
  SAFE_LABELS.set(weapon.crestCheckId, cLabel);
  SPOILER_LABELS.set(weapon.crestCheckId, cLabel);
  SAFE_LABELS.set(weapon.sigilCheckId, sLabel);
  SPOILER_LABELS.set(weapon.sigilCheckId, sLabel);
}

for (const aeon of AEONS) {
  const label = `Aeon: ${aeon.name}`;
  SAFE_LABELS.set(aeon.checkId, label);
  SPOILER_LABELS.set(aeon.checkId, label);
}

for (const rage of RONSO_RAGES) {
  const label = `Ronso Rage: ${rage.name}`;
  SAFE_LABELS.set(rage.checkId, label);
  SPOILER_LABELS.set(rage.checkId, label);
}

for (const region of CAPTURE_REGIONS) {
  const label = `Capture Region: ${region.region} (${region.count} Fiends)`;
  SAFE_LABELS.set(region.checkId, label);
  SPOILER_LABELS.set(region.checkId, label);
}

for (const creation of ARENA_CREATIONS) {
  const label = `Arena Creation: ${creation.name}`;
  SAFE_LABELS.set(creation.checkId, label);
  SPOILER_LABELS.set(creation.checkId, label);
}

for (const dark of DARK_AEONS) {
  const label = `Dark Aeon: ${dark.name}`;
  SAFE_LABELS.set(dark.checkId, label);
  SPOILER_LABELS.set(dark.checkId, label);
}

SAFE_LABELS.set(PENANCE_DOSSIER.checkId, 'Superboss: Penance (12,000,000 HP)');
SPOILER_LABELS.set(PENANCE_DOSSIER.checkId, 'Superboss: Penance (12,000,000 HP)');

for (const ach of ACHIEVEMENTS) {
  const safeLabel =
    ach.id === 'ach-the-eternal-calm'
      ? 'Trophy: The Eternal Calm (Final Pilgrimage Climax)'
      : ach.id === 'ach-overcoming-the-past'
        ? 'Trophy: Overcoming the Past (Zanarkand Sanctuary Boss)'
        : ach.id === 'ach-destination-of-hatred'
          ? 'Trophy: The Destination of Hatred (Sea of Sorrow Boss)'
          : `Trophy: ${ach.name}`;
  SAFE_LABELS.set(ach.checkId, safeLabel);
  SPOILER_LABELS.set(ach.checkId, `Trophy: ${ach.name}`);
}

export function getProgressLabel(id: string, spoilerSafe = true): string {
  const table = spoilerSafe ? SAFE_LABELS : SPOILER_LABELS;
  return table.get(id) ?? id.replace(/[-_]+/g, ' ');
}
