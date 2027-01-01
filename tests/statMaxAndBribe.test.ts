import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { SPHERE_GRID_ABILITIES } from '../src/data/abilitiesAndStatuses';
import { ARENA_CREATIONS } from '../src/data/arenaAndSuperbosses';
import { BESTIARY_ID_MAP } from '../src/data/bestiaryEncyclopedia';
import {
  ARENA_DROP_ODDS_NOTE,
  ARENA_SPHERE_FARMERS,
  BRIBE_EFFICIENCY_TABLE,
  BRIBE_MECHANICS,
  CLEAR_SPHERE_UNLOCK_NOTE,
  CLEAR_SPHERE_USAGE_NOTE,
  ENDGAME_ARMOR_LOADOUTS,
  LUCK_AND_AGILITY_THRESHOLDS,
  SPHERE_GRID_SPECS,
  STAT_MAX_PRESETS,
  computePresetFarmingPlan,
} from '../src/data/statMaxAndBribePlanner';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const plannerFilePath = path.resolve(
  __dirname,
  '../src/data/statMaxAndBribePlanner.ts',
);

describe('FFX Stat-Maxing & Bribe Efficiency Planner data invariants', () => {
  it('stays a pure leaf module with zero runtime imports, zero inline styles, zero /256 fractions, and zero banned jargon', () => {
    const rawSource = fs.readFileSync(plannerFilePath, 'utf8');
    const sf = ts.createSourceFile(
      plannerFilePath,
      rawSource,
      ts.ScriptTarget.ES2022,
      false,
      ts.ScriptKind.TS,
    );

    const runtimeImports: string[] = [];
    for (const stmt of sf.statements) {
      if (
        ts.isImportDeclaration(stmt) &&
        ts.isStringLiteral(stmt.moduleSpecifier)
      ) {
        if (!stmt.importClause?.isTypeOnly) {
          runtimeImports.push(stmt.moduleSpecifier.text);
        }
      }
      if (
        ts.isExportDeclaration(stmt) &&
        stmt.moduleSpecifier &&
        ts.isStringLiteral(stmt.moduleSpecifier) &&
        !stmt.isTypeOnly
      ) {
        runtimeImports.push(stmt.moduleSpecifier.text);
      }
    }
    expect(runtimeImports).toEqual([]);

    expect(rawSource).not.toMatch(/\/\s*256\b/);
    expect(rawSource).not.toMatch(/\bstyle\s*=/i);
    expect(rawSource).not.toMatch(/\.style\./);

    const bannedTermsPattern =
      /\b(DPS|RNG|chees(?:e|ed|ing|y)|meta|nerf(?:s|ed|ing)?|buff(?:s|ed|ing)?|debuff(?:s|ed|ing)?|tank(?:s|ed|ing|y)?|nuk(?:e|es|ed|ing)|pop(?:s|ped|ping)?|canonical|PONR|audit(?:s|ed|ing)?|verif(?:y|ied|ies|ication)|GameFAQs)\b/i;
    expect(rawSource).not.toMatch(bannedTermsPattern);
  });

  it('verifies Standard (860 / 775) and Expert (805 / 720) Sphere Grid node sums and lock totals', () => {
    const { standard, expert } = SPHERE_GRID_SPECS;

    // Standard Sphere Grid math
    expect(standard.totalNodes).toBe(860);
    expect(standard.abilityNodes).toBe(85);
    expect(standard.editableNodes).toBe(775);
    expect(standard.nativeStatNodes).toBe(507);
    expect(standard.lockNodes).toBe(77);
    expect(standard.emptyNodes).toBe(191);
    expect(
      standard.nativeStatNodes + standard.lockNodes + standard.emptyNodes,
    ).toBe(standard.editableNodes);
    expect(standard.editableNodes + standard.abilityNodes).toBe(
      standard.totalNodes,
    );
    expect(
      standard.locks.lv1 +
        standard.locks.lv2 +
        standard.locks.lv3 +
        standard.locks.lv4,
    ).toBe(standard.lockNodes);
    expect(
      Object.values(standard.nativeStatNodeBreakdown).reduce(
        (sum, n) => sum + n,
        0,
      ),
    ).toBe(standard.nativeStatNodes);
    expect(standard.nativeExistingMaxNodes).toEqual({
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
    });
    expect(standard.clearSphereUnlockNote).toContain('Ultima Buster');
    expect(standard.clearSphereUnlockNote).toContain('10,000 Gil');

    // Expert Sphere Grid math
    expect(expert.totalNodes).toBe(805);
    expect(expert.abilityNodes).toBe(85);
    expect(expert.editableNodes).toBe(720);
    expect(expert.nativeStatNodes).toBe(443);
    expect(expert.lockNodes).toBe(52);
    expect(expert.emptyNodes).toBe(225);
    expect(
      expert.nativeStatNodes + expert.lockNodes + expert.emptyNodes,
    ).toBe(expert.editableNodes);
    expect(expert.editableNodes + expert.abilityNodes).toBe(expert.totalNodes);
    expect(
      expert.locks.lv1 +
        expert.locks.lv2 +
        expert.locks.lv3 +
        expert.locks.lv4,
    ).toBe(expert.lockNodes);
    expect(
      Object.values(expert.nativeStatNodeBreakdown).reduce(
        (sum, n) => sum + n,
        0,
      ),
    ).toBe(expert.nativeStatNodes);
    expect(expert.nativeExistingMaxNodes).toEqual({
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
    });
    expect(CLEAR_SPHERE_UNLOCK_NOTE).toContain('10,000 Gil');
    expect(CLEAR_SPHERE_USAGE_NOTE).toContain('0 Clear Spheres');
  });

  it('verifies all 3 STAT_MAX_PRESETS fit Standard (775) & Expert (720) editable caps and resolve every arenaCreationId', () => {
    const arenaIdSet = new Set(ARENA_CREATIONS.map((c) => c.id));
    expect(STAT_MAX_PRESETS).toHaveLength(3);

    const expectedPresetIds = [
      'hp-9999-balanced',
      'hp-9999-mindy-crit',
      'hp-99999-bhpl',
    ] as const;
    expect(STAT_MAX_PRESETS.map((p) => p.id)).toEqual([...expectedPresetIds]);

    for (const preset of STAT_MAX_PRESETS) {
      expect(preset.rows).toHaveLength(10);
      const rowNodeSum = preset.rows.reduce(
        (sum, row) => sum + row.targetNodes,
        0,
      );
      expect(rowNodeSum).toBe(preset.totalTargetNodes);
      expect(preset.totalTargetNodes).toBeLessThanOrEqual(
        SPHERE_GRID_SPECS.standard.editableNodes,
      );
      expect(preset.totalTargetNodes).toBeLessThanOrEqual(
        SPHERE_GRID_SPECS.expert.editableNodes,
      );

      const lckRow = preset.rows.find((r) => r.statKey === 'lck');
      const evaRow = preset.rows.find((r) => r.statKey === 'eva');
      expect(lckRow).toBeDefined();
      expect(evaRow).toBeDefined();
      // Combined Luck + Evasion >= 290 evades Dark Ixion's normal attack on all 3 presets
      expect(lckRow!.targetValue + evaRow!.targetValue).toBeGreaterThanOrEqual(
        290,
      );

      for (const row of preset.rows) {
        expect(arenaIdSet.has(row.arenaCreationId)).toBe(true);
      }
    }

    const [balanced, mindyCrit, bhpl] = STAT_MAX_PRESETS;
    expect(balanced.totalTargetNodes).toBe(420);
    expect(balanced.requiresClearSpheres).toBe(false);

    expect(mindyCrit.totalTargetNodes).toBe(420);
    expect(mindyCrit.requiresClearSpheres).toBe(false);

    // 0-Clear-Sphere capacity (empty + locks = 268 Standard / 277 Expert) & 0 HP/MP spheres
    const stdBalanced = computePresetFarmingPlan(SPHERE_GRID_SPECS.standard, balanced);
    expect(stdBalanced.capacityNodes).toBe(268);
    expect(stdBalanced.rowsByKey.hp.newSpheresToFarm).toBe(0);
    expect(stdBalanced.rowsByKey.mp.newSpheresToFarm).toBe(0);
    expect(stdBalanced.rowsByKey.agl.newSpheresToFarm).toBe(0);
    expect(stdBalanced.totalNewSpheresToFarm).toBe(137);
    expect(stdBalanced.remainingNodes).toBe(131);

    const expBalanced = computePresetFarmingPlan(SPHERE_GRID_SPECS.expert, balanced);
    expect(expBalanced.capacityNodes).toBe(277);
    expect(expBalanced.rowsByKey.hp.newSpheresToFarm).toBe(0);
    expect(expBalanced.rowsByKey.mp.newSpheresToFarm).toBe(0);
    expect(expBalanced.totalNewSpheresToFarm).toBe(155);
    expect(expBalanced.remainingNodes).toBe(122);

    const stdMindy = computePresetFarmingPlan(SPHERE_GRID_SPECS.standard, mindyCrit);
    expect(stdMindy.totalNewSpheresToFarm).toBe(154);
    expect(stdMindy.remainingNodes).toBe(114);

    const expMindy = computePresetFarmingPlan(SPHERE_GRID_SPECS.expert, mindyCrit);
    expect(expMindy.totalNewSpheresToFarm).toBe(169);
    expect(expMindy.remainingNodes).toBe(108);

    // Cleared-Grid 99,999 HP BHPL capacity (editable = 775 Standard / 720 Expert)
    const expBhpl = computePresetFarmingPlan(SPHERE_GRID_SPECS.expert, bhpl);
    expect(expBhpl.capacityNodes).toBe(720);
    expect(expBhpl.usedNodes).toBe(720);
    expect(expBhpl.remainingNodes).toBe(0);

    expect(bhpl.totalTargetNodes).toBe(720);
    expect(bhpl.totalTargetNodes).toBe(SPHERE_GRID_SPECS.expert.editableNodes);
    expect(
      SPHERE_GRID_SPECS.standard.editableNodes - bhpl.totalTargetNodes,
    ).toBe(55);
    expect(bhpl.requiresClearSpheres).toBe(true);
  });

  it('covers Agility/Luck thresholds, Endgame Armor Loadouts, and Arena Sphere / AP / Gil farmers with valid IDs', () => {
    const arenaIdSet = new Set(ARENA_CREATIONS.map((c) => c.id));

    expect(
      LUCK_AND_AGILITY_THRESHOLDS.map((t) => t.numericTarget),
    ).toEqual([170, 85, 114, 205, 230, 290]);

    expect(ENDGAME_ARMOR_LOADOUTS).toHaveLength(3);
    for (const loadout of ENDGAME_ARMOR_LOADOUTS) {
      expect(loadout.slots).toHaveLength(4);
      expect(loadout.customizeMaterials).toHaveLength(4);
    }

    const statSphereFarmers = ARENA_SPHERE_FARMERS.filter(
      (f) => f.category === 'stat-sphere',
    );
    const gilFarmers = ARENA_SPHERE_FARMERS.filter(
      (f) => f.category === 'gil-farm',
    );
    expect(statSphereFarmers).toHaveLength(11);
    expect(gilFarmers).toHaveLength(3);
    expect(ARENA_DROP_ODDS_NOTE).toContain('7-in-8');
    expect(ARENA_DROP_ODDS_NOTE).toContain('1-in-8');

    const pteryx = ARENA_SPHERE_FARMERS.find(
      (f) => f.arenaCreationId === 'arena-pteryx',
    );
    expect(pteryx?.unlockCondition).toContain('Capture 5');

    for (const farmer of ARENA_SPHERE_FARMERS) {
      if (farmer.arenaCreationId !== undefined) {
        expect(arenaIdSet.has(farmer.arenaCreationId)).toBe(true);
      }
      if (farmer.enemyId !== undefined) {
        expect(BESTIARY_ID_MAP.has(farmer.enemyId)).toBe(true);
      }
      if (farmer.jumpstarts) {
        for (const js of farmer.jumpstarts) {
          if (js.arenaCreationId !== undefined) {
            expect(arenaIdSet.has(js.arenaCreationId)).toBe(true);
          }
        }
      }
    }
  });

  it('verifies BRIBE_MECHANICS ladder and all 24 BRIBE_EFFICIENCY_TABLE items, Gil math, and Bestiary / Arena IDs', () => {
    const arenaIdSet = new Set(ARENA_CREATIONS.map((c) => c.id));

    expect(
      BRIBE_MECHANICS.successLadder.map((t) => [
        t.multiplier,
        t.successPercent,
      ]),
    ).toEqual([
      [5, 0],
      [10, 25],
      [15, 50],
      [20, 75],
      [25, 100],
    ]);
    expect(BRIBE_MECHANICS.maxGilCap).toBe(16777215);
    expect(BRIBE_MECHANICS.cumulativeOneGilTrick).toContain('1 Gil');

    expect(BRIBE_EFFICIENCY_TABLE).toHaveLength(24);
    const seenIds = new Set<string>();
    const seenNames = new Set<string>();

    for (const row of BRIBE_EFFICIENCY_TABLE) {
      expect(seenIds.has(row.id)).toBe(false);
      expect(seenNames.has(row.itemName)).toBe(false);
      seenIds.add(row.id);
      seenNames.add(row.itemName);

      if (row.alternativeArenaCreationId !== undefined) {
        expect(arenaIdSet.has(row.alternativeArenaCreationId)).toBe(true);
      }

      if (row.maxHp === null) {
        expect(row.itemName).toBe('Chocobo Feather');
        expect(row.recommendation).toBe('steal-only');
        expect(row.enemyId).toBeUndefined();
        expect(row.cost10xGil).toBeNull();
        expect(row.avgYield10x).toBeNull();
        expect(row.gilPerItem10x).toBeNull();
        expect(row.cost25xGil).toBeNull();
        expect(row.avgYield25x).toBeNull();
        expect(row.gilPerItem25x).toBeNull();
      } else {
        expect(row.enemyId).toBeDefined();
        expect(BESTIARY_ID_MAP.has(row.enemyId!)).toBe(true);
        expect(row.cost10xGil).toBe(row.maxHp * 10);
        expect(row.cost25xGil).toBe(row.maxHp * 25);
        expect(row.avgYield10x).not.toBeNull();
        expect(row.avgYield25x).not.toBeNull();
        expect(row.avgYield10x!).toBeGreaterThan(0);
        expect(row.avgYield25x!).toBeGreaterThan(row.avgYield10x!);
        expect(row.gilPerItem10x).toBe(
          Math.round(row.cost10xGil! / row.avgYield10x!),
        );
        expect(row.gilPerItem25x).toBe(
          Math.round(row.cost25xGil! / row.avgYield25x!),
        );
        // 10x + 1-Gil follow-ups is strictly cheaper per item than 25x one-shot across all 23 bribable items
        expect(row.gilPerItem10x!).toBeLessThan(row.gilPerItem25x!);
      }
    }

    const homeChimera = BRIBE_EFFICIENCY_TABLE.find(
      (r) => r.id === 'bribe-underdogs-secret',
    );
    expect(homeChimera?.enemyId).toBe('enemy-home-chimera');
    expect(homeChimera?.missableNote).toContain('Al Bhed Home');

    const pendulum = BRIBE_EFFICIENCY_TABLE.find(
      (r) => r.id === 'bribe-pendulum',
    );
    expect(pendulum?.enemyId).toBe('boss-ultima-weapon');
    expect(pendulum?.missableNote).toContain('Ultima Weapon');

    // Cross-check ability sphere examples against SPHERE_GRID_ABILITIES categories
    const abilityCategoryByName = new Map(
      SPHERE_GRID_ABILITIES.map((a) => [a.name, a.category] as const),
    );
    const abilitySphereChecks: ReadonlyArray<{
      id: string;
      expectedCategory: 'special' | 'skill' | 'wht-magic' | 'blk-magic';
      examples: readonly string[];
    }> = [
      {
        id: 'bribe-special-sphere',
        expectedCategory: 'special',
        examples: ['Doublecast', 'Copycat', 'Entrust'],
      },
      {
        id: 'bribe-skill-sphere',
        expectedCategory: 'skill',
        examples: ['Quick Hit', 'Mug', 'Full Break'],
      },
      {
        id: 'bribe-white-magic-sphere',
        expectedCategory: 'wht-magic',
        examples: ['Auto-Life', 'Hastega', 'Dispel'],
      },
      {
        id: 'bribe-black-magic-sphere',
        expectedCategory: 'blk-magic',
        examples: ['Ultima', 'Flare', 'Drain'],
      },
    ];
    for (const check of abilitySphereChecks) {
      const entry = BRIBE_EFFICIENCY_TABLE.find((r) => r.id === check.id);
      expect(entry).toBeDefined();
      for (const name of check.examples) {
        expect(entry!.usedFor).toContain(name);
        expect(abilityCategoryByName.get(name)).toBe(check.expectedCategory);
      }
    }
  });
});
