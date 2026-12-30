import { registerExtraSearchDocuments } from './search';

let bestiaryRegistered = false;
let itemsRegistered = false;
let abilitiesRegistered = false;
let autoAbilitiesRegistered = false;
let blitzTechsRegistered = false;
let loadPromise: Promise<void> | null = null;

/**
 * Lazily loads all 5 pure-leaf encyclopedias on first search and registers
 * their SearchDocuments into the core search index (0 B cold-load impact).
 *
 * Uses a single cached Promise.allSettled dynamic import and clears the
 * cached promise if any chunk fails to load so retries succeed cleanly.
 */
export function ensureSearchCatalogsLoaded(): Promise<void> {
  if (
    bestiaryRegistered &&
    itemsRegistered &&
    abilitiesRegistered &&
    autoAbilitiesRegistered &&
    blitzTechsRegistered
  ) {
    return Promise.resolve();
  }
  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = Promise.allSettled([
    import('../data/bestiaryEncyclopedia'),
    import('../data/itemsEncyclopedia'),
    import('../data/abilitiesAndStatuses'),
    import('../data/autoAbilities'),
    import('../data/blitzballEncyclopedia'),
  ]).then(
    ([
      bestiaryResult,
      itemsResult,
      abilitiesResult,
      autoAbilitiesResult,
      blitzResult,
    ]) => {
      const errors: unknown[] = [];

      if (bestiaryResult.status === 'fulfilled') {
        if (!bestiaryRegistered) {
          bestiaryResult.value.registerBestiarySearchDocuments(
            registerExtraSearchDocuments,
          );
          bestiaryRegistered = true;
        }
      } else {
        errors.push(bestiaryResult.reason);
      }

      if (itemsResult.status === 'fulfilled') {
        if (!itemsRegistered) {
          itemsResult.value.registerItemSearchDocuments(
            registerExtraSearchDocuments,
          );
          itemsRegistered = true;
        }
      } else {
        errors.push(itemsResult.reason);
      }

      if (abilitiesResult.status === 'fulfilled') {
        if (!abilitiesRegistered) {
          abilitiesResult.value.registerAbilitiesAndStatusesSearchDocuments(
            registerExtraSearchDocuments,
          );
          abilitiesRegistered = true;
        }
      } else {
        errors.push(abilitiesResult.reason);
      }

      if (autoAbilitiesResult.status === 'fulfilled') {
        if (!autoAbilitiesRegistered) {
          autoAbilitiesResult.value.registerAutoAbilitiesSearchDocuments(
            registerExtraSearchDocuments,
          );
          autoAbilitiesRegistered = true;
        }
      } else {
        errors.push(autoAbilitiesResult.reason);
      }

      if (blitzResult.status === 'fulfilled') {
        if (!blitzTechsRegistered) {
          blitzResult.value.registerBlitzballTechSearchDocuments(
            registerExtraSearchDocuments,
          );
          blitzTechsRegistered = true;
        }
      } else {
        errors.push(blitzResult.reason);
      }

      if (errors.length > 0) {
        loadPromise = null;
        throw errors[0];
      }
    },
  );

  return loadPromise;
}
