function hasDistinctSpoiler(
  safeText: string,
  spoilerText: string | undefined,
): spoilerText is string {
  return (
    typeof spoilerText === 'string' &&
    spoilerText.trim().length > 0 &&
    spoilerText !== safeText
  );
}

export function hasRedactedSpoiler(
  safeText: string,
  spoilerText: string | undefined,
  spoilerSafe: boolean,
): boolean {
  if (!spoilerSafe) return false;
  return hasDistinctSpoiler(safeText, spoilerText);
}

export function resolveSpoilerText(
  safeText: string,
  spoilerText: string | undefined,
  spoilerSafe: boolean,
  revealed: boolean,
): string {
  if (!hasDistinctSpoiler(safeText, spoilerText)) {
    return safeText;
  }
  if (!spoilerSafe || revealed) {
    return spoilerText;
  }
  return safeText;
}
