import { describe, expect, it } from 'vitest';
import {
  ALL_PROGRESS_IDS,
  evaluateGate,
  getPlaystyleIds,
  getPlaystyleSummary,
  getProgressLabel,
  PLATINUM_IDS,
  PROGRESS_ID_SET,
  STORY_IDS,
  TOTAL_TRACKABLES,
  TRUE_100_IDS,
} from '../src/data/progressIds';
import { WALKTHROUGH_STEPS } from '../src/data/walkthrough';
import { hasRedactedSpoiler, resolveSpoilerText } from '../src/lib/spoiler';
import type { StepPonrGate } from '../src/types/guide';

describe('FFX playstyle progress summaries, PreCutoffGate evaluation & spoiler helpers', () => {
  it('maintains strict subset monotonicity (Story <= Platinum <= True 100%) and clamps percent at 99% when 1 item short', () => {
    expect(TOTAL_TRACKABLES).toBe(ALL_PROGRESS_IDS.length);
    expect(PROGRESS_ID_SET.size).toBe(ALL_PROGRESS_IDS.length);
    expect(STORY_IDS.length).toBeLessThanOrEqual(PLATINUM_IDS.length);
    expect(PLATINUM_IDS.length).toBeLessThanOrEqual(TRUE_100_IDS.length);

    const platSet = new Set(PLATINUM_IDS);
    const fullSet = new Set(TRUE_100_IDS);
    for (const id of STORY_IDS) {
      expect(platSet.has(id)).toBe(true);
      expect(fullSet.has(id)).toBe(true);
    }
    for (const id of PLATINUM_IDS) {
      expect(fullSet.has(id)).toBe(true);
    }

    for (const mode of ['story', 'platinum', '100%'] as const) {
      const ids = getPlaystyleIds(mode);
      expect(ids.length).toBeGreaterThan(1);

      // 0 completed => 0%
      const emptySummary = getPlaystyleSummary(mode, {});
      expect(emptySummary.completed).toBe(0);
      expect(emptySummary.total).toBe(ids.length);
      expect(emptySummary.percent).toBe(0);

      // 1 item short => MUST clamp at <= 99% (never falsely report 100%!)
      const oneShortChecked = Object.fromEntries(
        ids.slice(0, -1).map((id) => [id, true]),
      );
      const oneShort = getPlaystyleSummary(mode, oneShortChecked);
      expect(oneShort.completed).toBe(ids.length - 1);
      expect(oneShort.total).toBe(ids.length);
      expect(oneShort.percent).toBeLessThanOrEqual(99);
      if (ids.length >= 100) {
        expect(oneShort.percent).toBe(99);
      }

      // All completed => exact 100%
      const allChecked = Object.fromEntries(ids.map((id) => [id, true]));
      const done = getPlaystyleSummary(mode, allChecked);
      expect(done.completed).toBe(ids.length);
      expect(done.total).toBe(ids.length);
      expect(done.percent).toBe(100);
    }
  });

  it('enforces evaluateGate single-missing-ID release invariant across walkthrough PONR gates and scopes optional IDs', () => {
    const homeGate = WALKTHROUGH_STEPS.find((s) => s.id === 'step-13')?.gate;
    expect(homeGate).toBeDefined();
    expect(homeGate!.requiredCheckIds).toEqual(
      expect.arrayContaining(['primer-19', 'primer-20', 'primer-21']),
    );

    for (const mode of ['story', 'platinum', '100%'] as const) {
      const empty = evaluateGate(homeGate!, mode, {});
      expect(empty.isSafe).toBe(false);
      expect(empty.completedIds).toEqual([]);
      expect(empty.remainingIds).toEqual(homeGate!.requiredCheckIds);

      // Missing just Primer XX keeps gate locked
      const missingOne = evaluateGate(homeGate!, mode, {
        'primer-19': true,
        'primer-21': true,
      });
      expect(missingOne.isSafe).toBe(false);
      expect(missingOne.remainingIds).toEqual(['primer-20']);

      const allDone = evaluateGate(homeGate!, mode, {
        'primer-19': true,
        'primer-20': true,
        'primer-21': true,
      });
      expect(allDone.isSafe).toBe(true);
      expect(allDone.remainingIds).toEqual([]);
    }

    // Durren (100%-only checkId) MUST block in 100% mode even when other gate items are checked
    const durrenGate = WALKTHROUGH_STEPS.find((s) => s.id === 'step-19')?.gate;
    expect(durrenGate).toBeDefined();
    expect(durrenGate!.requiredCheckIds).toContain('pickup-durren-blitz');
    const withoutDurren = Object.fromEntries(
      durrenGate!.requiredCheckIds
        .filter((id) => id !== 'pickup-durren-blitz')
        .map((id) => [id, true]),
    );
    const fullEval = evaluateGate(durrenGate!, '100%', withoutDurren);
    expect(fullEval.isSafe).toBe(false);
    expect(fullEval.remainingIds).toEqual(['pickup-durren-blitz']);

    // Custom gate with a 100%-only ID falls back cleanly when no IDs are in Story scope
    const hundredOnlyGate: StepPonrGate = {
      id: 'test-100-only-gate',
      title: 'True 100% Optional Check',
      warning: 'Non-trophy collector check.',
      recovery: 'permanent-missable',
      isPermanentPonr: true,
      requiredCheckIds: ['pickup-durren-blitz'],
    };
    const storyFallback = evaluateGate(hundredOnlyGate, 'story', {});
    expect(storyFallback.totalScoped).toBe(1);
    expect(storyFallback.isSafe).toBe(false);
    expect(
      evaluateGate(hundredOnlyGate, 'story', { 'pickup-durren-blitz': true })
        .isSafe,
    ).toBe(true);
  });

  it('does not require beach treasure or a closed Cloister to clear a village cutoff', () => {
    const firstVisit = WALKTHROUGH_STEPS.find(({ id }) => id === 'step-02')!.gate!;
    const earlyReturn = WALKTHROUGH_STEPS.find(({ id }) => id === 'step-10')!.gate!;
    const villagePickups = { 'primer-02': true, 'pickup-valefor-energy-blast': true };

    expect(evaluateGate(firstVisit, '100%', villagePickups).remainingIds).toEqual(['cloister-besaid']);
    expect(evaluateGate(firstVisit, '100%', { ...villagePickups, 'cloister-besaid': true }).isSafe).toBe(true);
    expect(evaluateGate(earlyReturn, '100%', { ...villagePickups, 'jecht-02': true }).isSafe).toBe(true);
    expect(evaluateGate(earlyReturn, '100%', { 'jecht-02': true, 'pickup-valefor-energy-blast': true }).remainingIds).toEqual(['primer-02']);
  });

  it('resolves spoiler-safe vs revealed text cleanly via resolveSpoilerText, hasRedactedSpoiler & getProgressLabel', () => {
    const safe = 'Zanarkand Sanctuary Guardian';
    const spoiler = 'Yunalesca (3 Phases)';

    expect(hasRedactedSpoiler(safe, spoiler, true)).toBe(true);
    expect(hasRedactedSpoiler(safe, spoiler, false)).toBe(false);
    expect(hasRedactedSpoiler(safe, undefined, true)).toBe(false);
    expect(hasRedactedSpoiler(safe, safe, true)).toBe(false);
    expect(hasRedactedSpoiler(safe, '   ', true)).toBe(false);

    // spoilerSafe=true, revealed=false -> safe text
    expect(resolveSpoilerText(safe, spoiler, true, false)).toBe(safe);
    // spoilerSafe=true, revealed=true -> explicit reveal shows spoiler text
    expect(resolveSpoilerText(safe, spoiler, true, true)).toBe(spoiler);
    // spoilerSafe=false -> always shows spoiler text
    expect(resolveSpoilerText(safe, spoiler, false, false)).toBe(spoiler);
    // Missing or identical spoiler text returns safe text
    expect(resolveSpoilerText(safe, undefined, false, true)).toBe(safe);
    expect(resolveSpoilerText(safe, safe, false, true)).toBe(safe);

    // Progress label redaction for late-game climax step
    const safeFinale = getProgressLabel('step-26', true);
    const fullFinale = getProgressLabel('step-26', false);
    expect(safeFinale).not.toMatch(/Yu Yevon|Braska|Seymour Omnis/i);
    expect(fullFinale).toMatch(/Yu Yevon/i);
  });
});
