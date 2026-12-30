import type { GuideState } from '../types/guide';
import {
  GUIDE_SLUG_ID,
  isForbiddenPropertyName,
  isPlainRecord,
  isSafeCheckedKey,
  MAX_CHECKED_JOINED_CHARS,
  MAX_CHECKED_KEYS,
  MAX_NOTES_LENGTH,
  sanitizeState,
  SCHEMA_VERSION,
} from './storage';

export const MAX_BACKUP_BYTES = 1_048_576;
const MAX_PARSE_DEPTH = 12;
const UTF8_ENCODER = new TextEncoder();

export function exceedsUtf8ByteLimit(text: string, maxBytes = MAX_BACKUP_BYTES): boolean {
  return (
    text.length > maxBytes ||
    (text.length * 3 > maxBytes && UTF8_ENCODER.encode(text).byteLength > maxBytes)
  );
}

function hasForbiddenKeyDeep(value: unknown, depth = 0): boolean {
  if (depth > MAX_PARSE_DEPTH) return true;
  if (Array.isArray(value)) {
    for (const item of value) {
      if (hasForbiddenKeyDeep(item, depth + 1)) return true;
    }
    return false;
  }
  if (typeof value === 'object' && value !== null) {
    for (const [key, nested] of Object.entries(value)) {
      if (isForbiddenPropertyName(key)) return true;
      if (hasForbiddenKeyDeep(nested, depth + 1)) {
        return true;
      }
    }
  }
  return false;
}

export function exportBackupJson(state: GuideState): string {
  const clean = sanitizeState(state);
  const sortedChecked: Record<string, boolean> = {};
  for (const key of Object.keys(clean.checked).sort()) {
    Object.defineProperty(sortedChecked, key, {
      value: true,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }

  const payload = JSON.stringify(
    {
      schemaVersion: SCHEMA_VERSION,
      guideSlug: GUIDE_SLUG_ID,
      exportedAt: new Date().toISOString(),
      checked: sortedChecked,
      preferences: clean.preferences,
      notes: clean.notes,
      updatedAt: clean.updatedAt,
    },
    null,
    2,
  );

  if (UTF8_ENCODER.encode(payload).byteLength > MAX_BACKUP_BYTES) {
    throw new Error(
      'This save exceeds the 1 MB backup limit. Shorten your notes before exporting.',
    );
  }

  return payload;
}

export function parseBackupJson(
  raw: string,
): { ok: true; state: GuideState } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'The backup file is empty.' };
  }

  if (exceedsUtf8ByteLimit(raw, MAX_BACKUP_BYTES)) {
    return {
      ok: false,
      error: 'This backup file exceeds the 1 MB maximum size.',
    };
  }

  if (raw.trim().length === 0) {
    return { ok: false, error: 'The backup file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      error: 'This backup file could not be read. Choose an unmodified backup file.',
    };
  }

  if (!isPlainRecord(parsed)) {
    return { ok: false, error: 'This backup file format is not valid.' };
  }

  if (hasForbiddenKeyDeep(parsed)) {
    return {
      ok: false,
      error: 'This backup file contains disallowed properties and cannot be imported.',
    };
  }

  if (parsed.guideSlug !== GUIDE_SLUG_ID) {
    return {
      ok: false,
      error: 'This backup belongs to a different guide and cannot be restored here.',
    };
  }

  const parsedVersion =
    parsed.schemaVersion !== undefined ? parsed.schemaVersion : parsed.version;
  if (parsedVersion !== SCHEMA_VERSION) {
    return {
      ok: false,
      error: 'This backup file uses an unsupported save version.',
    };
  }

  if (!Array.isArray(parsed.checked) && !isPlainRecord(parsed.checked)) {
    return { ok: false, error: 'This backup checklist is not valid.' };
  }

  if (Array.isArray(parsed.checked)) {
    if (parsed.checked.length > MAX_CHECKED_KEYS) {
      return {
        ok: false,
        error: `This backup exceeds the maximum of ${MAX_CHECKED_KEYS} checked items.`,
      };
    }
    const seen = new Set<string>();
    let joinedLength = 0;
    for (const entry of parsed.checked) {
      if (!isSafeCheckedKey(entry)) {
        return {
          ok: false,
          error: 'This backup checklist contains invalid entries.',
        };
      }
      if (!seen.has(entry)) {
        seen.add(entry);
        joinedLength += (seen.size > 1 ? 1 : 0) + entry.length;
        if (joinedLength > MAX_CHECKED_JOINED_CHARS) {
          return {
            ok: false,
            error: 'This backup checklist exceeds the maximum allowed size.',
          };
        }
      }
    }
  } else {
    const keys = Object.keys(parsed.checked);
    if (keys.length > MAX_CHECKED_KEYS) {
      return {
        ok: false,
        error: `This backup exceeds the maximum of ${MAX_CHECKED_KEYS} checked items.`,
      };
    }
    let truthyCount = 0;
    let joinedLength = 0;
    for (const key of keys) {
      if (!isSafeCheckedKey(key) || typeof parsed.checked[key] !== 'boolean') {
        return {
          ok: false,
          error: 'This backup checklist contains invalid entries.',
        };
      }
      if (parsed.checked[key] === true) {
        truthyCount += 1;
        joinedLength += (truthyCount > 1 ? 1 : 0) + key.length;
        if (joinedLength > MAX_CHECKED_JOINED_CHARS) {
          return {
            ok: false,
            error: 'This backup checklist exceeds the maximum allowed size.',
          };
        }
      }
    }
  }

  if (parsed.notes !== undefined) {
    if (typeof parsed.notes !== 'string') {
      return { ok: false, error: 'This backup notes section is not valid.' };
    }
    if (parsed.notes.length > MAX_NOTES_LENGTH) {
      return {
        ok: false,
        error: `Backup notes exceed the ${MAX_NOTES_LENGTH.toLocaleString('en-US')}-character limit.`,
      };
    }
  }

  if (parsed.preferences !== undefined && !isPlainRecord(parsed.preferences)) {
    return { ok: false, error: 'This backup settings section is not valid.' };
  }

  return { ok: true, state: sanitizeState(parsed) };
}
