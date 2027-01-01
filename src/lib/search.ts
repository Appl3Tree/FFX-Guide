import { ACHIEVEMENTS } from '../data/achievementsAndEditions';
import {
  ARENA_CREATIONS,
  CAPTURE_REGIONS,
  CUSTOMIZE_RECIPES,
  DARK_AEONS,
  PENANCE_DOSSIER,
  TOWN_SHOPS,
} from '../data/arenaAndSuperbosses';
import { AEONS, CELESTIAL_WEAPONS } from '../data/celestialsAndAeons';
import {
  AL_BHED_PRIMERS,
  BLITZBALL_RECRUITS,
  JECHT_SPHERES,
  OVERDRIVE_MODES,
  PARTY_HEROES,
  RIKKU_MIXES,
  RONSO_RAGES,
} from '../data/partyMixesBlitzball';
import { WALKTHROUGH_STEPS } from '../data/walkthrough';
import type { SearchDocument } from '../types/guide';

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const CORE_SPOILER_KEYWORDS: Record<string, string> = {};

function buildCoreSearchDocuments(): readonly SearchDocument[] {
  const docs: SearchDocument[] = [];

  for (const step of WALKTHROUGH_STEPS) {
    const safeKwParts = [
      step.id,
      step.chapter,
      step.title,
      step.location,
      step.summary,
      step.cloisterName ?? '',
      step.destructionSphereReward ?? '',
      ...step.pickups.map((p) => `${p.label} ${p.location}`),
      ...(step.bosses?.map((b) => b.name) ?? []),
    ];
    const spoilerKwParts = [
      step.spoilerTitle ?? '',
      step.spoilerSummary ?? '',
      ...(step.bosses?.map((b) => b.spoilerName ?? '') ?? []),
    ].filter(Boolean);

    if (spoilerKwParts.length > 0) {
      CORE_SPOILER_KEYWORDS[`walkthrough:${step.id}`] = normalize(
        spoilerKwParts.join(' '),
      );
    }

    docs.push({
      id: step.id,
      kind: 'walkthrough',
      view: 'walkthrough',
      title: `Step ${step.order}: ${step.title}`,
      spoilerTitle: step.spoilerTitle
        ? `Step ${step.order}: ${step.spoilerTitle}`
        : undefined,
      subtitle: `${step.actTitle} · ${step.location}`,
      badge: step.gate?.isPermanentPonr
        ? 'Cutoff'
        : step.cloisterName
          ? 'Cloister'
          : undefined,
      targetId: step.id,
      keywords: normalize(safeKwParts.join(' ')),
    });
  }

  for (const primer of AL_BHED_PRIMERS) {
    docs.push({
      id: primer.id,
      kind: 'primer',
      view: 'party',
      subTab: 'primers',
      title: `Al Bhed Primer Vol. ${primer.numeral} (${primer.letterMapping})`,
      subtitle: `${primer.location} — ${primer.exactSpot}`,
      badge:
        primer.recovery === 'permanent-missable'
          ? 'MISSABLE'
          : primer.recovery === 'dark-aeon-gated'
            ? 'Dark Aeon'
            : undefined,
      targetId: primer.id,
      keywords: normalize(
        `${primer.id} primer ${primer.no} ${primer.numeral} ${primer.letterMapping} ${primer.location} ${primer.exactSpot} ${primer.cutoffNote ?? ''}`,
      ),
    });
  }

  for (const sphere of JECHT_SPHERES) {
    docs.push({
      id: sphere.id,
      kind: 'jecht-sphere',
      view: 'party',
      subTab: 'jecht',
      title: sphere.name,
      subtitle: `${sphere.location} — ${sphere.exactSpot}`,
      badge: sphere.recovery === 'dark-aeon-gated' ? 'Dark Valefor' : undefined,
      targetId: sphere.id,
      keywords: normalize(
        `${sphere.id} jecht auron braska sphere bushido ${sphere.name} ${sphere.location} ${sphere.exactSpot} ${sphere.unlocksOverdrive ?? ''}`,
      ),
    });
  }

  for (const w of CELESTIAL_WEAPONS) {
    const crestSummary =
      w.crestNamePs === w.crestNameXboxSwitch
        ? w.crestNamePs
        : `${w.crestNamePs} / ${w.crestNameXboxSwitch}`;
    const sigilSummary =
      w.sigilNamePs === w.sigilNameXboxSwitch
        ? w.sigilNamePs
        : `${w.sigilNamePs} / ${w.sigilNameXboxSwitch}`;
    docs.push({
      id: w.id,
      kind: 'celestial',
      view: 'celestials',
      subTab: 'weapons',
      title: `${w.weaponName} (${w.heroName})`,
      subtitle: `${crestSummary} · ${sigilSummary}`,
      badge: w.crestRecovery === 'dark-aeon-gated' ? 'Sun Crest Trap' : undefined,
      targetId: w.id,
      keywords: normalize(
        `${w.id} celestial ${w.heroName} ${w.weaponName} ${w.crestNamePs} ${w.crestNameXboxSwitch} ${w.sigilNamePs} ${w.sigilNameXboxSwitch} ${w.weaponLocation} ${w.crestLocation} ${w.sigilMethod} ${w.linkedAeon ?? ''} ${w.abilities.join(' ')}`,
      ),
    });
  }

  for (const aeon of AEONS) {
    docs.push({
      id: aeon.id,
      kind: 'aeon',
      view: 'celestials',
      subTab: 'aeons',
      title: aeon.name,
      subtitle: `${aeon.templeOrLocation} · ${aeon.overdrive}`,
      badge: aeon.optional ? 'Optional Aeon' : 'Story Aeon',
      targetId: aeon.id,
      keywords: normalize(
        `${aeon.id} aeon ${aeon.name} ${aeon.templeOrLocation} ${aeon.acquisition} ${aeon.specialAbility} ${aeon.overdrive} ${aeon.secondOverdrive ?? ''} ${aeon.bdlSource} ${aeon.yojimboNotes ?? ''}`,
      ),
    });
  }

  for (const hero of PARTY_HEROES) {
    docs.push({
      id: hero.id,
      kind: 'hero',
      view: 'party',
      subTab: 'heroes',
      title: `${hero.name} — ${hero.role}`,
      subtitle: `${hero.overdriveCategory} · ${hero.weaponType} / ${hero.armorType}`,
      targetId: hero.id,
      keywords: normalize(
        `${hero.id} ${hero.name} ${hero.role} ${hero.overdriveCategory} ${hero.sphereGridRole} ${hero.overdrives.map((o) => o.name).join(' ')}`,
      ),
    });

    for (const od of hero.overdrives) {
      docs.push({
        id: od.id,
        kind: 'overdrive',
        view: 'party',
        subTab: 'heroes',
        title: `${od.name} (${hero.name} Overdrive)`,
        subtitle: `${od.unlockRequirement} · ${od.effect}`,
        targetId: hero.id,
        keywords: normalize(
          `${od.id} overdrive ${hero.name} ${od.name} ${od.unlockRequirement} ${od.effect}`,
        ),
      });
    }
  }

  for (const mode of OVERDRIVE_MODES) {
    docs.push({
      id: mode.id,
      kind: 'overdrive',
      view: 'party',
      subTab: 'modes',
      title: `Overdrive Mode: ${mode.name}`,
      subtitle: `${mode.trigger} · ${mode.gaugeFormula}`,
      targetId: mode.id,
      keywords: normalize(
        `${mode.id} overdrive mode ${mode.name} ${mode.trigger} ${mode.gaugeFormula} ${mode.notes ?? ''}`,
      ),
    });
  }

  for (const rage of RONSO_RAGES) {
    docs.push({
      id: rage.id,
      kind: 'ronso-rage',
      view: 'party',
      subTab: 'rages',
      title: `Ronso Rage: ${rage.name}`,
      subtitle: `${rage.effect} · Lancet: ${rage.learners.slice(0, 2).join(', ')}`,
      badge: rage.biranYenkeLearnable ? 'Biran/Yenke' : undefined,
      targetId: rage.id,
      keywords: normalize(
        `${rage.id} kimahri ronso rage lancet blue magic ${rage.name} ${rage.effect} ${rage.learners.join(' ')} ${rage.earliestLocation}`,
      ),
    });
  }

  for (const mix of RIKKU_MIXES) {
    docs.push({
      id: mix.id,
      kind: 'mix',
      view: 'party',
      subTab: 'mixes',
      title: `Mix #${mix.no}: ${mix.name}`,
      subtitle: `${mix.primaryRecipe} — ${mix.effect}`,
      badge: mix.element ? mix.element.toUpperCase() : mix.category,
      targetId: mix.id,
      keywords: normalize(
        `${mix.id} rikku mix ${mix.no} ${mix.name} ${mix.category} ${mix.element ?? ''} ${mix.primaryRecipe} ${(mix.altRecipes ?? []).join(' ')} ${mix.effect}`,
      ),
    });
  }

  for (const player of BLITZBALL_RECRUITS) {
    docs.push({
      id: player.id,
      kind: 'blitzball',
      view: 'party',
      subTab: 'blitzball',
      title: `${player.name} (${player.position}) — Blitzball Recruit`,
      subtitle: `${player.location} · ${player.feePerGame} Gil/game · ${player.bestLevelBracket}`,
      badge: player.recovery === 'permanent-missable' ? 'MISSABLE' : player.position,
      targetId: player.id,
      keywords: normalize(
        `${player.id} blitzball recruit ${player.name} ${player.position} ${player.location} ${player.keyStats} ${player.keyTechs.join(' ')} ${player.cutoffNote ?? ''}`,
      ),
    });
  }

  for (const region of CAPTURE_REGIONS) {
    docs.push({
      id: region.id,
      kind: 'arena',
      view: 'arena',
      subTab: 'captures',
      title: `Capture Region: ${region.region} (${region.count} Fiends)`,
      subtitle: `Unlocks ${region.areaCreationName} · Reward: ${region.unlockReward}`,
      targetId: region.id,
      keywords: normalize(
        `${region.id} capture monster arena ${region.region} ${region.areaCreationName} ${region.unlockReward} ${region.fiends.map((f) => f.name).join(' ')}`,
      ),
    });
  }

  for (const creation of ARENA_CREATIONS) {
    docs.push({
      id: creation.id,
      kind: 'arena',
      view: 'arena',
      subTab: 'creations',
      title: `${creation.name} (${creation.hp} HP)`,
      subtitle: `${creation.unlockCondition} · Drop: ${creation.drop}`,
      badge: creation.category.toUpperCase(),
      targetId: creation.id,
      keywords: normalize(
        `${creation.id} arena creation ${creation.category} ${creation.name} ${creation.unlockCondition} ${creation.unlockReward} ${creation.drop} ${creation.farmingPurpose ?? ''} ${creation.tactics}`,
      ),
    });
  }

  for (const dark of DARK_AEONS) {
    docs.push({
      id: dark.id,
      kind: 'dark-aeon',
      view: 'arena',
      subTab: 'dark-aeons',
      title: `${dark.name} (${dark.hp} HP)`,
      subtitle: `${dark.location} · ${dark.blocksContent ?? dark.trigger}`,
      badge: dark.fightsRequired > 1 ? `${dark.fightsRequired} Wins` : 'Dark Aeon',
      targetId: dark.id,
      keywords: normalize(
        `${dark.id} dark aeon superboss ${dark.name} ${dark.location} ${dark.blocksContent ?? ''} ${dark.keyThreats} ${dark.recommendedGear} ${dark.tactics}`,
      ),
    });
  }

  docs.push({
    id: PENANCE_DOSSIER.id,
    kind: 'dark-aeon',
    view: 'arena',
    subTab: 'penance',
    title: `Penance (${PENANCE_DOSSIER.bodyHp} HP)`,
    subtitle: `Ultimate Superboss · Arms ${PENANCE_DOSSIER.armHp}`,
    badge: 'SUPERBOSS',
    targetId: PENANCE_DOSSIER.id,
    keywords: normalize(
      `penance superboss judgment day immolation obliteration auto-potion defense 20 master sphere ${PENANCE_DOSSIER.unlockCondition} ${PENANCE_DOSSIER.optimalArmor9999}`,
    ),
  });

  docs.push(
    {
      id: 'arena-stat-max-planner',
      kind: 'arena',
      view: 'arena',
      subTab: 'planner',
      title: 'Sphere Grid Stat-Maxing Planner (Standard vs. Expert)',
      subtitle: 'Exact 775 vs. 720 editable nodes, Clear Sphere rules, 170 Agility, 85–230 Luck & 290 Luck+Evasion math',
      badge: 'PLANNER',
      targetId: 'stat-max-planner',
      keywords: normalize(
        'stat maxing planner sphere grid standard expert 860 805 775 720 clear sphere ultima buster 170 agility 85 114 205 230 luck 290 evasion break hp limit 9999 99999 armor penance',
      ),
    },
    {
      id: 'arena-bribe-planner',
      kind: 'customize',
      view: 'arena',
      subTab: 'planner',
      title: 'Bribe & Steal Efficiency Table (24 Key Items)',
      subtitle: '10× budget + 1-Gil follow-up vs. 25× guaranteed costs, Gil-per-item & cheaper Monster Arena rewards',
      badge: 'BRIBE',
      targetId: 'bribe-planner',
      keywords: normalize(
        'bribe efficiency table gil per item 10x 15x 20x 25x 1 gil trick wings to discovery pendulum door to tomorrow underdog secret winning formula chocobo wing mega phoenix lv 4 key sphere teleport attribute dark matter',
      ),
    },
    {
      id: 'arena-kilika-gil-loop',
      kind: 'arena',
      view: 'arena',
      subTab: 'planner',
      title: 'Endgame Gil & Sphere Farming Loops (Kilika Armor, One-Eye, Kottos, Mimic)',
      subtitle: 'Kilika Tetra Armor + Kottos SOS Regen (~6M Gil/hr), One-Eye Triple AP sales, and Don Tonberry AP',
      badge: 'FARM LOOP',
      targetId: 'arena-kilika-gil-loop',
      keywords: normalize(
        'gil farm kilika tetra armor kottos healing spring sos regen stamina tonic mana tonic one-eye triple ap mimic gillionaire don tonberry red spheres distiller',
      ),
    },
  );

  for (const recipe of CUSTOMIZE_RECIPES) {
    docs.push({
      id: recipe.id,
      kind: 'customize',
      view: 'codex',
      subTab: 'customize',
      title: `Customize: ${recipe.ability} (${recipe.slot})`,
      subtitle: `${recipe.quantity}x ${recipe.itemName} · ${recipe.bestSource}`,
      badge: recipe.priority.toUpperCase(),
      targetId: recipe.id,
      keywords: normalize(
        `${recipe.id} customize auto-ability ${recipe.ability} ${recipe.slot} ${recipe.itemName} ${recipe.bestSource} ${recipe.notes ?? ''}`,
      ),
    });
  }

  for (const shop of TOWN_SHOPS) {
    docs.push({
      id: shop.id,
      kind: 'shop',
      view: 'codex',
      subTab: 'shops',
      title: `${shop.vendor} — ${shop.location}`,
      subtitle: shop.cutoffNote ?? shop.items.map((i) => i.name).slice(0, 3).join(', '),
      badge: shop.cutoffNote ? 'CUTOFF' : undefined,
      targetId: shop.id,
      keywords: normalize(
        `${shop.id} shop vendor ${shop.vendor} ${shop.location} ${shop.items.map((i) => `${i.name} ${i.abilities ?? ''}`).join(' ')} ${shop.cutoffNote ?? ''}`,
      ),
    });
  }

  for (const ach of ACHIEVEMENTS) {
    const hasSpoiler =
      ach.id === 'ach-the-eternal-calm' ||
      ach.id === 'ach-overcoming-the-past' ||
      ach.id === 'ach-destination-of-hatred';
    if (hasSpoiler) {
      CORE_SPOILER_KEYWORDS[`trophy:${ach.id}`] = normalize(
        `${ach.description} ${ach.roadmapTip}`,
      );
    }
    docs.push({
      id: ach.id,
      kind: 'trophy',
      view: 'trophies',
      title: hasSpoiler ? `${ach.name} (Story Trophy)` : ach.name,
      spoilerTitle: hasSpoiler ? `${ach.name} — ${ach.description}` : undefined,
      subtitle: hasSpoiler
        ? (ach.spoilerSafeTip ?? 'Story milestone trophy (details redacted in Spoiler-Safe mode).')
        : `${ach.description} · ${ach.roadmapTip}`,
      badge: ach.grade.toUpperCase(),
      targetId: ach.id,
      keywords: normalize(
        `${ach.id} trophy achievement ${ach.grade} ${ach.name} ${hasSpoiler ? (ach.spoilerSafeTip ?? '') : `${ach.description} ${ach.roadmapTip}`} ${ach.cutoffNote ?? ''}`,
      ),
    });
  }

  return docs;
}

export const SEARCH_DOCUMENTS: readonly SearchDocument[] = buildCoreSearchDocuments();

interface IndexedEntry {
  readonly key: string;
  readonly doc: SearchDocument;
  readonly safeTitleNorm: string;
  readonly spoilerTitleNorm: string;
  readonly subtitleNorm: string;
  readonly keywordsNorm: string;
  readonly spoilerKeywordsNorm: string;
}

const indexedRegistry: IndexedEntry[] = [];
const indexedKeys = new Set<string>();

function addToIndex(
  doc: SearchDocument,
  extraSpoilerKeywords?: string,
): void {
  const key = `${doc.kind}:${doc.id}`;
  if (indexedKeys.has(key)) return;
  indexedKeys.add(key);

  const safeTitleNorm = normalize(doc.title);
  const spoilerTitleNorm = doc.spoilerTitle ? normalize(doc.spoilerTitle) : '';
  const subtitleNorm = normalize(doc.subtitle);
  const keywordsNorm = normalize(doc.keywords);
  const coreSpoiler = CORE_SPOILER_KEYWORDS[key] ?? '';
  const combinedSpoiler = normalize(
    `${spoilerTitleNorm} ${coreSpoiler} ${extraSpoilerKeywords ?? ''}`,
  );

  indexedRegistry.push({
    key,
    doc,
    safeTitleNorm,
    spoilerTitleNorm,
    subtitleNorm,
    keywordsNorm,
    spoilerKeywordsNorm: combinedSpoiler,
  });
}

let coreIndexed = false;

function ensureCoreIndexed(): void {
  if (coreIndexed) return;
  coreIndexed = true;
  for (const doc of SEARCH_DOCUMENTS) {
    addToIndex(doc);
  }
}

/**
 * Additively registers lazy-loaded encyclopedia search documents.
 * Deduplicated by `kind:id` so repeated calls are completely safe.
 */
export function registerExtraSearchDocuments(
  docs: readonly SearchDocument[],
  spoilerKeywordsMap?: Readonly<Record<string, string>>,
): void {
  ensureCoreIndexed();
  for (const doc of docs) {
    const spoilerExtra =
      spoilerKeywordsMap?.[doc.id] ??
      spoilerKeywordsMap?.[`${doc.kind}:${doc.id}`];
    addToIndex(doc, spoilerExtra);
  }
}

export function getSearchCatalogCount(): number {
  ensureCoreIndexed();
  return indexedRegistry.length;
}

const QUICK_JUMP_IDS: readonly string[] = [
  'walkthrough:step-13',
  'walkthrough:step-14',
  'walkthrough:step-17',
  'walkthrough:step-18',
  'celestial:celestial-caladbolg',
  'aeon:aeon-yojimbo',
  'mix:mix-29',
  'arena:arena-don-tonberry',
  'dark-aeon:boss-penance',
  'trophy:ach-master-linguist',
];

function sanitizeResult(
  doc: SearchDocument,
  spoilerSafe: boolean,
): SearchDocument {
  if (!spoilerSafe || doc.spoilerTitle === undefined) {
    return doc;
  }
  const { spoilerTitle: _redacted, ...safeCopy } = doc;
  void _redacted;
  return safeCopy;
}

export function searchDocuments(
  query: string,
  spoilerSafe: boolean,
  limit = 24,
): SearchDocument[] {
  ensureCoreIndexed();
  const safeLimit = Math.max(1, limit);
  const normQuery = normalize(query);

  if (!normQuery) {
    const quick: SearchDocument[] = [];
    for (const targetKey of QUICK_JUMP_IDS) {
      const found = indexedRegistry.find((e) => e.key === targetKey);
      if (found) {
        quick.push(sanitizeResult(found.doc, spoilerSafe));
      }
      if (quick.length >= safeLimit) break;
    }
    return quick;
  }

  const tokens = normQuery.split(' ').filter(Boolean);
  const scored: { score: number; doc: SearchDocument }[] = [];

  for (const entry of indexedRegistry) {
    const activeTitle =
      !spoilerSafe && entry.spoilerTitleNorm
        ? entry.spoilerTitleNorm
        : entry.safeTitleNorm;
    const haystack = spoilerSafe
      ? `${entry.safeTitleNorm} ${entry.subtitleNorm} ${entry.keywordsNorm}`
      : `${entry.safeTitleNorm} ${entry.spoilerTitleNorm} ${entry.subtitleNorm} ${entry.keywordsNorm} ${entry.spoilerKeywordsNorm}`;

    let allMatch = true;
    for (const token of tokens) {
      if (!haystack.includes(token)) {
        allMatch = false;
        break;
      }
    }
    if (!allMatch) continue;

    let score = 10;
    if (activeTitle === normQuery) {
      score += 120;
    } else if (activeTitle.startsWith(normQuery)) {
      score += 80;
    } else if (activeTitle.includes(normQuery)) {
      score += 50;
    } else if (entry.subtitleNorm.includes(normQuery)) {
      score += 25;
    }

    for (const token of tokens) {
      if (activeTitle.includes(token)) score += 15;
      else if (entry.subtitleNorm.includes(token)) score += 6;
    }

    scored.push({
      score,
      doc: sanitizeResult(entry.doc, spoilerSafe),
    });
  }

  scored.sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title));
  return scored.slice(0, safeLimit).map((item) => item.doc);
}
