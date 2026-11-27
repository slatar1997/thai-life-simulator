import {
  clampStat,
  type GameState,
  getLifeStageFromAge,
  type Memory,
  type Person,
  type Relationship,
  roundTHB,
  type ValidationIssue,
  type WealthTier,
} from '../../domain/index.ts';
import { getRuleSetForLocation } from '../../data/locations/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';

export type NpcRequestType =
  | 'borrow_money'
  | 'date_or_romance'
  | 'marriage_proposal'
  | 'relocate_together'
  | 'business_partner'
  | 'favor';

export interface NpcConsentResult {
  accepted: boolean;
  utilityScore: number;
  reasonTH: string;
}

function inferWealthTier(cashTHB: number): WealthTier {
  if (cashTHB < 0) return 'destitute';
  if (cashTHB < 30000) return 'low_income';
  if (cashTHB < 250000) return 'working_class';
  if (cashTHB < 1500000) return 'middle_class';
  if (cashTHB < 10000000) return 'upper_middle';
  if (cashTHB < 100000000) return 'wealthy';
  return 'ultra_wealthy';
}

function defaultAutonomyForNpc(npc: Person, yearCE: number): NonNullable<Person['npcAutonomy']> {
  return (
    npc.npcAutonomy ?? {
      goals: npc.age < 22 ? ['education_growth'] : ['career_advancement', 'financial_stability'],
      cashTHB: npc.age >= 22 ? 45000 : 2000,
      annualIncomeTHB: npc.age >= 22 && npc.age < 60 ? 240000 : 0,
      wealthTier: npc.age >= 22 ? 'working_class' : 'low_income',
      occupationId: null,
      rankId: null,
      knownFactMemoryIds: [],
      lastSimulatedYear: yearCE,
    }
  );
}

export function evaluateNpcConsent(
  npc: Person,
  relationship: Relationship | undefined,
  requestType: NpcRequestType,
  amountTHB = 0,
  rng?: SeededRNGEngine,
  yearCE = 2025,
): NpcConsentResult {
  if (!npc.isAlive || npc.status === 'deceased') {
    return {
      accepted: false,
      utilityScore: -100,
      reasonTH: 'บุคคลนี้เสียชีวิตแล้ว ไม่สามารถตอบรับคำขอได้',
    };
  }
  if (relationship && (relationship.status === 'blocked' || relationship.status === 'estranged')) {
    return {
      accepted: false,
      utilityScore: -50,
      reasonTH: `${npc.firstNameTH} ปฏิเสธการติดต่อเนื่องจากความสัมพันธ์ห่างเหินหรือถูกบล็อก`,
    };
  }

  const closeness = relationship?.closeness ?? 35;
  const trust = relationship?.trust ?? 35;
  const conflict = relationship?.conflict ?? 10;
  const autonomy = npc.npcAutonomy;

  let utility = (closeness * 0.4 + trust * 0.4 - conflict * 0.5) - 25;

  if (requestType === 'borrow_money') {
    const npcCash = autonomy?.cashTHB ?? 20000;
    const ratio = npcCash > 0 ? amountTHB / npcCash : 2;
    utility += npc.personality.compassion * 0.25 - npc.personality.caution * 0.2 - ratio * 45;
  } else if (requestType === 'marriage_proposal') {
    const stage = relationship?.romanticAxes?.stage ?? 'none';
    const isDated = stage === 'dating' || stage === 'exclusive' || stage === 'cohabiting' || stage === 'engaged';
    if (!isDated && trust < 75) {
      utility -= 50;
    }
    utility += (relationship?.romanticAxes?.sharedGoals ?? 40) * 0.3;
  } else if (requestType === 'relocate_together') {
    utility += npc.personality.riskTaking * 0.15 - npc.personality.caution * 0.15;
  } else if (requestType === 'business_partner') {
    utility += npc.personality.ambition * 0.2 + trust * 0.2;
  }

  // Bounded RNG noise via 'npc' stream
  const noise = rng ? (rng.nextFloat('npc', yearCE, `consent_${npc.id}_${requestType}`) - 0.5) * 16 : 0;
  const finalScore = utility + noise;
  const accepted = finalScore >= 12;

  return {
    accepted,
    utilityScore: Number(finalScore.toFixed(2)),
    reasonTH: accepted
      ? `${npc.firstNameTH} ยินดีตอบรับคำขอของคุณ`
      : `${npc.firstNameTH} ปฏิเสธคำขออย่างสุภาพในเวลานี้`,
  };
}

function simulateSingleNpcYear(
  npc: Person,
  yearCE: number,
  rng: SeededRNGEngine,
): { person: Person; diedThisYear: boolean } {
  if (!npc.isAlive || npc.status === 'deceased' || npc.simulationTier === 'historical') {
    return { person: npc, diedThisYear: false };
  }

  const age = Math.max(0, yearCE - npc.birthYearCE);
  const lifeStage = getLifeStageFromAge(age);
  const ruleSet = getRuleSetForLocation(npc.residencyLocationId);
  const autonomy = defaultAutonomyForNpc(npc, yearCE);

  // Mortality roll via 'npc' stream
  let mortalityHazard = 0.0005;
  if (age >= 60) mortalityHazard += (age - 59) * 0.004;
  if (age >= 80) mortalityHazard += (age - 79) * 0.03;
  if (npc.stats.health < 25) mortalityHazard += 0.05;
  mortalityHazard = Math.min(0.85, mortalityHazard);

  const { success: died } = rng.rollProbability(
    'npc',
    yearCE,
    `npc_mortality_${npc.id}_${yearCE}`,
    mortalityHazard,
  );

  if (died) {
    return {
      diedThisYear: true,
      person: {
        ...npc,
        age,
        lifeStage,
        status: 'deceased',
        isAlive: false,
        endDate: { year: yearCE, subMonth: 12 },
        deathCauseTH: age >= 70 ? 'ชราภาพตามธรรมชาติ' : 'เจ็บป่วยกะทันหัน',
        simulationTier: 'historical',
        npcAutonomy: {
          ...autonomy,
          lastSimulatedYear: yearCE,
        },
      },
    };
  }

  // Autonomous career & financial decision using utility + personality
  let employmentStatus = npc.employmentStatus;
  let annualIncomeTHB = autonomy.annualIncomeTHB;
  const workMinAge = ruleSet.legalAges.fullTimeWorkMinAge;
  const retireAge = ruleSet.legalAges.standardRetirementAge;

  if (age >= retireAge && employmentStatus === 'employed') {
    employmentStatus = 'retired';
    annualIncomeTHB = Math.round(annualIncomeTHB * 0.35);
  } else if (age >= workMinAge && age < retireAge && (employmentStatus === 'job_seeking' || employmentStatus === 'not_in_labor_force')) {
    const enterWorkScore = npc.personality.ambition * 0.5 + npc.personality.discipline * 0.4;
    const { success: gotJob } = rng.rollProbability(
      'npc',
      yearCE,
      `npc_job_${npc.id}_${yearCE}`,
      Math.min(0.85, 0.25 + enterWorkScore / 200),
    );
    if (gotJob) {
      employmentStatus = 'employed';
      annualIncomeTHB = Math.round(180000 + npc.stats.smarts * 2400);
    }
  } else if (employmentStatus === 'employed') {
    // Chance of raise or layoff
    const raiseChance = Math.min(0.45, 0.1 + npc.personality.ambition * 0.0025);
    const { success: gotRaise } = rng.rollProbability('npc', yearCE, `npc_raise_${npc.id}_${yearCE}`, raiseChance);
    if (gotRaise) {
      annualIncomeTHB = Math.round(annualIncomeTHB * 1.06);
    }
  }

  const annualLivingCost = age < 18 ? 0 : Math.round(110000 + (autonomy.wealthTier === 'wealthy' ? 180000 : 0));
  const nextCash = roundTHB(autonomy.cashTHB + annualIncomeTHB - annualLivingCost);

  // Subtle health & happiness drift
  const healthDelta = age >= 65 ? -1 : 0;
  const happinessDelta = rng.nextInt('npc', yearCE, `npc_mood_${npc.id}_${yearCE}`, -2, 2);

  return {
    diedThisYear: false,
    person: {
      ...npc,
      age,
      lifeStage,
      employmentStatus,
      stats: {
        ...npc.stats,
        health: clampStat(npc.stats.health + healthDelta),
        happiness: clampStat(npc.stats.happiness + happinessDelta),
      },
      npcAutonomy: {
        ...autonomy,
        cashTHB: nextCash,
        annualIncomeTHB,
        wealthTier: inferWealthTier(nextCash),
        lastSimulatedYear: yearCE,
      },
    },
  };
}

export function simulateInnerCircleNpcsAnnual(state: GameState, yearCE: number): GameState {
  const rng = SeededRNGEngine.fromSerialized({
    lifeId: state.meta.saveId,
    lifeSeed: state.meta.lifeSeed,
    rngVersion: 'tls-rng-v1',
    ruleSetVersion: state.world.ruleSetId,
    streamCursors: state.events.rngCursors,
    records: state.events.rngRecords,
  });

  const nextPeople: Record<string, Person> = { ...state.people };
  const nextRelationships: Record<string, Relationship> = { ...state.relationships };
  const newMemories: Memory[] = [];
  const newLogs = [...state.dynasty.lifeLog];

  for (const [pid, person] of Object.entries(state.people)) {
    if (person.isPlayer || pid === state.protagonistId) continue;
    if (person.simulationTier !== 'inner_circle') continue;
    if (!person.isAlive || person.status === 'deceased') {
      nextPeople[pid] = { ...person, simulationTier: 'historical' };
      continue;
    }

    const res = simulateSingleNpcYear(person, yearCE, rng);
    nextPeople[pid] = res.person;

    if (res.diedThisYear) {
      // Mark all active relationships with this NPC as deceased_historical
      for (const [rid, rel] of Object.entries(nextRelationships)) {
        if (rel.personAId === pid || rel.personBId === pid) {
          nextRelationships[rid] = {
            ...rel,
            status: 'deceased_historical',
            endDate: { year: yearCE, subMonth: 12 },
          };
        }
      }
      newMemories.push({
        id: `mem_npc_death_${pid}_${yearCE}`,
        version: 1,
        status: 'active',
        startDate: { year: yearCE, subMonth: 12 },
        endDate: null,
        ownerId: state.protagonistId,
        yearCE,
        horizon: 'long_term',
        category: 'bereavement',
        summaryTH: `${person.firstNameTH} ${person.lastNameTH} เสียชีวิตในปี ค.ศ. ${yearCE}`,
        emotionalImpact: -60,
        involvedPersonIds: [pid],
        isPrivateToOwner: false,
      });
      newLogs.push({
        id: `log_npc_death_${pid}_${yearCE}`,
        yearCE,
        subMonth: 12,
        age: state.people[state.protagonistId]?.age ?? 0,
        category: 'npc_death',
        textTH: `${person.firstNameTH} ${person.lastNameTH} ถึงแก่กรรมด้วยวัย ${res.person.age} ปี (${res.person.deathCauseTH ?? 'ไม่ทราบสาเหตุ'})`,
      });
    }
  }

  // Relationship drift for living inner_circle NPCs
  for (const [rid, rel] of Object.entries(nextRelationships)) {
    if (rel.status !== 'active') continue;
    const otherId = rel.personAId === state.protagonistId ? rel.personBId : rel.personAId;
    const other = nextPeople[otherId];
    if (!other || !other.isAlive) continue;
    if (yearCE - rel.lastContactYearCE >= 3) {
      nextRelationships[rid] = {
        ...rel,
        closeness: clampStat(rel.closeness - 3),
        status: rel.closeness - 3 < 15 ? 'distant' : rel.status,
      };
    }
  }

  const serialized = rng.serialize(10, yearCE);
  return {
    ...state,
    people: nextPeople,
    relationships: nextRelationships,
    events: {
      ...state.events,
      memories: [...state.events.memories, ...newMemories],
      rngRecords: serialized.records,
      rngCursors: serialized.streamCursors,
    },
    dynasty: {
      ...state.dynasty,
      lifeLog: newLogs,
    },
  };
}

export function catchUpOuterCircleNpc(
  state: GameState,
  npcId: string,
  currentYearCE: number,
): GameState {
  const npc = state.people[npcId];
  if (!npc || npc.isPlayer || !npc.isAlive || npc.simulationTier !== 'outer_circle') {
    return state;
  }

  const lastYear = npc.npcAutonomy?.lastSimulatedYear ?? currentYearCE;
  const yearsElapsed = Math.max(0, currentYearCE - lastYear);
  if (yearsElapsed === 0) return state;

  const rng = SeededRNGEngine.fromSerialized({
    lifeId: state.meta.saveId,
    lifeSeed: state.meta.lifeSeed,
    rngVersion: 'tls-rng-v1',
    ruleSetVersion: state.world.ruleSetId,
    streamCursors: state.events.rngCursors,
    records: state.events.rngRecords,
  });

  let updatedNpc = npc;
  const steps = Math.min(yearsElapsed, 30);
  for (let i = 1; i <= steps; i += 1) {
    const simYear = lastYear + i;
    const res = simulateSingleNpcYear(updatedNpc, simYear, rng);
    updatedNpc = res.person;
    if (res.diedThisYear) break;
  }

  const serialized = rng.serialize(10, currentYearCE);
  return {
    ...state,
    people: {
      ...state.people,
      [npcId]: updatedNpc,
    },
    events: {
      ...state.events,
      rngRecords: serialized.records,
      rngCursors: serialized.streamCursors,
    },
  };
}

export function validateFamilyGraphInvariants(state: GameState): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  for (const [pid, person] of Object.entries(state.people)) {
    // 1. Dead NPCs must not remain in living simulation tiers
    if (!person.isAlive && (person.simulationTier === 'inner_circle' || person.simulationTier === 'outer_circle')) {
      issues.push({
        code: 'DEAD_NPC_IN_LIVING_TIER',
        severity: 'error',
        messageTH: `NPC ที่เสียชีวิต (${pid}) ยังอยู่ใน simulationTier: ${person.simulationTier}`,
        path: `people.${pid}.simulationTier`,
      });
    }

    // 2. Biological parent-child age gap >= 12 years
    for (const parentId of person.biologicalParentIds) {
      const parent = state.people[parentId];
      if (parent && parent.birthYearCE > person.birthYearCE - 12) {
        issues.push({
          code: 'INVALID_PARENT_AGE_GAP',
          severity: 'error',
          messageTH: `ช่องว่างอายุระหว่างพ่อแม่ (${parentId}) และลูก (${pid}) น้อยกว่า 12 ปี`,
          path: `people.${pid}.biologicalParentIds`,
        });
      }
    }

    // 3. Cycle detection in ancestry (DFS)
    const visited = new Set<string>();
    const stack = [...person.biologicalParentIds, ...person.adoptiveParentIds];
    while (stack.length > 0) {
      const ancId = stack.pop()!;
      if (ancId === pid) {
        issues.push({
          code: 'FAMILY_GRAPH_CYCLE',
          severity: 'error',
          messageTH: `ตรวจพบวงจรเครือญาติวนซ้ำที่บุคคล ${pid}`,
          path: `people.${pid}`,
        });
        break;
      }
      if (!visited.has(ancId)) {
        visited.add(ancId);
        const anc = state.people[ancId];
        if (anc) {
          stack.push(...anc.biologicalParentIds, ...anc.adoptiveParentIds);
        }
      }
    }
  }

  return issues;
}
