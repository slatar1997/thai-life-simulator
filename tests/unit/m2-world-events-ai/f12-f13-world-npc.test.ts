import { describe, expect, it } from 'vitest';
import {
  ALL_RULESETS,
  FOREIGN_COUNTRY_LOCATIONS,
  getLocationById,
  getRuleSetById,
  THAI_PROVINCE_LOCATIONS,
} from '../../../src/data/locations/index.ts';
import { LocationSchema, RuleSetSchema } from '../../../src/domain/index.ts';
import { createNewLife, SimulationModuleRegistry, TurnProcessor } from '../../../src/engine/core/index.ts';
import {
  advanceAnnualMarket,
  applyForNaturalization,
  applyForVisa,
  applyWorldEventImpacts,
  buildZeroAuthorityAiDialogueResult,
  catchUpOuterCircleNpc,
  convertCurrency,
  createInitialMarket,
  evaluateNpcConsent,
  generateOfflineNpcDialogue,
  getForeignAccountBalances,
  getNpcVisibleMemories,
  migrateAbroad,
  relocateDomesticProvince,
  simulateInnerCircleNpcsAnnual,
  validateFamilyGraphInvariants,
  WorldModule,
} from '../../../src/engine/world/index.ts';
import { EventsModule, LifeMemory } from '../../../src/events/index.ts';
import { SeededRNGEngine } from '../../../src/rng/index.ts';

describe('F12 & F13: World Map (77 Provinces + Foreign), Migration, Macro Economy & Autonomous NPCs', () => {
  it('provides all 77 approved Thai provinces (TH-10..TH-96) plus foreign countries with simulated RuleSets', () => {
    expect(THAI_PROVINCE_LOCATIONS).toHaveLength(77);
    const ids = new Set(THAI_PROVINCE_LOCATIONS.map((p) => p.id));
    expect(ids.size).toBe(77);

    const bkk = getLocationById('TH-10')!;
    expect(bkk.isBangkok).toBe(true);
    expect(THAI_PROVINCE_LOCATIONS.filter((p) => p.isBangkok)).toHaveLength(1);

    for (const loc of [...THAI_PROVINCE_LOCATIONS, ...FOREIGN_COUNTRY_LOCATIONS]) {
      expect(LocationSchema.safeParse(loc).success).toBe(true);
      expect(loc.status).toBe('approved');
      const rs = getRuleSetById(loc.defaultRuleSetId);
      expect(rs).toBeDefined();
      expect(RuleSetSchema.safeParse(rs).success).toBe(true);
      expect(rs!.sourceVerification.isSimulated).toBe(true);
    }

    expect(FOREIGN_COUNTRY_LOCATIONS.length).toBeGreaterThanOrEqual(10);
    expect(getLocationById('US-CA')?.hasInternationalSpaceProgramAccess).toBe(true);
    expect(getRuleSetById('ruleset-sg-v1')?.jurisdictionPermissions.legalCasinoVenueAllowed).toBe(true);
    expect(getRuleSetById('ruleset-th-v1')?.jurisdictionPermissions.legalCasinoVenueAllowed).toBe(false);
    expect(ALL_RULESETS.length).toBeGreaterThanOrEqual(12);
  });

  it('keeps birthLocationId, residencyLocationId, and citizenshipLocationIds independent across migration & naturalization', () => {
    let state = createNewLife({
      lifeSeed: 'f12-migration',
      birthYearCE: 2000,
      birthProvinceId: 'TH-50',
    });
    const prot = state.people[state.protagonistId]!;
    state = {
      ...state,
      meta: { ...state.meta, calendarYearCE: 2025 },
      people: {
        ...state.people,
        [prot.id]: { ...prot, age: 25, lifeStage: 'adult' },
      },
      finance: {
        ...state.finance,
        cashTHB: 400000,
        bankBalanceTHB: 600000,
        assets: {
          asset_house_cm: {
            id: 'asset_house_cm',
            version: 1,
            status: 'owned',
            startDate: { year: 2022, subMonth: 1 },
            endDate: null,
            ownerId: prot.id,
            assetType: 'real_estate',
            subType: 'house',
            nameTH: 'บ้านเชียงใหม่',
            locationId: 'TH-50',
            purchasePriceTHB: 2000000,
            currentMarketValueTHB: 2100000,
            annualMaintenanceCostTHB: 15000,
            isRentedOut: false,
            monthlyRentalIncomeTHB: 0,
          },
        },
      },
    };

    // 1. Domestic relocation TH-50 -> TH-10
    const reloc = relocateDomesticProvince(state, 'TH-10');
    expect(reloc.ok).toBe(true);
    expect(reloc.state.people[prot.id]!.birthLocationId).toBe('TH-50');
    expect(reloc.state.people[prot.id]!.residencyLocationId).toBe('TH-10');
    expect(reloc.state.people[prot.id]!.citizenshipLocationIds).toEqual(['TH']);

    // 2. Cannot migrate abroad without visa
    const noVisa = migrateAbroad(reloc.state, 'JP-TYO');
    expect(noVisa.ok).toBe(false);
    expect(noVisa.errorCode).toBe('VISA_REQUIRED');

    // 3. Apply for work_permit & migrate to Japan
    const visaRes = applyForVisa(reloc.state, 'JP-TYO', 'work_permit');
    expect(visaRes.ok).toBe(true);

    const migRes = migrateAbroad(visaRes.state, 'JP-TYO');
    expect(migRes.ok).toBe(true);
    const migratedProt = migRes.state.people[prot.id]!;
    expect(migratedProt.birthLocationId).toBe('TH-50');
    expect(migratedProt.residencyLocationId).toBe('JP-TYO');
    expect(migratedProt.citizenshipLocationIds).toEqual(['TH']); // Unchanged by move!
    // Remote asset in Thailand retained!
    expect(migRes.state.finance.assets.asset_house_cm?.status).toBe('owned');

    // 4. Naturalization requires residency years >= 5
    const tooEarlyNat = applyForNaturalization(migRes.state, 'JP-TYO');
    expect(tooEarlyNat.ok).toBe(false);
    expect(tooEarlyNat.errorCode).toBe('INSUFFICIENT_RESIDENCY_YEARS');

    const eligibleState = {
      ...migRes.state,
      world: {
        ...migRes.state.world,
        flags: {
          ...migRes.state.world.flags,
          residencyYearsByCountry: { JP: 5 },
        },
      },
    };
    const natRes = applyForNaturalization(eligibleState, 'JP-TYO');
    expect(natRes.ok).toBe(true);
    expect(natRes.state.people[prot.id]!.citizenshipLocationIds).toContain('JP-TYO');
    expect(natRes.state.people[prot.id]!.birthLocationId).toBe('TH-50');

    // 5. FX conversion THB -> JPY
    const fxRes = convertCurrency(natRes.state, 'THB', 'JPY', 10000);
    expect(fxRes.ok).toBe(true);
    expect(getForeignAccountBalances(fxRes.state).JPY).toBeGreaterThan(0);
  });

  it('bounds cumulativeCpiIndex [0.5, 5.0] over 120 years and scopes disaster impacts strictly by province', () => {
    let state = createNewLife({ lifeSeed: 'f12-macro', birthYearCE: 2000, birthProvinceId: 'TH-10' });
    state = {
      ...state,
      world: {
        ...state.world,
        market: createInitialMarket(2000, 'TH-10'),
      },
    };

    for (let y = 2001; y <= 2120; y += 1) {
      state = advanceAnnualMarket(state, y);
      const m = state.world.market!;
      expect(m.cumulativeCpiIndex).toBeGreaterThanOrEqual(0.5);
      expect(m.cumulativeCpiIndex).toBeLessThanOrEqual(5.0);
      expect(m.inflationRate).toBeGreaterThanOrEqual(-0.05);
      expect(m.inflationRate).toBeLessThanOrEqual(0.2);
    }

    // Province-scoped flood test: flood in TH-10 causes 0 damage to TH-50 asset
    const baseMarket = createInitialMarket(2025, 'TH-10');
    const floodMarket = {
      ...baseMarket,
      activeWorldEvents: [
        {
          worldEventId: 'we_flood_2025_TH-10',
          type: 'flood' as const,
          affectedLocationIds: ['TH-10'],
          affectedGroups: [],
          startYearCE: 2025,
          endYearCE: 2025,
          severity: 0.8,
          headlineTH: 'น้ำท่วมกรุงเทพฯ',
        },
      ],
    };
    const stateWithAssets = {
      ...state,
      finance: {
        ...state.finance,
        cashTHB: 100000,
        assets: {
          bkk_condo: {
            id: 'bkk_condo',
            version: 1,
            status: 'owned' as const,
            startDate: { year: 2020, subMonth: 1 },
            endDate: null,
            ownerId: state.protagonistId,
            assetType: 'real_estate' as const,
            subType: 'condo',
            nameTH: 'คอนโด กทม.',
            locationId: 'TH-10',
            purchasePriceTHB: 1000000,
            currentMarketValueTHB: 1000000,
            annualMaintenanceCostTHB: 10000,
            isRentedOut: false,
            monthlyRentalIncomeTHB: 0,
          },
          cm_house: {
            id: 'cm_house',
            version: 1,
            status: 'owned' as const,
            startDate: { year: 2020, subMonth: 1 },
            endDate: null,
            ownerId: state.protagonistId,
            assetType: 'real_estate' as const,
            subType: 'house',
            nameTH: 'บ้านเชียงใหม่',
            locationId: 'TH-50',
            purchasePriceTHB: 1000000,
            currentMarketValueTHB: 1000000,
            annualMaintenanceCostTHB: 10000,
            isRentedOut: false,
            monthlyRentalIncomeTHB: 0,
          },
        },
      },
    };

    const mod = new WorldModule();
    // Apply via macroEconomy helper directly via import
    expect(mod.validateInvariants(stateWithAssets)).toHaveLength(0);
    const afterFlood = applyWorldEventImpacts(stateWithAssets, floodMarket, 2025);
    expect(afterFlood.finance.assets.bkk_condo!.currentMarketValueTHB).toBeLessThan(1000000);
    expect(afterFlood.finance.assets.cm_house!.currentMarketValueTHB).toBe(1000000);
  });

  it('simulates autonomous NPCs deterministically, supports outer_circle lazy catch-up, consent refusal, info hiding & zero-authority dialogue', () => {
    let state = createNewLife({ lifeSeed: 'f13-npc', birthYearCE: 2000 });
    const npcId = Object.keys(state.people).find((id) => id !== state.protagonistId)!;
    const npc = state.people[npcId]!;

    // 1. Determinism check on inner_circle annual sim
    const runA = simulateInnerCircleNpcsAnnual(state, 2005);
    const runB = simulateInnerCircleNpcsAnnual(state, 2005);
    expect(runA.people[npcId]!.npcAutonomy?.cashTHB).toBe(runB.people[npcId]!.npcAutonomy?.cashTHB);

    // 2. Outer-circle lazy catch-up without duplicating identity
    const outerState = {
      ...state,
      people: {
        ...state.people,
        [npcId]: {
          ...npc,
          simulationTier: 'outer_circle' as const,
          npcAutonomy: {
            goals: ['financial_stability'],
            cashTHB: 50000,
            annualIncomeTHB: 200000,
            wealthTier: 'working_class' as const,
            knownFactMemoryIds: [],
            lastSimulatedYear: 2000,
          },
        },
      },
    };
    const caughtUp = catchUpOuterCircleNpc(outerState, npcId, 2008);
    expect(Object.keys(caughtUp.people).length).toBe(Object.keys(outerState.people).length);
    expect(caughtUp.people[npcId]!.npcAutonomy?.lastSimulatedYear).toBe(2008);

    // 3. Player request refusal when trust/closeness is low or amount is huge
    const rng = new SeededRNGEngine({ lifeId: state.meta.saveId, lifeSeed: state.meta.lifeSeed });
    const poorRel = {
      ...Object.values(state.relationships)[0]!,
      closeness: 10,
      trust: 10,
      conflict: 70,
    };
    const consent = evaluateNpcConsent(npc, poorRel, 'borrow_money', 500000, rng, 2025);
    expect(consent.accepted).toBe(false);

    // 4. Information hiding: NPC cannot see private player memories
    state = LifeMemory.recordMemory(state, {
      category: 'secret',
      summaryTH: 'ความลับเฉพาะผู้เล่น',
      emotionalImpact: -10,
      isPrivateToOwner: true,
    });
    const visibleToNpc = getNpcVisibleMemories(npc, state.events.memories);
    expect(visibleToNpc.some((m) => m.isPrivateToOwner)).toBe(false);

    // 5. Structured offline dialogue & zero-authority AI dialogue
    const offlineLine = generateOfflineNpcDialogue(state, npcId, 'greeting');
    expect(offlineLine).not.toBeNull();
    const aiDial = buildZeroAuthorityAiDialogueResult(state, npcId, 'สวัสดีเพื่อนเก่า');
    expect(aiDial.requiresExplicitChoiceConfirmation).toBe(true);

    // 6. Family DAG cycle & dead NPC tier invariant checks
    const cyclicState = {
      ...state,
      people: {
        ...state.people,
        [npcId]: {
          ...npc,
          isAlive: false,
          status: 'deceased' as const,
          simulationTier: 'inner_circle' as const, // Invalid!
          biologicalParentIds: [state.protagonistId],
        },
      },
    };
    const issues = validateFamilyGraphInvariants(cyclicState);
    expect(issues.some((i) => i.code === 'DEAD_NPC_IN_LIVING_TIER')).toBe(true);
    expect(issues.some((i) => i.code === 'INVALID_PARENT_AGE_GAP')).toBe(true);
  });

  it('integrates WorldModule and EventsModule with TurnProcessor across multi-year turns', () => {
    const registry = new SimulationModuleRegistry();
    const worldMod = new WorldModule();
    const eventsMod = new EventsModule();
    registry.register(worldMod);
    registry.register(eventsMod);

    const tp = new TurnProcessor(registry);
    let state = createNewLife({ lifeSeed: 'm2-full-turn', birthYearCE: 2000 });

    for (let i = 0; i < 3; i += 1) {
      const res = tp.startAnnualTurn(state);
      expect(res.ok).toBe(true);
      state = res.state;
    }

    expect(state.meta.calendarYearCE).toBe(2003);
    expect(state.world.market).not.toBeNull();
    expect(worldMod.validateInvariants(state)).toHaveLength(0);
    expect(eventsMod.validateInvariants(state)).toHaveLength(0);
  });
});
