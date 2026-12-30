export interface ItemsMeta {
  readonly totalEntries: number;
  readonly recoveryCount: number;
  readonly customizeBattleCount: number;
  readonly sphereCount: number;
  readonly keyItemCount: number;
  readonly weaponCount: number;
  readonly armorCount: number;
  readonly missableCount: number;
}

export const ITEMS_META: ItemsMeta = {
  totalEntries: 200,
  recoveryCount: 19,
  customizeBattleCount: 63,
  sphereCount: 30,
  keyItemCount: 60,
  weaponCount: 21,
  armorCount: 7,
  missableCount: 13,
};
