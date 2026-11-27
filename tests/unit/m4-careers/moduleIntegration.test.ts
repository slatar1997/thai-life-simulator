import { describe, expect, it } from 'vitest';
import { careerModule } from '../../../src/engine/career/index.ts';
import { specialCareersModule } from '../../../src/engine/specialCareers/index.ts';
import { createAdultTestState } from './testHelpers.ts';

describe('M4 SimulationModule Integration (careerModule & specialCareersModule)', () => {
  it('runs careerModule lifecycle hooks (onSubMonthTick, executePlayerAction, onYearEnd, validateInvariants)', () => {
    const s0 = createAdultTestState({ age: 25 });
    const ctx = { yearCE: 2025, subMonth: 1, turnId: 'TURN-2025', ruleSetId: s0.world.ruleSetId };

    expect(careerModule.id).toBe('career');
    const sTick = careerModule.onSubMonthTick!(s0, ctx, 1);
    expect(Object.keys(sTick.career.vacancies).length).toBeGreaterThan(0);

    const ptAct = careerModule.executePlayerAction!(
      sTick,
      { actionId: 'start_part_time', domain: 'career', timePointsCost: 2, payload: { partTimeJobId: 'PT-01' } },
      ctx,
    );
    expect(ptAct.ok).toBe(true);

    const sYearEnd = careerModule.onYearEnd!(ptAct.state, ctx);
    expect(sYearEnd.finance.bankBalanceTHB).toBeGreaterThan(ptAct.state.finance.bankBalanceTHB);
    expect(careerModule.validateInvariants!(sYearEnd)).toHaveLength(0);
  });

  it('runs specialCareersModule lifecycle hooks and invariant checks', () => {
    const s0 = createAdultTestState({ age: 25, skills: { music: 70, digital_creator: 70 } });
    const ctx = { yearCE: 2025, subMonth: 1, turnId: 'TURN-2025', ruleSetId: s0.world.ruleSetId };

    expect(specialCareersModule.id).toBe('specialCareers');
    const musAct = specialCareersModule.executePlayerAction!(
      s0,
      {
        actionId: 'release_music_project',
        domain: 'specialCareers',
        timePointsCost: 2,
        payload: { projectType: 'music_single', titleTH: 'ซิงเกิลทดสอบ', budgetTHB: 5000 },
      },
      ctx,
    );
    expect(musAct.ok).toBe(true);

    const sTick = specialCareersModule.onSubMonthTick!(musAct.state, ctx, 6);
    const sYearEnd = specialCareersModule.onYearEnd!(sTick, ctx);
    expect(sYearEnd.finance.bankBalanceTHB).toBeGreaterThan(musAct.state.finance.bankBalanceTHB);
    expect(specialCareersModule.validateInvariants!(sYearEnd)).toHaveLength(0);
  });
});
