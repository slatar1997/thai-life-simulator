import { describe, expect, it } from 'vitest';
import { GameController } from '../../src/game/GameController.ts';

function playLife(seed: string, pick: (n: number) => number) {
  const gc = new GameController();
  let state = gc.newGame({ lifeSeed: seed, birthYearCE: 2000, saveId: `t_${seed}` });
  const events: string[] = [];
  let guard = 0;
  while (state.people[state.protagonistId]?.isAlive && guard++ < 400) {
    let r = gc.nextYear(state);
    expect(r.ok, `nextYear failed ${r.errorCode}`).toBe(true);
    state = r.state;
    while (r.status === 'awaiting_event_choice' && r.activeEvent) {
      const ev = r.activeEvent;
      const enabled = ev.choices.filter((c) => !c.isDisabled && (c.minCashTHB ?? 0) <= state.finance.cashTHB);
      const choice = enabled[pick(enabled.length)] ?? ev.choices[0]!;
      events.push(ev.templateId ?? ev.id);
      r = gc.choose(state, ev.id, choice.id);
      expect(r.ok, `choose failed ${r.errorCode} for ${ev.id}/${choice.id}`).toBe(true);
      state = r.state;
    }
  }
  return { state, events };
}

describe('GameController full life', () => {
  it('plays birth to death with real catalog events and applies effects', () => {
    const { state, events } = playLife('s3', () => 0);
    const p = state.people[state.protagonistId]!;
    expect(p.isAlive).toBe(false);
    expect(p.age).toBeGreaterThan(30);
    console.log('LIFE age', p.age, 'events', events.length, 'cause', p.deathCauseTH);
    const catalogEvents = events.filter((e) => e.startsWith('tpl_') && !e.startsWith('tpl_base_'));
    expect(catalogEvents.length).toBeGreaterThan(20);
    expect(new Set(catalogEvents).size).toBeGreaterThan(15);
  });
  it('is deterministic for the same seed and choices', () => {
    const a = playLife('beta', () => 0);
    const b = playLife('beta', () => 0);
    expect(b.events).toEqual(a.events);
    expect(b.state.finance.cashTHB).toBe(a.state.finance.cashTHB);
  });
  it('cash effects reach the ledger', () => {
    const { state } = playLife('gamma', () => 0);
    expect(state.finance.ledger.length).toBeGreaterThan(0);
  });
});
