import { describe, expect, it } from 'vitest';
import { createNewLife } from '../../../src/engine/core/index.ts';
import {
  ActionEffectRegistry,
  buildTransactionId,
  ConsequenceEngine,
  getDelayedConsequences,
  HIGH_PRIVILEGE_EXCLUDED_OPS,
} from '../../../src/events/index.ts';

describe('F08: ActionEffectRegistry & ConsequenceEngine', () => {
  it('supports all 9 whitelisted effect domains and appends LedgerEntry on finance ops', () => {
    let state = createNewLife({ lifeSeed: 'f08-9domains', birthYearCE: 2000 });
    state = {
      ...state,
      meta: { ...state.meta, calendarYearCE: 2025 },
      finance: { ...state.finance, cashTHB: 50000, bankBalanceTHB: 100000 },
    };

    const npcId = Object.keys(state.people).find((id) => id !== state.protagonistId)!;
    const engine = new ConsequenceEngine();

    const res = engine.executeAtomicBundle(state, {
      eventInstanceId: 'ev_9d',
      choiceId: 'c1',
      effects: [
        { domain: 'stat', op: 'add_stat', targetId: 'happiness', amount: 10 },
        { domain: 'skill', op: 'add_skill_level', targetId: 'skill_comm', amount: 5 },
        { domain: 'finance', op: 'deduct_cash', amount: 2500 },
        { domain: 'relationship', op: 'adjust_closeness', targetId: npcId, amount: 8 },
        { domain: 'education', op: 'adjust_gpa', amount: 0.25 },
        { domain: 'career', op: 'adjust_performance', amount: 5 },
        { domain: 'health', op: 'adjust_mental_health', amount: 6 },
        { domain: 'law', op: 'record_offense', targetId: 'MINOR_TRAFFIC' },
        { domain: 'world_flag', op: 'set_flag', targetId: 'visited_temple', payload: { value: true } },
      ],
    });

    expect(res.ok).toBe(true);
    expect(res.rolledBack).toBe(false);
    expect(res.appliedImmediateCount).toBe(9);
    expect(res.state.finance.bankBalanceTHB).toBe(97500);
    expect(res.state.finance.cashTHB).toBe(50000);
    expect(res.state.finance.ledger.length).toBe(state.finance.ledger.length + 1);
    expect(res.state.skills.skill_comm?.level).toBe(15);
    expect(res.state.law.criminalRecordCodes).toContain('MINOR_TRAFFIC');
    expect(res.state.world.flags.visited_temple).toBe(true);
  });

  it('rejects all high-privilege excluded operations', () => {
    const registry = new ActionEffectRegistry();
    for (const op of HIGH_PRIVILEGE_EXCLUDED_OPS) {
      const check = registry.validateEffectDescriptor({
        domain: 'world_flag',
        op,
        amount: 1,
      });
      expect(check.ok).toBe(false);
      expect(check.errorCode).toBe('HIGH_PRIVILEGE_OP_EXCLUDED');
    }
  });

  it('enforces deterministic transactionId idempotency without double-applying', () => {
    let state = createNewLife({ lifeSeed: 'f08-idemp', birthYearCE: 2000 });
    state = { ...state, finance: { ...state.finance, cashTHB: 10000 } };
    const engine = new ConsequenceEngine();

    const first = engine.executeAtomicBundle(state, {
      eventInstanceId: 'ev_101',
      choiceId: 'pay',
      effects: [{ domain: 'finance', op: 'deduct_cash', amount: 1500 }],
    });
    expect(first.ok).toBe(true);
    expect(first.alreadyApplied).toBe(false);
    expect(first.state.finance.cashTHB).toBe(8500);

    const expectedTx = buildTransactionId(
      state.meta.saveId,
      state.meta.calendarYearCE,
      'ev_101',
      'pay',
    );
    expect(first.transactionId).toBe(expectedTx);
    expect(first.state.events.appliedTransactionIds).toContain(expectedTx);

    const second = engine.executeAtomicBundle(first.state, {
      eventInstanceId: 'ev_101',
      choiceId: 'pay',
      effects: [{ domain: 'finance', op: 'deduct_cash', amount: 1500 }],
    });
    expect(second.ok).toBe(true);
    expect(second.alreadyApplied).toBe(true);
    expect(second.state.finance.cashTHB).toBe(8500);
    expect(second.state.finance.ledger.length).toBe(first.state.finance.ledger.length);
  });

  it('atomically rolls back entire bundle when a mid-bundle effect fails', () => {
    let state = createNewLife({ lifeSeed: 'f08-rollback', birthYearCE: 2000 });
    state = { ...state, finance: { ...state.finance, cashTHB: 20000 } };
    const engine = new ConsequenceEngine();

    const res = engine.executeAtomicBundle(state, {
      eventInstanceId: 'ev_fail_bundle',
      choiceId: 'buy_and_sell_missing',
      effects: [
        { domain: 'finance', op: 'deduct_cash', amount: 5000 },
        { domain: 'finance', op: 'remove_asset', targetId: 'non_existent_asset' },
      ],
    });

    expect(res.ok).toBe(false);
    expect(res.rolledBack).toBe(true);
    expect(res.errorCode).toBe('ASSET_NOT_OWNED');
    expect(res.state.finance.cashTHB).toBe(20000);
    expect(res.state.finance.ledger.length).toBe(state.finance.ledger.length);
    expect(res.state.events.appliedTransactionIds.length).toBe(0);
  });

  it('schedules and executes delayed consequences and prevents indirect double-penalty', () => {
    let state = createNewLife({ lifeSeed: 'f08-delayed', birthYearCE: 2000 });
    const prot = state.people[state.protagonistId]!;
    state = {
      ...state,
      meta: { ...state.meta, calendarYearCE: 2020, subMonth: 1 },
      people: {
        ...state.people,
        [prot.id]: {
          ...prot,
          stats: { ...prot.stats, health: 80 },
          secondaryStats: { ...prot.secondaryStats, stress: 90 },
        },
      },
    };

    const engine = new ConsequenceEngine();
    const bundled = engine.executeAtomicBundle(state, {
      eventInstanceId: 'ev_delay',
      choiceId: 'c1',
      effects: [
        { domain: 'finance', op: 'add_cash', amount: 3000, delayYears: 2 },
        { domain: 'world_flag', op: 'increment_cumulative', targetId: 'risk_count', amount: 2 },
      ],
    });
    expect(bundled.ok).toBe(true);
    expect(bundled.scheduledDelayedCount).toBe(1);
    expect(getDelayedConsequences(bundled.state)).toHaveLength(1);

    // Not due at 2021
    const y2021 = engine.processDueDelayedConsequences(bundled.state, 2021);
    expect(y2021.finance.cashTHB).toBe(state.finance.cashTHB);

    // Due at 2022
    const y2022 = engine.processDueDelayedConsequences(y2021, 2022);
    expect(y2022.finance.cashTHB).toBe(state.finance.cashTHB + 3000);

    // Indirect stress consequence runs once per year (anti-double-penalty)
    const ind1 = engine.applyAnnualIndirectConsequences(y2022, 2022);
    const healthAfterFirst = ind1.people[ind1.protagonistId]!.stats.health;
    expect(healthAfterFirst).toBe(77);

    const ind2 = engine.applyAnnualIndirectConsequences(ind1, 2022);
    expect(ind2.people[ind2.protagonistId]!.stats.health).toBe(77);
  });
});
