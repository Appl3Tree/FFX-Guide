import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const VALID_VIEWS = new Set([
  'hub',
  'walkthrough',
  'celestials',
  'party',
  'arena',
  'codex',
  'trophies',
]);

const errors = [];

function check(condition, message) {
  if (!condition) {
    errors.push(message);
  }
}

function normalize(value) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

async function bundleAndLoadSearchRuntime() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ffx-audit-search-'));
  const outfile = path.join(tempDir, 'search-bundle.mjs');
  const entrySource = `
    export {
      SEARCH_DOCUMENTS,
      searchDocuments,
      registerExtraSearchDocuments,
      getSearchCatalogCount,
    } from './src/lib/search.ts';
    export { registerBestiarySearchDocuments } from './src/data/bestiaryEncyclopedia.ts';
    export { registerItemSearchDocuments } from './src/data/itemsEncyclopedia.ts';
    export { registerAbilitiesAndStatusesSearchDocuments } from './src/data/abilitiesAndStatuses.ts';
    export { registerAutoAbilitiesSearchDocuments } from './src/data/autoAbilities.ts';
    export { registerBlitzballTechSearchDocuments } from './src/data/blitzballEncyclopedia.ts';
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

const {
  SEARCH_DOCUMENTS,
  searchDocuments,
  registerExtraSearchDocuments,
  getSearchCatalogCount,
  registerBestiarySearchDocuments,
  registerItemSearchDocuments,
  registerAbilitiesAndStatusesSearchDocuments,
  registerAutoAbilitiesSearchDocuments,
  registerBlitzballTechSearchDocuments,
} = await bundleAndLoadSearchRuntime();

const coreCount = getSearchCatalogCount();
check(
  coreCount === SEARCH_DOCUMENTS.length && coreCount > 0,
  `Expected initial search catalog count (${coreCount}) to match SEARCH_DOCUMENTS.length (${SEARCH_DOCUMENTS.length})`,
);

// Capture every registered SearchDocument (core + bestiary + items) while registering into search.ts
const allRegisteredDocs = [...SEARCH_DOCUMENTS];
const captureAndRegister = (docs, spoilerKeywordsMap) => {
  allRegisteredDocs.push(...docs);
  registerExtraSearchDocuments(docs, spoilerKeywordsMap);
};

registerBestiarySearchDocuments(captureAndRegister);
registerItemSearchDocuments(captureAndRegister);
registerAbilitiesAndStatusesSearchDocuments(captureAndRegister);
registerAutoAbilitiesSearchDocuments(captureAndRegister);
registerBlitzballTechSearchDocuments(captureAndRegister);

const fullCount = getSearchCatalogCount();
check(
  fullCount > coreCount,
  `Expected catalog count to grow after encyclopedia registration (${coreCount} -> ${fullCount})`,
);
check(
  fullCount === allRegisteredDocs.length,
  `Duplicate kind:id detected during catalog registration: expected ${allRegisteredDocs.length}, got ${fullCount}`,
);

// Validate every registered document has non-empty fields & valid view
for (const doc of allRegisteredDocs) {
  check(
    VALID_VIEWS.has(doc.view),
    `Search doc '${doc.kind}:${doc.id}' has invalid view '${doc.view}'`,
  );
  check(
    typeof doc.title === 'string' && doc.title.trim().length > 0,
    `Search doc '${doc.kind}:${doc.id}' has empty title`,
  );
  check(
    typeof doc.subtitle === 'string' && doc.subtitle.trim().length > 0,
    `Search doc '${doc.kind}:${doc.id}' has empty subtitle`,
  );
  check(
    typeof doc.keywords === 'string' && doc.keywords.trim().length > 0,
    `Search doc '${doc.kind}:${doc.id}' has empty keywords`,
  );
}

// 1. Representative Player Queries (>= 20) — assert relevant top hits & valid view targets
const PLAYER_QUERIES = [
  { query: 'Caladbolg', targetId: 'celestial-caladbolg', view: 'celestials', topN: 5 },
  { query: 'Sun Sigil', targetId: 'item-sigil-sun', view: 'codex', topN: 5 },
  { query: 'Sun Crest', targetId: 'item-crest-sun', view: 'codex', topN: 5 },
  { query: 'Primer XIX', targetId: 'primer-19', view: 'party', topN: 5 },
  { query: 'Primer XXII', targetId: 'primer-22', view: 'party', topN: 5 },
  { query: 'Anima', targetId: 'aeon-anima', view: 'celestials', topN: 5 },
  { query: 'Yojimbo', targetId: 'aeon-yojimbo', view: 'celestials', topN: 5 },
  { query: 'Zanmato', targetId: 'aeon-yojimbo', view: 'celestials', topN: 5 },
  { query: 'Trio of 9999', targetId: 'mix-29', view: 'party', topN: 3 },
  { query: 'Don Tonberry', targetId: 'arena-don-tonberry', view: 'arena', topN: 5 },
  { query: 'Nemesis', targetId: 'arena-nemesis', view: 'arena', topN: 5 },
  { query: 'Penance', targetId: 'boss-penance', view: 'arena', topN: 5 },
  { query: 'Dark Bahamut', targetId: 'dark-bahamut', view: 'arena', topN: 5 },
  { query: 'Wantz', targetId: 'shop-wantz-macalania', view: 'codex', topN: 5 },
  { query: 'Durren', targetId: 'blitz-durren', view: 'party', topN: 5 },
  { query: 'Ribbon', targetId: 'cust-ribbon', view: 'codex', topN: 5 },
  { query: 'Auto-Haste', targetId: 'cust-auto-haste', view: 'codex', topN: 5 },
  { query: 'Jecht Shot', targetId: 'ach-striker', view: 'trophies', topN: 5 },
  { query: 'Sphere Master', targetId: 'ach-sphere-master', view: 'trophies', topN: 5 },
  { query: 'Masamune', targetId: 'celestial-masamune', view: 'celestials', topN: 5 },
  { query: 'Magus Sisters', targetId: 'aeon-magus-sisters', view: 'celestials', topN: 5 },
  { query: 'Dark Matter', targetId: 'item-dark-matter', view: 'codex', topN: 5 },
  { query: 'Machea', targetId: 'enemy-machea', view: 'codex', topN: 5 },
  { query: 'Omega Weapon', targetId: 'boss-omega-weapon', view: 'codex', topN: 5 },
  { query: 'Master Linguist', targetId: 'ach-master-linguist', view: 'trophies', topN: 5 },
  { query: 'Quick Hit', targetId: 'ab-quick-hit', view: 'celestials', topN: 5 },
  { query: 'SOS Protect', targetId: 'aa-arm-sos-protect', view: 'codex', topN: 5 },
  { query: 'Curse', targetId: 'st-curse', view: 'party', topN: 5 },
  { query: 'Jecht Shot 2', targetId: 'bt-jecht-shot-2', view: 'party', topN: 5 },
];

for (const testCase of PLAYER_QUERIES) {
  const hits = searchDocuments(testCase.query, true, 24);
  check(
    hits.length > 0,
    `Query '${testCase.query}' returned 0 hits`,
  );
  for (const hit of hits) {
    check(
      VALID_VIEWS.has(hit.view),
      `Query '${testCase.query}' hit '${hit.id}' returned invalid view '${hit.view}'`,
    );
  }
  const topHits = hits.slice(0, testCase.topN);
  const matched = topHits.find(
    (h) => h.targetId === testCase.targetId && h.view === testCase.view,
  );
  check(
    Boolean(matched),
    `Query '${testCase.query}' did not return expected targetId '${testCase.targetId}' (view='${testCase.view}') in top ${testCase.topN}; got [${topHits.map((h) => `${h.targetId}@${h.view}`).join(', ')}]`,
  );
}

// 2. Spoiler-Safety Audit when spoilerSafe === true
const ZERO_HIT_SPOILER_TERMS = [
  'Yu Yevon',
  "Braska's Final Aeon",
  'BFA',
  'Seymour Omnis',
  'Seymour Flux',
  'Seymour Natus',
  'Yunalesca',
  'Final Summoning',
  'Truth of the Final Summoning',
];

const PHRASE_SPOILER_TERMS = [
  'Jecht is Sin',
];

const PROTECTED_SPOILER_TERMS = [
  ...ZERO_HIT_SPOILER_TERMS,
  ...PHRASE_SPOILER_TERMS,
];

const normalizedProtectedTerms = PROTECTED_SPOILER_TERMS.map((term) => ({
  raw: term,
  norm: normalize(term),
}));

function assertNoProtectedTermsInText(sourceLabel, fieldName, text) {
  const padded = ` ${normalize(text)} `;
  for (const { raw, norm } of normalizedProtectedTerms) {
    check(
      !padded.includes(` ${norm} `),
      `SPOILER LEAK (${sourceLabel}): ${fieldName} exposes protected term '${raw}'`,
    );
  }
}

function assertSafeResultFields(sourceLabel, doc) {
  check(
    doc.spoilerTitle === undefined,
    `SPOILER LEAK (${sourceLabel}): doc '${doc.kind}:${doc.id}' retained spoilerTitle '${doc.spoilerTitle}' in spoilerSafe=true mode`,
  );
  assertNoProtectedTermsInText(sourceLabel, `${doc.kind}:${doc.id}.title`, doc.title);
  assertNoProtectedTermsInText(sourceLabel, `${doc.kind}:${doc.id}.subtitle`, doc.subtitle);
  assertNoProtectedTermsInText(sourceLabel, `${doc.kind}:${doc.id}.keywords`, doc.keywords);
}

// 2a. Every registered document's safe fields must never expose protected spoiler terms
for (const doc of allRegisteredDocs) {
  assertNoProtectedTermsInText('catalog', `${doc.kind}:${doc.id}.title`, doc.title);
  assertNoProtectedTermsInText('catalog', `${doc.kind}:${doc.id}.subtitle`, doc.subtitle);
  assertNoProtectedTermsInText('catalog', `${doc.kind}:${doc.id}.keywords`, doc.keywords);
}

// 2b. Live searchDocuments(..., true) checks across quick jumps, player queries, redacted titles, and secret queries
const quickJumpsSafe = searchDocuments('', true, 24);
check(quickJumpsSafe.length > 0, 'Quick jumps returned 0 entries');
for (const doc of quickJumpsSafe) {
  assertSafeResultFields('quick-jumps', doc);
}

for (const { query } of PLAYER_QUERIES) {
  for (const doc of searchDocuments(query, true, 24)) {
    assertSafeResultFields(`query:'${query}'`, doc);
  }
}

for (const doc of allRegisteredDocs) {
  if (!doc.spoilerTitle) continue;
  const safeResults = searchDocuments(doc.title, true, 24);
  for (const result of safeResults) {
    assertSafeResultFields(`redacted-doc:'${doc.id}'`, result);
  }
}

for (const term of ZERO_HIT_SPOILER_TERMS) {
  const safeHits = searchDocuments(term, true, 50);
  check(
    safeHits.length === 0,
    `SPOILER LEAK: protected query '${term}' returned ${safeHits.length} hit(s) in spoilerSafe=true mode [${safeHits.slice(0, 3).map((h) => `${h.kind}:${h.id} ("${h.title}")`).join(', ')}]`,
  );
  for (const hit of safeHits) {
    assertSafeResultFields(`secret:'${term}'`, hit);
  }
}

// Phrase queries containing common tokens ('is', 'sin') may match unrelated docs via substring tokens,
// so verify ZERO returned results expose any protected spoiler term or spoilerTitle payload.
for (const phrase of PHRASE_SPOILER_TERMS) {
  const safeHits = searchDocuments(phrase, true, 50);
  for (const hit of safeHits) {
    assertSafeResultFields(`phrase:'${phrase}'`, hit);
  }
}

// 2c. Confirm spoilerSafe === false reveals protected late-game bosses
for (const [secretQuery, expectedTargetId] of [
  ['Yu Yevon', 'boss-yu-yevon'],
  ["Braska's Final Aeon", 'boss-braskas-final-aeon'],
  ['Yunalesca', 'boss-yunalesca'],
  ['Seymour Omnis', 'boss-seymour-omnis'],
]) {
  const revealedHits = searchDocuments(secretQuery, false, 24);
  check(
    revealedHits.some((h) => h.targetId === expectedTargetId),
    `Expected spoilerSafe=false query '${secretQuery}' to reveal '${expectedTargetId}'`,
  );
}

if (errors.length > 0) {
  console.error(
    `[audit:search] FAIL (${errors.length} issue${errors.length === 1 ? '' : 's'}):`,
  );
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[audit:search] PASS — ${fullCount} indexed search docs (${coreCount} core + ${fullCount - coreCount} lazy encyclopedia), ${PLAYER_QUERIES.length} player queries verified in top hits, 0 spoiler leaks across ${PROTECTED_SPOILER_TERMS.length} protected terms.`,
);
