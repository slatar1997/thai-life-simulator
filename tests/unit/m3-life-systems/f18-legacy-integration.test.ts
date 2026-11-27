import { describe, expect, it } from 'vitest';
import {
  createNewLife,
  SimulationModuleRegistry,
  TurnProcessor,
} from '../../../src/engine/core/index.ts';
import { EducationModule } from '../../../src/engine/education/index.ts';
import {
  adoptChild,
  FamilyModule,
} from '../../../src/engine/family/index.ts';
import {
  FinanceModule,
  originateLoan,
} from '../../../src/engine/finance/index.ts';
import { HealthModule } from '../../../src/engine/health/index.ts';
import {
  buildLifeSummary,
  createOrUpdateWill,
  endDynastyGameOver,
  LegacyModule,
  settleDeceasedEstate,
  takeoverAsLivingHeir,
  validateFamilyDAG,
} from '../../../src/engine/legacy/index.ts';

describe('F18: Wills, Debt-First Estate Settlement, Living-Heir Dynasty & Full M3 TurnProcessor Integration', () => {
  it('settles debts before estate distribution, protects insolvent heirs, and freezes contracts/businesses/events on death (Sec 54)', () => {
    let state = createNewLife({ lifeSeed: 'f18-estate', birthYearCE: 1960 });
    state = {
      ...state,
      meta: { ...state.meta, calendarYearCE: 2025 },
      people: {
        ...state.people,
        [state.protagonistId]: {
          ...state.people[state.protagonistId]!,
          age: 65,
          lifeStage: 'senior',
        },
      },
      finance: {
        ...state.finance,
        cashTHB: 100000,
        bankBalanceTHB: 400000,
      },
      ventures: {
        ...state.ventures,
        businesses: {
          biz_1: {
            id: 'biz_1',
            version: 1,
            status: 'active',
            startDate: { year: 2010, subMonth: 1 },
            endDate: null,
            ownerId: state.protagonistId,
            nameTH: 'ร้านกาแฟจำลอง',
            sector: 'retail_food',
            locationId: 'TH-10',
            corporateCashTHB: 50000,
            valuationTHB: 500000,
            employeeCount: 3,
            productionCapacityUnits: 100,
            reputationScore: 70,
            lastYearRevenueTHB: 300000,
            lastYearNetProfitTHB: 80000,
          },
        },
      },
      events: {
        ...state.events,
        instances: {
          ev_pending: {
            id: 'ev_pending',
            version: 1,
            status: 'queued',
            startDate: { year: 2025, subMonth: 1 },
            endDate: null,
            ownerId: state.protagonistId,
            templateId: 'tpl_test',
            yearCE: 2025,
            subMonth: 1,
            source: 'approved_catalog',
            titleTH: 'เหตุการณ์รอตัดสินใจ',
            narrativeTH: 'รายละเอียด',
            rarity: 'common',
            rngRecordIds: [],
            choices: [],
          },
        },
      },
    };

    // Adopt an adult-ish child (age 22)
    const adopted = adoptChild(state, 22);
    expect(adopted.ok).toBe(true);
    state = adopted.state;
    const childId = adopted.child!.id;
    const childInitialCash = state.people[childId]!.npcAutonomy?.cashTHB ?? 0;

    // Add a 300,000 THB debt
    const loan = originateLoan(state, {
      liabilityType: 'personal_loan',
      principalTHB: 300000,
      termMonths: 36,
      bypassFormalUnderwriting: true,
    });
    expect(loan.ok).toBe(true);
    state = loan.state;

    // Write a Will leaving 100% to child
    const willRes = createOrUpdateWill(state, { [childId]: 1.0 }, 0);
    expect(willRes.ok).toBe(true);
    state = willRes.state;

    // Protagonist dies
    state = {
      ...state,
      people: {
        ...state.people,
        [state.protagonistId]: {
          ...state.people[state.protagonistId]!,
          isAlive: false,
          status: 'deceased',
          endDate: { year: 2025, subMonth: 12 },
          deathCauseTH: 'ชราภาพตามธรรมชาติ',
        },
      },
    };

    const settled = settleDeceasedEstate(state, 2025, 12);
    const estate = Object.values(settled.dynasty.estates)[0]!;
    expect(estate.settledDebtsTHB).toBe(300000);
    expect(estate.netDistributableTHB).toBe(estate.grossAssetsTHB - 300000);
    expect(settled.ventures.businesses.biz_1!.status).toBe('suspended');
    expect(settled.events.instances.ev_pending!.status).toBe('cancelled');

    // Idempotent re-settlement does NOT duplicate inheritance
    const resettled = settleDeceasedEstate(settled, 2025, 12);
    expect(resettled.people[childId]!.npcAutonomy!.cashTHB).toBe(
      childInitialCash + estate.heirDistributions[childId]!,
    );

    // Living-heir takeover preserves heir's ACTUAL age (22) and world year (2025)
    const summary = buildLifeSummary(resettled);
    expect(summary.eligibleLivingHeirIds).toContain(childId);

    const takeover = takeoverAsLivingHeir(resettled, childId);
    expect(takeover.ok).toBe(true);
    expect(takeover.state.protagonistId).toBe(childId);
    expect(takeover.state.meta.calendarYearCE).toBe(2025);
    expect(takeover.state.meta.generationIndex).toBe(2);
    expect(takeover.state.people[childId]!.age).toBe(22);
    expect(takeover.state.finance.cashTHB).toBe(resettled.people[childId]!.npcAutonomy!.cashTHB);
  });

  it('detects family DAG cycles and handles game over with isolated achievements', () => {
    const state = createNewLife({ lifeSeed: 'f18-dag', birthYearCE: 2000 });
    const p = state.people[state.protagonistId]!;
    const cyclicPeople = {
      ...state.people,
      [p.id]: {
        ...p,
        biologicalParentIds: [p.id],
      },
    };
    const issues = validateFamilyDAG(cyclicPeople);
    expect(issues.some((i) => i.code === 'DAG_CYCLE_DETECTED')).toBe(true);

    const over = endDynastyGameOver({
      ...state,
      dynasty: {
        ...state.dynasty,
        unlockedAchievementIds: ['ach_first_step'],
        compendiumIds: ['comp_1'],
      },
    });
    expect(over.gameOver).toBe(true);
    expect(over.carryoverCashTHB).toBe(0);
    expect(over.preservedAchievements).toContain('ach_first_step');
  });

  it('runs a multi-year life loop through TurnProcessor with all 5 M3 SimulationModules registered', () => {
    const registry = new SimulationModuleRegistry();
    registry.register(new EducationModule());
    registry.register(new FinanceModule());
    registry.register(new FamilyModule());
    registry.register(new HealthModule());
    registry.register(new LegacyModule());

    const processor = new TurnProcessor(registry);
    let state = createNewLife({
      lifeSeed: 'm3-full-integration',
      birthYearCE: 2000,
      socioTierOverride: 'middle_class',
    });

    for (let i = 0; i < 5; i += 1) {
      const res = processor.startAnnualTurn(state);
      expect(res.ok).toBe(true);
      state = res.state;
    }

    expect(state.people[state.protagonistId]!.age).toBe(5);
    expect(state.meta.calendarYearCE).toBe(2005);
    expect(state.meta.remainingTimePoints).toBe(12);

    // All 5 modules validate invariants cleanly
    for (const mod of registry.getOrderedModules()) {
      expect(mod.validateInvariants?.(state) ?? []).toHaveLength(0);
    }
  });
});
