import {
  clampStat,
  GameState,
  HealthCondition,
  HospitalTier,
  roundTHB,
  Treatment,
} from '../../domain/index.ts';
import {
  DISABILITY_CATALOG,
  DISEASE_BY_CODE,
  DISEASE_CATALOG,
  HOSPITAL_TIER_CONFIG,
  TREATMENT_CATALOG,
} from '../../data/health/index.ts';
import { INSURANCE_BY_TYPE } from '../../data/assets/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';
import { getActiveInsurancePolicies, postLedgerTransaction } from '../finance/index.ts';

function getHealthRng(state: GameState): SeededRNGEngine {
  return SeededRNGEngine.fromSerialized({
    lifeId: state.meta.saveId,
    lifeSeed: state.meta.lifeSeed,
    rngVersion: 'tls-rng-v1',
    ruleSetVersion: state.world.ruleSetId,
    streamCursors: state.events.rngCursors,
    records: state.events.rngRecords,
  });
}

function saveRng(state: GameState, rng: SeededRNGEngine, yearCE: number): GameState {
  const serialized = rng.serialize(10, yearCE);
  return {
    ...state,
    events: {
      ...state.events,
      rngRecords: serialized.records,
      rngCursors: serialized.streamCursors,
    },
  };
}

export function resolveEffectiveHospitalTier(
  state: GameState,
  requestedTier?: HospitalTier,
): HospitalTier {
  if (state.law.isIncarcerated) return 'prison_infirmary';
  if (requestedTier) return requestedTier;
  if (state.finance.welfareFlags.includes('social_security')) return 'social_security';
  if (state.finance.welfareFlags.includes('universal_gold_card')) return 'universal_gold_card';
  return (state.health.hospitalTier as HospitalTier) || 'universal_gold_card';
}

export function getPerceivedSymptomsForCondition(cond: HealthCondition): string[] {
  if (cond.status === 'latent_undiagnosed' || cond.status === 'cured') {
    return [];
  }
  const tmpl = DISEASE_BY_CODE.get(cond.conditionCode);
  return tmpl?.symptomsTH ?? ['อ่อนเพลียและไม่สบายตัว'];
}

export function performMedicalCheckup(
  state: GameState,
  tierOverride?: HospitalTier,
): { ok: boolean; state: GameState; discoveredCodes: string[]; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, discoveredCodes: [], messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }

  const tier = resolveEffectiveHospitalTier(state, tierOverride);
  const baseFee = tier === 'private_hospital' ? 2500 : tier === 'abroad_specialist' ? 15000 : tier === 'prison_infirmary' ? 0 : 150;
  let nextState = state;

  if (baseFee > 0) {
    const scope = nextState.finance.bankBalanceTHB >= baseFee ? 'bank_deposit' : 'personal_cash';
    const led = postLedgerTransaction(nextState, {
      transactionId: `checkup_${nextState.meta.calendarYearCE}_${nextState.finance.ledger.length + 1}`,
      yearCE: nextState.meta.calendarYearCE,
      subMonth: nextState.meta.subMonth,
      accountScope: scope,
      direction: 'outflow',
      category: 'health',
      amountTHB: baseFee,
      descriptionTH: `ตรวจสุขภาพประจำปี (${HOSPITAL_TIER_CONFIG[tier].nameTH})`,
    });
    if (!led.ok) {
      return { ok: false, state, discoveredCodes: [], messageTH: 'เงินไม่เพียงพอสำหรับค่าตรวจสุขภาพ' };
    }
    nextState = led.state;
  }

  const discoveredCodes: string[] = [];
  const nextConditions = { ...nextState.health.conditions };

  for (const cond of Object.values(nextConditions)) {
    if (cond.status === 'latent_undiagnosed' || cond.status === 'symptomatic_unverified') {
      nextConditions[cond.id] = {
        ...cond,
        status: 'diagnosed',
        isDiagnosedByDoctor: true,
      };
      discoveredCodes.push(cond.conditionCode);
    }
  }

  nextState = {
    ...nextState,
    health: {
      ...nextState.health,
      conditions: nextConditions,
    },
  };

  return {
    ok: true,
    state: nextState,
    discoveredCodes,
    messageTH:
      discoveredCodes.length > 0
        ? `ตรวจพบและวินิจฉัยโรค/ภาวะสุขภาพจำนวน ${discoveredCodes.length} รายการ`
        : 'ตรวจสุขภาพเรียบร้อย ไม่พบความผิดปกติเพิ่มเติม',
  };
}

export function startOrRunTreatment(
  state: GameState,
  conditionId: string,
  tierOverride?: HospitalTier,
): { ok: boolean; state: GameState; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }

  const cond = state.health.conditions[conditionId];
  if (!cond || cond.status === 'cured') {
    return { ok: false, state, messageTH: 'ไม่พบภาวะสุขภาพที่ต้องรักษา' };
  }
  if (!cond.isDiagnosedByDoctor && cond.status === 'latent_undiagnosed') {
    return { ok: false, state, messageTH: 'ยังไม่ได้ตรวจพบหรือวินิจฉัยโรค กรุณาพบแพทย์/ตรวจสุขภาพก่อน' };
  }

  const tier = resolveEffectiveHospitalTier(state, tierOverride);
  const template =
    TREATMENT_CATALOG.find(
      (t) => t.hospitalTier === tier && t.targetCategories.includes(cond.category),
    ) ??
    TREATMENT_CATALOG.find((t) => t.hospitalTier === tier)!;

  // Compute out-of-pocket cost after welfare/insurance
  const rawCost = template.baseAnnualCostTHB;
  let covered = 0;
  if (tier === 'universal_gold_card' || tier === 'social_security' || tier === 'prison_infirmary') {
    covered = roundTHB(rawCost * (1 - HOSPITAL_TIER_CONFIG[tier].copayRatio));
  } else if (tier === 'private_hospital' && getActiveInsurancePolicies(state).includes('health_insurance')) {
    const ins = INSURANCE_BY_TYPE.get('health_insurance')!;
    covered = roundTHB(Math.max(0, rawCost - ins.deductibleTHB) * ins.coverageRatio);
  }
  const outOfPocket = roundTHB(Math.max(0, rawCost - covered));

  let nextState = state;
  if (outOfPocket > 0) {
    const scope = nextState.finance.bankBalanceTHB >= outOfPocket ? 'bank_deposit' : 'personal_cash';
    const led = postLedgerTransaction(nextState, {
      transactionId: `treat_${cond.id}_${nextState.meta.calendarYearCE}_${nextState.finance.ledger.length + 1}`,
      yearCE: nextState.meta.calendarYearCE,
      subMonth: nextState.meta.subMonth,
      accountScope: scope,
      direction: 'outflow',
      category: 'health',
      amountTHB: outOfPocket,
      descriptionTH: `ค่ารักษา: ${template.nameTH}`,
    });
    if (!led.ok) {
      return { ok: false, state, messageTH: 'เงินไม่เพียงพอสำหรับค่ารักษาพยาบาล' };
    }
    nextState = led.state;
  }

  const rng = getHealthRng(nextState);
  const { success: effective } = rng.rollProbability(
    'health',
    nextState.meta.calendarYearCE,
    `treat_efficacy_${cond.conditionCode}`,
    template.baseEfficacy,
  );
  const { success: hasSideEffect } = rng.rollProbability(
    'health',
    nextState.meta.calendarYearCE,
    `treat_side_effect_${cond.conditionCode}`,
    template.sideEffectProbability,
  );
  nextState = saveRng(nextState, rng, nextState.meta.calendarYearCE);

  const treatId = `tr_${cond.id}_${nextState.meta.calendarYearCE}`;
  const treatment: Treatment = {
    id: treatId,
    version: 1,
    status: 'active',
    startDate: { year: nextState.meta.calendarYearCE, subMonth: nextState.meta.subMonth },
    endDate: null,
    ownerId: protagonist.id,
    conditionId: cond.id,
    hospitalTier: tier,
    nameTH: template.nameTH,
    annualCostTHB: rawCost,
    coveredByWelfareOrInsuranceTHB: covered,
    efficacyProbability: template.baseEfficacy,
    sideEffectProbability: template.sideEffectProbability,
  };

  const diseaseSpec = DISEASE_BY_CODE.get(cond.conditionCode);
  let newStatus: HealthCondition['status'] = 'diagnosed';
  let newSeverity = cond.severity;

  if (effective) {
    newSeverity = clampStat(cond.severity - 28);
    if (newSeverity <= 10) {
      newStatus = diseaseSpec?.isChronic ? 'in_remission' : 'cured';
    } else if (diseaseSpec?.isChronic && newSeverity <= 25) {
      newStatus = 'in_remission';
    }
  }

  const healthDelta = (effective ? 6 : 1) - (hasSideEffect ? 4 : 0);
  const updatedProtagonist = {
    ...nextState.people[protagonist.id]!,
    stats: {
      ...nextState.people[protagonist.id]!.stats,
      health: clampStat(nextState.people[protagonist.id]!.stats.health + healthDelta),
    },
  };

  return {
    ok: true,
    state: {
      ...nextState,
      people: {
        ...nextState.people,
        [protagonist.id]: updatedProtagonist,
      },
      health: {
        ...nextState.health,
        conditions: {
          ...nextState.health.conditions,
          [cond.id]: {
            ...cond,
            status: newStatus,
            isDiagnosedByDoctor: true,
            severity: newSeverity,
            activeTreatmentId: newStatus === 'cured' ? null : treatId,
            endDate: newStatus === 'cured' ? { year: nextState.meta.calendarYearCE, subMonth: nextState.meta.subMonth } : null,
          },
        },
        treatments: {
          ...nextState.health.treatments,
          [treatId]: {
            ...treatment,
            status: newStatus === 'cured' ? 'completed' : 'active',
          },
        },
      },
    },
    messageTH: effective
      ? `การรักษาได้ผลดี (${newStatus === 'cured' ? 'หายเป็นปกติ' : newStatus === 'in_remission' ? 'อาการสงบ' : 'อาการดีขึ้น'})`
      : 'ได้รับการรักษาต่อเนื่อง อาการยังทรงตัว',
  };
}

export function attendMentalHealthTherapy(
  state: GameState,
): { ok: boolean; state: GameState; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }

  const fee = 1200;
  let nextState = state;
  if (state.finance.bankBalanceTHB >= fee || state.finance.cashTHB >= fee) {
    const scope = state.finance.bankBalanceTHB >= fee ? 'bank_deposit' : 'personal_cash';
    const led = postLedgerTransaction(state, {
      transactionId: `therapy_${state.meta.calendarYearCE}_${state.finance.ledger.length + 1}`,
      yearCE: state.meta.calendarYearCE,
      subMonth: state.meta.subMonth,
      accountScope: scope,
      direction: 'outflow',
      category: 'health',
      amountTHB: fee,
      descriptionTH: 'ปรึกษาจิตแพทย์ / นักจิตวิทยา',
    });
    if (led.ok) nextState = led.state;
  }

  const nextMental = clampStat(nextState.health.mentalHealthScore + 12);
  const nextStress = clampStat(protagonist.secondaryStats.stress - 15);

  return {
    ok: true,
    state: {
      ...nextState,
      people: {
        ...nextState.people,
        [protagonist.id]: {
          ...protagonist,
          secondaryStats: {
            ...protagonist.secondaryStats,
            stress: nextStress,
          },
        },
      },
      health: {
        ...nextState.health,
        mentalHealthScore: nextMental,
      },
    },
    messageTH: 'เข้ารับคำปรึกษาสุขภาพจิต ความเครียดลดลงและสภาพจิตใจดีขึ้น',
  };
}

export function grantDisabilityAccommodation(
  state: GameState,
  disabilityCode: string,
): { ok: boolean; state: GameState; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist) return { ok: false, state, messageTH: 'ไม่พบข้อมูลตัวละคร' };
  const tmpl = DISABILITY_CATALOG.find((d) => d.code === disabilityCode);
  if (!tmpl) return { ok: false, state, messageTH: 'ไม่พบข้อมูลความพิการที่ระบุ' };

  if (protagonist.disabilities.some((d) => d.code === disabilityCode)) {
    return { ok: true, state, messageTH: 'มีสิทธิ์และสิ่งอำนวยความสะดวกนี้อยู่แล้ว' };
  }

  return {
    ok: true,
    state: {
      ...state,
      people: {
        ...state.people,
        [protagonist.id]: {
          ...protagonist,
          disabilities: [
            ...protagonist.disabilities,
            {
              code: tmpl.code,
              nameTH: tmpl.nameTH,
              accommodations: [...tmpl.accommodations],
              welfareEligible: tmpl.welfareEligible,
            },
          ],
        },
      },
    },
    messageTH: `บันทึกสิทธิและสิ่งอำนวยความสะดวกสำหรับ ${tmpl.nameTH} แล้ว`,
  };
}

export function processAnnualHealthProgression(state: GameState, yearCE: number): GameState {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) return state;

  let nextState = state;
  const rng = getHealthRng(nextState);
  const nextConditions = { ...nextState.health.conditions };
  let totalHealthDrain = 0;

  // 1. Existing conditions progression (acute recovery, latent -> symptomatic, chronic recurrence, drain)
  for (const cond of Object.values(nextConditions)) {
    if (cond.status === 'cured') continue;
    const condTmpl = DISEASE_BY_CODE.get(cond.conditionCode);
    if (condTmpl && !condTmpl.isChronic && cond.startDate.year < yearCE) {
      const recoveryProb = cond.activeTreatmentId ? 0.95 : 0.72;
      const { success: recovered } = rng.rollProbability(
        'health',
        yearCE,
        `acute_recover_${cond.conditionCode}_${cond.startDate.year}`,
        recoveryProb,
      );
      if (recovered) {
        nextConditions[cond.id] = {
          ...cond,
          status: 'cured',
          endDate: { year: yearCE, subMonth: 12 },
        };
        continue;
      }
    }

    if (cond.status === 'latent_undiagnosed') {
      const { success: becomesSymptomatic } = rng.rollProbability(
        'health',
        yearCE,
        `symptom_emerge_${cond.conditionCode}`,
        0.35,
      );
      if (becomesSymptomatic) {
        nextConditions[cond.id] = {
          ...cond,
          status: 'symptomatic_unverified',
        };
      }
    }

    if (cond.status !== 'in_remission') {
      const treatmentBonus = cond.activeTreatmentId ? 0.5 : 1.0;
      totalHealthDrain += cond.annualHealthDrain * treatmentBonus;
    } else {
      // Remission relapse check (higher under high stress)
      const tmpl = DISEASE_BY_CODE.get(cond.conditionCode);
      const stressMod = protagonist.secondaryStats.stress > 75 ? 0.15 : 0;
      const relapseProb = Math.min(0.8, (tmpl?.recurrenceProbability ?? 0.2) * 0.3 + stressMod);
      const { success: relapsed } = rng.rollProbability(
        'health',
        yearCE,
        `relapse_${cond.conditionCode}`,
        relapseProb,
      );
      if (relapsed) {
        nextConditions[cond.id] = {
          ...cond,
          status: 'diagnosed',
        };
      }
    }
  }

  // 2. Roll potential new condition onset (bounded)
  const activeCount = Object.values(nextConditions).filter((c) => c.status !== 'cured').length;
  if (activeCount < 4) {
    for (const tmpl of DISEASE_CATALOG) {
      if (protagonist.age < tmpl.minAge || protagonist.age > tmpl.maxAge) continue;
      const alreadyHas = Object.values(nextConditions).some(
        (c) => c.conditionCode === tmpl.conditionCode && c.status !== 'cured',
      );
      if (alreadyHas) continue;

      let prob = tmpl.baseAnnualOnsetProb;
      if (tmpl.isChronic && protagonist.age < 45) {
        prob *= 0.35;
      }
      if (tmpl.category === 'mental_health' && protagonist.secondaryStats.stress > 70) {
        prob *= 2.0;
      }
      if (protagonist.stats.health < 40) {
        prob *= 1.4;
      }

      const { success: onset } = rng.rollProbability('health', yearCE, `onset_${tmpl.conditionCode}`, Math.min(0.35, prob));
      if (onset) {
        const condId = `cond_${tmpl.conditionCode}_${yearCE}`;
        nextConditions[condId] = {
          id: condId,
          version: 1,
          status: tmpl.startsLatent ? 'latent_undiagnosed' : 'symptomatic_unverified',
          startDate: { year: yearCE, subMonth: 1 },
          endDate: null,
          ownerId: protagonist.id,
          conditionCode: tmpl.conditionCode,
          nameTH: tmpl.nameTH,
          category: tmpl.category,
          severity: tmpl.initialSeverity,
          isDiagnosedByDoctor: false,
          annualMortalityHazardDelta: tmpl.annualMortalityHazardDelta,
          annualHealthDrain: tmpl.annualHealthDrain,
          activeTreatmentId: null,
        };
        break; // Max 1 new onset per year
      }
    }
  }

  nextState = saveRng(nextState, rng, yearCE);

  // 3. Mental health score drift (strictly separate from happiness and stress)
  const stressPenalty = protagonist.secondaryStats.stress > 70 ? -3 : protagonist.secondaryStats.stress < 30 ? 2 : 0;
  const nextMentalScore = clampStat(nextState.health.mentalHealthScore + stressPenalty);

  // 4. Energy recovery (+25) & lifeSatisfaction update
  const nextHealth = clampStat(protagonist.stats.health - totalHealthDrain);
  const nextEnergy = clampStat(protagonist.secondaryStats.energy + 25);
  const nextLifeSat = clampStat(
    Math.round(
      0.5 * protagonist.stats.happiness +
        0.3 * nextHealth +
        0.2 * (100 - protagonist.secondaryStats.stress),
    ),
  );

  return {
    ...nextState,
    people: {
      ...nextState.people,
      [protagonist.id]: {
        ...protagonist,
        activeConditionIds: Object.values(nextConditions)
          .filter((c) => c.status !== 'cured')
          .map((c) => c.id),
        stats: {
          ...protagonist.stats,
          health: nextHealth,
        },
        secondaryStats: {
          ...protagonist.secondaryStats,
          energy: nextEnergy,
          lifeSatisfaction: nextLifeSat,
        },
      },
    },
    health: {
      ...nextState.health,
      conditions: nextConditions,
      mentalHealthScore: nextMentalScore,
    },
  };
}
