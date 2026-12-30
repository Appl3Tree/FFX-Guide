import type {
  GuidePreferences,
  GuideState,
  GuideTheme,
  NamingPlatform,
  SphereGridMode,
} from '../types/guide';

export const STORAGE_KEY = 'ff10Guide.state.v2';
export const THEME_MIRROR_KEY = 'ff10Guide.theme.v1';
export const MAX_CHECKED_KEYS = 2000;
// Must stay 1:1 with firestore.rules validCheckedKeys (`^[a-z0-9][a-z0-9_-]{0,63}$`, joined <= 64000).
export const MAX_CHECKED_JOINED_CHARS = 64_000;
export const MAX_NOTES_LENGTH = 8000;

export const GUIDE_SLUG_ID = 'ff10' as const;
export const SCHEMA_VERSION = 2 as const;
const MAX_KEY_LENGTH = 64;

export const FORBIDDEN_KEYS: Readonly<Record<string, true>> = Object.assign(
  Object.create(null) as Record<string, true>,
  {
    ['__proto__']: true,
    constructor: true,
    prototype: true,
  },
);

const OBJECT_PROTO_KEYS_LOWER: Readonly<Record<string, true>> = (() => {
  const map = Object.create(null) as Record<string, true>;
  for (const prop of Object.getOwnPropertyNames(Object.prototype)) {
    map[prop.toLowerCase()] = true;
  }
  return map;
})();

const DUNDER_KEY_PATTERN = /^__.*__$/;
const SAFE_KEY_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const MAX_VALID_TIMESTAMP_MS = 8_640_000_000_000_000;

// Strips C0/C1 control characters (preserving \t, \n, \r), DEL, and Unicode BiDi override/isolate marks.
const UNSAFE_NOTE_CHARS_PATTERN =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

const DEFAULT_PREFERENCES: Readonly<GuidePreferences> = Object.freeze({
  theme: 'dark',
  spoilerSafe: true,
  namingPlatform: 'ps-steam',
  sphereGridMode: 'standard',
});

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function isForbiddenPropertyName(key: string): boolean {
  const lower = key.toLowerCase();
  return (
    FORBIDDEN_KEYS[lower] === true ||
    OBJECT_PROTO_KEYS_LOWER[lower] === true ||
    DUNDER_KEY_PATTERN.test(key) ||
    key in Object.prototype
  );
}

export function isSafeCheckedKey(key: unknown): key is string {
  if (typeof key !== 'string' || key.length === 0 || key.length > MAX_KEY_LENGTH) {
    return false;
  }
  if (isForbiddenPropertyName(key)) {
    return false;
  }
  return SAFE_KEY_PATTERN.test(key);
}

export function safeSlice(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  if (maxLen <= 0) return '';
  const lastCode = text.charCodeAt(maxLen - 1);
  if (lastCode >= 0xd800 && lastCode <= 0xdbff) {
    return text.slice(0, maxLen - 1);
  }
  return text.slice(0, maxLen);
}

export function sanitizeNotes(input: unknown): string {
  if (typeof input !== 'string') return '';
  return safeSlice(input.replace(UNSAFE_NOTE_CHARS_PATTERN, ''), MAX_NOTES_LENGTH);
}

export function sanitizePreferences(input: unknown): GuidePreferences {
  if (!isPlainRecord(input)) {
    return { ...DEFAULT_PREFERENCES };
  }
  const theme: GuideTheme =
    input.theme === 'light' || input.theme === 'dark'
      ? input.theme
      : DEFAULT_PREFERENCES.theme;
  const spoilerSafe =
    typeof input.spoilerSafe === 'boolean'
      ? input.spoilerSafe
      : DEFAULT_PREFERENCES.spoilerSafe;
  const namingPlatform: NamingPlatform =
    input.namingPlatform === 'ps-steam' || input.namingPlatform === 'xbox-switch'
      ? input.namingPlatform
      : DEFAULT_PREFERENCES.namingPlatform;
  const sphereGridMode: SphereGridMode =
    input.sphereGridMode === 'standard' || input.sphereGridMode === 'expert'
      ? input.sphereGridMode
      : DEFAULT_PREFERENCES.sphereGridMode;

  return { theme, spoilerSafe, namingPlatform, sphereGridMode };
}

function sanitizeUpdatedAt(input: unknown): number {
  if (typeof input !== 'number' || !Number.isFinite(input) || input < 0) {
    return 0;
  }
  const floored = Math.floor(input);
  if (!Number.isSafeInteger(floored) || floored > MAX_VALID_TIMESTAMP_MS) {
    return 0;
  }
  return floored;
}

export function createDefaultState(): GuideState {
  return {
    schemaVersion: SCHEMA_VERSION,
    guideSlug: GUIDE_SLUG_ID,
    checked: {},
    preferences: { ...DEFAULT_PREFERENCES },
    notes: '',
    updatedAt: 0,
  };
}

export function sanitizeChecked(input: unknown): Record<string, boolean> {
  const result: Record<string, boolean> = {};
  let count = 0;
  let joinedLength = 0;

  const tryInsert = (key: string): boolean => {
    if (!isSafeCheckedKey(key)) return true;
    if (Object.prototype.hasOwnProperty.call(result, key)) return true;
    if (count >= MAX_CHECKED_KEYS) return false;
    const nextJoined = count === 0 ? key.length : joinedLength + 1 + key.length;
    if (nextJoined > MAX_CHECKED_JOINED_CHARS) return false;
    Object.defineProperty(result, key, {
      value: true,
      enumerable: true,
      writable: true,
      configurable: true,
    });
    count += 1;
    joinedLength = nextJoined;
    return true;
  };

  if (Array.isArray(input)) {
    for (const item of input) {
      if (typeof item !== 'string') continue;
      if (!tryInsert(item)) break;
    }
    return result;
  }

  if (!isPlainRecord(input)) {
    return result;
  }

  for (const key of Object.keys(input)) {
    if (input[key] !== true) continue;
    if (!tryInsert(key)) break;
  }

  return result;
}

export function sanitizeState(input: unknown): GuideState {
  if (!isPlainRecord(input)) {
    return createDefaultState();
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    guideSlug: GUIDE_SLUG_ID,
    checked: sanitizeChecked(input.checked),
    preferences: sanitizePreferences(input.preferences),
    notes: sanitizeNotes(input.notes),
    updatedAt: sanitizeUpdatedAt(input.updatedAt),
  };
}

export function getScopedStorageKey(uid?: string | null): string {
  const trimmedUid = typeof uid === 'string' ? uid.trim() : '';
  return trimmedUid ? `${STORAGE_KEY}:uid:${trimmedUid}` : `${STORAGE_KEY}:guest`;
}

function getSafeLocalStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function hasLocalStateRecord(uid?: string | null): boolean {
  const storage = getSafeLocalStorage();
  if (!storage) return false;
  try {
    const trimmedUid = typeof uid === 'string' ? uid.trim() : '';
    if (storage.getItem(getScopedStorageKey(trimmedUid || null)) !== null) {
      return true;
    }
    if (!trimmedUid) {
      return storage.getItem(STORAGE_KEY) !== null;
    }
    return false;
  } catch {
    return false;
  }
}

export function clearLocalState(uid?: string | null): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    const trimmedUid = typeof uid === 'string' ? uid.trim() : '';
    storage.removeItem(getScopedStorageKey(trimmedUid || null));
    if (!trimmedUid) {
      storage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage removal errors
  }
}

export function readLocalState(uid?: string | null): GuideState | null {
  const storage = getSafeLocalStorage();
  if (!storage) return null;

  const trimmedUid = typeof uid === 'string' ? uid.trim() : '';
  const scopedKey = getScopedStorageKey(trimmedUid || null);

  try {
    const raw = storage.getItem(scopedKey);
    if (raw !== null) {
      return sanitizeState(JSON.parse(raw));
    }
    if (!trimmedUid) {
      const legacyRaw = storage.getItem(STORAGE_KEY);
      if (legacyRaw !== null) {
        return sanitizeState(JSON.parse(legacyRaw));
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function loadLocalState(uid?: string | null): GuideState {
  return readLocalState(uid) ?? createDefaultState();
}

export function saveLocalState(state: GuideState, uid?: string | null): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;

  const clean = sanitizeState(state);
  const scopedKey = getScopedStorageKey(uid);

  try {
    storage.setItem(scopedKey, JSON.stringify(clean));
    storage.setItem(THEME_MIRROR_KEY, clean.preferences.theme);
  } catch {
    // Ignore storage quota or restricted-mode errors
  }
}
