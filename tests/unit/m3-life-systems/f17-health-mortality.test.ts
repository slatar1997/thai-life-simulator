import { describe, expect, it } from 'vitest';
import { DISEASE_CATALOG, TREATMENT_CATALOG } from '../../../src/data/health/index.ts';
import { createNewLife } from '../../../src/engine/core/index.ts';
import {
  attendMentalHealthTherapy,
  computeAnnualMortalityHazard,
  getPerceivedSymptomsForCondition,
  grantDisabilityAccommodation,
  HealthModule,
  performMedicalCheckup,
  startOrRunTreatment,
} from '../../../src/engine/health/index.ts';

describe('F17: 3-Layer Physical Health, Thai Hospital Tiers, Mental Health & Mortality', () => {
  it('provides approved disease (>=25 across 6 categories) and treatment (>=20 across 5 hospital tiers) catalogs', () => {
    expect(DISEASE_CATALOG.length).toBeGreaterThanOrEqual(25);
    const categories = new Set(DISEASE_CATALOG.map((d) => d.category));
    expect(categories.size).toBe(6);

    expect(TREATMENT_CATALOG.length).toBeGreaterThanOrEqual(20);
    const tiers = new Set(TREATMENT_CATALOG.map((t) => t.hospitalTier));
    expect(tiers.size).toBe(5);
  });

  it('implements 3-layer health (latent -> symptomatic -> diagnosed -> treated), disability accommodations, and therapy', () => {
    let state = createNewLife({ lifeSeed: 'f17-health', birthYearCE: 1990 });
    state = {
      ...state,
      meta: { ...state.meta, calendarYearCE: 2025 },
      people: {
        ...state.people,
        [state.protagonistId]: {
          ...state.people[state.protagonistId]!,
          age: 35,
          lifeStage: 'adult',
          secondaryStats: { ...state.people[state.protagonistId]!.secondaryStats, stress: 75 },
        },
      },
      finance: { ...state.finance, cashTHB: 50000 },
      health: {
        ...state.health,
        conditions: {
          cond_latent: {
            id: 'cond_latent',
            version: 1,
            status: 'latent_undiagnosed',
            startDate: { year: 2025, subMonth: 1 },
            endDate: null,
            ownerId: state.protagonistId,
            conditionCode: 'COND_HYPERTENSION',
            nameTH: 'โรคความดันโลหิตสูง',
            category: 'chronic_physical',
            severity: 40,
            isDiagnosedByDoctor: false,
            annualMortalityHazardDelta: 0.012,
            annualHealthDrain: 3,
            activeTreatmentId: null,
          },
        },
      },
    };

    // Latent condition has no perceived symptoms until checkup or progression
    expect(getPerceivedSymptomsForCondition(state.health.conditions.cond_latent!)).toHaveLength(0);

    // Cannot treat undiagnosed latent condition before checkup
    const preTreat = startOrRunTreatment(state, 'cond_latent');
    expect(preTreat.ok).toBe(false);

    // Checkup reveals and diagnoses latent condition
    const checkup = performMedicalCheckup(state, 'universal_gold_card');
    expect(checkup.ok).toBe(true);
    expect(checkup.discoveredCodes).toContain('COND_HYPERTENSION');
    expect(checkup.state.health.conditions.cond_latent!.isDiagnosedByDoctor).toBe(true);

    // Treatment across hospital tier succeeds
    const treated = startOrRunTreatment(checkup.state, 'cond_latent', 'private_hospital');
    expect(treated.ok).toBe(true);

    // Mental health therapy reduces stress and improves mentalHealthScore without equating low happiness to disorder
    const therapy = attendMentalHealthTherapy(treated.state);
    expect(therapy.ok).toBe(true);
    expect(therapy.state.health.mentalHealthScore).toBeGreaterThan(treated.state.health.mentalHealthScore);

    // Non-devaluing disability accommodation
    const acc = grantDisabilityAccommodation(therapy.state, 'DIS_MOBILITY');
    expect(acc.ok).toBe(true);
    expect(acc.state.people[state.protagonistId]!.disabilities[0]!.welfareEligible).toBe(true);

    const mod = new HealthModule();
    expect(mod.validateInvariants(acc.state)).toHaveLength(0);
  });

  it('never causes instant death from zero cash or zero happiness and scales mortality hazard realistically by age', () => {
    const youngBrokeSad = createNewLife({ lifeSeed: 'f17-mort', birthYearCE: 2000 });
    const zeroState = {
      ...youngBrokeSad,
      meta: { ...youngBrokeSad.meta, calendarYearCE: 2025 },
      people: {
        ...youngBrokeSad.people,
        [youngBrokeSad.protagonistId]: {
          ...youngBrokeSad.people[youngBrokeSad.protagonistId]!,
          age: 25,
          lifeStage: 'adult' as const,
          stats: { happiness: 0, health: 80, smarts: 70, looks: 60 },
        },
      },
      finance: { ...youngBrokeSad.finance, cashTHB: 0, bankBalanceTHB: 0 },
    };

    const youngHazard = computeAnnualMortalityHazard(zeroState);
    expect(youngHazard).toBeLessThan(0.01);

    const elderState = {
      ...zeroState,
      people: {
        ...zeroState.people,
        [zeroState.protagonistId]: {
          ...zeroState.people[zeroState.protagonistId]!,
          age: 88,
          lifeStage: 'senior' as const,
        },
      },
    };
    const elderHazard = computeAnnualMortalityHazard(elderState);
    expect(elderHazard).toBeGreaterThan(youngHazard * 10);
  });
});
