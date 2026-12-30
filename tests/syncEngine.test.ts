import { describe, expect, it } from 'vitest';
import {
  createDefaultState,
  MAX_CHECKED_KEYS,
  MAX_NOTES_LENGTH,
  sanitizeState,
} from '../src/lib/storage';
import {
  buildSyncConflict,
  drainSingleFlightWrites,
  hashState,
  hasMeaningfulProgress,
  isSameProgress,
  mergeStates,
  resolveInitialCloudLoad,
  runSessionScopedWrite,
  shouldDrainCloudWrite,
  shouldPushLocalPreferences,
  statesDiffer,
  type ConditionalWriteResult,
  type SessionScopedWriteLock,
  type WriteSessionOwner,
} from '../src/lib/syncEngine';

describe('FFX syncEngine: initial cloud load, preference separation, single-flight writes & conflict resolution', () => {
  it('separates progressDirtyBeforeLoad from prefDirtyBeforeLoad during resolveInitialCloudLoad', () => {
    const cloudSave = sanitizeState({
      checked: {
        'step-01': true,
        'step-02': true,
        'cloister-besaid': true,
        'pickup-oaka-10001': true,
      },
      preferences: {
        theme: 'dark',
        spoilerSafe: true,
        namingPlatform: 'ps-steam',
        sphereGridMode: 'standard',
      },
      notes: 'Act 1 Besaid cleared cleanly',
      updatedAt: 4000,
    });

    // 1. Clean 0-progress device -> adopt-cloud directly
    const cleanLoad = resolveInitialCloudLoad(
      createDefaultState(),
      cloudSave,
      false,
      false,
      false,
    );
    expect(cleanLoad.action).toBe('adopt-cloud');
    if (cleanLoad.action === 'adopt-cloud') {
      expect(cleanLoad.nextState).toEqual(cloudSave);
    }

    // 2. Preference-only toggle while getDoc was in flight on 0-progress device ->
    //    adopt-and-push (keeps cloud progress + preserves local preferences, NO bogus conflict!)
    const localPrefOnly = sanitizeState({
      ...createDefaultState(),
      preferences: {
        theme: 'light',
        spoilerSafe: false,
        namingPlatform: 'xbox-switch',
        sphereGridMode: 'expert',
      },
      updatedAt: 3500,
    });
    const prefLoad = resolveInitialCloudLoad(
      localPrefOnly,
      cloudSave,
      false,
      true,
      false,
    );
    expect(prefLoad.action).toBe('adopt-and-push');
    if (prefLoad.action === 'adopt-and-push') {
      expect(prefLoad.nextState.checked).toEqual(cloudSave.checked);
      expect(prefLoad.nextState.notes).toBe(cloudSave.notes);
      expect(prefLoad.nextState.preferences).toEqual(localPrefOnly.preferences);
      expect(prefLoad.nextState.updatedAt).toBeGreaterThan(cloudSave.updatedAt);
    }

    // 3. Same progress + newer local UID preferences -> push-local (no conflict)
    const sameProgressNewerPrefs = sanitizeState({
      ...cloudSave,
      preferences: {
        ...cloudSave.preferences,
        namingPlatform: 'xbox-switch',
      },
      updatedAt: 9000,
    });
    const pushPrefRes = resolveInitialCloudLoad(
      sameProgressNewerPrefs,
      cloudSave,
      false,
      false,
      true,
    );
    expect(pushPrefRes.action).toBe('push-local');
    if (pushPrefRes.action === 'push-local') {
      expect(pushPrefRes.nextState).toEqual(sameProgressNewerPrefs);
    }

    // 4. Same progress + older local preferences without dirty flag -> adopt-cloud
    const sameProgressOlderPrefs = sanitizeState({
      ...cloudSave,
      preferences: {
        ...cloudSave.preferences,
        theme: 'light',
      },
      updatedAt: 2000,
    });
    const adoptPrefRes = resolveInitialCloudLoad(
      sameProgressOlderPrefs,
      cloudSave,
      false,
      false,
      true,
    );
    expect(adoptPrefRes.action).toBe('adopt-cloud');
    if (adoptPrefRes.action === 'adopt-cloud') {
      expect(adoptPrefRes.nextState).toEqual(cloudSave);
    }

    // 5. Divergent local progress -> conflict with sorted onlyLocalIds / onlyCloudIds
    const localProgress = sanitizeState({
      checked: { 'step-01': true, 'primer-19': true },
      preferences: localPrefOnly.preferences,
      notes: 'Local Al Bhed Home save',
      updatedAt: 6000,
    });
    const conflictLoad = resolveInitialCloudLoad(
      localProgress,
      cloudSave,
      true,
      false,
      true,
    );
    expect(conflictLoad.action).toBe('conflict');
    if (conflictLoad.action === 'conflict') {
      expect(conflictLoad.conflict.onlyLocalIds).toEqual(['primer-19']);
      expect(conflictLoad.conflict.onlyCloudIds).toEqual([
        'cloister-besaid',
        'pickup-oaka-10001',
        'step-02',
      ]);
    }
  });

  it('supports merge, keep-local, and keep-cloud conflict resolution snapshots and enforces bounds', () => {
    const local = sanitizeState({
      checked: {
        'step-13': true,
        'primer-19': true,
        'pickup-wantz-gagazet': true,
      },
      preferences: {
        theme: 'light',
        spoilerSafe: true,
        namingPlatform: 'xbox-switch',
        sphereGridMode: 'expert',
      },
      notes: 'Speak to Wantz on Gagazet',
      updatedAt: 5000,
    });
    const cloud = sanitizeState({
      checked: {
        'step-13': true,
        'primer-22': true,
        'crest-sun': true,
      },
      preferences: {
        theme: 'dark',
        spoilerSafe: false,
        namingPlatform: 'ps-steam',
        sphereGridMode: 'standard',
      },
      notes: 'Sun Crest collected before Dark Bahamut',
      updatedAt: 8000,
    });

    expect(statesDiffer(local, cloud)).toBe(true);
    expect(isSameProgress(local, cloud)).toBe(false);
    expect(hasMeaningfulProgress(local)).toBe(true);
    expect(hasMeaningfulProgress(createDefaultState())).toBe(false);

    const conflict = buildSyncConflict(local, cloud);
    expect(conflict.onlyLocalIds).toEqual([
      'pickup-wantz-gagazet',
      'primer-19',
    ]);
    expect(conflict.onlyCloudIds).toEqual(['crest-sun', 'primer-22']);

    // Keep-local snapshot retains exact local checked/notes/prefs
    expect(conflict.localState).toEqual(local);
    // Keep-cloud snapshot retains exact cloud checked/notes/prefs
    expect(conflict.cloudState).toEqual(cloud);

    // Merge resolution unions checked IDs, preserves local preferences, and joins distinct notes
    const merged = mergeStates(conflict.localState, conflict.cloudState);
    expect(merged.checked).toEqual({
      'step-13': true,
      'primer-19': true,
      'pickup-wantz-gagazet': true,
      'primer-22': true,
      'crest-sun': true,
    });
    expect(merged.preferences).toEqual(local.preferences);
    expect(merged.notes).toBe(
      'Speak to Wantz on Gagazet\n---\nSun Crest collected before Dark Bahamut',
    );
    expect(isSameProgress(merged, local)).toBe(false);
    expect(isSameProgress(merged, cloud)).toBe(false);

    // Substring deduplication on notes merge
    const dedupNoteMerge = mergeStates(
      sanitizeState({ ...local, notes: 'Grab Sun Crest before exiting' }),
      sanitizeState({ ...cloud, notes: 'Sun Crest' }),
    );
    expect(dedupNoteMerge.notes).toBe('Grab Sun Crest before exiting');

    // Enforces MAX_CHECKED_KEYS and MAX_NOTES_LENGTH on huge merges
    const bigA: Record<string, boolean> = {};
    const bigB: Record<string, boolean> = {};
    for (let i = 0; i < 1500; i += 1) {
      bigA[`local-${i}`] = true;
      bigB[`cloud-${i}`] = true;
    }
    const bigMerged = mergeStates(
      sanitizeState({ checked: bigA, notes: 'A'.repeat(6000) }),
      sanitizeState({ checked: bigB, notes: 'B'.repeat(6000) }),
    );
    expect(Object.keys(bigMerged.checked).length).toBeLessThanOrEqual(
      MAX_CHECKED_KEYS,
    );
    expect(bigMerged.notes.length).toBeLessThanOrEqual(MAX_NOTES_LENGTH);
  });

  it('evaluates shouldPushLocalPreferences & shouldDrainCloudWrite strictly', () => {
    expect(shouldPushLocalPreferences(true, false, 100, 9999)).toBe(true);
    expect(shouldPushLocalPreferences(false, false, 9999, 100)).toBe(false);
    expect(shouldPushLocalPreferences(false, true, 5000, 4000)).toBe(true);
    expect(shouldPushLocalPreferences(false, true, 4000, 4000)).toBe(false);
    expect(shouldPushLocalPreferences(false, true, 3000, 4000)).toBe(false);

    expect(shouldDrainCloudWrite('h1', 'h1', false)).toBe(false);
    expect(shouldDrainCloudWrite('h2', 'h1', false)).toBe(true);
    expect(shouldDrainCloudWrite('h1', 'h1', true)).toBe(true);
  });

  it('serializes writes across session switches and reconciles preference-only remote conflicts in drainSingleFlightWrites', async () => {
    const lock: SessionScopedWriteLock = {
      inFlight: { current: false },
      pending: { current: false },
      activePromise: { current: null },
      activeOwner: { current: null },
    };

    const events: string[] = [];
    let releaseA!: () => void;
    const gateA = new Promise<void>((resolve) => {
      releaseA = resolve;
    });

    const ownerA: WriteSessionOwner = { uid: 'uid-a', gen: 1 };
    const ownerB: WriteSessionOwner = { uid: 'uid-b', gen: 2 };

    const firstA = runSessionScopedWrite(
      lock,
      ownerA,
      () => true,
      async () => {
        events.push('A-start');
        await gateA;
        events.push('A-end');
      },
    );
    const secondA = runSessionScopedWrite(
      lock,
      ownerA,
      () => true,
      async () => {
        events.push('A-dup-must-not-run');
      },
    );

    await Promise.resolve();
    expect(lock.inFlight.current).toBe(true);
    expect(lock.pending.current).toBe(true);

    const firstB = runSessionScopedWrite(
      lock,
      ownerB,
      () => true,
      async () => {
        events.push('B-start');
      },
    );

    releaseA();
    await Promise.all([firstA, secondA, firstB]);
    expect(events).toEqual(['A-start', 'A-end', 'B-start']);
    expect(lock.inFlight.current).toBe(false);
    expect(lock.activeOwner.current).toBeNull();

    // Preference-only conflict auto-reconciles without firing onConflict;
    // true progress divergence fires onConflict cleanly
    const base = sanitizeState({
      checked: { 'step-01': true },
      preferences: {
        theme: 'dark',
        spoilerSafe: true,
        namingPlatform: 'ps-steam',
        sphereGridMode: 'standard',
      },
      updatedAt: 1000,
    });
    const localPrefEdit = sanitizeState({
      ...base,
      preferences: { ...base.preferences, theme: 'light' },
      updatedAt: 2000,
    });
    const remotePrefEdit = sanitizeState({
      ...base,
      preferences: { ...base.preferences, namingPlatform: 'xbox-switch' },
      updatedAt: 1500,
    });

    let currentState = localPrefEdit;
    let lastSyncedHash: string | null = hashState(base);
    let writePending = false;
    let attempts = 0;
    const statuses: string[] = [];

    await drainSingleFlightWrites({
      canContinue: () => true,
      isStale: () => false,
      getState: () => currentState,
      getLastSyncedHash: () => lastSyncedHash,
      setLastSyncedHash: (h) => {
        lastSyncedHash = h;
      },
      consumeWritePending: () => {
        writePending = false;
      },
      isWritePending: () => writePending,
      writeConditional: async (snapshot): Promise<ConditionalWriteResult> => {
        attempts += 1;
        if (attempts === 1) {
          return {
            status: 'conflict',
            remoteState: remotePrefEdit,
            remoteHash: hashState(remotePrefEdit),
          };
        }
        return { status: 'saved', hash: hashState(snapshot) };
      },
      onSyncing: () => statuses.push('syncing'),
      onSynced: () => statuses.push('synced'),
      onConflict: () => statuses.push('conflict'),
      onError: () => statuses.push('error'),
    });

    expect(attempts).toBe(2);
    expect(statuses).toEqual(['syncing', 'syncing', 'synced']);
    expect(lastSyncedHash).toBe(hashState(localPrefEdit));

    // True progress conflict triggers onConflict
    const remoteDivergent = sanitizeState({
      ...base,
      checked: { 'step-01': true, 'primer-22': true },
      updatedAt: 3000,
    });
    currentState = sanitizeState({
      ...base,
      checked: { 'step-01': true, 'primer-19': true },
      updatedAt: 3500,
    });
    let capturedConflictIds: string[] = [];
    await drainSingleFlightWrites({
      canContinue: () => true,
      isStale: () => false,
      getState: () => currentState,
      getLastSyncedHash: () => hashState(base),
      setLastSyncedHash: () => undefined,
      consumeWritePending: () => undefined,
      isWritePending: () => false,
      writeConditional: async () => ({
        status: 'conflict',
        remoteState: remoteDivergent,
        remoteHash: hashState(remoteDivergent),
      }),
      onSyncing: () => undefined,
      onSynced: () => undefined,
      onConflict: (c) => {
        capturedConflictIds = [...c.onlyLocalIds, ...c.onlyCloudIds];
      },
      onError: () => undefined,
    });
    expect(capturedConflictIds).toEqual(['primer-19', 'primer-22']);
  });
});
