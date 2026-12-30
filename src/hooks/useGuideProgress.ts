import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { DocumentData, FieldValue } from 'firebase/firestore/lite';
import {
  firebaseEnabled,
  GUIDE_SLUG,
  loadFirebaseClients,
  type FirebaseClients,
} from '../lib/firebase';
import {
  clearLocalState,
  createDefaultState,
  getScopedStorageKey,
  hasLocalStateRecord,
  isPlainRecord,
  isSafeCheckedKey,
  loadLocalState,
  MAX_CHECKED_KEYS,
  readLocalState,
  sanitizeNotes,
  sanitizePreferences,
  sanitizeState,
  saveLocalState,
  STORAGE_KEY,
  THEME_MIRROR_KEY,
} from '../lib/storage';
import {
  buildSyncConflict,
  drainSingleFlightWrites,
  hashState,
  hasMeaningfulProgress,
  isSameProgress,
  mergeStates,
  resolveInitialCloudLoad,
  runSessionScopedWrite,
  statesDiffer,
  type ConditionalWriteResult,
  type WriteSessionOwner,
} from '../lib/syncEngine';
import type {
  GuidePreferences,
  GuideState,
  SyncConflict,
  SyncStatus,
} from '../types/guide';
import { formatSyncError, useAuth } from './useAuth';

const SYNC_DEBOUNCE_MS = 800;
const MAX_VALID_TIMESTAMP_MS = 8_640_000_000_000_000;

function toSafeTimestamp(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return null;
  }
  const floored = Math.floor(value);
  if (!Number.isSafeInteger(floored) || floored > MAX_VALID_TIMESTAMP_MS) {
    return null;
  }
  return floored;
}

export function extractUpdatedAt(raw: Record<string, unknown>): number {
  const ts = raw.updatedAt;
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toMillis' in ts &&
    typeof ts.toMillis === 'function'
  ) {
    const serverMs = toSafeTimestamp(ts.toMillis());
    if (serverMs !== null) {
      return serverMs;
    }
  }
  const clientMs = toSafeTimestamp(raw.clientUpdatedAt);
  if (clientMs !== null) {
    return clientMs;
  }
  return toSafeTimestamp(ts) ?? 0;
}

export function buildResetGuideState(
  prev: GuideState,
  now = Date.now(),
): GuideState {
  return sanitizeState({
    ...createDefaultState(),
    preferences: { ...prev.preferences },
    notes: prev.notes,
    updatedAt: now,
  });
}

export function isExpectedSessionUid(
  expectedUid: string | null,
  activeUid: string | null,
): boolean {
  return expectedUid === activeUid;
}

export function readCrossTabGuideState(
  event: Pick<StorageEvent, 'key' | 'newValue'>,
  persistUid: string | null,
  activeUid: string | null,
): GuideState | null {
  const targetKey = getScopedStorageKey(persistUid);
  const isMatchingGuestFallback =
    persistUid === null && event.key === STORAGE_KEY;
  if (event.key !== targetKey && !isMatchingGuestFallback) {
    return null;
  }
  if (activeUid === null) return loadLocalState(persistUid);

  // A deleted cache is not an empty save. An earlier write event may also arrive after
  // sign-out cleanup removed the key; in both cases leave state to the auth transition.
  return event.newValue === null ? null : readLocalState(persistUid);
}

function parseCloudDoc(data: DocumentData | undefined): GuideState {
  if (!isPlainRecord(data)) {
    return createDefaultState();
  }
  return sanitizeState({
    ...data,
    updatedAt: extractUpdatedAt(data),
  });
}

function toCloudPayload(
  state: GuideState,
  makeServerTimestamp: () => FieldValue,
) {
  const clean = sanitizeState(state);
  return {
    schemaVersion: clean.schemaVersion,
    guideSlug: clean.guideSlug,
    checked: clean.checked,
    preferences: clean.preferences,
    notes: clean.notes,
    clientUpdatedAt: clean.updatedAt,
    updatedAt: makeServerTimestamp(),
  };
}

async function writeCloudConditional(
  clients: FirebaseClients,
  uid: string,
  nextState: GuideState,
  expectedRemoteHash: string | null,
): Promise<ConditionalWriteResult> {
  const { db: firestore, firestoreModule } = clients;
  const docRef = firestoreModule.doc(firestore, 'users', uid, 'guides', GUIDE_SLUG);
  const nextHash = hashState(nextState);

  return firestoreModule.runTransaction(firestore, async (tx) => {
    const snap = await tx.get(docRef);
    const remoteState = snap.exists() ? parseCloudDoc(snap.data()) : null;
    const remoteHash = remoteState ? hashState(remoteState) : null;

    if (remoteHash !== expectedRemoteHash) {
      if (remoteState && statesDiffer(nextState, remoteState)) {
        return {
          status: 'conflict' as const,
          remoteState,
          remoteHash,
        };
      }
      if (remoteState) {
        return {
          status: 'already-synced' as const,
          remoteHash,
        };
      }
    }

    tx.set(docRef, toCloudPayload(nextState, firestoreModule.serverTimestamp));
    return {
      status: 'saved' as const,
      hash: nextHash,
    };
  });
}

function createThemeSeededDefaultState(): GuideState {
  const base = createDefaultState();
  if (typeof window === 'undefined') return base;
  try {
    const mirroredTheme = window.localStorage.getItem(THEME_MIRROR_KEY);
    if (mirroredTheme === 'light' || mirroredTheme === 'dark') {
      return {
        ...base,
        preferences: {
          ...base.preferences,
          theme: mirroredTheme,
        },
      };
    }
  } catch {
    // Ignore restricted storage access
  }
  return base;
}

export function useGuideProgress(): {
  state: GuideState;
  user: User | null;
  firebaseEnabled: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  conflict: SyncConflict | null;
  resetNonce: number;
  toggleChecked: (id: string, value?: boolean) => void;
  setManyChecked: (ids: readonly string[], value: boolean) => void;
  updatePreferences: (patch: Partial<GuidePreferences>) => void;
  updateNotes: (notes: string) => void;
  replaceState: (next: GuideState, expectedUid: string | null) => boolean;
  resetProgress: (expectedUid: string | null) => boolean;
  resolveConflict: (choice: 'local' | 'cloud' | 'merge') => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  createAccount: (email: string, password: string) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  signOutUser: () => Promise<void>;
} {
  const [state, setState] = useState<GuideState>(() => {
    const base = hasLocalStateRecord(null)
      ? loadLocalState(null)
      : createThemeSeededDefaultState();
    // P1-3: Prevent Light <-> Dark flash on reload for signed-in users with a residual :guest cache
    if (firebaseEnabled && typeof window !== 'undefined') {
      try {
        const hasSessionHint =
          window.localStorage.getItem('ff10Guide.cloudSessionHint.v1') === '1' ||
          window.localStorage.getItem('ff-guides:sso') === '1';
        const mirrored = window.localStorage.getItem(THEME_MIRROR_KEY);
        if (hasSessionHint && (mirrored === 'light' || mirrored === 'dark')) {
          return {
            ...base,
            preferences: { ...base.preferences, theme: mirrored },
          };
        }
      } catch {
        // Ignore restricted storage access
      }
    }
    return base;
  });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    firebaseEnabled ? 'signed-out' : 'local-only',
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<SyncConflict | null>(null);
  const [resetNonce, setResetNonce] = useState(0);

  const stateRef = useRef<GuideState>(state);
  const authGenRef = useRef(0);
  const activeUidRef = useRef<string | null>(null);
  const persistUidRef = useRef<string | null>(null);
  const cloudReadyRef = useRef(false);
  const lastSyncedHashRef = useRef<string | null>(null);
  const progressDirtyBeforeCloudLoadRef = useRef(false);
  const prefDirtyBeforeCloudLoadRef = useRef(false);
  const pendingGuestMigrationRef = useRef(false);
  const conflictRef = useRef<SyncConflict | null>(null);
  const conflictGenRef = useRef(0);
  const resolvingConflictRef = useRef(false);

  const debounceTimerRef = useRef<number | null>(null);
  const writeInFlightRef = useRef(false);
  const writePendingRef = useRef(false);
  const activeWritePromiseRef = useRef<Promise<void> | null>(null);
  const activeWriteOwnerRef = useRef<WriteSessionOwner | null>(null);

  const clearDebounceTimer = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      if (typeof window !== 'undefined') {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = null;
    }
  }, []);

  const finishGuestMigration = useCallback(() => {
    if (!pendingGuestMigrationRef.current) return;
    pendingGuestMigrationRef.current = false;
    clearLocalState(null);
  }, []);

  const flushCloudWrite = useCallback(
    async (uid: string, gen: number): Promise<void> => {
      const canContinue = () =>
        firebaseEnabled &&
        Boolean(uid) &&
        gen === authGenRef.current &&
        activeUidRef.current === uid &&
        cloudReadyRef.current &&
        conflictRef.current === null;

      await runSessionScopedWrite(
        {
          inFlight: writeInFlightRef,
          pending: writePendingRef,
          activePromise: activeWritePromiseRef,
          activeOwner: activeWriteOwnerRef,
        },
        { uid, gen },
        canContinue,
        async () => {
          const clients = await loadFirebaseClients();
          if (!clients || !canContinue()) {
            return;
          }

          await drainSingleFlightWrites({
            canContinue,
            isStale: () =>
              gen !== authGenRef.current || activeUidRef.current !== uid,
            getState: () => stateRef.current,
            getLastSyncedHash: () => lastSyncedHashRef.current,
            setLastSyncedHash: (hash) => {
              lastSyncedHashRef.current = hash;
            },
            consumeWritePending: () => {
              writePendingRef.current = false;
            },
            isWritePending: () => writePendingRef.current,
            writeConditional: (snapshot, expectedRemoteHash) =>
              writeCloudConditional(clients, uid, snapshot, expectedRemoteHash),
            onSyncing: () => {
              setSyncStatus('syncing');
              setSyncError(null);
            },
            onSynced: () => {
              setSyncStatus('synced');
            },
            onConflict: (nextConflict) => {
              cloudReadyRef.current = false;
              conflictGenRef.current = gen;
              conflictRef.current = nextConflict;
              setConflict(nextConflict);
              setSyncStatus('conflict');
            },
            onError: (err) => {
              setSyncStatus('error');
              setSyncError(
                formatSyncError(
                  err,
                  'Could not save your progress to the cloud right now. Your progress is still saved on this device.',
                ),
              );
            },
          });
        },
      );
    },
    [],
  );

  const scheduleCloudSync = useCallback(() => {
    const uid = activeUidRef.current;
    if (
      !firebaseEnabled ||
      !uid ||
      !cloudReadyRef.current ||
      conflictRef.current !== null
    ) {
      return;
    }

    if (typeof window === 'undefined') return;
    const gen = authGenRef.current;
    clearDebounceTimer();
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void flushCloudWrite(uid, gen);
    }, SYNC_DEBOUNCE_MS);
  }, [clearDebounceTimer, flushCloudWrite]);

  const signingOutRef = useRef(false);

  const commitLocalState = useCallback(
    (next: GuideState, kind: 'progress' | 'preferences' = 'progress') => {
      if (signingOutRef.current) return;
      const clean = sanitizeState(next);
      stateRef.current = clean;
      setState(clean);

      // P4-01: Never persist authenticated edits/imports/notes into `:guest` storage
      // while a guest-migration cloud load is pending or failed; promote to `:uid:<uid>`.
      if (activeUidRef.current !== null && persistUidRef.current === null) {
        persistUidRef.current = activeUidRef.current;
      }
      saveLocalState(clean, persistUidRef.current);

      if (
        activeUidRef.current !== null &&
        !cloudReadyRef.current &&
        conflictRef.current === null
      ) {
        if (kind === 'preferences') {
          prefDirtyBeforeCloudLoadRef.current = true;
        } else {
          progressDirtyBeforeCloudLoadRef.current = true;
        }
      }

      scheduleCloudSync();
    },
    [scheduleCloudSync],
  );

  const handleAuthStateChange = useCallback(
    (nextUser: User | null, clients: FirebaseClients) => {
      // P4-02: Snapshot prior session sync cleanliness before resetting refs so
      // cross-tab / Shared Suite SSO sign-out or account switch scrubs per-UID cache.
      const priorUid = activeUidRef.current;
      const priorSyncedCleanly =
        priorUid !== null &&
        cloudReadyRef.current &&
        conflictRef.current === null &&
        ((lastSyncedHashRef.current !== null &&
          hashState(stateRef.current) === lastSyncedHashRef.current) ||
          (lastSyncedHashRef.current === null &&
            !hasMeaningfulProgress(stateRef.current) &&
            !progressDirtyBeforeCloudLoadRef.current &&
            !prefDirtyBeforeCloudLoadRef.current));

      if (
        priorUid &&
        (!nextUser || nextUser.uid !== priorUid) &&
        priorSyncedCleanly
      ) {
        clearLocalState(priorUid);
      }

      signingOutRef.current = false;
      const gen = ++authGenRef.current;
      clearDebounceTimer();
      writePendingRef.current = false;
      conflictRef.current = null;
      setConflict(null);
      setSyncError(null);
      cloudReadyRef.current = false;
      lastSyncedHashRef.current = null;
      progressDirtyBeforeCloudLoadRef.current = false;
      prefDirtyBeforeCloudLoadRef.current = false;

      if (!nextUser) {
        activeUidRef.current = null;
        persistUidRef.current = null;
        pendingGuestMigrationRef.current = false;
        const guestState = hasLocalStateRecord(null)
          ? loadLocalState(null)
          : createThemeSeededDefaultState();
        stateRef.current = guestState;
        setState(guestState);
        setSyncStatus('signed-out');
        return;
      }

      const uid = nextUser.uid;
      const prevUid = activeUidRef.current;
      activeUidRef.current = uid;
      setSyncStatus('syncing');

      const hasUidRecord = hasLocalStateRecord(uid);
      const uidCachedState = hasUidRecord
        ? loadLocalState(uid)
        : createThemeSeededDefaultState();
      const guestSnapshot =
        prevUid === null ? stateRef.current : createDefaultState();
      const guestHasProgress = hasMeaningfulProgress(guestSnapshot);
      const isGuestMigration =
        prevUid === null && !hasUidRecord && guestHasProgress;
      const localCandidate = hasUidRecord
        ? uidCachedState
        : isGuestMigration
          ? guestSnapshot
          : uidCachedState;

      pendingGuestMigrationRef.current = isGuestMigration;
      persistUidRef.current = isGuestMigration ? null : uid;
      stateRef.current = localCandidate;
      setState(localCandidate);

      const loadCloud = async () => {
        try {
          const { db: firestore, firestoreModule } = clients;
          const docRef = firestoreModule.doc(
            firestore,
            'users',
            uid,
            'guides',
            GUIDE_SLUG,
          );
          const snap = await firestoreModule.getDoc(docRef);
          if (gen !== authGenRef.current || activeUidRef.current !== uid) {
            return;
          }

          const localNow = stateRef.current;
          const localHas = hasMeaningfulProgress(localNow);
          const progressWasDirty = progressDirtyBeforeCloudLoadRef.current;
          const prefWasDirty = prefDirtyBeforeCloudLoadRef.current;
          progressDirtyBeforeCloudLoadRef.current = false;
          prefDirtyBeforeCloudLoadRef.current = false;

          if (!snap.exists()) {
            lastSyncedHashRef.current = null;
            persistUidRef.current = uid;
            finishGuestMigration();
            saveLocalState(localNow, uid);
            cloudReadyRef.current = true;

            if (localHas || hasUidRecord || progressWasDirty || prefWasDirty) {
              await flushCloudWrite(uid, gen);
            } else {
              setSyncStatus('synced');
            }
            return;
          }

          const cloudState = parseCloudDoc(snap.data());
          const cloudHash = hashState(cloudState);
          lastSyncedHashRef.current = cloudHash;

          const resolution = resolveInitialCloudLoad(
            localNow,
            cloudState,
            progressWasDirty,
            prefWasDirty,
            hasUidRecord,
          );

          if (resolution.action === 'adopt-cloud') {
            persistUidRef.current = uid;
            finishGuestMigration();
            stateRef.current = resolution.nextState;
            saveLocalState(resolution.nextState, uid);
            setState(resolution.nextState);
            cloudReadyRef.current = true;
            setSyncStatus('synced');
            return;
          }

          if (
            resolution.action === 'adopt-and-push' ||
            resolution.action === 'push-local'
          ) {
            persistUidRef.current = uid;
            finishGuestMigration();
            stateRef.current = resolution.nextState;
            saveLocalState(resolution.nextState, uid);
            setState(resolution.nextState);
            cloudReadyRef.current = true;
            await flushCloudWrite(uid, gen);
            return;
          }

          cloudReadyRef.current = false;
          conflictGenRef.current = gen;
          conflictRef.current = resolution.conflict;
          setConflict(resolution.conflict);
          setSyncStatus('conflict');
        } catch (err) {
          if (gen !== authGenRef.current || activeUidRef.current !== uid) {
            return;
          }
          cloudReadyRef.current = false;
          setSyncStatus('error');
          setSyncError(
            formatSyncError(
              err,
              'Could not reach cloud sync right now. Your progress is still saved on this device.',
            ),
          );
        }
      };

      void loadCloud();
    },
    [clearDebounceTimer, finishGuestMigration, flushCloudWrite],
  );

  const handleBeforeSignOut = useCallback(async () => {
    clearDebounceTimer();
    const uid = activeUidRef.current;
    const gen = authGenRef.current;
    if (uid && cloudReadyRef.current && conflictRef.current === null) {
      await flushCloudWrite(uid, gen).catch(() => undefined);
      if (gen === authGenRef.current && activeUidRef.current === uid) {
        const syncedCleanly =
          (lastSyncedHashRef.current !== null &&
            hashState(stateRef.current) === lastSyncedHashRef.current) ||
          (lastSyncedHashRef.current === null &&
            !hasMeaningfulProgress(stateRef.current) &&
            !progressDirtyBeforeCloudLoadRef.current &&
            !prefDirtyBeforeCloudLoadRef.current);
        if (syncedCleanly) {
          signingOutRef.current = true;
          clearLocalState(uid);
        }
      }
    }
  }, [clearDebounceTimer, flushCloudWrite]);

  const handleBootError = useCallback((err: unknown) => {
    setSyncStatus('error');
    setSyncError(
      formatSyncError(
        err,
        'Could not reach cloud sync right now. Your progress is still saved on this device.',
      ),
    );
  }, []);

  const auth = useAuth({
    onAuthStateChange: handleAuthStateChange,
    onBootError: handleBootError,
    beforeSignOut: handleBeforeSignOut,
  });

  useEffect(() => {
    return () => {
      authGenRef.current += 1;
      clearDebounceTimer();
    };
  }, [clearDebounceTimer]);

  // Cross-tab local storage synchronization for guide progress only (never touches companion store).
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.addEventListener !== 'function'
    ) {
      return;
    }

    const onStorage = (event: StorageEvent) => {
      const reloaded = readCrossTabGuideState(
        event,
        persistUidRef.current,
        activeUidRef.current,
      );
      if (!reloaded || !statesDiffer(stateRef.current, reloaded)) return;
      stateRef.current = reloaded;
      setState(reloaded);
    };

    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const toggleChecked = useCallback(
    (id: string, value?: boolean) => {
      if (!isSafeCheckedKey(id)) return;
      const prev = stateRef.current;
      const currentlyChecked = Boolean(prev.checked[id]);
      const nextValue = value !== undefined ? Boolean(value) : !currentlyChecked;
      if (nextValue === currentlyChecked) return;

      const nextChecked: Record<string, boolean> = { ...prev.checked };
      if (nextValue) {
        if (Object.keys(nextChecked).length >= MAX_CHECKED_KEYS) return;
        nextChecked[id] = true;
      } else {
        delete nextChecked[id];
      }

      commitLocalState({
        ...prev,
        checked: nextChecked,
        updatedAt: Date.now(),
      });
    },
    [commitLocalState],
  );

  const setManyChecked = useCallback(
    (ids: readonly string[], value: boolean) => {
      const prev = stateRef.current;
      const nextChecked: Record<string, boolean> = { ...prev.checked };
      let changed = false;
      let count = Object.keys(nextChecked).length;

      for (const id of ids) {
        if (!isSafeCheckedKey(id)) continue;
        const currentlyChecked = Boolean(nextChecked[id]);
        if (value && !currentlyChecked) {
          if (count >= MAX_CHECKED_KEYS) break;
          nextChecked[id] = true;
          count += 1;
          changed = true;
        } else if (!value && currentlyChecked) {
          delete nextChecked[id];
          count -= 1;
          changed = true;
        }
      }

      if (!changed) return;

      commitLocalState({
        ...prev,
        checked: nextChecked,
        updatedAt: Date.now(),
      });
    },
    [commitLocalState],
  );

  const updatePreferences = useCallback(
    (patch: Partial<GuidePreferences>) => {
      const prev = stateRef.current;
      const nextPrefs = sanitizePreferences({
        ...prev.preferences,
        ...patch,
      });

      if (
        nextPrefs.theme === prev.preferences.theme &&
        nextPrefs.spoilerSafe === prev.preferences.spoilerSafe &&
        nextPrefs.namingPlatform === prev.preferences.namingPlatform &&
        nextPrefs.sphereGridMode === prev.preferences.sphereGridMode
      ) {
        return;
      }

      commitLocalState(
        {
          ...prev,
          preferences: nextPrefs,
          updatedAt: Date.now(),
        },
        'preferences',
      );
    },
    [commitLocalState],
  );

  const updateNotes = useCallback(
    (notes: string) => {
      const prev = stateRef.current;
      const cleanNotes = sanitizeNotes(notes);
      if (cleanNotes === prev.notes) return;

      commitLocalState({
        ...prev,
        notes: cleanNotes,
        updatedAt: Date.now(),
      });
    },
    [commitLocalState],
  );

  const replaceState = useCallback(
    (next: GuideState, expectedUid: string | null): boolean => {
      if (
        !isExpectedSessionUid(expectedUid, activeUidRef.current) ||
        conflictRef.current !== null ||
        signingOutRef.current
      ) {
        return false;
      }
      const clean = sanitizeState(next);
      commitLocalState({
        ...clean,
        updatedAt: Date.now(),
      });
      return true;
    },
    [commitLocalState],
  );

  const resetProgress = useCallback(
    (expectedUid: string | null): boolean => {
      if (
        !isExpectedSessionUid(expectedUid, activeUidRef.current) ||
        conflictRef.current !== null ||
        signingOutRef.current
      ) {
        return false;
      }
      const prev = stateRef.current;
      setResetNonce((prevNonce) => prevNonce + 1);
      commitLocalState(buildResetGuideState(prev));
      return true;
    },
    [commitLocalState],
  );

  const resolveConflict = useCallback(
    async (choice: 'local' | 'cloud' | 'merge'): Promise<void> => {
      const activeConflict = conflictRef.current;
      const uid = activeUidRef.current;
      const gen = authGenRef.current;

      if (
        !activeConflict ||
        !uid ||
        !firebaseEnabled ||
        resolvingConflictRef.current ||
        conflictGenRef.current !== gen
      ) {
        return;
      }

      resolvingConflictRef.current = true;
      clearDebounceTimer();

      try {
        if (choice === 'cloud') {
          const cloudChosen = sanitizeState(activeConflict.cloudState);
          persistUidRef.current = uid;
          finishGuestMigration();
          stateRef.current = cloudChosen;
          saveLocalState(cloudChosen, uid);
          setState(cloudChosen);
          lastSyncedHashRef.current = hashState(cloudChosen);
          conflictRef.current = null;
          setConflict(null);
          cloudReadyRef.current = true;
          setSyncError(null);
          setSyncStatus('synced');
          return;
        }

        const clients = await loadFirebaseClients();
        if (
          !clients ||
          gen !== authGenRef.current ||
          activeUidRef.current !== uid
        ) {
          return;
        }

        const chosenState =
          choice === 'merge'
            ? mergeStates(activeConflict.localState, activeConflict.cloudState)
            : sanitizeState({
                ...activeConflict.localState,
                updatedAt: Date.now(),
              });

        setSyncStatus('syncing');
        setSyncError(null);

        let result = await writeCloudConditional(
          clients,
          uid,
          chosenState,
          lastSyncedHashRef.current,
        );

        if (gen !== authGenRef.current || activeUidRef.current !== uid) {
          return;
        }

        if (
          result.status === 'conflict' &&
          result.remoteHash !== null &&
          isSameProgress(chosenState, result.remoteState)
        ) {
          lastSyncedHashRef.current = result.remoteHash;
          result = await writeCloudConditional(
            clients,
            uid,
            chosenState,
            result.remoteHash,
          );
          if (gen !== authGenRef.current || activeUidRef.current !== uid) {
            return;
          }
        }

        if (result.status === 'conflict') {
          lastSyncedHashRef.current = result.remoteHash;
          const refreshed = buildSyncConflict(chosenState, result.remoteState);
          conflictGenRef.current = gen;
          conflictRef.current = refreshed;
          setConflict(refreshed);
          setSyncStatus('conflict');
          return;
        }

        const syncedHash =
          result.status === 'saved' ? result.hash : result.remoteHash;

        persistUidRef.current = uid;
        finishGuestMigration();
        stateRef.current = chosenState;
        saveLocalState(chosenState, uid);
        setState(chosenState);
        lastSyncedHashRef.current = syncedHash;
        conflictRef.current = null;
        setConflict(null);
        cloudReadyRef.current = true;
        setSyncError(null);
        setSyncStatus('synced');
      } catch (err) {
        if (gen !== authGenRef.current || activeUidRef.current !== uid) {
          return;
        }
        setSyncStatus('error');
        setSyncError(
          formatSyncError(
            err,
            'Could not resolve the sync conflict right now. Please try again.',
          ),
        );
      } finally {
        resolvingConflictRef.current = false;
      }
    },
    [clearDebounceTimer, finishGuestMigration],
  );

  return {
    state,
    user: auth.user,
    firebaseEnabled: auth.firebaseEnabled,
    syncStatus,
    syncError: syncError ?? auth.authError,
    conflict,
    resetNonce,
    toggleChecked,
    setManyChecked,
    updatePreferences,
    updateNotes,
    replaceState,
    resetProgress,
    resolveConflict,
    signInWithGoogle: auth.signInWithGoogle,
    signInWithEmail: auth.signInWithEmail,
    createAccount: auth.createAccount,
    sendResetEmail: auth.sendResetEmail,
    signOutUser: async () => {
      try {
        await auth.signOutUser();
      } catch (err) {
        signingOutRef.current = false;
        throw err;
      }
    },
  };
}
