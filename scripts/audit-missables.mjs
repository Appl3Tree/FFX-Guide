import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const errors = [];

function check(condition, message) {
  if (!condition) {
    errors.push(message);
  }
}

async function bundleAndLoadMissables() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ffx-audit-missables-'));
  const outfile = path.join(tempDir, 'missables-bundle.mjs');
  const entrySource = `
    export { WALKTHROUGH_STEPS } from './src/data/walkthrough.ts';
    export {
      ALL_PROGRESS_IDS,
      PROGRESS_ID_SET,
      STORY_IDS,
      PLATINUM_IDS,
      TRUE_100_IDS,
      evaluateGate,
      getProgressLabel,
    } from './src/data/progressIds.ts';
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
  WALKTHROUGH_STEPS,
  PROGRESS_ID_SET,
  TRUE_100_IDS,
  evaluateGate,
  getProgressLabel,
} = await bundleAndLoadMissables();

// Map earliest introduction order for every pickup / step checkId
const earliestIntroOrder = new Map();
for (const step of WALKTHROUGH_STEPS) {
  if (!earliestIntroOrder.has(step.checkId)) {
    earliestIntroOrder.set(step.checkId, step.order);
  }
  for (const pickup of step.pickups) {
    if (!earliestIntroOrder.has(pickup.id)) {
      earliestIntroOrder.set(pickup.id, step.order);
    }
  }
}

const gatedSteps = WALKTHROUGH_STEPS.filter((s) => Boolean(s.gate));
check(gatedSteps.length > 0, 'Expected walkthrough PreCutoffGate definitions, found 0');

// Index which steps guard each requiredCheckId
const guardingStepsByCheckId = new Map();
const seenGateIds = new Set();

for (const step of gatedSteps) {
  const gate = step.gate;
  check(!seenGateIds.has(gate.id), `Duplicate gate id '${gate.id}'`);
  seenGateIds.add(gate.id);
  check(
    gate.requiredCheckIds.length > 0,
    `Gate '${gate.id}' (${step.id}) has empty requiredCheckIds`,
  );

  // Zero pre-trigger paradoxes: no gate may require its own step completion or future-only pickups
  check(
    !gate.requiredCheckIds.includes(step.checkId),
    `Pre-trigger paradox: gate '${gate.id}' (${step.id}) requires its own step checkId '${step.checkId}'`,
  );

  const uniqueReqIds = [...new Set(gate.requiredCheckIds)];
  for (const reqId of uniqueReqIds) {
    check(
      PROGRESS_ID_SET.has(reqId),
      `Gate '${gate.id}' (${step.id}) references unregistered checkId '${reqId}'`,
    );
    check(
      getProgressLabel(reqId, true).trim().length > 0,
      `Gate '${gate.id}' checkId '${reqId}' has empty progress label`,
    );
    check(
      !/^step-\d+$/.test(reqId),
      `Pre-trigger paradox: gate '${gate.id}' (${step.id}) requires step completion '${reqId}' instead of pickup/event check`,
    );

    const introOrder = earliestIntroOrder.get(reqId);
    if (introOrder !== undefined) {
      check(
        introOrder <= step.order,
        `Pre-trigger paradox: gate '${gate.id}' (Step ${step.order}) requires '${reqId}' first introduced on Step ${introOrder}`,
      );
    }

    const guards = guardingStepsByCheckId.get(reqId) ?? [];
    guards.push(step);
    guardingStepsByCheckId.set(reqId, guards);
  }

  // True 100% Gate Release Invariant:
  // Missing ANY single requiredId MUST keep isSafe === false in True 100% mode!
  const true100Set = new Set(TRUE_100_IDS);
  for (const reqId of uniqueReqIds) {
    check(
      true100Set.has(reqId),
      `Gate '${gate.id}' requiredCheckId '${reqId}' missing from TRUE_100_IDS`,
    );
  }

  const emptyEval = evaluateGate(gate, '100%', {});
  check(
    emptyEval.isSafe === false,
    `True 100% gate invariant violated: '${gate.id}' released with empty checked map`,
  );
  check(
    emptyEval.remainingIds.length === gate.requiredCheckIds.length,
    `Gate '${gate.id}' empty remainingIds length mismatch (expected ${gate.requiredCheckIds.length}, got ${emptyEval.remainingIds.length})`,
  );

  const allChecked = Object.fromEntries(uniqueReqIds.map((id) => [id, true]));
  for (const missingId of uniqueReqIds) {
    delete allChecked[missingId];
    const partialEval = evaluateGate(gate, '100%', allChecked);
    check(
      partialEval.isSafe === false,
      `True 100% gate invariant violated: '${gate.id}' released while '${missingId}' was unchecked`,
    );
    check(
      partialEval.remainingIds.includes(missingId),
      `Gate '${gate.id}' omitted unchecked '${missingId}' from remainingIds`,
    );
    allChecked[missingId] = true;
  }

  const completeEval = evaluateGate(gate, '100%', allChecked);
  check(
    completeEval.isSafe === true && completeEval.remainingIds.length === 0,
    `Gate '${gate.id}' stayed locked after checking all ${uniqueReqIds.length} requiredCheckIds`,
  );
}

// Required Permanent Missables & High-Severity Dark Aeon Roadblocks
// Cutoff step orders match Spira pilgrimage points of no return:
// - O'aka 10,001 Gil donation closes upon leaving Mi'ihen (Step 5)
// - Besaid Village items/Jecht Sphere #2 before Dark Valefor (Act 1 backtrack cutoff Step 10)
// - Macalania Cloister Destruction Sphere before Dark Shiva (Step 11)
// - Primers XIX–XXI before Al Bhed Home destruction (Step 13)
// - Primer XXII before Bevelle Cloister lift (Step 14)
// - Wantz dialogue on Mt. Gagazet before Act 3 shop flag locks (Step 17)
// - Sun Crest immediately after Zanarkand Dome boss before Dark Bahamut (Step 18)
// - Durren recruit before selecting "Sin" on the Fahrenheit Airship (Step 19)
const REQUIRED_GUARDED_ITEMS = [
  // Permanent missables
  {
    name: 'O’aka XXIII 10,001+ Gil Investment',
    checkId: 'pickup-oaka-10001',
    maxCutoffOrder: 5,
    requirePermanentPonr: true,
  },
  {
    name: 'Al Bhed Primer Vol. XIX (Home)',
    checkId: 'primer-19',
    maxCutoffOrder: 13,
    requirePermanentPonr: true,
  },
  {
    name: 'Al Bhed Primer Vol. XX (Home)',
    checkId: 'primer-20',
    maxCutoffOrder: 13,
    requirePermanentPonr: true,
  },
  {
    name: 'Al Bhed Primer Vol. XXI (Home)',
    checkId: 'primer-21',
    maxCutoffOrder: 13,
    requirePermanentPonr: true,
  },
  {
    name: 'Al Bhed Primer Vol. XXII (Bevelle)',
    checkId: 'primer-22',
    maxCutoffOrder: 14,
    requirePermanentPonr: true,
  },
  {
    name: 'Wantz on Mt. Gagazet (4-Slot Shop Flag)',
    checkId: 'pickup-wantz-gagazet',
    maxCutoffOrder: 17,
    requirePermanentPonr: true,
  },
  {
    name: 'Durren Blitzball Recruit (Pre-"Sin")',
    checkId: 'pickup-durren-blitz',
    maxCutoffOrder: 19,
    requirePermanentPonr: true,
  },
  // High-severity Dark Aeon roadblocks
  {
    name: 'Besaid Cloister Destruction Sphere (Pre-Dark Valefor)',
    checkId: 'cloister-besaid',
    maxCutoffOrder: 10,
    requirePermanentPonr: false,
  },
  {
    name: 'Valefor Energy Blast (Pre-Dark Valefor)',
    checkId: 'pickup-valefor-energy-blast',
    maxCutoffOrder: 10,
    requirePermanentPonr: false,
  },
  {
    name: 'Besaid Jecht Sphere #2 (Pre-Dark Valefor)',
    checkId: 'jecht-02',
    maxCutoffOrder: 10,
    requirePermanentPonr: false,
  },
  {
    name: 'Al Bhed Primer Vol. II (Besaid Pre-Dark Valefor)',
    checkId: 'primer-02',
    maxCutoffOrder: 10,
    requirePermanentPonr: false,
  },
  {
    name: 'Macalania Cloister Destruction Sphere (Pre-Dark Shiva)',
    checkId: 'cloister-macalania',
    maxCutoffOrder: 11,
    requirePermanentPonr: false,
  },
  {
    name: 'Tidus Sun Crest (Pre-Dark Bahamut)',
    checkId: 'crest-sun',
    maxCutoffOrder: 18,
    requirePermanentPonr: false,
  },
];

for (const item of REQUIRED_GUARDED_ITEMS) {
  const introOrder = earliestIntroOrder.get(item.checkId);
  check(
    introOrder !== undefined,
    `Required missable/roadblock '${item.name}' (${item.checkId}) is never introduced as a walkthrough pickup`,
  );
  if (introOrder !== undefined) {
    check(
      introOrder <= item.maxCutoffOrder,
      `'${item.name}' (${item.checkId}) introduced on Step ${introOrder}, AFTER cutoff Step ${item.maxCutoffOrder}`,
    );
  }

  const guards = guardingStepsByCheckId.get(item.checkId) ?? [];
  const timelyGuards = guards.filter(
    (s) =>
      s.order <= item.maxCutoffOrder &&
      (introOrder === undefined || s.order >= introOrder) &&
      (!item.requirePermanentPonr || s.gate.isPermanentPonr === true),
  );

  check(
    timelyGuards.length > 0,
    `'${item.name}' (${item.checkId}) has no qualifying PreCutoffGate on or before cutoff Step ${item.maxCutoffOrder}${item.requirePermanentPonr ? ' with isPermanentPonr: true' : ''}`,
  );
}

if (errors.length > 0) {
  console.error(
    `[audit:missables] FAIL (${errors.length} issue${errors.length === 1 ? '' : 's'}):`,
  );
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[audit:missables] PASS — ${gatedSteps.length} PreCutoffGates verified (0 pre-trigger paradoxes, True 100% single-missing-ID invariant enforced), all ${REQUIRED_GUARDED_ITEMS.length} permanent missables & Dark Aeon roadblocks guarded on or before cutoff.`,
);
