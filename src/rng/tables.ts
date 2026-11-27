export type EventRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export const DEFAULT_RANDOM_EVENT_COUNT_WEIGHTS: Array<{ count: 0 | 1 | 2 | 3; weight: number }> = [
  { count: 0, weight: 10 },
  { count: 1, weight: 45 },
  { count: 2, weight: 35 },
  { count: 3, weight: 10 },
];

export const DEFAULT_EVENT_RARITY_WEIGHTS: Record<EventRarity, number> = {
  common: 60,
  uncommon: 28,
  rare: 10,
  epic: 1.8,
  legendary: 0.2,
};

export const DEFAULT_EVENT_TONE_TARGETS = {
  positive: 0.30,
  neutral_mixed: 0.45,
  negative: 0.25,
} as const;

export function getNonEmptyRarityWeights(
  eligibleCountsByRarity: Record<EventRarity, number>,
  baseWeights: Record<EventRarity, number> = DEFAULT_EVENT_RARITY_WEIGHTS,
): Array<{ rarity: EventRarity; weight: number }> {
  const tiers: EventRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
  return tiers
    .filter((r) => (eligibleCountsByRarity[r] ?? 0) > 0 && (baseWeights[r] ?? 0) > 0)
    .map((r) => ({ rarity: r, weight: baseWeights[r] }));
}
