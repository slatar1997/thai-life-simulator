export function clampProbability(p: number, min = 0, max = 1): number {
  const safeMin = Math.max(0, Math.min(1, Number.isNaN(min) ? 0 : min));
  const safeMax = Math.max(safeMin, Math.min(1, Number.isNaN(max) ? 1 : max));
  if (Number.isNaN(p) || p === -Infinity) return safeMin;
  if (p === Infinity) return safeMax;
  return Math.min(safeMax, Math.max(safeMin, p));
}

export interface WeightMultiplier {
  value: number;
  min?: number;
  max?: number;
}

export interface WeightedCandidate<T> {
  item: T;
  eligible: boolean;
  baseWeight: number;
  multipliers?: WeightMultiplier[];
  semanticGroupId?: string;
}

export function computeBoundedWeight<T>(candidate: WeightedCandidate<T>): number {
  if (!candidate.eligible) return 0;
  if (!Number.isFinite(candidate.baseWeight) || candidate.baseWeight <= 0) return 0;
  let w = candidate.baseWeight;
  if (candidate.multipliers) {
    for (const m of candidate.multipliers) {
      const mMin = m.min ?? 0;
      const mMax = m.max ?? 10;
      const val = Number.isFinite(m.value) ? Math.min(mMax, Math.max(mMin, m.value)) : mMin;
      w *= Math.max(0, val);
    }
  }
  return Number.isFinite(w) && w > 0 ? w : 0;
}

export interface WeightedSelectionResult<T> {
  selected: T | null;
  selectedIndex: number;
  totalWeight: number;
  normalizedProbability: number;
  fallbackReason?: 'no_eligible_candidates';
}

export function selectWeightedFromFloat<T>(
  candidates: WeightedCandidate<T>[],
  floatZeroToOne: number,
): WeightedSelectionResult<T> {
  const computed = candidates.map((c, idx) => ({
    idx,
    item: c.item,
    weight: computeBoundedWeight(c),
  }));
  const positive = computed.filter((c) => c.weight > 0);
  const totalWeight = positive.reduce((acc, c) => acc + c.weight, 0);

  if (positive.length === 0 || totalWeight <= 0) {
    return {
      selected: null,
      selectedIndex: -1,
      totalWeight: 0,
      normalizedProbability: 0,
      fallbackReason: 'no_eligible_candidates',
    };
  }

  const u = Math.max(0, Math.min(0.9999999999, floatZeroToOne)) * totalWeight;
  let cumulative = 0;
  for (const entry of positive) {
    cumulative += entry.weight;
    if (cumulative > u) {
      return {
        selected: entry.item,
        selectedIndex: entry.idx,
        totalWeight,
        normalizedProbability: entry.weight / totalWeight,
      };
    }
  }

  const last = positive[positive.length - 1]!;
  return {
    selected: last.item,
    selectedIndex: last.idx,
    totalWeight,
    normalizedProbability: last.weight / totalWeight,
  };
}

export function selectMultipleWeightedWithoutReplacement<T>(
  candidates: WeightedCandidate<T>[],
  count: number,
  nextFloat: () => number,
  options?: { excludeSameSemanticGroup?: boolean },
): T[] {
  const selected: T[] = [];
  let pool = [...candidates];
  const excludeGroup = options?.excludeSameSemanticGroup ?? true;

  for (let i = 0; i < count; i += 1) {
    const res = selectWeightedFromFloat(pool, nextFloat());
    if (res.selected === null || res.selectedIndex < 0) {
      break;
    }
    const chosenCandidate = pool[res.selectedIndex]!;
    selected.push(res.selected);
    const chosenGroup = chosenCandidate.semanticGroupId;
    pool = pool.filter((c, idx) => {
      if (idx === res.selectedIndex) return false;
      if (excludeGroup && chosenGroup && c.semanticGroupId === chosenGroup) return false;
      return true;
    });
  }

  return selected;
}

export interface OutcomeModifier {
  id: string;
  delta: number;
}

export function computeOutcomeProbability(params: {
  baseProb: number;
  bonuses?: OutcomeModifier[];
  penalties?: OutcomeModifier[];
  minProb?: number;
  maxProb?: number;
}): number {
  const bonusSum = (params.bonuses ?? []).reduce((acc, b) => acc + (Number.isFinite(b.delta) ? b.delta : 0), 0);
  const penaltySum = (params.penalties ?? []).reduce(
    (acc, p) => acc + (Number.isFinite(p.delta) ? p.delta : 0),
    0,
  );
  const raw = params.baseProb + bonusSum - penaltySum;
  return clampProbability(raw, params.minProb ?? 0, params.maxProb ?? 1);
}

export interface TieredOutcomeOption<T> {
  tier: 'critical_success' | 'success' | 'partial_success' | 'failure';
  weight: number;
  value: T;
}

export function resolveTieredOutcome<T>(
  tiers: TieredOutcomeOption<T>[],
  floatZeroToOne: number,
): TieredOutcomeOption<T> | null {
  const res = selectWeightedFromFloat(
    tiers.map((t) => ({ item: t, eligible: t.weight > 0, baseWeight: t.weight })),
    floatZeroToOne,
  );
  return res.selected;
}
