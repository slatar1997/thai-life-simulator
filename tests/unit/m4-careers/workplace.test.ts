import { describe, expect, it } from 'vitest';
import {
  buildCareerEventContext,
  canAddSecondaryContract,
  computeAnnualPerformance,
  executeWorkplaceAction,
  evaluateHardRequirements,
  processCareerYearEnd,
  resolveEmploymentStatus,
  selectCareerEventCategory,
  startPartTimeContract,
} from '../../../src/engine/career/index.ts';
import { createAdultTestState } from './testHelpers.ts';
import { getOccupationById, getRankById } from '../../../src/data/careers/index.ts';
import { GameController } from '../../../src/game/GameController.ts';
import { getWorkAssignment } from '../../../src/data/careers/workAssignments.ts';
import { GameStateSchema, type GameState } from '../../../src/domain/index.ts';
import { practiceSkill } from '../../../src/engine/education/skillsAndActivities.ts';
import { MAX_SKILL_PRACTICES_PER_YEAR } from '../../../src/engine/core/index.ts';

function withPrimaryContract(occupationId: string, rankId: string): GameState {
  const s0 = createAdultTestState({ age: 26, educationLevel: 'bachelor', majorId: 'computer_science' });
  const cid = 'CTR-PRIMARY-1';
  return {
    ...s0,
    people: {
      ...s0.people,
      [s0.protagonistId]: {
        ...s0.people[s0.protagonistId]!,
        employmentStatus: 'employed' as const,
        primaryContractId: cid,
      },
    },
    career: {
      ...s0.career,
      employers: {
        'EMP-1': {
          id: 'EMP-1',
          version: 1,
          status: 'active' as const,
          startDate: { year: 2024, subMonth: 1 },
          endDate: null,
          ownerId: null,
          nameTH: 'บริษัทตัวอย่างจำกัด',
          orgType: 'private_enterprise' as const,
          size: 'medium' as const,
          primaryGroupId: 'C06' as const,
          locationId: 'TH-10',
          supportsRemote: true,
          culture: 'balanced' as const,
          employerPayMultiplier: 1.0,
          annualWageBudgetTHB: 5_000_000,
          maxHeadcount: 30,
          filledHeadcount: 15,
          benefitsPackage: {
            healthcareTier: 'social_security' as const,
            annualLeaveDays: 10,
            targetBonusMonths: 1,
            socialSecurity: true,
            pensionType: 'provident_fund' as const,
          },
          stabilityScore: 80,
          financialHealth: 'healthy' as const,
        },
      },
      contracts: {
        [cid]: {
          id: cid,
          version: 1,
          status: 'active' as const,
          startDate: { year: 2024, subMonth: 1 },
          endDate: null,
          ownerId: s0.protagonistId,
          employeePersonId: s0.protagonistId,
          employerId: 'EMP-1',
          occupationId,
          rankId,
          slotType: 'primary' as const,
          contractKind: 'full_time_permanent' as const,
          workLocationId: 'TH-10',
          isRemote: true,
          payRateTHB: 25000,
          payUnit: 'monthly' as const,
          weeklyHours: 40,
          annualTimePointsCommitted: 4,
          probationMonthsLeft: 0,
          paidLeaveDaysLeft: 10,
          supervisorPersonId: 'NPC-SUP-1',
          coworkerPersonIds: ['NPC-COW-1'],
          subordinatePersonIds: [],
          effortLevel: 'normal' as const,
          lastYearPerformance: 70,
          currentPerformance: 75,
          disciplinaryState: { warnings: 0, onImprovementPlan: false, activeInvestigation: false },
          eligibleSubMonthsWorkedThisYear: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
          totalMonthsCompleted: 24,
          accruedPensionOrProvidentTHB: 0,
        },
      },
    },
  };
}

describe('M4 F20 Workplace, Performance, Actions & Side-Jobs', () => {
  it('routes career tasks through the controller, records them in the save and limits each category annually', () => {
    const controller = new GameController();
    const state = withPrimaryContract('C06-05', 'RANK-C06-05-1');
    const contractId = 'CTR-PRIMARY-1';
    const dispatch = (current: GameState, choice: string) =>
      controller.dispatchAction(current, 'career', 'work_assignment', 0, { contractId, choice });

    const routine = dispatch(state, 'routine');
    expect(routine.ok).toBe(true);
    expect(routine.state.dynasty.lifeLog.at(-1)?.textTH).toContain('ตรวจโค้ดและแก้บั๊ก');
    const restored = GameStateSchema.parse(routine.state);
    expect(dispatch(restored, 'routine').ok).toBe(false);
    const scenario = dispatch(restored, 'careful');
    expect(scenario.ok).toBe(true);
    expect(dispatch(scenario.state, 'ambitious').ok).toBe(false);
    expect(dispatch(scenario.state, 'lead').ok).toBe(false);
    const nextYear = { ...scenario.state, meta: {
      ...scenario.state.meta, calendarYearCE: scenario.state.meta.calendarYearCE + 1,
    } };
    expect(dispatch(nextYear, 'ambitious').ok).toBe(true);

    restored.career.contracts[contractId]!.workAssignmentProgress = { successes: 3 };
    const tracked = dispatch(restored, 'lead');
    expect(tracked.state.career.contracts[contractId]?.workAssignmentProgress?.track).toBe('lead');
    expect(dispatch(tracked.state, 'specialist').ok).toBe(false);
  });

  it('uses prior software assignments as an alternate education requirement for developer jobs', () => {
    const state = withPrimaryContract('C06-03', 'RANK-C06-03-1');
    state.education.credentials = {};
    const role = getOccupationById('C06-05')!;
    expect(evaluateHardRequirements(state, role).passed).toBe(false);
    state.career.contracts['CTR-PRIMARY-1']!.workAssignmentProgress = { successes: 3 };
    expect(evaluateHardRequirements(state, role).missingReasonsTH).toEqual([]);
  });

  it('includes distinct assignments for each planned career path', () => {
    const occupations = ['C06-05', 'C06-01', 'C06-12', 'C06-15', 'C10-02', 'C11-03',
      'C08-04', 'C13-01', 'C18-12', 'C17-02', 'C20-01'];
    expect(new Set(occupations.map((id) => getWorkAssignment(id)?.scenarioTH)).size).toBe(occupations.length);
    expect(occupations.every((id) => getWorkAssignment(id))).toBe(true);
  });

  it('only advances a service rank after a qualifying promotion exam', () => {
    const request = { actionId: 'request_promotion', domain: 'career', timePointsCost: 1, payload: {} };
    const state = withPrimaryContract('C15-01', 'RANK-C15-01-1');
    const contract = state.career.contracts['CTR-PRIMARY-1']!;
    const person = state.people[state.protagonistId]!;
    contract.totalMonthsCompleted = 12;
    expect(executeWorkplaceAction(state, 'request_promotion', request).ok).toBe(false);

    contract.totalMonthsCompleted = 24;
    person.stats.smarts = 0;
    const failed = executeWorkplaceAction(state, 'request_promotion', request);
    expect(failed.state.career.contracts[contract.id]?.rankId).toBe(contract.rankId);
    expect(executeWorkplaceAction(failed.state, 'request_promotion', request).ok).toBe(false);

    person.stats.smarts = 100;
    contract.currentPerformance = 100;
    const promoted = executeWorkplaceAction(state, 'request_promotion', request);
    expect(promoted.state.career.contracts[contract.id]).toMatchObject({
      rankId: 'RANK-C15-01-2', serviceRankStartedAtMonths: 24,
    });
  });

  it('records one raise request per contract and year even when the request is denied', () => {
    const request = { actionId: 'request_raise', domain: 'career', timePointsCost: 1, payload: {} };
    const outcomes = new Set<boolean>();
    for (let n = 0; n < 20 && outcomes.size < 2; n++) {
      const state = withPrimaryContract('C06-05', 'RANK-C06-05-1');
      state.meta.saveId = `raise-test-${n}`;
      state.career.contracts['CTR-PRIMARY-1']!.currentPerformance = 100;
      const first = executeWorkplaceAction(state, 'request_raise', request);
      expect(first.ok).toBe(true);
      const restored = GameStateSchema.parse(first.state);
      const contract = restored.career.contracts['CTR-PRIMARY-1']!;
      expect(contract.lastRaiseRequestYearCE).toBe(state.meta.calendarYearCE);
      outcomes.add(contract.payRateTHB > 25000);
      const repeat = executeWorkplaceAction(restored, 'request_raise', request);
      expect(repeat.ok).toBe(false);
      expect(repeat.state).toBe(restored);

      const nextYear = { ...restored, meta: { ...restored.meta, calendarYearCE: restored.meta.calendarYearCE + 1 } };
      expect(executeWorkplaceAction(nextYear, 'request_raise', request).ok).toBe(true);
    }
    expect(outcomes).toEqual(new Set([true, false]));
  });

  it('caps a monthly raise at the current rank ceiling', () => {
    const rank = getRankById('RANK-C06-05-1')!;
    const request = { actionId: 'request_raise', domain: 'career', timePointsCost: 1, payload: {} };
    for (let n = 0; n < 20; n++) {
      const state = withPrimaryContract('C06-05', rank.id);
      state.meta.saveId = `raise-ceiling-${n}`;
      const contract = state.career.contracts['CTR-PRIMARY-1']!;
      contract.currentPerformance = 100;
      contract.payRateTHB = rank.monthlySalaryCeilingTHB - 1;
      const result = executeWorkplaceAction(state, 'request_raise', request);
      const pay = result.state.career.contracts['CTR-PRIMARY-1']!.payRateTHB;
      if (pay === contract.payRateTHB) continue;
      expect(pay).toBe(rank.monthlySalaryCeilingTHB);
      return;
    }
    throw new Error('No fixture received a raise');
  });

  it('shares the same diminishing practice and yearly limit between study and work', () => {
    const state = withPrimaryContract('C06-05', 'RANK-C06-05-1');
    const request = { actionId: 'develop_skill', domain: 'career', timePointsCost: 1, payload: {} };
    const trained = practiceSkill(state, 'computing', 6);
    let result = executeWorkplaceAction(trained.state, 'develop_skill', request);
    expect(result.ok).toBe(true);
    expect(result.state.skills.computing!.level - trained.state.skills.computing!.level).toBeLessThan(trained.gain);
    for (let n = 2; n < MAX_SKILL_PRACTICES_PER_YEAR; n++) {
      result = executeWorkplaceAction(result.state, 'develop_skill', request);
      expect(result.ok).toBe(true);
    }
    expect(result.state.skills.computing!.practiceCountCurrentYear).toBe(MAX_SKILL_PRACTICES_PER_YEAR);
    const blocked = executeWorkplaceAction(result.state, 'develop_skill', request);
    expect(blocked.ok).toBe(false);
    expect(blocked.state).toBe(result.state);
    expect(practiceSkill(blocked.state, 'computing', 6, 500).state).toBe(blocked.state);
    const nextYear = { ...blocked.state, meta: { ...blocked.state.meta, calendarYearCE: blocked.state.meta.calendarYearCE + 1 } };
    expect(practiceSkill(nextYear, 'computing', 6).ok).toBe(true);
  });

  it('computes Sec 94 AnnualPerformance bounded 0-100', () => {
    const high = computeAnnualPerformance({
      skillScore: 90,
      effortLevel: 'dedicate',
      reliabilityScore: 85,
      healthReadinessScore: 85,
      cooperationScore: 80,
      priorPerformance: 80,
    });
    expect(high).toBeGreaterThan(80);
    expect(high).toBeLessThanOrEqual(100);

    const low = computeAnnualPerformance({
      skillScore: 20,
      effortLevel: 'ease_off',
      reliabilityScore: 25,
      healthReadinessScore: 30,
      cooperationScore: 25,
      priorPerformance: 30,
      stressPenalty: 15,
    });
    expect(low).toBeGreaterThanOrEqual(0);
    expect(low).toBeLessThan(35);
  });

  it('executes all 11+ workplace actions and enforces promotion slot/experience gates', () => {
    const s0 = withPrimaryContract('C06-05', 'RANK-C06-05-1');
    expect(resolveEmploymentStatus(s0)).toBe('employed');

    const ctx = { actionId: 'work_hard', domain: 'career', timePointsCost: 1, payload: {} };
    const rHard = executeWorkplaceAction(s0, 'work_hard', ctx);
    expect(rHard.ok).toBe(true);
    expect(rHard.state.career.contracts['CTR-PRIMARY-1']?.currentPerformance).toBeGreaterThan(75);

    const rEase = executeWorkplaceAction(rHard.state, 'ease_off', { ...ctx, actionId: 'ease_off' });
    expect(rEase.ok).toBe(true);

    const rOt = executeWorkplaceAction(rEase.state, 'request_overtime', { ...ctx, actionId: 'request_overtime' });
    expect(rOt.ok).toBe(true);
    expect(rOt.state.finance.bankBalanceTHB).toBeGreaterThan(rEase.state.finance.bankBalanceTHB);

    const rSkill = executeWorkplaceAction(rOt.state, 'develop_skill', { ...ctx, actionId: 'develop_skill' });
    expect(rSkill.ok).toBe(true);

    const rPromo = executeWorkplaceAction(rSkill.state, 'request_promotion', { ...ctx, actionId: 'request_promotion' });
    expect(rPromo.ok).toBe(true);
    expect(rPromo.state.career.contracts['CTR-PRIMARY-1']?.rankId).toBe('RANK-C06-05-2');

    const rRaise = executeWorkplaceAction(rPromo.state, 'request_raise', { ...ctx, actionId: 'request_raise' });
    expect(rRaise.ok).toBe(true);

    const rTransfer = executeWorkplaceAction(rRaise.state, 'request_transfer', {
      ...ctx,
      actionId: 'request_transfer',
      payload: { targetLocationId: 'TH-50' },
    });
    expect(rTransfer.state.career.contracts['CTR-PRIMARY-1']?.workLocationId).toBe('TH-50');

    const rLeave = executeWorkplaceAction(rTransfer.state, 'take_leave', { ...ctx, actionId: 'take_leave' });
    expect(rLeave.ok).toBe(true);

    const rNetwork = executeWorkplaceAction(rLeave.state, 'network_coworkers', { ...ctx, actionId: 'network_coworkers' });
    expect(rNetwork.ok).toBe(true);

    const rReport = executeWorkplaceAction(rNetwork.state, 'report_misconduct', { ...ctx, actionId: 'report_misconduct' });
    expect(rReport.state.career.contracts['CTR-PRIMARY-1']?.disciplinaryState.activeInvestigation).toBe(true);

    const rResign = executeWorkplaceAction(rReport.state, 'resign', { ...ctx, actionId: 'resign' });
    expect(rResign.ok).toBe(true);
    expect(resolveEmploymentStatus(rResign.state)).toBe('job_seeking');
  });

  it('enforces side-job conflict-of-interest and time-cap rules', () => {
    // C10-01 Doctor blocks conflicting side jobs
    const docState = withPrimaryContract('C10-01', 'RANK-C10-01-1');
    const docCheck = canAddSecondaryContract(docState, 2, 10);
    expect(docCheck.allowed).toBe(false);

    // C06-05 Software Developer allows side jobs within 12 TP cap
    const devState = withPrimaryContract('C06-05', 'RANK-C06-05-2');
    const ptRes = startPartTimeContract(devState, 'PT-01');
    expect(ptRes.ok).toBe(true);

    // Exceeding 12 TP cap is blocked
    const overCap = canAddSecondaryContract(ptRes.state, 8, 10);
    expect(overCap.allowed).toBe(false);
  });

  it('builds Sec 102 career event context and settles annual payroll on year-end', () => {
    const s0 = withPrimaryContract('C06-05', 'RANK-C06-05-2');
    const ctx = buildCareerEventContext(s0, 'CTR-PRIMARY-1');
    expect(ctx?.occupationId).toBe('C06-05');
    expect(ctx?.involvedNpcIds).toContain('NPC-SUP-1');

    const evtPick = selectCareerEventCategory(s0, 'CTR-PRIMARY-1');
    expect(['general_work', 'group_specific', 'rank_specific', 'chain_or_world']).toContain(evtPick.category);

    const categories = new Set<string>();
    for (let i = 0; i < 30; i++) {
      categories.add(selectCareerEventCategory(s0, `CTR-POOL-${i}`).category);
    }
    expect(categories.size).toBeGreaterThan(1);
    expect(categories.has('group_specific') || categories.has('rank_specific') || categories.has('chain_or_world')).toBe(true);

    const yearEnd = processCareerYearEnd(s0);
    expect(yearEnd.finance.bankBalanceTHB).toBe(s0.finance.bankBalanceTHB + 25000 * 12);
  });
});
