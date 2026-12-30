import type { GuideState, SyncConflict } from '../types/guide';
import {
  GUIDE_SLUG_ID,
  MAX_NOTES_LENGTH,
  safeSlice,
  sanitizeChecked,
  sanitizeNotes,
  sanitizeState,
  SCHEMA_VERSION,
} from './storage';

export function hashState(state: GuideState): string {
  const clean = sanitizeState(state);
  const checkedKeys = Object.keys(clean.checked).sort();
  return JSON.stringify({
    v: clean.schemaVersion,
    g: clean.guideSlug,
    c: checkedKeys,
    p: {
      theme: clean.preferences.theme,
      spoilerSafe: clean.preferences.spoilerSafe,
      namingPlatform: clean.preferences.namingPlatform,
      sphereGridMode: clean.preferences.sphereGridMode,
    },
    n: clean.notes,
  });
}

export function statesDiffer(a: GuideState, b: GuideState): boolean {
  return hashState(a) !== hashState(b);
}

export function isSameProgress(a: GuideState, b: GuideState): boolean {
  const cleanA = sanitizeState(a);
  const cleanB = sanitizeState(b);
  if (cleanA.notes !== cleanB.notes) return false;

  const aKeys = Object.keys(cleanA.checked).sort();
  const bKeys = Object.keys(cleanB.checked).sort();
  if (aKeys.length !== bKeys.length) return false;

  for (let i = 0; i < aKeys.length; i += 1) {
    if (aKeys[i] !== bKeys[i]) return false;
  }
  return true;
}

export function hasMeaningfulProgress(state: GuideState): boolean {
  const clean = sanitizeState(state);
  return Object.keys(clean.checked).length > 0 || clean.notes.trim().length > 0;
}

export function buildSyncConflict(
  localState: GuideState,
  cloudState: GuideState,
): SyncConflict {
  const local = sanitizeState(localState);
  const cloud = sanitizeState(cloudState);

  const onlyLocalIds = Object.keys(local.checked)
    .filter((id) => !Object.prototype.hasOwnProperty.call(cloud.checked, id))
    .sort();

  const onlyCloudIds = Object.keys(cloud.checked)
    .filter((id) => !Object.prototype.hasOwnProperty.call(local.checked, id))
    .sort();

  return {
    localState: local,
    cloudState: cloud,
    onlyLocalIds,
    onlyCloudIds,
  };
}

function mergeNoteStrings(localNote: string, cloudNote: string): string {
  const localTrim = localNote.trim();
  const cloudTrim = cloudNote.trim();

  if (!localTrim) return cloudNote;
  if (!cloudTrim) return localNote;
  if (localTrim === cloudTrim) return localNote;
  if (localTrim.includes(cloudTrim)) return localNote;
  if (cloudTrim.includes(localTrim)) return cloudNote;

  const separator = '\n---\n';
  const budget = MAX_NOTES_LENGTH - separator.length;
  const maxHalf = Math.floor(budget / 2);

  let combined: string;
  if (localTrim.length + cloudTrim.length <= budget) {
    combined = `${localTrim}${separator}${cloudTrim}`;
  } else if (localTrim.length <= maxHalf) {
    combined = `${localTrim}${separator}${safeSlice(cloudTrim, budget - localTrim.length)}`;
  } else if (cloudTrim.length <= maxHalf) {
    combined = `${safeSlice(localTrim, budget - cloudTrim.length)}${separator}${cloudTrim}`;
  } else {
    combined = `${safeSlice(localTrim, maxHalf)}${separator}${safeSlice(cloudTrim, budget - maxHalf)}`;
  }

  return sanitizeNotes(combined);
}

export function mergeStates(
  localState: GuideState,
  cloudState: GuideState,
): GuideState {
  const local = sanitizeState(localState);
  const cloud = sanitizeState(cloudState);

  const mergedCheckedRaw: Record<string, boolean> = {};
  for (const key of Object.keys(local.checked)) {
    mergedCheckedRaw[key] = true;
  }
  for (const key of Object.keys(cloud.checked)) {
    mergedCheckedRaw[key] = true;
  }

  const mergedNotes = mergeNoteStrings(local.notes, cloud.notes);
  const updatedAt = Date.now();

  return sanitizeState({
    schemaVersion: SCHEMA_VERSION,
    guideSlug: GUIDE_SLUG_ID,
    checked: sanitizeChecked(mergedCheckedRaw),
    preferences: { ...local.preferences },
    notes: mergedNotes,
    updatedAt,
  });
}

export type ConditionalWriteResult =
  | { status: 'saved'; hash: string }
  | { status: 'already-synced'; remoteHash: string | null }
  | {
      status: 'conflict';
      remoteState: GuideState;
      remoteHash: string | null;
    };

export function shouldDrainCloudWrite(
  currentHash: string,
  syncedHash: string | null,
  writePending: boolean,
): boolean {
  return currentHash !== syncedHash || writePending;
}

export function shouldPushLocalPreferences(
  wasDirty: boolean,
  hasUidRecord: boolean,
  localUpdatedAt: number,
  cloudUpdatedAt: number,
): boolean {
  return wasDirty || (hasUidRecord && localUpdatedAt > cloudUpdatedAt);
}

export type InitialCloudLoadResolution =
  | { action: 'adopt-cloud'; nextState: GuideState }
  | { action: 'adopt-and-push'; nextState: GuideState }
  | { action: 'push-local'; nextState: GuideState }
  | { action: 'conflict'; conflict: SyncConflict };

/**
 * Reconciles local state with an existing cloud document on initial sign-in/load.
 * Separating `progressDirtyBeforeLoad` from `prefDirtyBeforeLoad` guarantees that
 * toggling theme/spoiler/naming/grid while `getDoc` is in flight on a 0-progress device
 * adopts cloud progress while preserving & syncing the new preference toggle instead
 * of raising a bogus `0 vs. N` SyncConflictModal.
 */
export function resolveInitialCloudLoad(
  localNow: GuideState,
  cloudState: GuideState,
  progressDirtyBeforeLoad: boolean,
  prefDirtyBeforeLoad: boolean,
  hasUidRecord: boolean,
): InitialCloudLoadResolution {
  const localHas = hasMeaningfulProgress(localNow);
  const cloudHas = hasMeaningfulProgress(cloudState);

  if (!localHas && cloudHas && !progressDirtyBeforeLoad) {
    if (prefDirtyBeforeLoad) {
      const adoptedWithLocalPrefs = sanitizeState({
        ...cloudState,
        preferences: { ...localNow.preferences },
        updatedAt: Math.max(localNow.updatedAt, cloudState.updatedAt + 1),
      });
      return { action: 'adopt-and-push', nextState: adoptedWithLocalPrefs };
    }
    return { action: 'adopt-cloud', nextState: cloudState };
  }

  if (isSameProgress(localNow, cloudState)) {
    const anyDirty = progressDirtyBeforeLoad || prefDirtyBeforeLoad;
    if (
      !statesDiffer(localNow, cloudState) ||
      !shouldPushLocalPreferences(
        anyDirty,
        hasUidRecord,
        localNow.updatedAt,
        cloudState.updatedAt,
      )
    ) {
      return { action: 'adopt-cloud', nextState: cloudState };
    }
    return { action: 'push-local', nextState: localNow };
  }

  return {
    action: 'conflict',
    conflict: buildSyncConflict(localNow, cloudState),
  };
}

export interface WriteSessionOwner {
  readonly uid: string;
  readonly gen: number;
}

export interface MutableRefLike<T> {
  current: T;
}

export interface SessionScopedWriteLock {
  readonly inFlight: MutableRefLike<boolean>;
  readonly pending: MutableRefLike<boolean>;
  readonly activePromise: MutableRefLike<Promise<void> | null>;
  readonly activeOwner: MutableRefLike<WriteSessionOwner | null>;
}

export async function runSessionScopedWrite(
  lock: SessionScopedWriteLock,
  owner: WriteSessionOwner,
  canContinue: () => boolean,
  executeDrain: () => Promise<void>,
): Promise<void> {
  if (!canContinue()) {
    return;
  }

  while (lock.inFlight.current && lock.activePromise.current) {
    const activeOwner = lock.activeOwner.current;
    const activePromise = lock.activePromise.current;
    if (
      activeOwner &&
      activeOwner.uid === owner.uid &&
      activeOwner.gen === owner.gen &&
      activePromise
    ) {
      lock.pending.current = true;
      return activePromise;
    }

    if (activePromise) {
      await activePromise.catch(() => undefined);
    }

    if (!canContinue()) {
      return;
    }
  }

  if (!canContinue()) {
    return;
  }

  const slot: { promise: Promise<void> | null } = { promise: null };
  const promise = (async (): Promise<void> => {
    lock.inFlight.current = true;
    lock.activeOwner.current = owner;
    await Promise.resolve();
    try {
      if (!canContinue()) {
        return;
      }
      await executeDrain();
    } finally {
      if (lock.activePromise.current === slot.promise) {
        lock.inFlight.current = false;
        lock.activePromise.current = null;
        lock.activeOwner.current = null;
      }
    }
  })();

  slot.promise = promise;
  lock.activePromise.current = promise;
  return promise;
}

export interface DrainSingleFlightWritesOptions {
  canContinue: () => boolean;
  isStale: () => boolean;
  getState: () => GuideState;
  getLastSyncedHash: () => string | null;
  setLastSyncedHash: (hash: string | null) => void;
  consumeWritePending: () => void;
  isWritePending: () => boolean;
  writeConditional: (
    snapshot: GuideState,
    expectedRemoteHash: string | null,
  ) => Promise<ConditionalWriteResult>;
  onSyncing: () => void;
  onSynced: () => void;
  onConflict: (conflict: SyncConflict) => void;
  onError: (err: unknown) => void;
  maxPrefReconcileAttempts?: number;
}

export async function drainSingleFlightWrites(
  opts: DrainSingleFlightWritesOptions,
): Promise<void> {
  const maxPrefReconcileAttempts = opts.maxPrefReconcileAttempts ?? 2;
  let prefReconcileAttempts = 0;

  while (opts.canContinue()) {
    opts.consumeWritePending();
    const snapshot = opts.getState();
    const snapshotHash = hashState(snapshot);

    if (snapshotHash === opts.getLastSyncedHash()) {
      opts.onSynced();
      break;
    }

    opts.onSyncing();

    try {
      const result = await opts.writeConditional(
        snapshot,
        opts.getLastSyncedHash(),
      );

      if (opts.isStale()) {
        break;
      }

      if (result.status === 'conflict') {
        const latestState = opts.getState();
        const latestHash = hashState(latestState);
        if (latestHash === result.remoteHash) {
          opts.setLastSyncedHash(result.remoteHash);
          if (
            !shouldDrainCloudWrite(
              latestHash,
              result.remoteHash,
              opts.isWritePending(),
            )
          ) {
            opts.onSynced();
            break;
          }
          continue;
        }
        if (
          result.remoteHash !== null &&
          isSameProgress(latestState, result.remoteState) &&
          prefReconcileAttempts < maxPrefReconcileAttempts
        ) {
          prefReconcileAttempts += 1;
          opts.setLastSyncedHash(result.remoteHash);
          continue;
        }

        opts.setLastSyncedHash(result.remoteHash);
        opts.onConflict(buildSyncConflict(latestState, result.remoteState));
        break;
      }

      if (result.status === 'already-synced') {
        opts.setLastSyncedHash(result.remoteHash);
        if (
          !shouldDrainCloudWrite(
            hashState(opts.getState()),
            result.remoteHash,
            opts.isWritePending(),
          )
        ) {
          opts.onSynced();
          break;
        }
        continue;
      }

      opts.setLastSyncedHash(result.hash);
      if (
        !shouldDrainCloudWrite(
          hashState(opts.getState()),
          result.hash,
          opts.isWritePending(),
        )
      ) {
        opts.onSynced();
        break;
      }
    } catch (err) {
      if (opts.isStale()) {
        break;
      }
      opts.onError(err);
      break;
    }
  }
}
