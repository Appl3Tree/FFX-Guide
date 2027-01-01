import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const requireDist = process.argv.includes('--dist');

const SAFE_KEY_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const RESERVED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const RECOVERY_SUBCATEGORIES = new Set(['HP / MP Recovery', 'Status Cure']);

const errors = [];

function check(condition, message) {
  if (!condition) {
    errors.push(message);
  }
}

function checkEqual(actual, expected, label) {
  if (actual !== expected) {
    errors.push(`${label}: expected ${expected}, got ${actual}`);
  }
}

function isSafeKey(value) {
  return (
    typeof value === 'string' &&
    SAFE_KEY_RE.test(value) &&
    !RESERVED_KEYS.has(value) &&
    !(value in Object.prototype)
  );
}

function walkFiles(dir, exts) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

function listRuntimeImports(relFile) {
  const fullPath = path.join(root, relFile);
  const src = fs.readFileSync(fullPath, 'utf8');
  const scriptKind = relFile.endsWith('.tsx')
    ? ts.ScriptKind.TSX
    : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(
    fullPath,
    src,
    ts.ScriptTarget.ES2022,
    false,
    scriptKind,
  );
  const specifiers = [];

  for (const stmt of sf.statements) {
    if (
      ts.isImportDeclaration(stmt) &&
      ts.isStringLiteral(stmt.moduleSpecifier)
    ) {
      const clause = stmt.importClause;
      if (!clause) {
        specifiers.push(stmt.moduleSpecifier.text);
        continue;
      }
      if (clause.isTypeOnly) {
        continue;
      }
      const hasDefault = Boolean(clause.name);
      const bindings = clause.namedBindings;
      const hasRuntimeBinding =
        hasDefault ||
        (bindings !== undefined &&
          (ts.isNamespaceImport(bindings) ||
            (ts.isNamedImports(bindings) &&
              bindings.elements.some((el) => !el.isTypeOnly))));
      if (hasRuntimeBinding) {
        specifiers.push(stmt.moduleSpecifier.text);
      }
    } else if (
      ts.isExportDeclaration(stmt) &&
      stmt.moduleSpecifier &&
      ts.isStringLiteral(stmt.moduleSpecifier) &&
      !stmt.isTypeOnly
    ) {
      const clause = stmt.exportClause;
      const hasRuntimeExport =
        !clause ||
        ts.isNamespaceExport(clause) ||
        clause.elements.some((el) => !el.isTypeOnly);
      if (hasRuntimeExport) {
        specifiers.push(stmt.moduleSpecifier.text);
      }
    }
  }

  return specifiers;
}

async function bundleAndLoadData() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ffx-audit-data-'));
  const outfile = path.join(tempDir, 'data-bundle.mjs');
  const entrySource = `
    export * from './src/data/abilitiesAndStatuses.ts';
    export * from './src/data/achievementsAndEditions.ts';
    export * from './src/data/arenaAndSuperbosses.ts';
    export * from './src/data/autoAbilities.ts';
    export * from './src/data/bestiaryEncyclopedia.ts';
    export * from './src/data/bestiaryMeta.ts';
    export * from './src/data/blitzballEncyclopedia.ts';
    export * from './src/data/celestialsAndAeons.ts';
    export * from './src/data/itemsEncyclopedia.ts';
    export * from './src/data/itemsMeta.ts';
    export * from './src/data/partyMixesBlitzball.ts';
    export * from './src/data/progressIds.ts';
    export * from './src/data/walkthrough.ts';
  `;

  try {
    await esbuild.build({
      stdin: {
        contents: entrySource,
        resolveDir: root,
        loader: 'ts',
      },
      bundle: true,
      outfile,
      format: 'esm',
      platform: 'node',
      target: 'node20',
    });
    return await import(pathToFileURL(outfile).href);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function assertUniqueStrings(label, items, selector) {
  const seen = new Set();
  for (const item of items) {
    const value = selector(item);
    check(
      typeof value === 'string' && value.trim().length > 0,
      `${label}: missing or empty identifier`,
    );
    if (typeof value === 'string' && value.trim().length > 0) {
      check(!seen.has(value), `${label}: duplicate identifier '${value}'`);
      seen.add(value);
    }
  }
  return seen;
}

function stripNonCodeComments(raw, ext) {
  if (ext === '.html') {
    return raw.replace(/<!--[\s\S]*?-->/g, '');
  }
  if (ext === '.css') {
    return raw.replace(/\/\*[\s\S]*?\*\//g, '');
  }
  return raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const data = await bundleAndLoadData();

const {
  ACHIEVEMENTS,
  AEONS,
  AL_BHED_PRIMERS,
  ALL_PROGRESS_IDS,
  ARENA_CREATIONS,
  BESTIARY_ENCYCLOPEDIA,
  BESTIARY_ID_MAP,
  BESTIARY_META,
  BLITZBALL_RECRUITS,
  CAPTURE_REGIONS,
  CELESTIAL_WEAPONS,
  CLOISTER_DESTRUCTION_IDS,
  CUSTOMIZE_RECIPES,
  DARK_AEONS,
  EDITION_DELTAS,
  ITEM_ID_MAP,
  ITEMS_ENCYCLOPEDIA,
  ITEMS_META,
  JECHT_SPHERES,
  LULU_FURY_SPELLS,
  OVERDRIVE_MODES,
  PARTY_HEROES,
  PENANCE_DOSSIER,
  PLATINUM_IDS,
  PROGRESS_ID_SET,
  RIKKU_MIXES,
  RONSO_RAGES,
  ROUTE_EVENT_IDS,
  STORY_IDS,
  TOTAL_TRACKABLES,
  TOWN_SHOPS,
  TRUE_100_IDS,
  WALKTHROUGH_STEPS,
  getProgressLabel,
} = data;

// 1. Canonical Dataset Counts
checkEqual(AL_BHED_PRIMERS.length, 26, 'AL_BHED_PRIMERS count');
checkEqual(JECHT_SPHERES.length, 10, 'JECHT_SPHERES count');
checkEqual(CELESTIAL_WEAPONS.length, 7, 'CELESTIAL_WEAPONS count');
checkEqual(AEONS.length, 8, 'AEONS count');
checkEqual(RONSO_RAGES.length, 12, 'RONSO_RAGES count');
checkEqual(RIKKU_MIXES.length, 64, 'RIKKU_MIXES total count');
checkEqual(
  RIKKU_MIXES.filter((m) => m.category === 'recovery').length,
  9,
  'RIKKU_MIXES recovery count',
);
checkEqual(
  RIKKU_MIXES.filter((m) => m.category === 'enhancement').length,
  22,
  'RIKKU_MIXES enhancement count',
);
checkEqual(
  RIKKU_MIXES.filter((m) => m.category === 'non-elemental').length,
  13,
  'RIKKU_MIXES non-elemental count',
);
checkEqual(
  RIKKU_MIXES.filter((m) => m.category === 'elemental').length,
  20,
  'RIKKU_MIXES elemental count',
);
checkEqual(OVERDRIVE_MODES.length, 17, 'OVERDRIVE_MODES count');
checkEqual(LULU_FURY_SPELLS.length, 19, 'LULU_FURY_SPELLS count');
checkEqual(CAPTURE_REGIONS.length, 13, 'CAPTURE_REGIONS count');

let totalCaptureFiends = 0;
for (const region of CAPTURE_REGIONS) {
  checkEqual(
    region.fiends.length,
    region.count,
    `CAPTURE_REGIONS[${region.id}] fiends.length vs count`,
  );
  assertUniqueStrings(
    `CAPTURE_REGIONS[${region.id}].fiends`,
    region.fiends,
    (f) => f.name,
  );
  totalCaptureFiends += region.fiends.length;
}
checkEqual(totalCaptureFiends, 102, 'CAPTURE_REGIONS total fiends');

checkEqual(ARENA_CREATIONS.length, 35, 'ARENA_CREATIONS total count');
checkEqual(
  ARENA_CREATIONS.filter((a) => a.category === 'area').length,
  13,
  'ARENA_CREATIONS area count',
);
checkEqual(
  ARENA_CREATIONS.filter((a) => a.category === 'species').length,
  14,
  'ARENA_CREATIONS species count',
);
checkEqual(
  ARENA_CREATIONS.filter((a) => a.category === 'original').length,
  8,
  'ARENA_CREATIONS original count',
);
checkEqual(DARK_AEONS.length, 8, 'DARK_AEONS count');
checkEqual(ACHIEVEMENTS.length, 34, 'ACHIEVEMENTS count');
checkEqual(PARTY_HEROES.length, 7, 'PARTY_HEROES count');

// Gate 0 GameFAQs Parity Assertions (Abilities, Aeon Teaching, Statuses, Auto-Abilities, Blitzball Techs, Paths, Spheres, CTB)
checkEqual(
  data.SPHERE_GRID_ABILITIES.length,
  85,
  'SPHERE_GRID_ABILITIES count (22 Skill + 22 Special + 22 Wht + 19 Blk)',
);
checkEqual(
  data.SPHERE_GRID_ABILITIES.filter((a) => Boolean(a.aeonTeachItem)).length,
  67,
  'SPHERE_GRID_ABILITIES Aeon teachable count',
);
checkEqual(data.CORE_COMMANDS.length, 29, 'CORE_COMMANDS count');
checkEqual(data.AEON_UNIQUE_ABILITIES.length, 10, 'AEON_UNIQUE_ABILITIES count');
checkEqual(data.STATUS_EFFECTS.length, 44, 'STATUS_EFFECTS count');
checkEqual(data.CHARACTER_GRID_PATHS.length, 7, 'CHARACTER_GRID_PATHS count');
checkEqual(data.SPHERE_CATALOG.length, 30, 'SPHERE_CATALOG count');
checkEqual(data.CTB_TICK_TABLE.length, 17, 'CTB_TICK_TABLE count');
checkEqual(data.AUTO_ABILITIES.length, 127, 'AUTO_ABILITIES count (53 Wpn + 74 Arm)');
checkEqual(
  data.AUTO_ABILITIES.filter((a) => a.slot === 'weapon').length,
  53,
  'AUTO_ABILITIES weapon count',
);
checkEqual(
  data.AUTO_ABILITIES.filter((a) => a.slot === 'armor').length,
  74,
  'AUTO_ABILITIES armor count',
);
checkEqual(data.BLITZBALL_TECHNIQUES.length, 61, 'BLITZBALL_TECHNIQUES count (60 + Tech Find)');
checkEqual(data.BLITZBALL_PRIZE_TABLES.length, 8, 'BLITZBALL_PRIZE_TABLES count');
check(
  BESTIARY_ENCYCLOPEDIA.length >= 248,
  `BESTIARY_ENCYCLOPEDIA expected >= 248 (Ultimania Sphere of Monster parity), got ${BESTIARY_ENCYCLOPEDIA.length}`,
);
check(
  TOWN_SHOPS.length >= 16,
  `TOWN_SHOPS expected >= 16 Spira shop counters, got ${TOWN_SHOPS.length}`,
);
let linkedCaptureFiends = 0;
for (const region of CAPTURE_REGIONS) {
  for (const fiend of region.fiends) {
    check(
      Boolean(fiend.enemyId) && BESTIARY_ID_MAP.has(fiend.enemyId),
      `CAPTURE_REGIONS[${region.id}].fiends['${fiend.name}'] missing/invalid enemyId '${fiend.enemyId}'`,
    );
    if (fiend.enemyId && BESTIARY_ID_MAP.has(fiend.enemyId)) {
      linkedCaptureFiends += 1;
    }
  }
}
checkEqual(linkedCaptureFiends, 102, 'CAPTURE_REGIONS linked enemyId count');

// Contiguous Walkthrough ordering
check(WALKTHROUGH_STEPS.length > 0, 'WALKTHROUGH_STEPS must not be empty');
for (let i = 0; i < WALKTHROUGH_STEPS.length; i += 1) {
  checkEqual(
    WALKTHROUGH_STEPS[i].order,
    i + 1,
    `WALKTHROUGH_STEPS[${i}].order`,
  );
}

// 2. Unique IDs & checkIds across all datasets
assertUniqueStrings('WALKTHROUGH_STEPS.id', WALKTHROUGH_STEPS, (s) => s.id);
assertUniqueStrings('AL_BHED_PRIMERS.id', AL_BHED_PRIMERS, (p) => p.id);
assertUniqueStrings('JECHT_SPHERES.id', JECHT_SPHERES, (j) => j.id);
assertUniqueStrings('CELESTIAL_WEAPONS.id', CELESTIAL_WEAPONS, (w) => w.id);
assertUniqueStrings('AEONS.id', AEONS, (a) => a.id);
assertUniqueStrings('PARTY_HEROES.id', PARTY_HEROES, (h) => h.id);
assertUniqueStrings(
  'PARTY_HEROES.overdrives.id',
  PARTY_HEROES.flatMap((h) => h.overdrives),
  (o) => o.id,
);
assertUniqueStrings('RONSO_RAGES.id', RONSO_RAGES, (r) => r.id);
assertUniqueStrings('RIKKU_MIXES.id', RIKKU_MIXES, (m) => m.id);
assertUniqueStrings('OVERDRIVE_MODES.id', OVERDRIVE_MODES, (m) => m.id);
assertUniqueStrings('LULU_FURY_SPELLS.name', LULU_FURY_SPELLS, (s) => s.name);
assertUniqueStrings('BLITZBALL_RECRUITS.id', BLITZBALL_RECRUITS, (b) => b.id);
assertUniqueStrings('CAPTURE_REGIONS.id', CAPTURE_REGIONS, (c) => c.id);
assertUniqueStrings('ARENA_CREATIONS.id', ARENA_CREATIONS, (a) => a.id);
assertUniqueStrings('DARK_AEONS.id', DARK_AEONS, (d) => d.id);
assertUniqueStrings('CUSTOMIZE_RECIPES.id', CUSTOMIZE_RECIPES, (c) => c.id);
assertUniqueStrings('TOWN_SHOPS.id', TOWN_SHOPS, (s) => s.id);
assertUniqueStrings('ACHIEVEMENTS.id', ACHIEVEMENTS, (a) => a.id);
assertUniqueStrings('EDITION_DELTAS.id', EDITION_DELTAS, (e) => e.id);
assertUniqueStrings('BESTIARY_ENCYCLOPEDIA.id', BESTIARY_ENCYCLOPEDIA, (b) => b.id);
assertUniqueStrings('ITEMS_ENCYCLOPEDIA.id', ITEMS_ENCYCLOPEDIA, (i) => i.id);
assertUniqueStrings('SPHERE_GRID_ABILITIES.id', data.SPHERE_GRID_ABILITIES, (a) => a.id);
assertUniqueStrings('STATUS_EFFECTS.id', data.STATUS_EFFECTS, (s) => s.id);
assertUniqueStrings('AUTO_ABILITIES.id', data.AUTO_ABILITIES, (a) => a.id);
assertUniqueStrings('BLITZBALL_TECHNIQUES.id', data.BLITZBALL_TECHNIQUES, (t) => t.id);

// Canonical progress checkIds must be globally unique (before dedupe) and 1:1 with ALL_PROGRESS_IDS
const canonicalCheckSources = [
  ...WALKTHROUGH_STEPS.map((s) => ['WALKTHROUGH_STEPS', s.checkId]),
  ...AL_BHED_PRIMERS.map((p) => ['AL_BHED_PRIMERS', p.checkId]),
  ...JECHT_SPHERES.map((j) => ['JECHT_SPHERES', j.checkId]),
  ...CLOISTER_DESTRUCTION_IDS.map((id) => ['CLOISTER_DESTRUCTION_IDS', id]),
  ...CELESTIAL_WEAPONS.map((w) => ['CELESTIAL_WEAPONS.checkId', w.checkId]),
  ...CELESTIAL_WEAPONS.map((w) => ['CELESTIAL_WEAPONS.crestCheckId', w.crestCheckId]),
  ...CELESTIAL_WEAPONS.map((w) => ['CELESTIAL_WEAPONS.sigilCheckId', w.sigilCheckId]),
  ...AEONS.map((a) => ['AEONS', a.checkId]),
  ...RONSO_RAGES.map((r) => ['RONSO_RAGES', r.checkId]),
  ...CAPTURE_REGIONS.map((c) => ['CAPTURE_REGIONS', c.checkId]),
  ...ARENA_CREATIONS.map((a) => ['ARENA_CREATIONS', a.checkId]),
  ...DARK_AEONS.map((d) => ['DARK_AEONS', d.checkId]),
  ['PENANCE_DOSSIER', PENANCE_DOSSIER.checkId],
  ...ACHIEVEMENTS.map((a) => ['ACHIEVEMENTS', a.checkId]),
  ...ROUTE_EVENT_IDS.map((id) => ['ROUTE_EVENT_IDS', id]),
];

const canonicalOwners = new Map();
for (const [source, checkId] of canonicalCheckSources) {
  check(
    isSafeKey(checkId),
    `Non-Firestore-safe checkId '${checkId}' in ${source}`,
  );
  if (canonicalOwners.has(checkId)) {
    errors.push(
      `Duplicate canonical checkId '${checkId}' in ${source} and ${canonicalOwners.get(checkId)}`,
    );
  } else {
    canonicalOwners.set(checkId, source);
  }
}

assertUniqueStrings('ALL_PROGRESS_IDS', ALL_PROGRESS_IDS, (id) => id);
checkEqual(
  ALL_PROGRESS_IDS.length,
  canonicalOwners.size,
  'ALL_PROGRESS_IDS length vs canonical checkId sources',
);
checkEqual(PROGRESS_ID_SET.size, ALL_PROGRESS_IDS.length, 'PROGRESS_ID_SET.size');
checkEqual(TOTAL_TRACKABLES, ALL_PROGRESS_IDS.length, 'TOTAL_TRACKABLES');

for (const id of ALL_PROGRESS_IDS) {
  check(isSafeKey(id), `ALL_PROGRESS_IDS contains unsafe key '${id}'`);
  check(
    getProgressLabel(id, true).trim().length > 0 &&
      getProgressLabel(id, false).trim().length > 0,
    `Missing progress label for '${id}'`,
  );
}

// Playstyle monotonicity: Story <= Platinum <= True 100%
const platinumSet = new Set(PLATINUM_IDS);
for (const id of STORY_IDS) {
  check(PROGRESS_ID_SET.has(id), `STORY_IDS contains unknown id '${id}'`);
  check(platinumSet.has(id), `STORY_IDS id '${id}' missing from PLATINUM_IDS`);
}
for (const id of PLATINUM_IDS) {
  check(PROGRESS_ID_SET.has(id), `PLATINUM_IDS contains unknown id '${id}'`);
}
checkEqual(TRUE_100_IDS.length, ALL_PROGRESS_IDS.length, 'TRUE_100_IDS length');

// Secondary checkIds on heroes/overdrives/blitzball/items must be safe and unique where applicable
assertUniqueStrings(
  'PARTY_HEROES.checkId',
  PARTY_HEROES,
  (h) => h.checkId,
);
assertUniqueStrings(
  'PARTY_HEROES.overdrives.checkId',
  PARTY_HEROES.flatMap((h) => h.overdrives),
  (o) => o.checkId,
);
for (const recruit of BLITZBALL_RECRUITS) {
  if (recruit.checkId) {
    check(
      PROGRESS_ID_SET.has(recruit.checkId),
      `BLITZBALL_RECRUITS[${recruit.id}] checkId '${recruit.checkId}' not in PROGRESS_ID_SET`,
    );
  }
}

// 3. BESTIARY_META <-> BESTIARY_ENCYCLOPEDIA & ITEMS_META <-> ITEMS_ENCYCLOPEDIA parity
checkEqual(
  BESTIARY_ID_MAP.size,
  BESTIARY_ENCYCLOPEDIA.length,
  'BESTIARY_ID_MAP.size vs BESTIARY_ENCYCLOPEDIA.length',
);
checkEqual(
  BESTIARY_META.totalEntries,
  BESTIARY_ENCYCLOPEDIA.length,
  'BESTIARY_META.totalEntries',
);
checkEqual(
  BESTIARY_META.normalCount,
  BESTIARY_ENCYCLOPEDIA.filter((e) => e.category === 'normal').length,
  'BESTIARY_META.normalCount',
);
checkEqual(
  BESTIARY_META.bossCount,
  BESTIARY_ENCYCLOPEDIA.filter((e) => e.category === 'boss').length,
  'BESTIARY_META.bossCount',
);
checkEqual(
  BESTIARY_META.arenaCount,
  BESTIARY_ENCYCLOPEDIA.filter((e) => e.category === 'arena').length,
  'BESTIARY_META.arenaCount',
);
checkEqual(
  BESTIARY_META.darkAeonCount,
  BESTIARY_ENCYCLOPEDIA.filter((e) => e.category === 'dark-aeon').length,
  'BESTIARY_META.darkAeonCount',
);
checkEqual(
  BESTIARY_META.superbossCount,
  BESTIARY_ENCYCLOPEDIA.filter((e) => e.category === 'superboss').length,
  'BESTIARY_META.superbossCount',
);
checkEqual(
  BESTIARY_META.capturableCount,
  BESTIARY_ENCYCLOPEDIA.filter((e) => Boolean(e.captureRegion)).length,
  'BESTIARY_META.capturableCount',
);
checkEqual(
  BESTIARY_META.bribeCount,
  BESTIARY_ENCYCLOPEDIA.filter(
    (e) => Boolean(e.bribe) && !/immune/i.test(e.bribe),
  ).length,
  'BESTIARY_META.bribeCount',
);

checkEqual(
  ITEM_ID_MAP.size,
  ITEMS_ENCYCLOPEDIA.length,
  'ITEM_ID_MAP.size vs ITEMS_ENCYCLOPEDIA.length',
);
checkEqual(
  ITEMS_META.totalEntries,
  ITEMS_ENCYCLOPEDIA.length,
  'ITEMS_META.totalEntries',
);
const consumableItems = ITEMS_ENCYCLOPEDIA.filter(
  (i) => i.category === 'consumable',
);
const recoveryItems = consumableItems.filter((i) =>
  RECOVERY_SUBCATEGORIES.has(i.subCategory),
);
const customizeBattleItems = consumableItems.filter(
  (i) => !RECOVERY_SUBCATEGORIES.has(i.subCategory),
);
checkEqual(
  ITEMS_META.recoveryCount + ITEMS_META.customizeBattleCount,
  consumableItems.length,
  'ITEMS_META.recoveryCount + customizeBattleCount vs consumable count',
);
checkEqual(
  ITEMS_META.recoveryCount,
  recoveryItems.length,
  'ITEMS_META.recoveryCount (HP / MP Recovery + Status Cure)',
);
checkEqual(
  ITEMS_META.customizeBattleCount,
  customizeBattleItems.length,
  'ITEMS_META.customizeBattleCount (non-recovery consumables)',
);
checkEqual(
  ITEMS_META.sphereCount,
  ITEMS_ENCYCLOPEDIA.filter((i) => i.category === 'sphere').length,
  'ITEMS_META.sphereCount',
);
checkEqual(
  ITEMS_META.keyItemCount,
  ITEMS_ENCYCLOPEDIA.filter((i) => i.category === 'key-item').length,
  'ITEMS_META.keyItemCount',
);
checkEqual(
  ITEMS_META.weaponCount,
  ITEMS_ENCYCLOPEDIA.filter((i) => i.category === 'weapon').length,
  'ITEMS_META.weaponCount',
);
checkEqual(
  ITEMS_META.armorCount,
  ITEMS_ENCYCLOPEDIA.filter((i) => i.category === 'armor').length,
  'ITEMS_META.armorCount',
);
checkEqual(
  ITEMS_META.missableCount,
  ITEMS_ENCYCLOPEDIA.filter(
    (i) =>
      i.recovery === 'permanent-missable' || i.recovery === 'dark-aeon-gated',
  ).length,
  'ITEMS_META.missableCount',
);

// 4. Cross-Dataset Referential Integrity
const achievementIds = new Set(ACHIEVEMENTS.map((a) => a.id));
const primerIds = new Set(AL_BHED_PRIMERS.map((p) => p.id));
const jechtSphereIds = new Set(JECHT_SPHERES.map((j) => j.id));
const arenaCreationIds = new Set(ARENA_CREATIONS.map((a) => a.id));
const shopIds = new Set(TOWN_SHOPS.map((s) => s.id));
const seenGateIds = new Set();

for (const step of WALKTHROUGH_STEPS) {
  for (const eid of step.linkedEnemyIds ?? []) {
    check(
      BESTIARY_ID_MAP.has(eid),
      `Walkthrough ${step.id} linkedEnemyIds references unknown enemy '${eid}'`,
    );
  }
  for (const aid of step.linkedAchievementIds ?? []) {
    check(
      achievementIds.has(aid),
      `Walkthrough ${step.id} linkedAchievementIds references unknown achievement '${aid}'`,
    );
  }
  for (const pid of step.linkedPrimerIds ?? []) {
    check(
      primerIds.has(pid),
      `Walkthrough ${step.id} linkedPrimerIds references unknown primer '${pid}'`,
    );
  }
  for (const jid of step.linkedJechtSphereIds ?? []) {
    check(
      jechtSphereIds.has(jid),
      `Walkthrough ${step.id} linkedJechtSphereIds references unknown Jecht Sphere '${jid}'`,
    );
  }
  const stepPickupIds = new Set();
  for (const pickup of step.pickups) {
    check(
      PROGRESS_ID_SET.has(pickup.id),
      `Walkthrough ${step.id} pickup '${pickup.id}' not in PROGRESS_ID_SET`,
    );
    check(
      !stepPickupIds.has(pickup.id),
      `Walkthrough ${step.id} lists duplicate pickup '${pickup.id}'`,
    );
    stepPickupIds.add(pickup.id);
  }
  for (const shop of step.inlineShops ?? []) {
    if (shop.targetShopId) {
      check(
        shopIds.has(shop.targetShopId),
        `Walkthrough ${step.id} inlineShop references unknown targetShopId '${shop.targetShopId}'`,
      );
    }
  }
  if (step.gate) {
    check(!seenGateIds.has(step.gate.id), `Duplicate gate id '${step.gate.id}'`);
    seenGateIds.add(step.gate.id);
    check(
      step.gate.requiredCheckIds.length > 0,
      `Gate '${step.gate.id}' (${step.id}) has empty requiredCheckIds`,
    );
    for (const reqId of step.gate.requiredCheckIds) {
      check(
        PROGRESS_ID_SET.has(reqId),
        `Gate '${step.gate.id}' (${step.id}) requiredCheckIds references unknown id '${reqId}'`,
      );
    }
  }
}

for (const region of CAPTURE_REGIONS) {
  check(
    arenaCreationIds.has(region.areaCreationId),
    `CaptureRegion '${region.id}' references unknown areaCreationId '${region.areaCreationId}'`,
  );
  for (const fiend of region.fiends) {
    if (fiend.enemyId) {
      check(
        BESTIARY_ID_MAP.has(fiend.enemyId),
        `CaptureRegion '${region.id}' fiend '${fiend.name}' references unknown enemyId '${fiend.enemyId}'`,
      );
    }
  }
}

for (const item of ITEMS_ENCYCLOPEDIA) {
  check(isSafeKey(item.id), `Unsafe item id '${item.id}'`);
  if (item.checkId) {
    check(
      PROGRESS_ID_SET.has(item.checkId),
      `Item '${item.id}' references unknown checkId '${item.checkId}'`,
    );
  }
  for (const eid of item.enemyIds ?? []) {
    check(
      BESTIARY_ID_MAP.has(eid),
      `Item '${item.id}' references unknown enemyId '${eid}'`,
    );
  }
}

for (const entry of BESTIARY_ENCYCLOPEDIA) {
  check(isSafeKey(entry.id), `Unsafe bestiary id '${entry.id}'`);
}

// 5. CSP & Inline Style Hygiene + Pure-Leaf Zero Runtime Import Hygiene
const filesToScan = [
  path.join(root, 'index.html'),
  ...walkFiles(path.join(root, 'src'), ['.ts', '.tsx', '.css']),
  ...walkFiles(path.join(root, 'public'), ['.js', '.svg', '.html', '.css']),
];
for (const filePath of filesToScan) {
  const ext = path.extname(filePath);
  const raw = fs.readFileSync(filePath, 'utf8');
  const content = stripNonCodeComments(raw, ext);
  const rel = path.relative(root, filePath).replace(/\\/g, '/');
  check(
    !/(?:^|[\s<{(;,])style\s*=/i.test(content),
    `CSP violation: inline style= found in ${rel}`,
  );
  check(
    !/\.style(?:\?\.|\.)/.test(content),
    `CSP violation: .style. access/mutation found in ${rel}`,
  );
}

for (const leafFile of [
  'src/data/bestiaryEncyclopedia.ts',
  'src/data/itemsEncyclopedia.ts',
  'src/data/statMaxAndBribePlanner.ts',
]) {
  const runtimeImports = listRuntimeImports(leafFile);
  check(
    runtimeImports.length === 0,
    `Leaf-chunk violation: ${leafFile} has runtime imports [${runtimeImports.join(', ')}]`,
  );
}

for (const coreFile of [
  'src/App.tsx',
  'src/data/progressIds.ts',
  'src/lib/search.ts',
  'src/lib/searchCatalogLoader.ts',
  'src/components/CommandPalette.tsx',
  'src/components/views/FarplaneHubView.tsx',
  'src/components/views/WalkthroughView.tsx',
  'src/components/views/CodexAndShopsView.tsx',
]) {
  const runtimeImports = listRuntimeImports(coreFile);
  for (const spec of runtimeImports) {
    check(
      !/bestiaryEncyclopedia|itemsEncyclopedia|statMaxAndBribePlanner/i.test(spec),
      `Cold-load violation: ${coreFile} statically imports '${spec}'`,
    );
  }
}

// 6. Post-build Dist Verification (required when --dist passed; also runs if dist/index.html exists)
const distDir = path.join(root, 'dist');
const distIndexPath = path.join(distDir, 'index.html');
const dist404Path = path.join(distDir, '404.html');
let distChecked = false;

if (requireDist && !fs.existsSync(distIndexPath)) {
  errors.push(
    `--dist specified, but ${path.relative(root, distIndexPath)} does not exist`,
  );
}

if (fs.existsSync(distIndexPath)) {
  distChecked = true;
  const indexBuf = fs.readFileSync(distIndexPath);
  const indexHtml = indexBuf.toString('utf8');

  if (!fs.existsSync(dist404Path)) {
    errors.push('Post-build violation: dist/404.html is missing');
  } else {
    const fallbackBuf = fs.readFileSync(dist404Path);
    check(
      indexBuf.equals(fallbackBuf),
      'Post-build violation: dist/404.html does not match dist/index.html',
    );
  }

  // P4-05: Verify strict emitted CSP and zero inline <script>/<style> tags in dist/index.html
  const cspMetaMatch = indexHtml.match(
    /<meta\b[^>]*http-equiv=["']Content-Security-Policy["'][^>]*content="([^"]+)"[^>]*>/i,
  );
  check(
    Boolean(cspMetaMatch),
    'Post-build CSP violation: dist/index.html missing Content-Security-Policy meta tag',
  );
  if (cspMetaMatch) {
    const emittedCsp = cspMetaMatch[1];
    check(
      !emittedCsp.includes('__CSP__'),
      'Post-build CSP violation: unreplaced __CSP__ placeholder in dist/index.html',
    );
    check(
      !/unsafe-inline|unsafe-eval/i.test(emittedCsp),
      `Post-build CSP violation: unsafe directive in emitted CSP (${emittedCsp})`,
    );
    check(
      /style-src\s+'self'/.test(emittedCsp),
      'Post-build CSP violation: emitted CSP missing strict style-src \'self\'',
    );
    check(
      /font-src\s+'self'/.test(emittedCsp),
      'Post-build CSP violation: emitted CSP missing strict font-src \'self\'',
    );
  }
  check(
    !/<style\b/i.test(indexHtml),
    'Post-build CSP violation: inline <style> tag found in dist/index.html',
  );
  for (const match of indexHtml.matchAll(/<script\b[^>]*>/gi)) {
    check(
      /\bsrc=["'][^"']+["']/i.test(match[0]),
      `Post-build CSP violation: inline <script> without src found in dist/index.html (${match[0]})`,
    );
  }

  const forbiddenChunks = [
    'firebase',
    'encyclopedia-bestiary',
    'encyclopedia-items',
    'encyclopedia-reference',
    'stat-max-bribe-planner',
  ];

  // Check <link rel="modulepreload"> and <script src> tags in dist/index.html
  const modulePreloadTags = Array.from(
    indexHtml.matchAll(/<link\b[^>]*rel=["']modulepreload["'][^>]*>/gi),
  );
  const scriptSrcTags = Array.from(
    indexHtml.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi),
  );

  for (const chunkName of forbiddenChunks) {
    const chunkRe = new RegExp(chunkName, 'i');
    for (const match of modulePreloadTags) {
      check(
        !chunkRe.test(match[0]),
        `Cold-load violation: dist/index.html modulepreload references '${chunkName}' (${match[0]})`,
      );
    }
    for (const match of scriptSrcTags) {
      check(
        !chunkRe.test(match[1]),
        `Cold-load violation: dist/index.html <script src> references '${chunkName}' (${match[1]})`,
      );
    }
  }

  // Locate built entry index-*.js referenced by dist/index.html (any attribute order)
  const entryAssets = [];
  for (const match of indexHtml.matchAll(/<script\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/\btype=["']module["']/i.test(tag)) continue;
    const srcMatch = tag.match(/\bsrc=["']([^"']+)["']/i);
    if (srcMatch && /assets\/index-[^/?#]+\.js(?:[?#]|$)/i.test(srcMatch[1])) {
      entryAssets.push(srcMatch[1]);
    }
  }

  check(
    entryAssets.length > 0,
    'Post-build violation: dist/index.html does not reference an assets/index-*.js entry chunk',
  );

  for (const rawSrc of entryAssets) {
    const assetMatch = rawSrc.match(/(assets\/[^/?#]+)$/);
    const assetRel = assetMatch ? assetMatch[1] : rawSrc.replace(/^\.?\//, '');
    const entryPath = path.join(distDir, assetRel);
    if (!fs.existsSync(entryPath)) {
      errors.push(
        `Post-build violation: referenced entry chunk not found on disk: dist/${assetRel}`,
      );
      continue;
    }
    const entryCode = fs.readFileSync(entryPath, 'utf8');
    for (const chunkName of forbiddenChunks) {
      const staticImportRe = new RegExp(
        `\\bimport\\s*(?:(?:\\{[^}]*\\}|\\*\\s+as\\s+[\\w$]+|[\\w$]+(?:\\s*,\\s*(?:\\{[^}]*\\}|\\*\\s+as\\s+[\\w$]+))?)\\s*from\\s*)?['"][^'"]*${chunkName}[^'"]*['"]`,
        'i',
      );
      check(
        !staticImportRe.test(entryCode),
        `Cold-load violation: dist/${assetRel} statically imports '${chunkName}'`,
      );
    }
  }

  // Explicitly prove split lazy encyclopedia chunks exist when --dist is passed
  if (requireDist) {
    const assetsDir = path.join(distDir, 'assets');
    const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
    for (const requiredLazy of [
      'encyclopedia-bestiary',
      'encyclopedia-items',
      'encyclopedia-reference',
      'stat-max-bribe-planner',
    ]) {
      check(
        assetFiles.some((f) => f.startsWith(`${requiredLazy}-`) && f.endsWith('.js')),
        `Post-build violation (--dist): missing lazy chunk '${requiredLazy}-*.js' in dist/assets/`,
      );
    }
  }
}

if (errors.length > 0) {
  console.error(`[audit:data] FAIL (${errors.length} issue${errors.length === 1 ? '' : 's'}):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[audit:data] PASS — ${ALL_PROGRESS_IDS.length} progress IDs, ${WALKTHROUGH_STEPS.length} steps, ${AL_BHED_PRIMERS.length} Primers, ${JECHT_SPHERES.length} Jecht Spheres, ${CELESTIAL_WEAPONS.length} Celestials, ${AEONS.length} Aeons, ${data.SPHERE_GRID_ABILITIES.length} Grid Abilities (67 Aeon Teach), ${data.STATUS_EFFECTS.length} Statuses, ${data.AUTO_ABILITIES.length} Auto-Abilities, ${data.BLITZBALL_TECHNIQUES.length} Blitz Techs, ${TOWN_SHOPS.length} Shops, ${CAPTURE_REGIONS.length} Capture Regions (${linkedCaptureFiends}/${totalCaptureFiends} linked), ${ARENA_CREATIONS.length} Arena Creations, ${DARK_AEONS.length} Dark Aeons, ${ACHIEVEMENTS.length} Achievements, ${BESTIARY_ENCYCLOPEDIA.length} Bestiary, ${ITEMS_ENCYCLOPEDIA.length} Items, 0 inline styles, leaf chunks pure${distChecked ? ', dist cold-load verified' : ''}.`,
);
