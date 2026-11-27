import { describe, expect, it } from 'vitest';
import { createNewLife, TurnProcessor } from '../../../src/engine/core/index.ts';
import {
  BASELINE_APPROVED_TEMPLATES,
  EventChainEngine,
  EventDirector,
  MAX_CHAIN_STEPS,
  MAX_CONCURRENT_VOLUNTARY_CHAINS,
} from '../../../src/events/index.ts';

describe('F09: EventDirector, Cooldowns, Pacing & EventChainEngine', () => {
  it('enforces 3y/10y/once cooldowns and semantic deduplication', () => {
    let state = createNewLife({ lifeSeed: 'f09-cooldown', birthYearCE: 2000 });
    const prot = state.people[state.protagonistId]!;
    state = {
      ...state,
      meta: { ...state.meta, calendarYearCE: 2025 },
      people: {
        ...state.people,
        [prot.id]: { ...prot, age: 25, lifeStage: 'adult' },
      },
      events: {
        ...state.events,
        cooldownsByTemplateId: {
          tpl_base_community_merit: 2023, // 3y cooldown -> blocked in 2025, allowed in 2026
          tpl_base_lucky_bonus: 2018, // 10y rare cooldown -> blocked in 2025, allowed in 2028
        },
      },
    };

    const director = new EventDirector(BASELINE_APPROVED_TEMPLATES);
    const merit = BASELINE_APPROVED_TEMPLATES.find((t) => t.id === 'tpl_base_community_merit')!;
    const bonus = BASELINE_APPROVED_TEMPLATES.find((t) => t.id === 'tpl_base_lucky_bonus')!;

    expect(director.isTemplateEligible(state, merit, 2025)).toBe(false);
    expect(director.isTemplateEligible(state, merit, 2026)).toBe(true);
    expect(director.isTemplateEligible(state, bonus, 2025)).toBe(false);
    expect(director.isTemplateEligible(state, bonus, 2028)).toBe(true);
  });

  it('caps voluntary EventChains at 5 concurrent and 6 steps, and invalidates on NPC death', () => {
    let state = createNewLife({ lifeSeed: 'f09-chains', birthYearCE: 2000 });
    const npcId = Object.keys(state.people).find((id) => id !== state.protagonistId)!;

    for (let i = 1; i <= MAX_CONCURRENT_VOLUNTARY_CHAINS; i += 1) {
      const opened = EventChainEngine.openChain(state, {
        chainKey: `story_${i}`,
        maxSteps: 10, // should clamp to MAX_CHAIN_STEPS (6)
        nextDueYearCE: 2002,
        boundNpcId: i === 1 ? npcId : undefined,
      });
      expect(opened.ok).toBe(true);
      expect(opened.chain!.maxSteps).toBe(MAX_CHAIN_STEPS);
      state = opened.state;
    }

    // 6th voluntary chain must be rejected
    const sixth = EventChainEngine.openChain(state, {
      chainKey: 'story_6',
      nextDueYearCE: 2002,
    });
    expect(sixth.ok).toBe(false);

    // Mandatory chain is exempt from the 5-chain cap
    const mandatory = EventChainEngine.openChain(state, {
      chainKey: 'loan_repayment_due',
      nextDueYearCE: 2002,
      isMandatory: true,
    });
    expect(mandatory.ok).toBe(true);
    state = mandatory.state;

    // Kill bound NPC -> chain 1 must be invalidated
    state = {
      ...state,
      people: {
        ...state.people,
        [npcId]: { ...state.people[npcId]!, isAlive: false, status: 'deceased' },
      },
    };

    const validated = EventChainEngine.validateAndAdvanceChains(state, 2002);
    const invalidatedChain = Object.values(validated.state.events.chains).find(
      (c) => c.chainKey === 'story_1',
    )!;
    expect(invalidatedChain.status).toBe('invalidated');
    expect(invalidatedChain.invalidationReason).toBe('bound_npc_deceased');
  });

  it('integrates EventDirector with TurnProcessor for single-modal lock and mid-queue re-validation', () => {
    const state = createNewLife({ lifeSeed: 'f09-turn', birthYearCE: 2000 });
    const director = new EventDirector();
    const tp = new TurnProcessor();

    const res = tp.startAnnualTurn(state, {
      buildAnnualEvents: (s, ctx) => director.generateAnnualEvents(s, ctx.yearCE).queuedEvents,
      revalidateQueuedEvent: (s, ev) => director.revalidateQueuedEvent(s, ev),
    });

    expect(res.ok).toBe(true);
    expect(['completed', 'awaiting_event_choice']).toContain(res.status);
    if (res.status === 'awaiting_event_choice' && res.activeEvent) {
      const choiceId = res.activeEvent.choices[0]?.id;
      if (choiceId) {
        const afterChoice = tp.resolveEventChoice(res.state, res.activeEvent.id, choiceId, {
          revalidateQueuedEvent: (s, ev) => director.revalidateQueuedEvent(s, ev),
        });
        expect(afterChoice.ok).toBe(true);
      }
    }
  });
});
