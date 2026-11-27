import { describe, expect, it } from 'vitest';
import {
  clampProbability,
  computeBoundedWeight,
  computeOutcomeProbability,
  SeededRNGEngine,
  selectWeightedFromFloat,
} from '../../../src/rng/index.ts';

describe('8-Stream Seeded Deterministic PRNG (F04)', () => {
  it('produces bit-identical values across instantiations and serialize/fromSerialized round-trips', () => {
    const rng1 = new SeededRNGEngine({ lifeId: 'life_1', lifeSeed: 'seed-thai-life-2568' });
    const rng2 = new SeededRNGEngine({ lifeId: 'life_1', lifeSeed: 'seed-thai-life-2568' });

    const r1 = rng1.drawRecord({ stream: 'event', year: 2025, contextId: 'annual_slots' });
    const r2 = rng2.drawRecord({ stream: 'event', year: 2025, contextId: 'annual_slots' });
    expect(r1.rawUint32).toBe(r2.rawUint32);
    expect(r1.floatValue).toBe(r2.floatValue);

    const serialized = rng1.serialize();
    const rng3 = SeededRNGEngine.fromSerialized(serialized);
    const next1 = rng1.nextFloat('event', 2025, 'annual_slots');
    const next3 = rng3.nextFloat('event', 2025, 'annual_slots');
    expect(next1).toBe(next3);
  });

  it('maintains strict 8-stream isolation across all streams (Sec 64)', () => {
    const clean = new SeededRNGEngine({ lifeId: 'life_iso', lifeSeed: 'iso-seed' });
    const noisy = new SeededRNGEngine({ lifeId: 'life_iso', lifeSeed: 'iso-seed' });

    // Consume 1,000 draws on other 6 streams in noisy engine
    for (let i = 0; i < 1000; i += 1) {
      noisy.nextFloat('npc', 2025, 'npc_loop');
      noisy.nextFloat('finance', 2025, 'market_tick');
      noisy.nextFloat('world', 2025, 'weather');
      noisy.nextFloat('health', 2025, 'checkup');
      noisy.nextFloat('character', 2025, 'trait');
      noisy.nextFloat('rare', 2025, 'relic');
    }

    expect(noisy.nextFloat('event', 2025, 'slot_0')).toBe(clean.nextFloat('event', 2025, 'slot_0'));
    expect(noisy.nextFloat('outcome', 2025, 'choice_1')).toBe(
      clean.nextFloat('outcome', 2025, 'choice_1'),
    );
  });

  it('guarantees idempotent RNGRecord replay for identical step without duplicating records', () => {
    const rng = new SeededRNGEngine({ lifeId: 'life_replay', lifeSeed: 'replay-seed' });
    const first = rng.drawRecord({
      stream: 'outcome',
      year: 2025,
      contextId: 'ev_1:choice_a',
      explicitStep: 0,
    });
    const second = rng.drawRecord({
      stream: 'outcome',
      year: 2025,
      contextId: 'ev_1:choice_a',
      explicitStep: 0,
    });
    expect(second).toEqual(first);
    expect(rng.getRecords()).toHaveLength(1);
  });

  it('normalizes weights accurately when an item is ineligible and clamps negative/NaN weights (Sec 65)', () => {
    const candidates = [
      { item: 'A', eligible: true, baseWeight: 60 },
      { item: 'B', eligible: false, baseWeight: 30 },
      { item: 'C', eligible: true, baseWeight: 10 },
    ];
    const resA = selectWeightedFromFloat(candidates, 0.1);
    expect(resA.selected).toBe('A');
    expect(resA.totalWeight).toBe(70);
    expect(resA.normalizedProbability).toBeCloseTo(60 / 70, 6);

    const resC = selectWeightedFromFloat(candidates, 0.95);
    expect(resC.selected).toBe('C');
    expect(resC.normalizedProbability).toBeCloseTo(10 / 70, 6);

    const emptyRes = selectWeightedFromFloat(
      [{ item: 'X', eligible: false, baseWeight: 100 }],
      0.5,
    );
    expect(emptyRes.selected).toBeNull();
    expect(emptyRes.fallbackReason).toBe('no_eligible_candidates');

    expect(
      computeBoundedWeight({
        item: 'Neg',
        eligible: true,
        baseWeight: 10,
        multipliers: [{ value: -5, min: 0, max: 3 }],
      }),
    ).toBe(0);
    expect(clampProbability(Number.NaN)).toBe(0);
  });

  it('matches Sec 66 annual event count (10/45/35/10%) and rarity weights (60/28/10/1.8/0.2%) over 20,000 draws', () => {
    const rng = new SeededRNGEngine({ lifeId: 'stat_dist', lifeSeed: 'dist-seed-20k' });
    const countHist = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const rarityHist = { common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 0 };
    const N = 20000;

    for (let i = 0; i < N; i += 1) {
      const c = rng.rollAnnualRandomEventCount(2025, `c_${i}`);
      countHist[c] += 1;
      const r = rng.rollEventRarity(
        2025,
        { common: 10, uncommon: 10, rare: 10, epic: 10, legendary: 10 },
        `r_${i}`,
      );
      if (r) rarityHist[r] += 1;
    }

    expect(countHist[0] / N).toBeCloseTo(0.10, 1.5);
    expect(countHist[1] / N).toBeCloseTo(0.45, 1.5);
    expect(countHist[2] / N).toBeCloseTo(0.35, 1.5);
    expect(countHist[3] / N).toBeCloseTo(0.10, 1.5);

    expect(rarityHist.common / N).toBeCloseTo(0.60, 1.5);
    expect(rarityHist.uncommon / N).toBeCloseTo(0.28, 1.5);
    expect(rarityHist.rare / N).toBeCloseTo(0.10, 1.5);
    expect(rarityHist.epic / N).toBeGreaterThan(0.01);
    expect(rarityHist.legendary / N).toBeGreaterThan(0.0005);

    // Empty tier fallback: 0 legendary templates never returns 'legendary'
    for (let i = 0; i < 200; i += 1) {
      const r = rng.rollEventRarity(
        2025,
        { common: 5, uncommon: 2, rare: 0, epic: 0, legendary: 0 },
        `empty_${i}`,
      );
      expect(r === 'common' || r === 'uncommon').toBe(true);
    }
  });

  it('computes Sec 67 skill/outcome checks and single-draw tiered outcomes accurately', () => {
    const prob = computeOutcomeProbability({
      baseProb: 0.5,
      bonuses: [{ id: 'study_prep', delta: 0.2 }],
      penalties: [{ id: 'poor_health', delta: 0.1 }],
      minProb: 0.05,
      maxProb: 0.95,
    });
    expect(prob).toBeCloseTo(0.6, 6);

    const rng = new SeededRNGEngine({ lifeId: 'skill_test', lifeSeed: 'skill-seed' });
    const check = rng.rollOutcomeCheck({
      year: 2025,
      contextId: 'exam_1',
      baseProb: 0.5,
      bonuses: [{ id: 'study_prep', delta: 0.2 }],
      penalties: [{ id: 'poor_health', delta: 0.1 }],
      minProb: 0.05,
      maxProb: 0.95,
    });
    expect(check.finalProbability).toBeCloseTo(0.6, 6);
    expect(typeof check.success).toBe('boolean');

    const tiered = rng.rollTieredOutcome(2025, 'tiered_1', [
      { tier: 'critical_success', weight: 10, value: 'crit' },
      { tier: 'success', weight: 50, value: 'ok' },
      { tier: 'partial_success', weight: 25, value: 'partial' },
      { tier: 'failure', weight: 15, value: 'fail' },
    ]);
    expect(tiered.chosen).not.toBeNull();
  });
});
