// Pure leaf data module for the FFX Stat-Maxing & Bribe Efficiency Planner.
// Zero runtime imports so Vite code-splits this planner cleanly off the cold path.

export type SphereGridVariantKey = 'standard' | 'expert';

export type StatKey =
  | 'hp'
  | 'mp'
  | 'str'
  | 'def'
  | 'mag'
  | 'mdef'
  | 'agl'
  | 'eva'
  | 'acc'
  | 'lck';

export interface SphereGridLocks {
  readonly lv1: number;
  readonly lv2: number;
  readonly lv3: number;
  readonly lv4: number;
}

export interface SphereGridStatCounts {
  readonly hp: number;
  readonly mp: number;
  readonly str: number;
  readonly def: number;
  readonly mag: number;
  readonly mdef: number;
  readonly agl: number;
  readonly eva: number;
  readonly acc: number;
  readonly lck: number;
}

export interface SphereGridSpec {
  readonly key: SphereGridVariantKey;
  readonly label: string;
  readonly totalNodes: number;
  readonly abilityNodes: number;
  readonly editableNodes: number;
  readonly nativeStatNodes: number;
  readonly emptyNodes: number;
  readonly lockNodes: number;
  readonly locks: SphereGridLocks;
  readonly nativeStatNodeBreakdown: SphereGridStatCounts;
  readonly nativeStatTotals: SphereGridStatCounts;
  readonly nativeExistingMaxNodes: SphereGridStatCounts;
  readonly clearSphereUnlockNote: string;
  readonly note: string;
}

export type StatMaxPresetId =
  | 'hp-9999-balanced'
  | 'hp-9999-mindy-crit'
  | 'hp-99999-bhpl';

export interface StatMaxPresetRow {
  readonly statKey: StatKey;
  readonly stat: string;
  readonly targetLabel: string;
  readonly targetValue: number;
  readonly targetNodes: number;
  readonly nodeBonus: string;
  readonly sphereName: string;
  readonly arenaCreationId: string;
  readonly farmerName: string;
  readonly activationSphereNote?: string;
  readonly whyTarget: string;
}

export interface StatMaxPreset {
  readonly id: StatMaxPresetId;
  readonly name: string;
  readonly shortLabel: string;
  readonly hpCap: 9999 | 99999;
  readonly recommended: boolean;
  readonly summary: string;
  readonly totalTargetNodes: number;
  readonly requiresClearSpheres: boolean;
  readonly clearSphereNote: string;
  readonly rows: readonly StatMaxPresetRow[];
}

export interface StatThresholdEntry {
  readonly id: string;
  readonly stat: 'Agility' | 'Luck' | 'Luck + Evasion';
  readonly valueLabel: string;
  readonly numericTarget: number;
  readonly benchmarkFoe: string;
  readonly effect: string;
  readonly detail: string;
}

export interface ArmorCustomizeMaterial {
  readonly ability: string;
  readonly item: string;
  readonly quantity: number;
  readonly sourceHint: string;
}

export interface EndgameArmorLoadout {
  readonly id: string;
  readonly name: string;
  readonly hpTier: '9,999 HP' | '99,999 HP';
  readonly recommended: boolean;
  readonly slots: readonly string[];
  readonly customizeMaterials: readonly ArmorCustomizeMaterial[];
  readonly bestFor: string;
  readonly whyItWorks: string;
}

export type ArenaFarmerCategory =
  | 'stat-sphere'
  | 'red-spheres'
  | 'ap-loop'
  | 'gil-farm';

export interface GilJumpstartOption {
  readonly label: string;
  readonly rewardSource: string;
  readonly abilityCustomized: string;
  readonly sellPriceGil: number;
  readonly arenaCreationId?: string;
}

export interface ArenaSphereFarmer {
  readonly id: string;
  readonly category: ArenaFarmerCategory;
  readonly resourceName: string;
  readonly statBonus: string;
  readonly farmerName: string;
  readonly arenaCreationId?: string;
  readonly enemyId?: string;
  readonly arenaClass: string;
  readonly unlockCondition: string;
  readonly yieldSummary: string;
  readonly quickTactic: string;
  readonly jumpstarts?: readonly GilJumpstartOption[];
}

export interface BribeSuccessTier {
  readonly multiplier: number;
  readonly label: string;
  readonly successPercent: number;
  readonly note: string;
}

export interface BribeMechanicsSpec {
  readonly headline: string;
  readonly successLadder: readonly BribeSuccessTier[];
  readonly versionSplitNote: string;
  readonly cumulativeOneGilTrick: string;
  readonly yieldVarianceNote: string;
  readonly sleepTrapNote: string;
  readonly maxGilCap: number;
  readonly maxGilCapNote: string;
}

export type BribeItemCategory = 'customize' | 'sphere' | 'rare-mix';

export type BribeRecommendation =
  | 'bribe-best'
  | 'unlock-first'
  | 'bribe-only'
  | 'skip-bribe'
  | 'steal-only';

export interface BribeEfficiencyEntry {
  readonly id: string;
  readonly itemName: string;
  readonly usedFor: string;
  readonly category: BribeItemCategory;
  readonly recommendation: BribeRecommendation;
  readonly primaryTarget: string;
  readonly enemyId?: string;
  readonly maxHp: number | null;
  readonly cost10xGil: number | null;
  readonly avgYield10x: number | null;
  readonly gilPerItem10x: number | null;
  readonly cost25xGil: number | null;
  readonly avgYield25x: number | null;
  readonly gilPerItem25x: number | null;
  readonly cheaperAlternative: string;
  readonly alternativeArenaCreationId?: string;
  readonly secondaryTargetNote?: string;
  readonly missableNote?: string;
}

export const LOWEST_HERO_BASE_STATS: Readonly<SphereGridStatCounts> = {
  hp: 360, // Rikku
  mp: 12, // Tidus
  str: 5, // Yuna / Lulu
  def: 5, // Tidus / Yuna
  mag: 5, // Tidus / Auron
  mdef: 5, // Tidus / Wakka / Kimahri / Auron
  agl: 5, // Auron / Lulu
  eva: 5, // Yuna / Wakka / Lulu / Kimahri / Auron
  acc: 3, // Auron / Lulu
  lck: 17, // Yuna / Lulu / Auron
};

export const STAT_SPHERE_INCREMENT: Readonly<SphereGridStatCounts> = {
  hp: 300,
  mp: 40,
  str: 4,
  def: 4,
  mag: 4,
  mdef: 4,
  agl: 4,
  eva: 4,
  acc: 4,
  lck: 4,
};

export interface ComputedStatFarmRow {
  readonly statKey: StatKey;
  readonly newSpheresToFarm: number;
  readonly nativeContributionNote: string;
}

export interface ComputedPresetPlan {
  readonly capacityLabel: string;
  readonly capacityNodes: number;
  readonly usedNodes: number;
  readonly remainingNodes: number;
  readonly totalNewSpheresToFarm: number;
  readonly rowsByKey: Readonly<Record<StatKey, ComputedStatFarmRow>>;
}

export function computePresetFarmingPlan(
  grid: SphereGridSpec,
  preset: StatMaxPreset,
): ComputedPresetPlan {
  const rows = {} as Record<StatKey, ComputedStatFarmRow>;
  let totalNew = 0;

  for (const row of preset.rows) {
    if (!preset.requiresClearSpheres) {
      const base = LOWEST_HERO_BASE_STATS[row.statKey];
      const nativeTotal = grid.nativeStatTotals[row.statKey];
      const step = STAT_SPHERE_INCREMENT[row.statKey];
      const deficit = Math.max(0, row.targetValue - base - nativeTotal);
      const newSpheres = deficit === 0 ? 0 : Math.ceil(deficit / step);
      totalNew += newSpheres;
      rows[row.statKey] = {
        statKey: row.statKey,
        newSpheresToFarm: newSpheres,
        nativeContributionNote:
          newSpheres === 0
            ? `Native grid (+${nativeTotal.toLocaleString()}) already covers ${row.targetLabel} — 0 new ${row.sphereName}s`
            : `Native +${nativeTotal.toLocaleString()} + ${newSpheres} new ${row.sphereName}s (${row.nodeBonus})`,
      };
    } else {
      const nativeMax = grid.nativeExistingMaxNodes[row.statKey];
      const newSpheres = Math.max(0, row.targetNodes - nativeMax);
      totalNew += newSpheres;
      rows[row.statKey] = {
        statKey: row.statKey,
        newSpheresToFarm: newSpheres,
        nativeContributionNote: `${row.targetNodes} × ${row.nodeBonus} (${nativeMax} native max · ${newSpheres} new ${row.sphereName}s)`,
      };
    }
  }

  if (!preset.requiresClearSpheres) {
    const openableSlots = grid.emptyNodes + grid.lockNodes;
    return {
      capacityLabel: 'Openable Empty + Lock Slots',
      capacityNodes: openableSlots,
      usedNodes: totalNew,
      remainingNodes: openableSlots - totalNew,
      totalNewSpheresToFarm: totalNew,
      rowsByKey: rows,
    };
  }

  return {
    capacityLabel: 'Total Editable Grid Nodes',
    capacityNodes: grid.editableNodes,
    usedNodes: preset.totalTargetNodes,
    remainingNodes: grid.editableNodes - preset.totalTargetNodes,
    totalNewSpheresToFarm: totalNew,
    rowsByKey: rows,
  };
}

export const CLEAR_SPHERE_UNLOCK_NOTE =
  'Capture 5 of every fiend across Spira to unlock Ultima Buster; the Arena owner then sells Clear Spheres for 10,000 Gil each.';

export const CLEAR_SPHERE_USAGE_NOTE =
  '0 Clear Spheres are needed for 9,999 HP builds: activate the native grid nodes and fill empty or unlocked spaces with +4 spheres until you reach every target. Clear Spheres are only needed when replacing weak +1/+2/+3 stat nodes and +200 HP nodes for a 99,999 HP layout.';

export const ARENA_DROP_ODDS_NOTE =
  'Every Monster Arena Creation rolls a 7-in-8 chance (87.5%) to drop its main item (2× on Overkill, or 40× on Kottos and Fafnir) and a 1-in-8 chance (12.5%) to drop Dark Matter (2× on Overkill).';

export const SPHERE_GRID_SPECS: Readonly<
  Record<SphereGridVariantKey, SphereGridSpec>
> = {
  standard: {
    key: 'standard',
    label: 'Standard Sphere Grid (HD / International / PAL)',
    totalNodes: 860,
    abilityNodes: 85,
    editableNodes: 775,
    nativeStatNodes: 507,
    emptyNodes: 191,
    lockNodes: 77,
    locks: { lv1: 13, lv2: 12, lv3: 20, lv4: 32 },
    nativeStatNodeBreakdown: {
      hp: 97,
      mp: 56,
      str: 66,
      def: 54,
      mag: 47,
      mdef: 46,
      agl: 61,
      eva: 42,
      acc: 29,
      lck: 9,
    },
    nativeStatTotals: {
      hp: 19400,
      mp: 1250,
      str: 172,
      def: 150,
      mag: 142,
      mdef: 124,
      agl: 174,
      eva: 124,
      acc: 70,
      lck: 15,
    },
    nativeExistingMaxNodes: {
      hp: 0,
      mp: 7,
      str: 23,
      def: 12,
      mag: 18,
      mdef: 16,
      agl: 21,
      eva: 19,
      acc: 4,
      lck: 2,
    },
    clearSphereUnlockNote: CLEAR_SPHERE_UNLOCK_NOTE,
    note: 'Gives 775 editable nodes—55 more than Expert—leaving generous headroom for even a full 99,999 HP + 255 Magic layout.',
  },
  expert: {
    key: 'expert',
    label: 'Expert Sphere Grid (HD / International / PAL)',
    totalNodes: 805,
    abilityNodes: 85,
    editableNodes: 720,
    nativeStatNodes: 443,
    emptyNodes: 225,
    lockNodes: 52,
    locks: { lv1: 10, lv2: 12, lv3: 18, lv4: 12 },
    nativeStatNodeBreakdown: {
      hp: 81,
      mp: 48,
      str: 57,
      def: 49,
      mag: 45,
      mdef: 42,
      agl: 50,
      eva: 37,
      acc: 27,
      lck: 7,
    },
    nativeStatTotals: {
      hp: 16200,
      mp: 1050,
      str: 165,
      def: 131,
      mag: 143,
      mdef: 117,
      agl: 143,
      eva: 112,
      acc: 67,
      lck: 14,
    },
    nativeExistingMaxNodes: {
      hp: 0,
      mp: 6,
      str: 22,
      def: 10,
      mag: 21,
      mdef: 17,
      agl: 18,
      eva: 19,
      acc: 4,
      lck: 1,
    },
    clearSphereUnlockNote: CLEAR_SPHERE_UNLOCK_NOTE,
    note: 'True in-game count is 805 usable nodes (720 editable), which is enough for even a full 99,999 HP + 255 Magic setup when stopping at 170 Agility and 230 Luck.',
  },
};

export const STAT_MAX_PRESETS: readonly StatMaxPreset[] = [
  {
    id: 'hp-9999-balanced',
    name: '9,999 HP — Recommended All-Bosses (130 Luck / 160 Evasion)',
    shortLabel: '9,999 HP Balanced',
    hpCap: 9999,
    recommended: true,
    summary:
      'Clears every Dark Aeon, Nemesis, and Penance with the shortest Luck grind and zero Clear Spheres. Native +200 HP and MP nodes already cap HP and MP, so you only drop +4 spheres into open empty and lock spaces.',
    totalTargetNodes: 420,
    requiresClearSpheres: false,
    clearSphereNote:
      '0 Clear Spheres required on both Standard (268 openable slots) and Expert (277 openable slots). Activate native nodes and drop +4 spheres into empty/unlocked spaces until every stat hits its target.',
    rows: [
      {
        statKey: 'hp',
        stat: 'HP',
        targetLabel: '9,999 HP',
        targetValue: 9999,
        targetNodes: 33,
        nodeBonus: '+300 HP',
        sphereName: 'HP Sphere',
        arenaCreationId: 'arena-ironclad',
        farmerName: 'Ironclad',
        whyTarget:
          'Zero Ironclad HP Spheres needed without Clear Spheres—native +200 HP nodes already give +19,400 HP (Standard) or +16,200 HP (Expert). If clearing HP later, 33 × +300 HP (+ Rikku’s 360 base = 10,260) caps all 7 heroes.',
      },
      {
        statKey: 'mp',
        stat: 'MP',
        targetLabel: '999 MP',
        targetValue: 999,
        targetNodes: 25,
        nodeBonus: '+40 MP',
        sphereName: 'MP Sphere',
        arenaCreationId: 'arena-vidatu',
        farmerName: 'Vidatu',
        whyTarget:
          '25 × +40 MP nodes hit the 999 MP cap (native MP nodes already pass 999 MP on both grids without Clear Spheres).',
      },
      {
        statKey: 'str',
        stat: 'Strength',
        targetLabel: '255',
        targetValue: 255,
        targetNodes: 63,
        nodeBonus: '+4',
        sphereName: 'Strength Sphere',
        arenaCreationId: 'arena-juggernaut',
        farmerName: 'Juggernaut',
        whyTarget:
          '63 × +4 nodes (+ lowest base 5) cap Strength at 255 for all 7 heroes, unlocking consistent 99,999 Celestial hits.',
      },
      {
        statKey: 'def',
        stat: 'Defense',
        targetLabel: '255',
        targetValue: 255,
        targetNodes: 63,
        nodeBonus: '+4',
        sphereName: 'Defense Sphere',
        arenaCreationId: 'arena-tanket',
        farmerName: 'Tanket',
        whyTarget:
          '255 Defense is essential for surviving Dark Aeon physicals and Penance’s Obliteration and Immolation at 9,999 HP.',
      },
      {
        statKey: 'mag',
        stat: 'Magic',
        targetLabel: '255',
        targetValue: 255,
        targetNodes: 63,
        nodeBonus: '+4',
        sphereName: 'Magic Sphere',
        arenaCreationId: 'arena-jumbo-flan',
        farmerName: 'Jumbo Flan',
        whyTarget:
          'Caps Doublecast Ultima, Curaga, and Aeon magic power; optional if you prefer physical Quick Hit fights.',
      },
      {
        statKey: 'mdef',
        stat: 'Magic Defense',
        targetLabel: '255',
        targetValue: 255,
        targetNodes: 63,
        nodeBonus: '+4',
        sphereName: 'Magic Def Sphere',
        arenaCreationId: 'arena-one-eye',
        farmerName: 'One-Eye',
        whyTarget:
          'Cuts late-game spells and Ultima counters sharply; One-Eye is also your fastest purple sphere farm for trophy filler.',
      },
      {
        statKey: 'agl',
        stat: 'Agility',
        targetLabel: '170',
        targetValue: 170,
        targetNodes: 42,
        nodeBonus: '+4',
        sphereName: 'Agility Sphere',
        arenaCreationId: 'arena-fenrir',
        farmerName: 'Fenrir',
        whyTarget:
          'Reaches the fastest Tick Speed of 3 (identical to 255 Agility after the opening turn) while saving 21 grid spaces.',
      },
      {
        statKey: 'lck',
        stat: 'Luck',
        targetLabel: '130+',
        targetValue: 130,
        targetNodes: 30,
        nodeBonus: '+4',
        sphereName: 'Luck Sphere',
        arenaCreationId: 'arena-greater-sphere',
        farmerName: 'Greater Sphere',
        activationSphereNote:
          'Requires Fortune Spheres from Earth Eater to activate each Luck node for every party member.',
        whyTarget:
          '30 × +4 nodes (+ lowest base 17 = 137) clear Penance’s Arms (85) and Dark Yojimbo (114) with headroom; use Overdrives or Aim ×5 against Dark Mindy.',
      },
      {
        statKey: 'eva',
        stat: 'Evasion',
        targetLabel: '160+',
        targetValue: 160,
        targetNodes: 38,
        nodeBonus: '+4',
        sphereName: 'Evasion Sphere',
        arenaCreationId: 'arena-pteryx',
        farmerName: 'Pteryx',
        whyTarget:
          'Combined with 130+ Luck, keeps Luck + Evasion at or above 290 so you dodge Dark Ixion’s normal attack reliably.',
      },
      {
        statKey: 'acc',
        stat: 'Accuracy',
        targetLabel: '0 (native nodes optional)',
        targetValue: 0,
        targetNodes: 0,
        nodeBonus: '+4',
        sphereName: 'Accuracy Sphere',
        arenaCreationId: 'arena-hornet',
        farmerName: 'Hornet',
        whyTarget:
          'High Luck covers hit rate against evasive foes; leave native Accuracy nodes in place on a 0-Clear-Sphere grid.',
      },
    ],
  },
  {
    id: 'hp-9999-mindy-crit',
    name: '9,999 HP — 100% Critical Hits on Dark Mindy (230 Luck / 60 Evasion)',
    shortLabel: '9,999 HP 230 Luck',
    hpCap: 9999,
    recommended: false,
    summary:
      'Trades extra Evasion spheres for 230 Luck so every normal strike and crit-capable Overdrive (such as Blitz Ace and Bushido; Wakka’s Attack Reels and Aeon Overdrives cannot critical hit) lands as a guaranteed critical hit against Dark Mindy—still with 0 Clear Spheres.',
    totalTargetNodes: 420,
    requiresClearSpheres: false,
    clearSphereNote:
      '0 Clear Spheres required on both Standard (268 openable slots) and Expert (277 openable slots). Keep native nodes intact and fill open slots with +4 spheres.',
    rows: [
      {
        statKey: 'hp',
        stat: 'HP',
        targetLabel: '9,999 HP',
        targetValue: 9999,
        targetNodes: 33,
        nodeBonus: '+300 HP',
        sphereName: 'HP Sphere',
        arenaCreationId: 'arena-ironclad',
        farmerName: 'Ironclad',
        whyTarget:
          'Zero Ironclad HP Spheres needed without Clear Spheres—native +200 HP nodes easily cap 9,999 HP and keep Auto-Phoenix and X-Potion heals instant.',
      },
      {
        statKey: 'mp',
        stat: 'MP',
        targetLabel: '999 MP',
        targetValue: 999,
        targetNodes: 25,
        nodeBonus: '+40 MP',
        sphereName: 'MP Sphere',
        arenaCreationId: 'arena-vidatu',
        farmerName: 'Vidatu',
        whyTarget:
          'Hits the 999 MP cap for Doublecast, Auto-Life, and repeated Quick Hit loops.',
      },
      {
        statKey: 'str',
        stat: 'Strength',
        targetLabel: '255',
        targetValue: 255,
        targetNodes: 63,
        nodeBonus: '+4',
        sphereName: 'Strength Sphere',
        arenaCreationId: 'arena-juggernaut',
        farmerName: 'Juggernaut',
        whyTarget: 'Caps Strength at 255 for all 7 party members.',
      },
      {
        statKey: 'def',
        stat: 'Defense',
        targetLabel: '255',
        targetValue: 255,
        targetNodes: 63,
        nodeBonus: '+4',
        sphereName: 'Defense Sphere',
        arenaCreationId: 'arena-tanket',
        farmerName: 'Tanket',
        whyTarget: 'Caps Defense at 255 for Penance and all Dark Aeons.',
      },
      {
        statKey: 'mag',
        stat: 'Magic',
        targetLabel: '255',
        targetValue: 255,
        targetNodes: 63,
        nodeBonus: '+4',
        sphereName: 'Magic Sphere',
        arenaCreationId: 'arena-jumbo-flan',
        farmerName: 'Jumbo Flan',
        whyTarget:
          'Caps Magic at 255 for Ultima, healing spells, and Aeon magic scaling.',
      },
      {
        statKey: 'mdef',
        stat: 'Magic Defense',
        targetLabel: '255',
        targetValue: 255,
        targetNodes: 63,
        nodeBonus: '+4',
        sphereName: 'Magic Def Sphere',
        arenaCreationId: 'arena-one-eye',
        farmerName: 'One-Eye',
        whyTarget: 'Caps Magic Defense at 255 against endgame spells.',
      },
      {
        statKey: 'agl',
        stat: 'Agility',
        targetLabel: '170',
        targetValue: 170,
        targetNodes: 42,
        nodeBonus: '+4',
        sphereName: 'Agility Sphere',
        arenaCreationId: 'arena-fenrir',
        farmerName: 'Fenrir',
        whyTarget:
          'Locks in Tick Speed 3 (same turn pace as 255 Agility) while saving 21 nodes.',
      },
      {
        statKey: 'lck',
        stat: 'Luck',
        targetLabel: '230+',
        targetValue: 230,
        targetNodes: 54,
        nodeBonus: '+4',
        sphereName: 'Luck Sphere',
        arenaCreationId: 'arena-greater-sphere',
        farmerName: 'Greater Sphere',
        activationSphereNote:
          'Requires Fortune Spheres from Earth Eater to activate each Luck node for every party member.',
        whyTarget:
          '54 × +4 nodes (+ lowest base 17 = 233) guarantee 100% hits and 100% critical hits on normal attacks and crit-capable Overdrives (such as Blitz Ace and Bushido; Wakka’s Attack Reels cannot critical hit) against Dark Mindy with 0 Accuracy.',
      },
      {
        statKey: 'eva',
        stat: 'Evasion',
        targetLabel: '60+',
        targetValue: 60,
        targetNodes: 14,
        nodeBonus: '+4',
        sphereName: 'Evasion Sphere',
        arenaCreationId: 'arena-pteryx',
        farmerName: 'Pteryx',
        whyTarget:
          '230 Luck + 60 Evasion = 290 combined, evading Dark Ixion’s normal attack (both grids already start with 19 native +4 Evasion nodes).',
      },
      {
        statKey: 'acc',
        stat: 'Accuracy',
        targetLabel: '0',
        targetValue: 0,
        targetNodes: 0,
        nodeBonus: '+4',
        sphereName: 'Accuracy Sphere',
        arenaCreationId: 'arena-hornet',
        farmerName: 'Hornet',
        whyTarget:
          'Completely superseded by 230 Luck; zero Accuracy nodes are needed.',
      },
    ],
  },
  {
    id: 'hp-99999-bhpl',
    name: '99,999 HP — Break HP Limit Completionist (230 Luck / 60 Evasion / 255 Magic)',
    shortLabel: '99,999 HP Full Max',
    hpCap: 99999,
    recommended: false,
    summary:
      'Maximum possible stat layout with 99,999 HP, 999 MP, 255 core stats, 170 Agility, 230 Luck, and 60 Evasion. Fits Expert’s 720 editable nodes with zero waste and leaves 55 spare slots on Standard.',
    totalTargetNodes: 720,
    requiresClearSpheres: true,
    clearSphereNote:
      'Requires Clear Spheres (10,000 Gil each after capturing 5 of every fiend) to replace weak +1/+2/+3 stat nodes and +200 HP nodes with +4 and +300 HP spheres. Uses all 720 editable nodes on Expert (55 spare on Standard).',
    rows: [
      {
        statKey: 'hp',
        stat: 'HP',
        targetLabel: '99,999 HP',
        targetValue: 99999,
        targetNodes: 333,
        nodeBonus: '+300 HP',
        sphereName: 'HP Sphere',
        arenaCreationId: 'arena-ironclad',
        farmerName: 'Ironclad',
        whyTarget:
          '333 × +300 HP nodes = +99,900 HP (+ lowest base 360 on Rikku), capping every character at 99,999 HP with Break HP Limit.',
      },
      {
        statKey: 'mp',
        stat: 'MP',
        targetLabel: '999 MP',
        targetValue: 999,
        targetNodes: 25,
        nodeBonus: '+40 MP',
        sphereName: 'MP Sphere',
        arenaCreationId: 'arena-vidatu',
        farmerName: 'Vidatu',
        whyTarget:
          '25 × +40 MP nodes cleanly reach 999 MP without wasting nodes on Break MP Limit.',
      },
      {
        statKey: 'str',
        stat: 'Strength',
        targetLabel: '255',
        targetValue: 255,
        targetNodes: 63,
        nodeBonus: '+4',
        sphereName: 'Strength Sphere',
        arenaCreationId: 'arena-juggernaut',
        farmerName: 'Juggernaut',
        whyTarget: 'Caps Strength at 255 for all 7 party members.',
      },
      {
        statKey: 'def',
        stat: 'Defense',
        targetLabel: '255',
        targetValue: 255,
        targetNodes: 63,
        nodeBonus: '+4',
        sphereName: 'Defense Sphere',
        arenaCreationId: 'arena-tanket',
        farmerName: 'Tanket',
        whyTarget: 'Caps Defense at 255 for all 7 party members.',
      },
      {
        statKey: 'mag',
        stat: 'Magic',
        targetLabel: '255',
        targetValue: 255,
        targetNodes: 63,
        nodeBonus: '+4',
        sphereName: 'Magic Sphere',
        arenaCreationId: 'arena-jumbo-flan',
        farmerName: 'Jumbo Flan',
        whyTarget:
          'Even on the smaller Expert Grid, stopping at 170 Agility and 230 Luck preserves full 255 Magic alongside 99,999 HP.',
      },
      {
        statKey: 'mdef',
        stat: 'Magic Defense',
        targetLabel: '255',
        targetValue: 255,
        targetNodes: 63,
        nodeBonus: '+4',
        sphereName: 'Magic Def Sphere',
        arenaCreationId: 'arena-one-eye',
        farmerName: 'One-Eye',
        whyTarget: 'Caps Magic Defense at 255 for all 7 party members.',
      },
      {
        statKey: 'agl',
        stat: 'Agility',
        targetLabel: '170',
        targetValue: 170,
        targetNodes: 42,
        nodeBonus: '+4',
        sphereName: 'Agility Sphere',
        arenaCreationId: 'arena-fenrir',
        farmerName: 'Fenrir',
        whyTarget:
          'Stopping at 170 saves 21 crucial spaces while keeping the exact same Tick Speed 3 as 255 Agility.',
      },
      {
        statKey: 'lck',
        stat: 'Luck',
        targetLabel: '230+',
        targetValue: 230,
        targetNodes: 54,
        nodeBonus: '+4',
        sphereName: 'Luck Sphere',
        arenaCreationId: 'arena-greater-sphere',
        farmerName: 'Greater Sphere',
        activationSphereNote:
          'Requires Fortune Spheres from Earth Eater to activate each Luck node for every party member.',
        whyTarget:
          'Guarantees 100% hits and 100% criticals on Dark Mindy and every other enemy in Spira with 0 Accuracy.',
      },
      {
        statKey: 'eva',
        stat: 'Evasion',
        targetLabel: '60+',
        targetValue: 60,
        targetNodes: 14,
        nodeBonus: '+4',
        sphereName: 'Evasion Sphere',
        arenaCreationId: 'arena-pteryx',
        farmerName: 'Pteryx',
        whyTarget:
          'Combines with 230 Luck to hit the 290 Luck + Evasion threshold that evades Dark Ixion’s normal attack.',
      },
      {
        statKey: 'acc',
        stat: 'Accuracy',
        targetLabel: '0',
        targetValue: 0,
        targetNodes: 0,
        nodeBonus: '+4',
        sphereName: 'Accuracy Sphere',
        arenaCreationId: 'arena-hornet',
        farmerName: 'Hornet',
        whyTarget:
          'Clear all native Accuracy nodes to free space for HP Spheres; 230 Luck handles every accuracy check.',
      },
    ],
  },
];

export const LUCK_AND_AGILITY_THRESHOLDS: readonly StatThresholdEntry[] = [
  {
    id: 'threshold-agility-170',
    stat: 'Agility',
    valueLabel: '170 (Tick Speed 3)',
    numericTarget: 170,
    benchmarkFoe: 'All endgame fights',
    effect:
      'Matches 255 Agility’s Tick Speed of 3 on every turn while saving 21 Sphere Grid nodes.',
    detail:
      'Agility 170 through 255 shares the exact same Tick Speed of 3. Raising Agility to 250–255 only improves the random opening-turn delay slightly when you are not leading with First Strike.',
  },
  {
    id: 'threshold-luck-85',
    stat: 'Luck',
    valueLabel: '85',
    numericTarget: 85,
    benchmarkFoe: 'Penance’s Arms & Dark Anima',
    effect:
      'Guarantees 100% hits on Penance’s Arms and Dark Anima.',
    detail:
      'Penance’s Arms have 10 Luck and 120 Evasion, and Dark Anima has 85 Luck. This is the minimum comfortable Luck floor for endgame fights (pair with Aim ×5 or Overdrives for Dark Mindy).',
  },
  {
    id: 'threshold-luck-114',
    stat: 'Luck',
    valueLabel: '114 (155 for Dark Sandy)',
    numericTarget: 114,
    benchmarkFoe: 'Dark Yojimbo & Dark Bahamut',
    effect:
      'Guarantees 100% hits on Dark Yojimbo, Dark Bahamut, and every 0-Evasion Dark Aeon.',
    detail:
      'Clears Dark Valefor (48 Luck; 10 Evasion covered by 23+ native Accuracy), Dark Ifrit (27 Luck; 8 Evasion), Dark Ixion (36), Dark Cindy (40), Dark Shiva (73), Dark Bahamut (102), and Dark Yojimbo (114). Dark Sandy (80 Luck, 100 Evasion) needs 155 Luck below 230 Accuracy—or use Aim ×5 at 114 Luck.',
  },
  {
    id: 'threshold-luck-205',
    stat: 'Luck',
    valueLabel: '205 (220 under Darkness)',
    numericTarget: 205,
    benchmarkFoe: 'Dark Mindy (100% hit)',
    effect:
      'Guarantees 100% hits on Dark Mindy with 0 Accuracy.',
    detail:
      'Dark Mindy’s 240 Evasion completely ignores your Accuracy stat, leaving base hit rate at 25% (10% under Darkness). With her 130 Luck, 205 Luck guarantees every normal swing and 220 Luck guarantees hits even while blinded.',
  },
  {
    id: 'threshold-luck-230',
    stat: 'Luck',
    valueLabel: '230',
    numericTarget: 230,
    benchmarkFoe: 'Dark Mindy (100% criticals)',
    effect:
      'Guarantees 100% critical hits on normal attacks and crit-capable Overdrives against Dark Mindy.',
    detail:
      'Dark Mindy has the highest Luck in the game (130). Reaching 230 Luck gives a full 100-point advantage so every physical strike and crit-capable Overdrive (such as Blitz Ace and Bushido; Wakka’s Attack Reels and Aeon Overdrives cannot critical hit) lands as a critical hit with 0 Accuracy.',
  },
  {
    id: 'threshold-luck-eva-290',
    stat: 'Luck + Evasion',
    valueLabel: '290 combined',
    numericTarget: 290,
    benchmarkFoe: 'Dark Ixion (normal attack)',
    effect:
      'Evades Dark Ixion’s normal attack and every evadable physical hit in the game.',
    detail:
      'Dark Ixion’s normal attack combines 254 Accuracy and 36 Luck (290 total). Pair 130 Luck + 160 Evasion or 230 Luck + 60 Evasion to evade it cleanly.',
  },
];

export const ENDGAME_ARMOR_LOADOUTS: readonly EndgameArmorLoadout[] = [
  {
    id: 'armor-general-dark-aeons',
    name: 'General & Dark Aeons (9,999 HP — Recommended)',
    hpTier: '9,999 HP',
    recommended: true,
    slots: [
      'Auto-Haste',
      'Auto-Protect',
      'Auto-Phoenix',
      'Ribbon (or Stoneproof)',
    ],
    customizeMaterials: [
      {
        ability: 'Auto-Haste',
        item: 'Chocobo Wing',
        quantity: 80,
        sourceHint: '99× free from Cactuar King unlock; Bribe Machea for more.',
      },
      {
        ability: 'Auto-Protect',
        item: 'Light Curtain',
        quantity: 70,
        sourceHint: '40× per Overkill from Fafnir.',
      },
      {
        ability: 'Auto-Phoenix',
        item: 'Mega Phoenix',
        quantity: 20,
        sourceHint: '99× free from Pteryx unlock; Bribe Ghost for more.',
      },
      {
        ability: 'Ribbon (or Stoneproof)',
        item: 'Dark Matter (or Petrify Grenade)',
        quantity: 99,
        sourceHint:
          '99× Dark Matter from Ultima Buster unlock, or farm free 4-slot Ribbon armor from Dark Yojimbo; use Stoneproof (20× Petrify Grenade) in the meantime.',
      },
    ],
    bestFor: 'All Monster Arena Creations, Nemesis, and every Dark Aeon.',
    whyItWorks:
      'Pairs constant Haste and physical halving with zero-turn Phoenix Down revivals and status immunity. Start with Stoneproof until Dark Yojimbo drops free 4-slot Ribbon pieces.',
  },
  {
    id: 'armor-penance-9999',
    name: 'Penance Specialist (9,999 HP)',
    hpTier: '9,999 HP',
    recommended: true,
    slots: ['Auto-Haste', 'Auto-Protect', 'Auto-Potion', 'Defense +20%'],
    customizeMaterials: [
      {
        ability: 'Auto-Haste',
        item: 'Chocobo Wing',
        quantity: 80,
        sourceHint: '99× free from Cactuar King unlock; Bribe Machea for more.',
      },
      {
        ability: 'Auto-Protect',
        item: 'Light Curtain',
        quantity: 70,
        sourceHint: '40× per Overkill from Fafnir.',
      },
      {
        ability: 'Auto-Potion',
        item: 'Stamina Tablet',
        quantity: 4,
        sourceHint: '60× free from One-Eye unlock.',
      },
      {
        ability: 'Defense +20%',
        item: 'Blessed Gem',
        quantity: 4,
        sourceHint: '6× per Overkill from Cactuar King.',
      },
    ],
    bestFor: 'Penance (both phases, keeping the entire party upright).',
    whyItWorks:
      'Sell all regular Potions and Hi-Potions so Auto-Potion only triggers X-Potions for an instant full 9,999 HP heal. Pair with 5× Cheer (or Rikku’s Ultra NulAll Mix) so Obliteration and Immolation never KO anyone—just cast Dispel immediately after Immolation to clear Armor Break.',
  },
  {
    id: 'armor-bhpl-99999',
    name: 'Break HP Limit Alternative (99,999 HP)',
    hpTier: '99,999 HP',
    recommended: false,
    slots: ['Auto-Haste', 'Auto-Protect', 'Break HP Limit', 'Auto-Regen'],
    customizeMaterials: [
      {
        ability: 'Auto-Haste',
        item: 'Chocobo Wing',
        quantity: 80,
        sourceHint: '99× free from Cactuar King unlock; Bribe Machea for more.',
      },
      {
        ability: 'Auto-Protect',
        item: 'Light Curtain',
        quantity: 70,
        sourceHint: '40× per Overkill from Fafnir.',
      },
      {
        ability: 'Break HP Limit',
        item: 'Wings to Discovery',
        quantity: 30,
        sourceHint:
          '30× free from Remiem 3-chest race, 2× per Overkill from Shinryu, or armor drops from Dark Yojimbo.',
      },
      {
        ability: 'Auto-Regen',
        item: 'Healing Spring',
        quantity: 80,
        sourceHint: '40× per Overkill from Kottos.',
      },
    ],
    bestFor:
      'Completionists who specifically want 99,999 HP bars and passive Auto-Regen healing.',
    whyItWorks:
      'No boss in Final Fantasy X requires Break HP Limit. Staying at 9,999 HP finishes far faster, skips farming 333 Ironclad HP Spheres and hundreds of Clear Spheres, and keeps Celestial Weapon HP-ratio damage maxed because instant Phoenix Down and X-Potion heals restore full health instead of leaving a 99,999 HP hero near 10%.',
  },
];

export const ARENA_SPHERE_FARMERS: readonly ArenaSphereFarmer[] = [
  // 11 Stat & Activation Sphere Farmers
  {
    id: 'farmer-strength-sphere',
    category: 'stat-sphere',
    resourceName: 'Strength Sphere',
    statBonus: '+4 Strength',
    farmerName: 'Juggernaut',
    arenaCreationId: 'arena-juggernaut',
    arenaClass: 'Species Conquest',
    unlockCondition:
      'Capture 5 of each Ruminant fiend (Dual Horn, Valaha, Grendel).',
    yieldSummary: '1× normal / 2× Overkill (7-in-8 odds; 1-in-8 for 2× Dark Matter on Overkill).',
    quickTactic:
      'Inflict Armor Break with Auron’s Banishing Blade or a Frag Grenade, then finish with Quick Hit and Attack Reels.',
  },
  {
    id: 'farmer-defense-sphere',
    category: 'stat-sphere',
    resourceName: 'Defense Sphere',
    statBonus: '+4 Defense',
    farmerName: 'Tanket',
    arenaCreationId: 'arena-tanket',
    arenaClass: 'Species Conquest',
    unlockCondition:
      'Capture 3 of each Armored Shell fiend (Raldo, Bunyip, Murussu, Mafdet, Shred, Halma).',
    yieldSummary: '1× normal / 2× Overkill (7-in-8 odds; 1-in-8 for 2× Dark Matter on Overkill).',
    quickTactic:
      'Chain Quick Hit with Auto-Phoenix ready for its fast Rush Attack below half HP.',
  },
  {
    id: 'farmer-magic-sphere',
    category: 'stat-sphere',
    resourceName: 'Magic Sphere',
    statBonus: '+4 Magic',
    farmerName: 'Jumbo Flan',
    arenaCreationId: 'arena-jumbo-flan',
    arenaClass: 'Species Conquest',
    unlockCondition:
      'Capture 3 of each Flan fiend (Water, Thunder, Ice, Snow, Flame, Dark Flan).',
    yieldSummary: '1× normal / 2× Overkill (7-in-8 odds; 1-in-8 for 2× Dark Matter on Overkill).',
    quickTactic:
      'Immune to physical strikes. Summon Anima with Haste and spam Pain, or bounce Doublecast Flare off Reflect and cast Doublecast Ultima.',
  },
  {
    id: 'farmer-magic-def-sphere',
    category: 'stat-sphere',
    resourceName: 'Magic Def Sphere',
    statBonus: '+4 Magic Defense',
    farmerName: 'One-Eye',
    arenaCreationId: 'arena-one-eye',
    arenaClass: 'Species Conquest',
    unlockCondition:
      'Capture 4 of each Eye fiend (Floating Eye, Buer, Evil Eye, Ahriman, Floating Death).',
    yieldSummary:
      '1× normal / 2× Overkill plus 2–3 slot Triple AP weapons (7-in-8 main drop / 1-in-8 Dark Matter).',
    quickTactic:
      'Only 150,000 HP—two 99,999 Celestial hits end the fight before it acts. Also the fastest filler sphere for Perfect Sphere Master.',
  },
  {
    id: 'farmer-agility-sphere',
    category: 'stat-sphere',
    resourceName: 'Agility Sphere',
    statBonus: '+4 Agility',
    farmerName: 'Fenrir',
    arenaCreationId: 'arena-fenrir',
    arenaClass: 'Species Conquest',
    unlockCondition:
      'Capture 3 of all 7 Wolf fiends (Dingo, Mi’ihen Fang, Garm, Snow Wolf, Sand Wolf, Skoll, Bandersnatch).',
    yieldSummary: '1× normal / 2× Overkill (7-in-8 odds; 1-in-8 for 2× Dark Matter on Overkill).',
    quickTactic:
      'High Evasion and Confuse fangs—use Overdrives (Attack Reels) or 100+ Luck with Auto-Phoenix. Stop once everyone reaches 170 Agility.',
  },
  {
    id: 'farmer-evasion-sphere',
    category: 'stat-sphere',
    resourceName: 'Evasion Sphere',
    statBonus: '+4 Evasion',
    farmerName: 'Pteryx',
    arenaCreationId: 'arena-pteryx',
    arenaClass: 'Species Conquest',
    unlockCondition:
      'Capture 5 of each Bird fiend (Condor, Simurgh, Alcyone).',
    yieldSummary:
      '1× normal / 2× Overkill (unlock reward also grants 99× Mega Phoenix).',
    quickTactic:
      'Only 100,000 HP—two Quick Hits or one 2-hit Attack Reels scores an instant Overkill.',
  },
  {
    id: 'farmer-accuracy-sphere',
    category: 'stat-sphere',
    resourceName: 'Accuracy Sphere',
    statBonus: '+4 Accuracy',
    farmerName: 'Hornet',
    arenaCreationId: 'arena-hornet',
    arenaClass: 'Species Conquest',
    unlockCondition:
      'Capture 4 of each Wasp fiend (Killer Bee, Bite Bug, Wasp, Nebiros).',
    yieldSummary:
      '1× normal / 2× Overkill (unlock reward also grants 60× Mana Tonic).',
    quickTactic:
      'Skip if building 230 Luck; otherwise defeat its high Evasion with Attack Reels, Anima, or Aim ×5.',
  },
  {
    id: 'farmer-luck-sphere',
    category: 'stat-sphere',
    resourceName: 'Luck Sphere',
    statBonus: '+4 Luck',
    farmerName: 'Greater Sphere',
    arenaCreationId: 'arena-greater-sphere',
    arenaClass: 'Original Creation',
    unlockCondition: 'Unlock any 2 Species Conquest creations.',
    yieldSummary: '1× normal / 2× Overkill (only repeatable Luck Sphere source).',
    quickTactic:
      'Counters hits with Ultima. Solo Wakka with Auto-Shell and Victor/Stoic firing Attack Reels (plus Entrust in a 3-hero party) clears it in under a minute.',
  },
  {
    id: 'farmer-fortune-sphere',
    category: 'stat-sphere',
    resourceName: 'Fortune Sphere',
    statBonus: 'Activates Luck nodes',
    farmerName: 'Earth Eater',
    arenaCreationId: 'arena-earth-eater',
    arenaClass: 'Original Creation',
    unlockCondition: 'Unlock any 2 Area Conquest creations.',
    yieldSummary:
      '1× normal / 2× Overkill (only repeatable Fortune Sphere source).',
    quickTactic:
      'Topples onto its back after 100,000 damage and counters each hit with Flare. Solo Wakka with Loner, Auto-Haste, Auto-Shell, and Deathproof takes only 1 Flare counter per 12-hit Attack Reels.',
  },
  {
    id: 'farmer-hp-sphere',
    category: 'stat-sphere',
    resourceName: 'HP Sphere',
    statBonus: '+300 HP',
    farmerName: 'Ironclad',
    arenaCreationId: 'arena-ironclad',
    arenaClass: 'Species Conquest',
    unlockCondition:
      'Capture 10 of all 3 Iron Giant fiends (Iron Giant, Gemini [Sword], Gemini [Club]).',
    yieldSummary: '1× normal / 2× Overkill (7-in-8 odds; 1-in-8 for 2× Dark Matter on Overkill).',
    quickTactic:
      'Apply Armor Break with Banishing Blade or a Frag Grenade, then chain Quick Hit and Attack Reels with Auto-Phoenix ready for counterattacks.',
  },
  {
    id: 'farmer-mp-sphere',
    category: 'stat-sphere',
    resourceName: 'MP Sphere',
    statBonus: '+40 MP',
    farmerName: 'Vidatu',
    arenaCreationId: 'arena-vidatu',
    arenaClass: 'Species Conquest',
    unlockCondition:
      'Capture 4 of each Imp fiend (Gandarewa, Aerouge, Imp).',
    yieldSummary: '1× normal / 2× Overkill (7-in-8 odds; 1-in-8 for 2× Dark Matter on Overkill).',
    quickTactic:
      'Only 95,000 HP—a single 99,999 Celestial hit wins with an instant Overkill.',
  },
  // Red Spheres & AP Trick
  {
    id: 'farmer-kottos-red-spheres',
    category: 'red-spheres',
    resourceName: 'Power / Mana / Speed / Ability Spheres & Healing Springs',
    statBonus: '40× per Overkill',
    farmerName: 'Kottos',
    arenaCreationId: 'arena-kottos',
    arenaClass: 'Area Conquest',
    unlockCondition: 'Capture 1 of every fiend in Mi’ihen Highroad (8).',
    yieldSummary:
      '40× matching Red Spheres when hit with a Distiller or Extract skill (40× Healing Springs without one), at 7-in-8 odds (1-in-8 for 2× Dark Matter).',
    quickTactic:
      'Use a Power, Mana, Speed, or Ability Distiller (sold by Rin and the Arena owner) or Extract skill once, then Overkill its 440,000 HP with Quick Hit or Attack Reels.',
  },
  {
    id: 'farmer-don-tonberry-ap',
    category: 'ap-loop',
    resourceName: 'Endgame AP (0 → 99 Sphere Levels)',
    statBonus: '~1–2M AP in ~2 minutes',
    farmerName: 'Don Tonberry',
    arenaCreationId: 'arena-don-tonberry',
    arenaClass: 'Area Conquest',
    unlockCondition:
      'Capture 1 of every fiend in the Cavern of the Stolen Fayth (9).',
    yieldSummary:
      'Up to 99 Sphere Levels in a single 2-minute battle for all 3 active party members.',
    quickTactic:
      'Equip 3-slot One-Eye Triple AP weapons customized with Overdrive → AP (10× Door to Tomorrow) and Triple Overdrive (30× Winning Formula), plus Auto-Haste and Auto-Phoenix armor (do not equip Break HP Limit). Set Stoic on your highest-kill attacker and Comrade on the other two; strike Don Tonberry until he steps forward 4 times and stops countering, revive everyone, and Flee.',
  },
  // 3 Fastest Gil Farms
  {
    id: 'gil-farm-kilika-kottos',
    category: 'gil-farm',
    resourceName: 'Kilika Tetra Armor + Kottos SOS Regen Loop (Fastest Repeatable)',
    statBonus: '~33.4k Gil net/armor (up to ~6M Gil/hr)',
    farmerName: 'Kilika Port Dock Shop + Kottos',
    arenaCreationId: 'arena-kottos',
    arenaClass: 'Gil Farm #1',
    unlockCondition:
      'Airship access to Kilika Port Dock Shop + Mi’ihen Highroad Area Conquest (Kottos).',
    yieldSummary:
      'Buy 4-slot Tetra Armor (HP +5% + 3 blanks) for 2,250 Gil, customize SOS Regen with 12× Healing Springs from Kottos (40× per Overkill), and sell each armor for 37,781 Gil (~33,400 Gil net profit after entry fees and Dark Matter rolls).',
    quickTactic:
      'Overkill Kottos repeatedly without a Distiller until you hold 99 Healing Springs (8 armors per full stack), customize SOS Regen onto Kilika Tetra Armors, and sell them back immediately. Use the two free Arena unlock rewards below for an instant multi-million Gil jumpstart.',
    jumpstarts: [
      {
        label: 'Besaid Area Conquest Jumpstart (~2.5M Gil net)',
        rewardSource: '99× Stamina Tonic (unlocking Stratoavis)',
        abilityCustomized: 'HP +30% (1× Stamina Tonic on 2,250 Gil Kilika Tetra Armor)',
        sellPriceGil: 28406,
        arenaCreationId: 'arena-stratoavis',
      },
      {
        label: 'Hornet Species Conquest Jumpstart (~1.9M Gil net)',
        rewardSource: '60× Mana Tonic (unlocking Hornet)',
        abilityCustomized: 'MP +30% (1× Mana Tonic on 2,250 Gil Kilika Tetra Armor)',
        sellPriceGil: 34031,
        arenaCreationId: 'arena-hornet',
      },
    ],
  },
  {
    id: 'gil-farm-one-eye-weapons',
    category: 'gil-farm',
    resourceName: 'One-Eye 3-Slot Triple AP Weapon Sales',
    statBonus: '~64,000–67,000 Gil per 3-slot drop (~3M+ Gil/hr)',
    farmerName: 'One-Eye',
    arenaCreationId: 'arena-one-eye',
    arenaClass: 'Gil Farm #2',
    unlockCondition:
      'Capture 4 of each Eye fiend (Floating Eye, Buer, Evil Eye, Ahriman, Floating Death).',
    yieldSummary:
      '8,000 Gil entry fee; 3-slot Triple AP weapons sell for ~64,000–67,000 Gil each (2-slot drops sell for ~22,000–35,000 Gil), with zero airship travel required.',
    quickTactic:
      'Two 99,999 hits end the fight in seconds. Ideal when you also need Magic Def Spheres or want a stay-at-the-Arena Gil loop without flying to Kilika.',
  },
  {
    id: 'gil-farm-omega-mimic',
    category: 'gil-farm',
    resourceName: 'Omega Ruins Mimic Chests with Gillionaire',
    statBonus: '100,000 Gil per Mimic (50,000 Gil base)',
    farmerName: 'Mimic (Omega Ruins)',
    enemyId: 'enemy-mimic',
    arenaClass: 'Gil Farm #3',
    unlockCondition:
      'Airship access to Omega Ruins + Gillionaire on an active front-line character (such as Rikku’s Godhand).',
    yieldSummary:
      'Each Mimic awards 50,000 Gil, doubled to 100,000 Gil when a front-line party member holds Gillionaire.',
    quickTactic:
      'When Zaurus spawns alongside a treasure chest, use Steal (never Mug) on the chest to trigger Mimic. Slower per hour than Kilika/Kottos or One-Eye, making it best paired with Omega Ruins capturing.',
  },
];

export const BRIBE_MECHANICS: BribeMechanicsSpec = {
  headline:
    'In HD Remaster, International, PAL, and December 2001 NA PS2 editions, Bribe reaches 100% guaranteed success at 25× Max HP—and failed offers stay banked on the fiend.',
  successLadder: [
    {
      multiplier: 5,
      label: '≤ 5× Max HP',
      successPercent: 0,
      note: 'Always fails, though the Gil offered still banks toward future Bribes on that fiend.',
    },
    {
      multiplier: 10,
      label: '10× Max HP',
      successPercent: 25,
      note: 'Best Gil-per-item value. Follow failed attempts with 1-Gil offers until the fiend accepts.',
    },
    {
      multiplier: 15,
      label: '15× Max HP',
      successPercent: 50,
      note: 'Half-odds middle ground with roughly two-thirds of the 25× item yield.',
    },
    {
      multiplier: 20,
      label: '20× Max HP',
      successPercent: 75,
      note: 'Legacy guides list this price because only the original July 2001 Japanese PS2 release gave 100% at 20× Max HP.',
    },
    {
      multiplier: 25,
      label: '25× Max HP',
      successPercent: 100,
      note: 'Guaranteed one-turn success in HD Remaster, International, PAL, and December 2001 NA PS2.',
    },
  ],
  versionSplitNote:
    'Only the original July 2001 Japanese PS2 release guaranteed 100% Bribe success at 20× Max HP. Every December 2001 NA PS2, International, PAL, and HD Remaster edition requires 25× Max HP for a guaranteed one-shot Bribe.',
  cumulativeOneGilTrick:
    'Failed Bribes are never wasted—they stay banked in a cumulative total on that fiend. Offer 10× Max HP (25% odds) or 20× Max HP (75% odds) once; if it fails, keep offering 1 Gil on following turns until it succeeds at the exact same odds with no extra Gil spent. (NA PS2 allowed 0 Gil follow-ups; International, PAL, and HD Remaster require at least 1 Gil.)',
  yieldVarianceNote:
    'Actual item yields vary by roughly ±20% around the expected average (clamped from 1 to 99). Offering 10× Max HP averages roughly half the items of 25× Max HP while costing only 40% of the Gil—saving Gil per item in exchange for extra turns.',
  sleepTrapNote:
    'Sleeping fiends ignore Bribe attempts until they wake up. Your Gil still banks into their running counter, so wake the fiend before attempting to close the Bribe.',
  maxGilCap: 16777215,
  maxGilCapNote:
    'Offers above 25× Max HP continue increasing yield, but pushing a fiend’s cumulative counter past 16,777,215 Gil wraps it back to zero.',
};

export const BRIBE_EFFICIENCY_TABLE: readonly BribeEfficiencyEntry[] = [
  {
    id: 'bribe-wings-to-discovery',
    itemName: 'Wings to Discovery',
    usedFor: 'Break HP Limit (30×), Triple AP (50×), Trio of 9999 Mix',
    category: 'customize',
    recommendation: 'skip-bribe',
    primaryTarget: 'Malboro (Calm Lands)',
    enemyId: 'enemy-malboro',
    maxHp: 27000,
    cost10xGil: 270000,
    avgYield10x: 2.05,
    gilPerItem10x: 131707,
    cost25xGil: 675000,
    avgYield25x: 4.05,
    gilPerItem25x: 166667,
    cheaperAlternative:
      'Remiem Temple Chocobo Race (3 chests) awards 30× free; Overkilling Shinryu drops 2× per win far cheaper and faster than Bribe.',
    alternativeArenaCreationId: 'arena-shinryu',
    secondaryTargetNote:
      'Great Malboro (Inside Sin / Omega Ruins, 64,000 HP) yields ~4.05 at 640,000 Gil (10×) or ~8.05 at 1,600,000 Gil (25×)—higher Gil per item.',
  },
  {
    id: 'bribe-pendulum',
    itemName: 'Pendulum',
    usedFor: 'Master Thief (30×), Quartet of 9 / Trio of 9999 Mix',
    category: 'customize',
    recommendation: 'unlock-first',
    primaryTarget: 'Ultima Weapon (Omega Ruins — 1-time boss)',
    enemyId: 'boss-ultima-weapon',
    maxHp: 99999,
    cost10xGil: 999990,
    avgYield10x: 49.5,
    gilPerItem10x: 20202,
    cost25xGil: 2499975,
    avgYield25x: 93.8,
    gilPerItem25x: 26652,
    cheaperAlternative:
      'Remiem Temple Chocobo Race (4 chests) awards 30× free; Overkilling Neslug drops 2× repeatably.',
    alternativeArenaCreationId: 'arena-neslug',
    secondaryTargetNote:
      'After Ultima Weapon is defeated, Master Tonberry (Omega Ruins, 48,000 HP) is the only repeatable Bribe target (~1.5 at 480,000 Gil / ~3.05 at 1,200,000 Gil).',
    missableNote:
      'Ultima Weapon is a one-time boss in Omega Ruins (99,999 HP in HD/International/PAL; 70,000 HP in NA PS2). At 25× HP the 99-item inventory cap clamps the 79–119 roll to an average of ~93.8 (3,624,964 Gil guarantees a full 99)—Steal 10×–20× Door to Tomorrow before Bribing!',
  },
  {
    id: 'bribe-door-to-tomorrow',
    itemName: 'Door to Tomorrow',
    usedFor: 'Overdrive → AP (10×), Trio of 9999 Mix',
    category: 'customize',
    recommendation: 'unlock-first',
    primaryTarget: 'Mech Leader (Mt. Gagazet)',
    enemyId: 'enemy-mech-leader',
    maxHp: 3700,
    cost10xGil: 37000,
    avgYield10x: 1.27,
    gilPerItem10x: 29134,
    cost25xGil: 92500,
    avgYield25x: 2.05,
    gilPerItem25x: 45122,
    cheaperAlternative:
      'Unlocking Catastrophe (6 Area Conquests) gives 99× free—enough for every party member. You can also Steal 10×–20× from Ultima Weapon or Overkill Bomb King for 2×.',
    alternativeArenaCreationId: 'arena-catastrophe',
    secondaryTargetNote:
      'Mech Scouter (2,750 HP) costs 27,500 Gil at 10× (~1 item) or 68,750 Gil at 25× (~1.27 items).',
  },
  {
    id: 'bribe-underdogs-secret',
    itemName: "Underdog's Secret",
    usedFor: 'Double Overdrive (30×), Trio of 9999 / Sunburst Mix',
    category: 'customize',
    recommendation: 'unlock-first',
    primaryTarget: 'Chimera (Al Bhed Home — missable)',
    enemyId: 'enemy-home-chimera',
    maxHp: 9000,
    cost10xGil: 90000,
    avgYield10x: 7.59,
    gilPerItem10x: 11858,
    cost25xGil: 225000,
    avgYield25x: 15.14,
    gilPerItem25x: 14861,
    cheaperAlternative:
      'Collect all 26 Al Bhed Primers and speak to Rin on the Airship for 99× free, or Overkill Th’uban in the Arena for 2× per win.',
    alternativeArenaCreationId: 'arena-thuban',
    missableNote:
      'Al Bhed Home is permanently sealed after leaving the dungeon, making this Chimera variant permanently missable. Regular Macalania Chimera yields Mana Tablets instead, and Chimera Brain yields Lv. 4 Key Spheres.',
  },
  {
    id: 'bribe-winning-formula',
    itemName: 'Winning Formula',
    usedFor: 'Triple Overdrive (30×), Trio of 9999 / Sunburst Mix',
    category: 'customize',
    recommendation: 'unlock-first',
    primaryTarget: 'Sand Worm (Bikanel Island)',
    enemyId: 'enemy-sand-worm',
    maxHp: 45000,
    cost10xGil: 450000,
    avgYield10x: 7.59,
    gilPerItem10x: 59289,
    cost25xGil: 1125000,
    avgYield25x: 15.14,
    gilPerItem25x: 74306,
    cheaperAlternative:
      'Unlocking Neslug (capture 1 of every fiend) awards 99× free; Overkilling Ultima Buster drops 2× per win.',
    alternativeArenaCreationId: 'arena-neslug',
  },
  {
    id: 'bribe-chocobo-wing',
    itemName: 'Chocobo Wing',
    usedFor: 'Auto-Haste (80×), Hyper Mighty G Mix',
    category: 'customize',
    recommendation: 'unlock-first',
    primaryTarget: 'Machea (Omega Ruins)',
    enemyId: 'enemy-machea',
    maxHp: 18000,
    cost10xGil: 180000,
    avgYield10x: 30.14,
    gilPerItem10x: 5972,
    cost25xGil: 450000,
    avgYield25x: 60.14,
    gilPerItem25x: 7483,
    cheaperAlternative:
      'Unlock Cactuar King (Thunder Plains Area Conquest) first for 99× free. For additional Auto-Haste armors, Bribing Machea is much faster than stealing from Cactuar King.',
    alternativeArenaCreationId: 'arena-cactuar-king',
  },
  {
    id: 'bribe-chocobo-feather',
    itemName: 'Chocobo Feather',
    usedFor: 'Initiative (6×), SOS Haste (20×), Hyper Mighty G Mix',
    category: 'customize',
    recommendation: 'steal-only',
    primaryTarget: 'Not bribable — Steal from Cactuar / Qactuar or unlock Fenrir',
    enemyId: undefined,
    maxHp: null,
    cost10xGil: null,
    avgYield10x: null,
    gilPerItem10x: null,
    cost25xGil: null,
    avgYield25x: null,
    gilPerItem25x: null,
    cheaperAlternative:
      'Cannot be obtained via Bribe. Unlock Fenrir (3 of all 7 Wolves) for 99× free, or Steal commonly from Qactuar (Thunder Plains), Cactuar (Bikanel), or Fenrir (2×).',
    alternativeArenaCreationId: 'arena-fenrir',
  },
  {
    id: 'bribe-mega-phoenix',
    itemName: 'Mega Phoenix',
    usedFor: 'Auto-Phoenix (20×), full-party revival, Final Phoenix Mix',
    category: 'customize',
    recommendation: 'bribe-best',
    primaryTarget: 'Ghost (Cavern of the Stolen Fayth)',
    enemyId: 'enemy-ghost',
    maxHp: 9999,
    cost10xGil: 99990,
    avgYield10x: 19.05,
    gilPerItem10x: 5249,
    cost25xGil: 249975,
    avgYield25x: 38.05,
    gilPerItem25x: 6570,
    cheaperAlternative:
      'Unlock Pteryx (5 of each Bird) first for 99× free. Whenever you need more for Auto-Phoenix armors, Bribing Ghost is the fastest repeatable source.',
    alternativeArenaCreationId: 'arena-pteryx',
    secondaryTargetNote:
      'Alcyone (Bikanel, 430 HP) has slightly lower Gil per item (4,300 Gil at 10× for ~1.27 items), but Ghost delivers ~38 at once.',
  },
  {
    id: 'bribe-stamina-tonic',
    itemName: 'Stamina Tonic',
    usedFor: 'HP +30% (1× — Kilika Gil jumpstart), Hyper Vitality Mix',
    category: 'customize',
    recommendation: 'unlock-first',
    primaryTarget: 'Iron Giant (Thunder Plains)',
    enemyId: 'enemy-iron-giant',
    maxHp: 3600,
    cost10xGil: 36000,
    avgYield10x: 1.0,
    gilPerItem10x: 36000,
    cost25xGil: 90000,
    avgYield25x: 1.27,
    gilPerItem25x: 70866,
    cheaperAlternative:
      'Besaid Area Conquest (Stratoavis) awards 99× free. For repeat stock, Overkill Abyss Worm (2×) or Steal commonly from Dark Yojimbo (2×).',
    alternativeArenaCreationId: 'arena-stratoavis',
    secondaryTargetNote:
      'Gemini [Sword] (Inside Sin, 36,000 HP) yields ~5.14 at 360,000 Gil (10×) or ~10.14 at 900,000 Gil (25×).',
  },
  {
    id: 'bribe-supreme-gem',
    itemName: 'Supreme Gem',
    usedFor: 'Strength +20% (4×), Magic +20% (4×), Sunburst / Chaos Grenade Mix',
    category: 'rare-mix',
    recommendation: 'unlock-first',
    primaryTarget: 'Halma (Omega Ruins)',
    enemyId: 'enemy-halma',
    maxHp: 13000,
    cost10xGil: 130000,
    avgYield10x: 10.14,
    gilPerItem10x: 12821,
    cost25xGil: 325000,
    avgYield25x: 20.14,
    gilPerItem25x: 16137,
    cheaperAlternative:
      'Unlock Greater Sphere (2 Species Conquests) for 60× free, or Overkill Jormungand for 4× per battle. Halma Bribe is convenient if you need bulk fast.',
    alternativeArenaCreationId: 'arena-greater-sphere',
  },
  {
    id: 'bribe-shining-gem',
    itemName: 'Shining Gem',
    usedFor: 'Magic Counter (16×), strong single-target non-elemental Use item',
    category: 'rare-mix',
    recommendation: 'bribe-best',
    primaryTarget: 'Puroboros (Omega Ruins)',
    enemyId: 'enemy-puroboros',
    maxHp: 20000,
    cost10xGil: 200000,
    avgYield10x: 18.05,
    gilPerItem10x: 11080,
    cost25xGil: 500000,
    avgYield25x: 36.05,
    gilPerItem25x: 13870,
    cheaperAlternative:
      'Grab 60× free from Macalania Area Conquest (Espada) and 40× from defeating Belgemine’s Magus Sisters first; Overkilling Coeurlregina drops 6×, while Puroboros Bribe is fastest for bulk.',
    alternativeArenaCreationId: 'arena-espada',
    secondaryTargetNote:
      'Grenade (Mt. Gagazet, 7,500 HP) yields ~6.05 at 75,000 Gil (10×) or ~12.05 at 187,500 Gil (25×).',
  },
  {
    id: 'bribe-farplane-wind',
    itemName: 'Farplane Wind',
    usedFor: 'Deathstrike (60×), Deathproof (60×), Black Hole Mix',
    category: 'customize',
    recommendation: 'bribe-best',
    primaryTarget: 'Wraith (Inside Sin / Omega Ruins)',
    enemyId: 'enemy-wraith',
    maxHp: 22222,
    cost10xGil: 222220,
    avgYield10x: 30.14,
    gilPerItem10x: 7373,
    cost25xGil: 555550,
    avgYield25x: 60.14,
    gilPerItem25x: 9238,
    cheaperAlternative:
      'Calm Lands Area Conquest (Chimerageist) awards 60× free, and Don Tonberry Overkills drop 6×; for fast bulk, one Wraith Bribe yields ~60 at once.',
    alternativeArenaCreationId: 'arena-chimerageist',
    secondaryTargetNote:
      'Epaaj (Cavern of the Stolen Fayth, 8,700 HP) is slightly cheaper per item (87,000 Gil at 10× for ~12.77 items = 6,813 Gil each).',
  },
  {
    id: 'bribe-rename-card',
    itemName: 'Rename Card',
    usedFor: 'Renames any Aeon; rare Rikku Mix ingredient',
    category: 'rare-mix',
    recommendation: 'bribe-best',
    primaryTarget: 'Zaurus (Omega Ruins)',
    enemyId: 'enemy-zaurus',
    maxHp: 7850,
    cost10xGil: 78500,
    avgYield10x: 5.14,
    gilPerItem10x: 15272,
    cost25xGil: 196250,
    avgYield25x: 10.14,
    gilPerItem25x: 19354,
    cheaperAlternative:
      'Overkill Espada (2×) or Steal commonly from Ornitholestes (1×), though Zaurus Bribe is much faster for multiple cards.',
    alternativeArenaCreationId: 'arena-espada',
  },
  {
    id: 'bribe-designer-wallet',
    itemName: 'Designer Wallet',
    usedFor: 'Gillionaire (30×)',
    category: 'customize',
    recommendation: 'unlock-first',
    primaryTarget: 'Defender Z (Zanarkand Ruins / Omega Ruins)',
    enemyId: 'enemy-defender-z',
    maxHp: 42300,
    cost10xGil: 423000,
    avgYield10x: 2.59,
    gilPerItem10x: 163320,
    cost25xGil: 1057500,
    avgYield25x: 5.14,
    gilPerItem25x: 205739,
    cheaperAlternative:
      'Omega Ruins Area Conquest (Vorban) awards 60× free (two full Gillionaire weapons), Rikku’s Godhand already has Gillionaire, and Catastrophe Overkills drop 2×.',
    alternativeArenaCreationId: 'arena-vorban',
  },
  {
    id: 'bribe-three-stars',
    itemName: 'Three Stars',
    usedFor: 'One MP Cost (20×), Break MP Limit (30×), party 0-MP battle item',
    category: 'rare-mix',
    recommendation: 'unlock-first',
    primaryTarget: 'Behemoth King (Inside Sin)',
    enemyId: 'enemy-behemoth-king',
    maxHp: 67500,
    cost10xGil: 675000,
    avgYield10x: 7.05,
    gilPerItem10x: 95745,
    cost25xGil: 1687500,
    avgYield25x: 14.05,
    gilPerItem25x: 120107,
    cheaperAlternative:
      'Unlock Earth Eater (2 Area Conquests) for 60× free and win the Remiem 5-chest race for another 60×; Catoblepas Overkills drop 2× and Shinryu holds Three Stars as a Rare Steal.',
    alternativeArenaCreationId: 'arena-earth-eater',
  },
  {
    id: 'bribe-twin-stars',
    itemName: 'Twin Stars',
    usedFor: 'Half MP Cost (20×), single-ally 0-MP battle item, Freedom X Mix',
    category: 'rare-mix',
    recommendation: 'unlock-first',
    primaryTarget: 'Spirit (Omega Ruins)',
    enemyId: 'enemy-spirit',
    maxHp: 10000,
    cost10xGil: 100000,
    avgYield10x: 5.14,
    gilPerItem10x: 19455,
    cost25xGil: 250000,
    avgYield25x: 10.14,
    gilPerItem25x: 24655,
    cheaperAlternative:
      'Unlock Jumbo Flan (3 of each Flan) for 60× free, or Overkill Nega Elemental for 4× per battle.',
    alternativeArenaCreationId: 'arena-jumbo-flan',
  },
  {
    id: 'bribe-lv4-key-sphere',
    itemName: 'Lv. 4 Key Sphere',
    usedFor: 'Unlocks Lv. 4 Locks (Ultima, Full-Life, Doublecast, Auto-Life, Nova paths)',
    category: 'sphere',
    recommendation: 'bribe-best',
    primaryTarget: 'Chimera Brain (Calm Lands)',
    enemyId: 'enemy-chimera-brain',
    maxHp: 9800,
    cost10xGil: 98000,
    avgYield10x: 1.27,
    gilPerItem10x: 77165,
    cost25xGil: 245000,
    avgYield25x: 2.05,
    gilPerItem25x: 119512,
    cheaperAlternative:
      'Before unlocking Nemesis, Bribing Chimera Brain is the only repeatable farm. Once Nemesis is unlocked, you can Steal Lv. 4 Key Spheres commonly from Nemesis.',
    alternativeArenaCreationId: 'arena-nemesis',
  },
  {
    id: 'bribe-teleport-sphere',
    itemName: 'Teleport Sphere',
    usedFor: 'Warps a character to any node already activated by another ally',
    category: 'sphere',
    recommendation: 'skip-bribe',
    primaryTarget: 'Barbatos (Inside Sin)',
    enemyId: 'enemy-barbatos',
    maxHp: 95000,
    cost10xGil: 950000,
    avgYield10x: 10.14,
    gilPerItem10x: 93688,
    cost25xGil: 2375000,
    avgYield25x: 20.14,
    gilPerItem25x: 117925,
    cheaperAlternative:
      'Skip Barbatos Bribe entirely: Overkill Sleep Sprout in a single 99,999 hit (8,000 Gil entry fee) for 2× Teleport Spheres every few seconds.',
    alternativeArenaCreationId: 'arena-sleep-sprout',
  },
  {
    id: 'bribe-attribute-sphere',
    itemName: 'Attribute Sphere',
    usedFor:
      'Activates any stat node (including Luck nodes) already activated by another ally',
    category: 'sphere',
    recommendation: 'bribe-only',
    primaryTarget: 'Maelspike (Mt. Gagazet Cave — underwater)',
    enemyId: 'enemy-maelspike',
    maxHp: 10000,
    cost10xGil: 100000,
    avgYield10x: 1.0,
    gilPerItem10x: 100000,
    cost25xGil: 250000,
    avgYield25x: 1.27,
    gilPerItem25x: 196850,
    cheaperAlternative:
      'Bribe-only repeatable source. Useful shortcut if you prefer spending Gil to activate Luck nodes already opened by one hero rather than fighting Earth Eater.',
  },
  {
    id: 'bribe-special-sphere',
    itemName: 'Special Sphere',
    usedFor:
      'Teaches any Special ability (like Doublecast, Copycat, or Entrust) already learned by an ally',
    category: 'sphere',
    recommendation: 'bribe-only',
    primaryTarget: 'Adamantoise (Inside Sin / Omega Ruins)',
    enemyId: 'enemy-adamantoise',
    maxHp: 54400,
    cost10xGil: 544000,
    avgYield10x: 3.05,
    gilPerItem10x: 178361,
    cost25xGil: 1360000,
    avgYield25x: 6.05,
    gilPerItem25x: 224793,
    cheaperAlternative:
      'Bribe-only repeatable source once finite story chests in Al Bhed Home and Inside Sin are spent.',
  },
  {
    id: 'bribe-skill-sphere',
    itemName: 'Skill Sphere',
    usedFor:
      'Teaches any Skill ability (like Quick Hit, Mug, or Full Break) already learned by an ally',
    category: 'sphere',
    recommendation: 'bribe-only',
    primaryTarget: 'Zu (Bikanel Island)',
    enemyId: 'enemy-zu',
    maxHp: 18000,
    cost10xGil: 180000,
    avgYield10x: 1.27,
    gilPerItem10x: 141732,
    cost25xGil: 450000,
    avgYield25x: 2.05,
    gilPerItem25x: 219512,
    cheaperAlternative:
      'Bribe-only repeatable source after the two finite chests in Al Bhed Home and Via Purifico.',
  },
  {
    id: 'bribe-white-magic-sphere',
    itemName: 'White Magic Sphere',
    usedFor:
      'Teaches any White Magic spell (like Auto-Life, Hastega, or Dispel) already learned by an ally',
    category: 'sphere',
    recommendation: 'bribe-only',
    primaryTarget: 'Dark Flan (Mt. Gagazet / Zanarkand Ruins)',
    enemyId: 'enemy-dark-flan',
    maxHp: 12800,
    cost10xGil: 128000,
    avgYield10x: 1.27,
    gilPerItem10x: 100787,
    cost25xGil: 320000,
    avgYield25x: 2.05,
    gilPerItem25x: 156098,
    cheaperAlternative:
      'Bribe-only repeatable source after the two finite chests in Via Purifico and Besaid Temple.',
  },
  {
    id: 'bribe-black-magic-sphere',
    itemName: 'Black Magic Sphere',
    usedFor:
      'Teaches any Black Magic spell (like Ultima, Flare, or Drain) already learned by an ally',
    category: 'sphere',
    recommendation: 'bribe-only',
    primaryTarget: 'Black Element (Omega Ruins)',
    enemyId: 'enemy-black-element',
    maxHp: 7600,
    cost10xGil: 76000,
    avgYield10x: 1.27,
    gilPerItem10x: 59843,
    cost25xGil: 190000,
    avgYield25x: 2.05,
    gilPerItem25x: 92683,
    cheaperAlternative:
      'Bribe-only repeatable source after story chests and early boss drops.',
  },
  {
    id: 'bribe-dark-matter',
    itemName: 'Dark Matter',
    usedFor: 'Ribbon (99×), Break Damage Limit (60×), Sunburst / Trio of 9999 Mixes',
    category: 'customize',
    recommendation: 'skip-bribe',
    primaryTarget: 'Land Worm (Inside Sin)',
    enemyId: 'enemy-land-worm',
    maxHp: 80000,
    cost10xGil: 800000,
    avgYield10x: 1.27,
    gilPerItem10x: 629921,
    cost25xGil: 2000000,
    avgYield25x: 2.05,
    gilPerItem25x: 975610,
    cheaperAlternative:
      'Never Bribe Land Worm. Unlocking Ultima Buster awards 99× free, every Arena Creation has a 1-in-8 chance to drop 2× on Overkill (Sleep Sprout dies in one hit), and Dark Yojimbo drops Dark Matter commonly.',
    alternativeArenaCreationId: 'arena-ultima-buster',
    missableNote:
      'Land Worm only spawns inside Inside Sin’s Tower of the Dead past the final Save Sphere (Point of No Return)—you cannot save after bribing it or bring those Dark Matters back out to postgame.',
  },
];
