import type { CompanionState, PlaystyleMode } from '../types/guide';
import { isPlainRecord, safeSlice } from './storage';

export const COMPANION_STORAGE_KEY = 'ff-guides:companion:ff10';
export const COMPANION_KEY = COMPANION_STORAGE_KEY;

const MAX_COMPANION_TEXT_LENGTH = 120;
const MAX_VALID_TIMESTAMP_MS = 8_640_000_000_000_000;

// Strips C0/C1 control characters and Unicode BiDi override/isolate marks.
const CONTROL_AND_BIDI_PATTERN =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u001F\u007F-\u009F\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

export const DEFAULT_COMPANION: CompanionState = Object.freeze({
  playstyle: '100%',
  focusMode: false,
  currentLabel: '',
  nextCutoff: '',
  updatedAt: 0,
});

const listeners = new Set<() => void>();
let storageListenerAttached = false;
let fallbackState: CompanionState | null = null;

function isSafeTimestamp(value: unknown): value is number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return false;
  }
  const floored = Math.floor(value);
  return Number.isSafeInteger(floored) && floored <= MAX_VALID_TIMESTAMP_MS;
}

export function isPlaystyleMode(value: unknown): value is PlaystyleMode {
  return value === 'story' || value === 'platinum' || value === '100%';
}

export function sanitizeCompanionText(value: unknown): string {
  if (typeof value !== 'string') return '';
  const stripped = value.replace(CONTROL_AND_BIDI_PATTERN, '').trim();
  return safeSlice(stripped, MAX_COMPANION_TEXT_LENGTH);
}

function sanitizeCompanionState(input: unknown): CompanionState {
  if (!isPlainRecord(input)) {
    return { ...DEFAULT_COMPANION };
  }

  return {
    playstyle: isPlaystyleMode(input.playstyle)
      ? input.playstyle
      : DEFAULT_COMPANION.playstyle,
    focusMode:
      typeof input.focusMode === 'boolean'
        ? input.focusMode
        : DEFAULT_COMPANION.focusMode,
    currentLabel: sanitizeCompanionText(input.currentLabel),
    nextCutoff: sanitizeCompanionText(input.nextCutoff),
    updatedAt: isSafeTimestamp(input.updatedAt) ? Math.floor(input.updatedAt) : 0,
  };
}

function getSafeStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function notifyListeners(): void {
  for (const listener of [...listeners]) {
    listener();
  }
}

function handleStorageEvent(event: StorageEvent): void {
  if (event.key !== COMPANION_STORAGE_KEY && event.key !== null) return;
  fallbackState = null;
  notifyListeners();
}

function ensureStorageListener(): void {
  if (
    storageListenerAttached ||
    typeof window === 'undefined' ||
    typeof window.addEventListener !== 'function'
  ) {
    return;
  }
  window.addEventListener('storage', handleStorageEvent);
  storageListenerAttached = true;
}

function detachStorageListenerIfUnused(): void {
  if (
    !storageListenerAttached ||
    listeners.size > 0 ||
    typeof window === 'undefined' ||
    typeof window.removeEventListener !== 'function'
  ) {
    return;
  }
  window.removeEventListener('storage', handleStorageEvent);
  storageListenerAttached = false;
}

export function loadCompanionState(): CompanionState {
  if (fallbackState !== null) {
    return { ...fallbackState };
  }

  const storage = getSafeStorage();
  if (!storage) {
    return { ...DEFAULT_COMPANION };
  }

  let raw: string | null;
  try {
    raw = storage.getItem(COMPANION_STORAGE_KEY);
  } catch {
    return { ...DEFAULT_COMPANION };
  }

  if (raw === null) {
    return { ...DEFAULT_COMPANION };
  }

  try {
    return sanitizeCompanionState(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_COMPANION };
  }
}

export function updateCompanion(patch: Partial<CompanionState>): CompanionState {
  const current = loadCompanionState();
  const next = sanitizeCompanionState({
    ...current,
    ...patch,
    updatedAt: isSafeTimestamp(patch.updatedAt) ? patch.updatedAt : Date.now(),
  });

  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.setItem(COMPANION_STORAGE_KEY, JSON.stringify(next));
      fallbackState = null;
    } catch {
      fallbackState = next;
    }
  } else {
    fallbackState = next;
  }

  notifyListeners();
  return next;
}

export function subscribeCompanion(listener: () => void): () => void {
  listeners.add(listener);
  ensureStorageListener();

  return () => {
    listeners.delete(listener);
    detachStorageListenerIfUnused();
  };
}
