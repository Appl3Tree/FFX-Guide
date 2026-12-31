export type ViewId =
  | 'hub'
  | 'walkthrough'
  | 'celestials'
  | 'party'
  | 'arena'
  | 'codex'
  | 'trophies';

export type ActiveView = ViewId;

export type PlaystyleMode = 'story' | 'platinum' | '100%';
export type NamingPlatform = 'ps-steam' | 'xbox-switch';
export type SphereGridMode = 'standard' | 'expert';
export type GuideTheme = 'dark' | 'light';
export type PilgrimageAct = 'act-1' | 'act-2' | 'act-3';

export type RecoveryClass =
  | 'permanent-missable'
  | 'dark-aeon-gated'
  | 'revisitable'
  | 'automatic';

export type AchievementGrade = 'platinum' | 'gold' | 'silver' | 'bronze';

export type ItemCategory =
  | 'weapon'
  | 'armor'
  | 'consumable'
  | 'sphere'
  | 'key-item';

export type BestiaryCategory =
  | 'normal'
  | 'boss'
  | 'arena'
  | 'dark-aeon'
  | 'superboss';

export type RikkuMixCategory =
  | 'recovery'
  | 'enhancement'
  | 'non-elemental'
  | 'elemental';

export interface GuidePreferences {
  theme: GuideTheme;
  spoilerSafe: boolean;
  namingPlatform: NamingPlatform;
  sphereGridMode: SphereGridMode;
}

export interface GuideState {
  schemaVersion: 2;
  guideSlug: 'ff10';
  checked: Record<string, boolean>;
  preferences: GuidePreferences;
  notes: string;
  updatedAt: number;
}

export type PersistedGuideState = GuideState;

export interface CompanionState {
  playstyle: PlaystyleMode;
  focusMode: boolean;
  currentLabel: string;
  nextCutoff: string;
  updatedAt: number;
}

export type SyncStatus =
  | 'local-only'
  | 'signed-out'
  | 'syncing'
  | 'synced'
  | 'conflict'
  | 'error';

export interface SyncConflict {
  localState: GuideState;
  cloudState: GuideState;
  onlyLocalIds: string[];
  onlyCloudIds: string[];
}

export type StepPickupCategory =
  | 'primer'
  | 'jecht-sphere'
  | 'destruction-sphere'
  | 'celestial'
  | 'crest'
  | 'sigil'
  | 'aeon'
  | 'weapon'
  | 'armor'
  | 'key-item'
  | 'blitzball'
  | 'shop-flag'
  | 'overdrive'
  | 'event';

export interface StepPickup {
  id: string;
  label: string;
  spoilerLabel?: string;
  location: string;
  category: StepPickupCategory;
  recovery: RecoveryClass;
  note?: string;
  spoilerNote?: string;
}

export interface StepShopBuy {
  name: string;
  cost: string;
  note: string;
  priority: 'essential' | 'recommended' | 'optional';
}

export interface StepShopInline {
  town: string;
  targetShopId?: string;
  shopKinds: string;
  cutoffWarning?: string;
  recommendedBuys: readonly StepShopBuy[];
  tip?: string;
}

export interface StepBossInline {
  id: string;
  name: string;
  spoilerName?: string;
  hp: string;
  weaknesses: string;
  spoilerWeaknesses?: string;
  resistances?: string;
  steal?: string;
  drop?: string;
  overkillThreshold?: string;
  ronsoRages?: readonly string[];
  recommendedParty?: string;
  tactics: string;
  spoilerTactics?: string;
  recovery: RecoveryClass;
  missableWarning?: string;
}

export interface StepPonrGate {
  id: string;
  title: string;
  spoilerTitle?: string;
  warning: string;
  spoilerWarning?: string;
  recovery: RecoveryClass;
  isPermanentPonr: boolean;
  requiredCheckIds: readonly string[];
}

export interface GateEvaluation {
  gateId: string;
  remainingIds: readonly string[];
  completedIds: readonly string[];
  totalScoped: number;
  isSafe: boolean;
}

export interface WalkthroughStep {
  id: string;
  order: number;
  act: PilgrimageAct;
  actTitle: string;
  chapter: string;
  title: string;
  spoilerTitle?: string;
  location: string;
  recommendedMilestone: string;
  isOneTimeArea?: boolean;
  summary: string;
  spoilerSummary?: string;
  directions: readonly string[];
  cloisterName?: string;
  cloisterSteps?: readonly string[];
  destructionSphereReward?: string;
  inlineShops?: readonly StepShopInline[];
  bosses?: readonly StepBossInline[];
  pickups: readonly StepPickup[];
  gate?: StepPonrGate;
  linkedPrimerIds?: readonly string[];
  linkedJechtSphereIds?: readonly string[];
  linkedEnemyIds?: readonly string[];
  linkedAchievementIds?: readonly string[];
  editionNote?: string;
  checkId: string;
}

export interface AlBhedPrimer {
  id: string;
  no: number;
  numeral: string;
  letterMapping: string;
  act: PilgrimageAct;
  location: string;
  exactSpot: string;
  recovery: RecoveryClass;
  cutoffNote?: string;
  spoilerSafeNote?: string;
  checkId: string;
}

export interface JechtSphere {
  id: string;
  no: number;
  name: string;
  location: string;
  exactSpot: string;
  unlocksOverdrive?: string;
  recovery: RecoveryClass;
  darkAeonWarning?: string;
  notes?: string;
  checkId: string;
}

export interface CelestialWeaponEntry {
  id: string;
  heroId: string;
  heroName: string;
  weaponName: string;
  crestNamePs: string;
  crestNameXboxSwitch: string;
  sigilNamePs: string;
  sigilNameXboxSwitch: string;
  weaponLocation: string;
  crestLocation: string;
  sigilMethod: string;
  minigameTips?: string;
  hiddenFormula: string;
  scalingType: 'high-hp' | 'high-mp' | 'inverse-low-hp';
  linkedAeon: string | null;
  abilities: readonly string[];
  recovery: RecoveryClass;
  crestRecovery: RecoveryClass;
  sigilRecovery: RecoveryClass;
  cutoffNote?: string;
  checkId: string;
  crestCheckId: string;
  sigilCheckId: string;
}

export interface AeonEntry {
  id: string;
  no: number;
  name: string;
  optional: boolean;
  templeOrLocation: string;
  acquisition: string;
  element: string;
  specialAbility: string;
  overdrive: string;
  secondOverdrive?: string;
  secondOverdriveNote?: string;
  bdlSource: string;
  recovery: RecoveryClass;
  cutoffNote?: string;
  yojimboNotes?: string;
  checkId: string;
}

export interface OverdriveEntry {
  id: string;
  heroId: string;
  order: number;
  name: string;
  rank?: number;
  unlockRequirement: string;
  inputOrMechanic: string;
  effect: string;
  recovery: RecoveryClass;
  cutoffNote?: string;
  checkId: string;
}

export interface PartyHero {
  id: string;
  name: string;
  spoilerName?: string;
  role: string;
  overdriveCategory: string;
  weaponType: string;
  armorType: string;
  joinAct: PilgrimageAct;
  joinLocation: string;
  statProfile: string;
  sphereGridRole: string;
  celestialWeaponId: string;
  overdrives: readonly OverdriveEntry[];
  notes?: string;
  checkId: string;
}

export interface RonsoRageEntry {
  id: string;
  no: number;
  name: string;
  rank: number;
  effect: string;
  learners: readonly string[];
  earliestLocation: string;
  biranYenkeLearnable: boolean;
  recovery: RecoveryClass;
  notes?: string;
  checkId: string;
}

export interface RikkuMixEntry {
  id: string;
  no: number;
  name: string;
  category: RikkuMixCategory;
  element?: 'fire' | 'lightning' | 'water' | 'ice';
  effect: string;
  primaryRecipe: string;
  altRecipes?: readonly string[];
  combatTip?: string;
}

export interface OverdriveModeEntry {
  id: string;
  no: number;
  name: string;
  trigger: string;
  gaugeFormula: string;
  turnsToLearn: {
    readonly tidus: number;
    readonly yuna: number;
    readonly auron: number;
    readonly kimahri: number;
    readonly wakka: number;
    readonly lulu: number;
    readonly rikku: number;
  };
  notes?: string;
}

export interface BlitzballRecruit {
  id: string;
  name: string;
  position: 'LF' | 'RF' | 'MF' | 'LD' | 'RD' | 'GL';
  location: string;
  feePerGame: number;
  bestLevelBracket: string;
  keyStats: string;
  keyTechs: readonly string[];
  recovery: RecoveryClass;
  cutoffNote?: string;
  notes?: string;
  checkId?: string;
}

export interface CaptureFiend {
  name: string;
  enemyId?: string;
  spawnTip?: string;
  rare?: boolean;
}

export interface CaptureRegion {
  id: string;
  order: number;
  region: string;
  count: number;
  areaCreationName: string;
  areaCreationId: string;
  unlockReward: string;
  fiends: readonly CaptureFiend[];
  notes?: string;
  checkId: string;
}

export interface ArenaCreationEntry {
  id: string;
  name: string;
  category: 'area' | 'species' | 'original';
  unlockCondition: string;
  unlockReward: string;
  hp: string;
  steal?: string;
  drop: string;
  rareDrop?: string;
  farmingPurpose?: string;
  tactics: string;
  checkId: string;
}

export interface DarkAeonEntry {
  id: string;
  order: number;
  name: string;
  location: string;
  trigger: string;
  fightsRequired: number;
  hp: string;
  blocksContent?: string;
  notableDrops: string;
  keyThreats: string;
  recommendedGear: string;
  tactics: string;
  zanmatoNote?: string;
  checkId: string;
}

export interface CustomizeRecipe {
  id: string;
  ability: string;
  slot: 'weapon' | 'armor';
  itemName: string;
  quantity: number;
  bestSource: string;
  priority: 'essential' | 'meta' | 'utility';
  notes?: string;
}

export interface TownShopItem {
  name: string;
  price: number;
  abilities?: string;
  missable?: boolean;
  note?: string;
}

export interface TownShop {
  id: string;
  location: string;
  vendor: string;
  act: PilgrimageAct;
  shopKind: 'weapon' | 'armor' | 'item' | 'mixed';
  oakaDiscounted?: boolean;
  cutoffNote?: string;
  items: readonly TownShopItem[];
}

export interface BestiaryEntry {
  id: string;
  name: string;
  spoilerSafeName?: string;
  act: PilgrimageAct;
  region: string;
  category: BestiaryCategory;
  species?: string;
  locations: readonly string[];
  hp: string;
  mp?: string;
  ap?: number;
  overkillAp?: number;
  gil?: number;
  weaknesses?: string;
  resistances?: string;
  captureRegion?: string;
  steal?: string;
  bribe?: string;
  drop?: string;
  ronsoRage?: string;
  recovery?: RecoveryClass;
  missableNote?: string;
  tactics?: string;
  spoilerSafeTactics?: string;
}

export interface ItemEncyclopediaEntry {
  id: string;
  name: string;
  spoilerName?: string;
  category: ItemCategory;
  subCategory: string;
  effect: string;
  cost: string;
  sources: string;
  customizeUse?: string;
  mixHighlight?: string;
  enemyIds?: readonly string[];
  recovery: RecoveryClass;
  cutoffNote?: string;
  checkId?: string;
}

export interface AchievementEntry {
  id: string;
  name: string;
  description: string;
  grade: AchievementGrade;
  xboxGamerscore?: number;
  psSteamOnly?: boolean;
  recovery: RecoveryClass;
  cutoffNote?: string;
  roadmapTip: string;
  spoilerSafeTip?: string;
  linkedView?: ViewId;
  checkId: string;
}

export interface EditionDelta {
  id: string;
  topic: string;
  psSteamHd: string;
  xboxSwitchHd: string;
  ps2Original: string;
  impactNote: string;
}

export type SphereGridAbilityCategory =
  | 'skill'
  | 'special'
  | 'wht-magic'
  | 'blk-magic';

export interface CoreCommandEntry {
  readonly id: string;
  readonly group: 'main' | 'sub' | 'aeon-command' | 'magus-ai' | 'trigger';
  readonly name: string;
  readonly rank: string;
  readonly effect: string;
}

export interface SphereGridAbilityEntry {
  readonly id: string;
  readonly name: string;
  readonly category: SphereGridAbilityCategory;
  readonly mp: number;
  readonly rank: number;
  readonly power?: number;
  readonly flags?: string;
  readonly stdGrid: string;
  readonly expGrid?: string;
  readonly edition: 'all' | 'hd-int' | 'hd-nerfed';
  readonly aeonTeachItem?: string;
  readonly aeonTeachQty?: number;
  readonly aeonDefaults?: string;
  readonly effect: string;
}

export interface AeonUniqueAbilityEntry {
  readonly id: string;
  readonly aeon: string;
  readonly name: string;
  readonly rank: number;
  readonly overdriveName: string;
  readonly overdriveRank: number;
  readonly koRecoveryBattles: number;
  readonly effect: string;
}

export interface CharacterGridPathEntry {
  readonly heroId: string;
  readonly heroName: string;
  readonly gridColor: string;
  readonly flowsInto: string;
  readonly startingAbilities: readonly string[];
  readonly orderedMilestones: readonly {
    readonly ability: string;
    readonly sLvNote: string;
    readonly hdOnly?: boolean;
  }[];
  readonly expertNotes: string;
}

export interface SphereCatalogEntry {
  readonly id: string;
  readonly name: string;
  readonly group:
    | 'red-activate'
    | 'key-lock'
    | 'purple-stat'
    | 'yellow-remote'
    | 'blue-warp'
    | 'aqua-reset';
  readonly effect: string;
  readonly primarySource: string;
}

export interface CtbTickRow {
  readonly agilityRange: string;
  readonly tickSpeed: number;
}

export interface AutoAbilityEntry {
  readonly id: string;
  readonly slot: 'weapon' | 'armor';
  readonly name: string;
  readonly group: string;
  readonly item: string;
  readonly qty: number | null;
  readonly baseValueGil: number;
  readonly edition: 'all' | 'hd-int';
  readonly curatedPriority?: 'essential' | 'meta' | 'utility';
  readonly effect: string;
}

export interface StatusEffectEntry {
  readonly id: string;
  readonly name: string;
  readonly polarity: 'positive' | 'neutral' | 'negative' | 'combat';
  readonly effect: string;
  readonly cure: string;
  readonly ribbonBlocked?: boolean;
  readonly notes?: string;
}

export interface BlitzballTechniqueEntry {
  readonly id: string;
  readonly name: string;
  readonly group:
    | 'special-shot'
    | 'status-shot'
    | 'status-pass'
    | 'volley'
    | 'status-tackle'
    | 'drain-tackle'
    | 'evasion'
    | 'anti-status'
    | 'goalie'
    | 'passive'
    | 'unlock';
  readonly hpCost?: string;
  readonly acquisition: 'Techcopy' | 'Prize' | 'Minigame' | 'Special';
  readonly effect: string;
  readonly notes?: string;
}

export interface BlitzballPrizeRow {
  readonly competition: 'league' | 'tournament';
  readonly placement: string;
  readonly pool: string;
}

export type SearchDocumentKind =
  | 'walkthrough'
  | 'primer'
  | 'jecht-sphere'
  | 'celestial'
  | 'aeon'
  | 'hero'
  | 'overdrive'
  | 'ronso-rage'
  | 'mix'
  | 'blitzball'
  | 'blitz-tech'
  | 'ability'
  | 'auto-ability'
  | 'status'
  | 'arena'
  | 'dark-aeon'
  | 'customize'
  | 'shop'
  | 'bestiary'
  | 'item'
  | 'trophy';

export interface SearchDocument {
  id: string;
  kind: SearchDocumentKind;
  view: ViewId;
  title: string;
  spoilerTitle?: string;
  subtitle: string;
  badge?: string;
  targetId?: string;
  subTab?: string;
  keywords: string;
}

export interface NavigationTarget {
  view: ViewId;
  targetId?: string;
  subTab?: string;
  searchQuery?: string;
}
