export interface BestiaryMeta {
  readonly totalEntries: number;
  readonly normalCount: number;
  readonly bossCount: number;
  readonly arenaCount: number;
  readonly darkAeonCount: number;
  readonly superbossCount: number;
  readonly capturableCount: number;
  readonly bribeCount: number;
}

export const BESTIARY_META: BestiaryMeta = {
  totalEntries: 256,
  normalCount: 144,
  bossCount: 63,
  arenaCount: 35,
  darkAeonCount: 11,
  superbossCount: 3,
  capturableCount: 102,
  bribeCount: 130,
};
