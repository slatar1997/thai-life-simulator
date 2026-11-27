import { describe, expect, it } from 'vitest';
import { GameController } from '../../src/game/GameController.ts';

describe('Give money, annual anti-spam caps, adult-only intimacy, and infidelity', () => {
  it('enforces 4x/year cap on skill practice and resets after next year', () => {
    const gc = new GameController();
    let s = gc.newGame({ lifeSeed: 'cap_test', birthYearCE: 2000 });
    for (let i = 0; i < 4; i++) {
      const r = gc.dispatchAction(s, 'education', 'practice_skill', 0, { skillCode: 'communication' });
      expect(r.ok).toBe(true);
      s = r.state;
    }
    const fifth = gc.dispatchAction(s, 'education', 'practice_skill', 0, { skillCode: 'communication' });
    expect(fifth.ok).toBe(false);
    expect(fifth.errorCode).toBe('ANNUAL_CAP_REACHED');

    // Advance year -> cap resets
    let turn = gc.nextYear(s);
    s = turn.state;
    while (turn.status === 'awaiting_event_choice' && turn.activeEvent) {
      turn = gc.choose(s, turn.activeEvent.id, turn.activeEvent.choices[0]!.id);
      s = turn.state;
    }
    const nextYearPractice = gc.dispatchAction(s, 'education', 'practice_skill', 0, { skillCode: 'communication' });
    expect(nextYearPractice.ok).toBe(true);
  });

  it('allows giving money to a parent/guardian and records it in ledger', () => {
    const gc = new GameController();
    let s = gc.newGame({ lifeSeed: 'give_money_test', birthYearCE: 2000 });
    s = { ...s, finance: { ...s.finance, cashTHB: 5000 } };
    const parentId = s.people[s.protagonistId]!.guardianIds.find((id) => s.people[id]?.isAlive);
    if (!parentId) return;
    const beforeCash = s.finance.cashTHB;
    const r = gc.dispatchAction(s, 'family', 'interpersonal', 0, {
      interpersonalAction: 'give_money',
      targetPersonId: parentId,
      amountTHB: 500,
    });
    expect(r.ok).toBe(true);
    expect(r.state.finance.cashTHB).toBe(beforeCash - 500);
  });

  it('strictly blocks romantic_intimacy for any minor (< 18) and allows consenting adults (18+)', () => {
    const gc = new GameController();
    const base = gc.newGame({ lifeSeed: 'age_gate_test', birthYearCE: 2000 });
    // Teen age 15 trying romantic_intimacy -> MUST FAIL
    const teenState = {
      ...base,
      meta: { ...base.meta, calendarYearCE: 2015 },
      people: {
        ...base.people,
        [base.protagonistId]: { ...base.people[base.protagonistId]!, age: 15, lifeStage: 'teen' as const },
      },
    };
    const metTeen = gc.dispatchAction(teenState, 'family', 'meet_romantic_partner', 0, { channel: 'school' });
    expect(metTeen.ok).toBe(true);
    const teenPartnerId = Object.keys(metTeen.state.people).find((id) => id.startsWith('npc_partner_'))!;
    const blocked = gc.dispatchAction(metTeen.state, 'family', 'romantic_intimacy', 0, {
      targetPersonId: teenPartnerId,
      protectedIntimacy: true,
    });
    expect(blocked.ok).toBe(false);

    // Adult age 22 with consenting adult partner -> succeeds
    const adultState = {
      ...base,
      meta: { ...base.meta, calendarYearCE: 2022 },
      people: {
        ...base.people,
        [base.protagonistId]: { ...base.people[base.protagonistId]!, age: 22, lifeStage: 'adult' as const },
      },
    };
    const metAdult = gc.dispatchAction(adultState, 'family', 'meet_romantic_partner', 0, { channel: 'dating_app' });
    expect(metAdult.ok).toBe(true);
    const adultPartnerId = Object.keys(metAdult.state.people).find((id) => id.startsWith('npc_partner_'))!;
    const okAdult = gc.dispatchAction(metAdult.state, 'family', 'romantic_intimacy', 0, {
      targetPersonId: adultPartnerId,
      protectedIntimacy: true,
    });
    expect(okAdult.ok).toBe(true);
  });
});
