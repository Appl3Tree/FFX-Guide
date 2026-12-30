import { describe, expect, it } from 'vitest';
import {
  getSearchCatalogCount,
  SEARCH_DOCUMENTS,
  searchDocuments,
} from '../src/lib/search';
import { ensureSearchCatalogsLoaded } from '../src/lib/searchCatalogLoader';

describe('FFX Command Palette search, spoiler safety & lazy encyclopedia registration', () => {
  it('resolves core documents before lazy load, deduplicates lazy catalog registration, and enforces spoiler-safe vs revealed modes', async () => {
    const initialCount = getSearchCatalogCount();
    expect(initialCount).toBe(SEARCH_DOCUMENTS.length);

    // Cold-load core search works immediately without loading heavy encyclopedias
    const caladbolgHits = searchDocuments('Caladbolg', true, 12);
    expect(
      caladbolgHits.some(
        (d) => d.targetId === 'celestial-caladbolg' && d.view === 'celestials',
      ),
    ).toBe(true);

    const trioHits = searchDocuments('Trio of 9999', true, 12);
    expect(trioHits[0]?.targetId).toBe('mix-29');
    expect(trioHits[0]?.view).toBe('party');

    // Encyclopedia-only entries are NOT loaded yet on cold boot
    expect(
      searchDocuments('Machea', true, 24).some((d) => d.targetId === 'enemy-machea'),
    ).toBe(false);
    expect(
      searchDocuments('Dark Matter', true, 24).some(
        (d) => d.targetId === 'item-dark-matter',
      ),
    ).toBe(false);

    // Concurrent calls share the exact same promise
    const p1 = ensureSearchCatalogsLoaded();
    const p2 = ensureSearchCatalogsLoaded();
    expect(p1).toBe(p2);
    await p1;

    const loadedCount = getSearchCatalogCount();
    expect(loadedCount).toBeGreaterThan(initialCount);

    // Repeat invocation is idempotent (no duplicate documents indexed)
    await ensureSearchCatalogsLoaded();
    expect(getSearchCatalogCount()).toBe(loadedCount);

    // Bestiary encyclopedia entries now resolve cleanly
    const machea = searchDocuments('Machea', true, 24).find(
      (d) => d.targetId === 'enemy-machea',
    );
    expect(machea).toBeDefined();
    expect(machea?.kind).toBe('bestiary');
    expect(machea?.view).toBe('codex');
    expect(machea?.subTab).toBe('bestiary');

    // Item encyclopedia entries now resolve cleanly
    const darkMatter = searchDocuments('Dark Matter', true, 24).find(
      (d) => d.targetId === 'item-dark-matter',
    );
    expect(darkMatter).toBeDefined();
    expect(darkMatter?.kind).toBe('item');
    expect(darkMatter?.view).toBe('codex');
    expect(darkMatter?.subTab).toBe('items');

    // GameFAQs-parity lazy reference encyclopedias (Abilities, Auto-Abilities, Statuses, Blitzball Techs) resolve cleanly
    expect(
      searchDocuments('Quick Hit', true, 12).some(
        (d) => d.kind === 'ability' && d.view === 'celestials',
      ),
    ).toBe(true);
    expect(
      searchDocuments('SOS Protect', true, 12).some(
        (d) => d.kind === 'auto-ability' && d.view === 'codex',
      ),
    ).toBe(true);
    expect(
      searchDocuments('Curse', true, 12).some(
        (d) => d.kind === 'status' && d.view === 'party',
      ),
    ).toBe(true);
    expect(
      searchDocuments('Jecht Shot 2', true, 12).some(
        (d) => d.kind === 'blitz-tech' && d.view === 'party',
      ),
    ).toBe(true);

    // Empty / whitespace queries return curated quick jumps
    const quick = searchDocuments('', true, 10);
    expect(quick.length).toBeGreaterThan(0);
    expect(searchDocuments('   ', true, 10)).toEqual(quick);

    // Spoiler-safe mode blocks protected late-game spoilers and strips spoilerTitle payloads
    for (const secret of [
      'Yu Yevon',
      "Braska's Final Aeon",
      'Seymour Omnis',
      'Yunalesca',
    ]) {
      const safeHits = searchDocuments(secret, true, 24);
      expect(safeHits).toHaveLength(0);
    }

    const safeClimax = searchDocuments('Final Sanctuary Core', true, 12).find(
      (d) => d.targetId === 'boss-yu-yevon',
    );
    expect(safeClimax).toBeDefined();
    expect(safeClimax?.title).toBe('Final Sanctuary Core');
    expect(safeClimax?.spoilerTitle).toBeUndefined();

    // Revealed mode (spoilerSafe = false) matches protected boss names and retains spoilerTitle
    const revealedYuYevon = searchDocuments('Yu Yevon', false, 12).find(
      (d) => d.targetId === 'boss-yu-yevon',
    );
    expect(revealedYuYevon).toBeDefined();
    expect(revealedYuYevon?.spoilerTitle).toBe('Yu Yevon');

    const revealedBfa = searchDocuments("Braska's Final Aeon", false, 12).find(
      (d) => d.targetId === 'boss-braskas-final-aeon',
    );
    expect(revealedBfa).toBeDefined();
    expect(revealedBfa?.spoilerTitle).toMatch(/Braska/i);
  });
});
