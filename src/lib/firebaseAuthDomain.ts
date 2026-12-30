const HOSTNAME_PATTERN =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
const TLD_PATTERN = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;

const MAX_HOSTNAME_LENGTH = 253;

export function firebaseAuthOrigin(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed.length > MAX_HOSTNAME_LENGTH) return null;
  if (!HOSTNAME_PATTERN.test(trimmed)) return null;
  const finalLabel = trimmed.slice(trimmed.lastIndexOf('.') + 1);
  if (!TLD_PATTERN.test(finalLabel)) return null;
  return `https://${trimmed}`;
}
