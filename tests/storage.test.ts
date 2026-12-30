import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  exceedsUtf8ByteLimit,
  exportBackupJson,
  MAX_BACKUP_BYTES,
  parseBackupJson,
} from '../src/lib/backup';
import {
  COMPANION_STORAGE_KEY,
  DEFAULT_COMPANION,
  loadCompanionState,
  sanitizeCompanionText,
  subscribeCompanion,
  updateCompanion,
} from '../src/lib/companionStorage';
import {
  firebaseEnabled,
  GUIDE_SLUG,
  loadFirebaseClients,
} from '../src/lib/firebase';
import { firebaseAuthOrigin } from '../src/lib/firebaseAuthDomain';
import {
  clearLocalState,
  createDefaultState,
  FORBIDDEN_KEYS,
  getScopedStorageKey,
  GUIDE_SLUG_ID,
  hasLocalStateRecord,
  loadLocalState,
  MAX_CHECKED_JOINED_CHARS,
  MAX_CHECKED_KEYS,
  MAX_NOTES_LENGTH,
  readLocalState,
  sanitizeChecked,
  sanitizeNotes,
  sanitizePreferences,
  sanitizeState,
  saveLocalState,
  SCHEMA_VERSION,
  STORAGE_KEY,
  THEME_MIRROR_KEY,
} from '../src/lib/storage';

class MemoryStorage implements Storage {
  private readonly store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? (this.store.get(key) ?? null) : null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

let originalWindowDescriptor: PropertyDescriptor | undefined;
let mockStorage: MemoryStorage;

function installMockWindow(storage: Storage | (() => Storage)): void {
  const mockWin: Record<string, unknown> = {};
  if (typeof storage === 'function') {
    Object.defineProperty(mockWin, 'localStorage', {
      configurable: true,
      get: storage,
    });
  } else {
    Object.defineProperty(mockWin, 'localStorage', {
      configurable: true,
      value: storage,
    });
  }
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: mockWin,
  });
}

describe('FFX firebaseAuthOrigin & local-only defaults', () => {
  it('validates authDomain hostnames and blocks CSP injection payloads and IP literals', () => {
    expect(firebaseAuthOrigin('ff10-guide.firebaseapp.com')).toBe(
      'https://ff10-guide.firebaseapp.com',
    );
    expect(firebaseAuthOrigin('  FF10-Guide.FirebaseApp.COM  ')).toBe(
      'https://ff10-guide.firebaseapp.com',
    );
    expect(firebaseAuthOrigin('')).toBeNull();
    expect(firebaseAuthOrigin('localhost')).toBeNull();
    expect(firebaseAuthOrigin('127.0.0.1')).toBeNull();
    expect(firebaseAuthOrigin('https://ff10-guide.firebaseapp.com')).toBeNull();
    expect(
      firebaseAuthOrigin('ff10.firebaseapp.com; script-src https://evil.test'),
    ).toBeNull();
    expect(firebaseAuthOrigin('ff10.firebaseapp.com/path')).toBeNull();
    expect(firebaseAuthOrigin('ff10.firebaseapp.com:443')).toBeNull();
  });

  it('defaults to safe local-only mode without loading Firebase SDK', async () => {
    expect(GUIDE_SLUG).toBe('ff10');
    expect(GUIDE_SLUG_ID).toBe('ff10');
    expect(SCHEMA_VERSION).toBe(2);
    expect(firebaseEnabled).toBe(false);
    expect(await loadFirebaseClients()).toBeNull();
  });
});

describe('FFX storage scoping, theme mirror, notes sanitization & backup round-trip', () => {
  beforeEach(() => {
    originalWindowDescriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      'window',
    );
    mockStorage = new MemoryStorage();
    installMockWindow(mockStorage);
  });

  afterEach(() => {
    if (originalWindowDescriptor) {
      Object.defineProperty(globalThis, 'window', originalWindowDescriptor);
    } else {
      Reflect.deleteProperty(globalThis, 'window');
    }
  });

  it('uses ff10Guide.state.v2 defaults (dark theme, spoilerSafe ON, ps-steam, standard grid)', () => {
    expect(STORAGE_KEY).toBe('ff10Guide.state.v2');
    expect(THEME_MIRROR_KEY).toBe('ff10Guide.theme.v1');
    expect(MAX_BACKUP_BYTES).toBe(1_048_576);
    expect(MAX_CHECKED_KEYS).toBe(2000);
    expect(MAX_CHECKED_JOINED_CHARS).toBe(64_000);
    expect(MAX_NOTES_LENGTH).toBe(8000);

    expect(createDefaultState()).toEqual({
      schemaVersion: 2,
      guideSlug: 'ff10',
      checked: {},
      preferences: {
        theme: 'dark',
        spoilerSafe: true,
        namingPlatform: 'ps-steam',
        sphereGridMode: 'standard',
      },
      notes: '',
      updatedAt: 0,
    });
  });

  it('isolates guest vs per-UID storage keys, reads legacy guest fallback, and updates theme mirror', () => {
    const guestState = sanitizeState({
      checked: {
        'step-02': true,
        'primer-19': true,
        'crest-sun': true,
      },
      preferences: {
        theme: 'light',
        spoilerSafe: false,
        namingPlatform: 'xbox-switch',
        sphereGridMode: 'expert',
      },
      notes: 'Grab Sun Crest before leaving Zanarkand Dome!',
      updatedAt: 1_700_000_000_000,
    });

    expect(getScopedStorageKey(null)).toBe('ff10Guide.state.v2:guest');
    expect(getScopedStorageKey('   ')).toBe('ff10Guide.state.v2:guest');
    expect(getScopedStorageKey(' uid_spira_1 ')).toBe(
      'ff10Guide.state.v2:uid:uid_spira_1',
    );
    expect(hasLocalStateRecord(null)).toBe(false);

    saveLocalState(guestState, null);
    expect(hasLocalStateRecord(null)).toBe(true);
    expect(mockStorage.getItem(THEME_MIRROR_KEY)).toBe('light');
    expect(loadLocalState(null)).toEqual(guestState);

    const uidState = sanitizeState({
      checked: { 'step-19': true, 'pickup-durren-blitz': true },
      preferences: {
        theme: 'dark',
        spoilerSafe: true,
        namingPlatform: 'ps-steam',
        sphereGridMode: 'standard',
      },
      notes: 'Recruit Durren before selecting Sin',
      updatedAt: 1_700_000_100_000,
    });

    expect(hasLocalStateRecord('uid_spira_1')).toBe(false);
    saveLocalState(uidState, 'uid_spira_1');
    expect(hasLocalStateRecord('uid_spira_1')).toBe(true);
    expect(mockStorage.getItem(THEME_MIRROR_KEY)).toBe('dark');
    expect(loadLocalState('uid_spira_1')).toEqual(uidState);
    expect(loadLocalState(null)).toEqual(guestState);

    clearLocalState('uid_spira_1');
    expect(hasLocalStateRecord('uid_spira_1')).toBe(false);
    expect(readLocalState('uid_spira_1')).toBeNull();
    expect(loadLocalState(null)).toEqual(guestState);

    // Legacy unscoped STORAGE_KEY fallback applies only to guest reads
    clearLocalState(null);
    mockStorage.setItem(STORAGE_KEY, JSON.stringify(guestState));
    expect(hasLocalStateRecord(null)).toBe(true);
    expect(loadLocalState(null)).toEqual(guestState);
    expect(readLocalState('uid_spira_1')).toBeNull();
  });

  it('sanitizes notes by stripping C0/C1 control and BiDi marks while keeping newlines/tabs and surrogate safety', () => {
    const dirty =
      'Line 1\u0000\u0007\u001B\u007F\u009F\n\tLine 2\u202Eevil\u2066\u200F\r\nLine 3';
    expect(sanitizeNotes(dirty)).toBe('Line 1\n\tLine 2evil\r\nLine 3');
    expect(sanitizeNotes(12345)).toBe('');

    // Truncation at MAX_NOTES_LENGTH must not split a trailing high surrogate
    const nearLimit = `${'a'.repeat(MAX_NOTES_LENGTH - 1)}🔥`;
    const sliced = sanitizeNotes(nearLimit);
    expect(sliced.length).toBe(MAX_NOTES_LENGTH - 1);
    expect(sliced.endsWith('a')).toBe(true);

    // Unknown preference values snap safely to defaults
    expect(
      sanitizePreferences({
        theme: 'sepia',
        spoilerSafe: 'yes',
        namingPlatform: 'ps2',
        sphereGridMode: 'international',
      }),
    ).toEqual(createDefaultState().preferences);
  });

  it('rejects prototype-pollution keys (__proto__, constructor, prototype) in storage and backup imports', () => {
    expect(Object.prototype.hasOwnProperty.call(FORBIDDEN_KEYS, '__proto__')).toBe(
      true,
    );
    expect(FORBIDDEN_KEYS['__proto__']).toBe(true);
    expect(FORBIDDEN_KEYS.constructor).toBe(true);
    expect(FORBIDDEN_KEYS.prototype).toBe(true);

    const poisonedChecked = JSON.parse(
      '{"__proto__":true,"constructor":true,"prototype":true,"__lookupGetter__":true,"toString":true,"Bad-Key":true,"step-01":true,"primer-19":true,"primer-20":false}',
    );
    const cleaned = sanitizeChecked(poisonedChecked);
    expect(cleaned).toEqual({ 'step-01': true, 'primer-19': true });
    expect(Object.prototype.hasOwnProperty.call(cleaned, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(cleaned, 'constructor')).toBe(
      false,
    );
    expect(Object.prototype.hasOwnProperty.call(cleaned, 'prototype')).toBe(false);

    for (const badPayload of [
      '{"schemaVersion":2,"guideSlug":"ff10","checked":{"__proto__":true,"step-01":true},"notes":""}',
      '{"schemaVersion":2,"guideSlug":"ff10","checked":{"constructor":true},"notes":""}',
      '{"schemaVersion":2,"guideSlug":"ff10","checked":{"prototype":true},"notes":""}',
      '{"schemaVersion":2,"guideSlug":"ff10","checked":{},"preferences":{"constructor":{"polluted":1}},"notes":""}',
      '{"schemaVersion":2,"guideSlug":"ff10","checked":{},"preferences":{"prototype":{"polluted":1}},"notes":""}',
    ]) {
      const res = parseBackupJson(badPayload);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error).toMatch(/disallowed/i);
      }
    }
  });

  it('enforces the 1 MiB UTF-8 backup cap (including multi-byte payloads) and rejects wrong slug/version', () => {
    // 270,000 4-byte emoji = 540,000 UTF-16 units (< 1 MiB), 1,080,000 UTF-8 bytes (> 1 MiB)
    const multiByte = '🔥'.repeat(270_000);
    expect(multiByte.length).toBeLessThan(MAX_BACKUP_BYTES);
    expect(exceedsUtf8ByteLimit(multiByte, MAX_BACKUP_BYTES)).toBe(true);

    const oversizedBackup = `{"schemaVersion":2,"guideSlug":"ff10","checked":{},"notes":"${multiByte}"}`;
    expect(oversizedBackup.length).toBeLessThan(MAX_BACKUP_BYTES);
    const overRes = parseBackupJson(oversizedBackup);
    expect(overRes.ok).toBe(false);
    if (!overRes.ok) {
      expect(overRes.error).toMatch(/1 MB/i);
    }

    const original = sanitizeState({
      checked: {
        'step-13': true,
        'primer-19': true,
        'primer-20': true,
        'primer-21': true,
        'pickup-wantz-gagazet': true,
      },
      preferences: {
        theme: 'light',
        spoilerSafe: true,
        namingPlatform: 'xbox-switch',
        sphereGridMode: 'expert',
      },
      notes: 'O’aka 10,001 Gil donated at Mi’ihen Oldroad.',
      updatedAt: 1_715_000_000_000,
    });

    const exported = exportBackupJson(original);
    const roundTripped = parseBackupJson(exported);
    expect(roundTripped.ok).toBe(true);
    if (roundTripped.ok) {
      expect(roundTripped.state).toEqual(original);
    }

    const wrongSlug = parseBackupJson(
      exported.replace('"guideSlug": "ff10"', '"guideSlug": "ff7"'),
    );
    expect(wrongSlug.ok).toBe(false);
    if (!wrongSlug.ok) {
      expect(wrongSlug.error).toMatch(/different guide/i);
    }

    const wrongSchema = parseBackupJson(
      exported.replace('"schemaVersion": 2', '"schemaVersion": 1'),
    );
    expect(wrongSchema.ok).toBe(false);
    if (!wrongSchema.ok) {
      expect(wrongSchema.error).toMatch(/unsupported save version/i);
    }

    expect(parseBackupJson('   ').ok).toBe(false);
    expect(parseBackupJson('{not-json').ok).toBe(false);
    expect(
      parseBackupJson('{"schemaVersion":2,"guideSlug":"ff10","checked":"bad"}').ok,
    ).toBe(false);
  });

  it('persists, sanitizes, and notifies listeners for companionStorage state', () => {
    expect(COMPANION_STORAGE_KEY).toBe('ff-guides:companion:ff10');
    expect(loadCompanionState()).toEqual(DEFAULT_COMPANION);
    expect(sanitizeCompanionText('  Besaid\u202E\u0007 Village  ')).toBe(
      'Besaid Village',
    );

    let notifications = 0;
    const unsubscribe = subscribeCompanion(() => {
      notifications += 1;
    });

    const next = updateCompanion({
      playstyle: 'platinum',
      focusMode: true,
      currentLabel: 'Step 13 · Home\u0000',
      nextCutoff: 'Al Bhed Primers XIX–XXI',
      updatedAt: 99_000,
    });

    expect(notifications).toBe(1);
    expect(next).toEqual({
      playstyle: 'platinum',
      focusMode: true,
      currentLabel: 'Step 13 · Home',
      nextCutoff: 'Al Bhed Primers XIX–XXI',
      updatedAt: 99_000,
    });
    expect(loadCompanionState()).toEqual(next);

    unsubscribe();
  });
});
