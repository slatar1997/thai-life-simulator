import {
  Estate,
  GameState,
  Person,
  roundTHB,
  toBuddhistEraYear,
  ValidationIssue,
} from '../../domain/index.ts';
import { settleDeceasedEstate } from './estateAndWills.ts';

export interface LifeSummary {
  personId: string;
  fullNameTH: string;
  birthYearBE: number;
  deathYearBE: number | null;
  finalAge: number;
  deathCauseTH: string;
  credentialsCount: number;
  childrenCount: number;
  unlockedAchievementsCount: number;
  ribbonIds: string[];
  estate: Estate | null;
  eligibleLivingHeirIds: string[];
}

export function getEligibleLivingHeirs(state: GameState): Person[] {
  const deceased = state.people[state.protagonistId];
  if (!deceased) return [];

  const candidateIds = new Set<string>();

  // 1. Direct living children
  for (const cid of deceased.childIds) {
    if (state.people[cid]?.isAlive) candidateIds.add(cid);
  }

  // 2. Estate beneficiaries who are alive
  const latestEstate = Object.values(state.dynasty.estates).find(
    (e) => e.deceasedPersonId === deceased.id,
  );
  if (latestEstate) {
    for (const hid of Object.keys(latestEstate.heirDistributions)) {
      if (state.people[hid]?.isAlive) candidateIds.add(hid);
    }
  }

  // 3. Living spouse
  if (deceased.spouseId && state.people[deceased.spouseId]?.isAlive) {
    candidateIds.add(deceased.spouseId);
  }

  return Array.from(candidateIds)
    .map((id) => state.people[id]!)
    .filter((p) => p.isAlive);
}

export function buildLifeSummary(state: GameState): LifeSummary {
  const protagonist = state.people[state.protagonistId];
  const estate =
    Object.values(state.dynasty.estates).find(
      (e) => e.deceasedPersonId === protagonist?.id,
    ) ?? null;

  return {
    personId: protagonist?.id ?? state.protagonistId,
    fullNameTH: protagonist ? `${protagonist.firstNameTH} ${protagonist.lastNameTH}` : 'ไม่ทราบชื่อ',
    birthYearBE: protagonist ? toBuddhistEraYear(protagonist.birthYearCE) : toBuddhistEraYear(state.meta.calendarYearCE),
    deathYearBE: protagonist?.endDate ? toBuddhistEraYear(protagonist.endDate.year) : null,
    finalAge: protagonist?.age ?? 0,
    deathCauseTH: protagonist?.deathCauseTH ?? 'ไม่ระบุสาเหตุ',
    credentialsCount: protagonist?.credentialIds.length ?? 0,
    childrenCount: protagonist?.childIds.length ?? 0,
    unlockedAchievementsCount: state.dynasty.unlockedAchievementIds.length,
    ribbonIds: [...state.dynasty.ribbonIds],
    estate,
    eligibleLivingHeirIds: getEligibleLivingHeirs(state).map((h) => h.id),
  };
}

export function takeoverAsLivingHeir(
  state: GameState,
  heirId: string,
): { ok: boolean; state: GameState; messageTH: string } {
  const deceased = state.people[state.protagonistId];
  if (!deceased || deceased.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครหลักยังมีชีวิตอยู่' };
  }

  const heir = state.people[heirId];
  if (!heir || !heir.isAlive) {
    return { ok: false, state, messageTH: 'ไม่พบทายาทที่มีชีวิตอยู่' };
  }

  // Ensure estate is settled before handover
  const settledState = settleDeceasedEstate(
    state,
    deceased.endDate?.year ?? state.meta.calendarYearCE,
    deceased.endDate?.subMonth ?? state.meta.subMonth,
  );
  const currentHeir = settledState.people[heirId]!;

  // Heir starts with their ACTUAL current cash (npcAutonomy.cashTHB, which already includes estate distribution — zero duplication!)
  const heirActualCash = roundTHB(currentHeir.npcAutonomy?.cashTHB ?? 0);

  // Transfer deceased's remaining non-sold physical assets to heir if heir received >0 or is primary heir
  const nextAssets = { ...settledState.finance.assets };
  for (const asset of Object.values(nextAssets)) {
    if (
      asset.ownerId === deceased.id &&
      (asset.status === 'owned' || asset.status === 'mortgaged')
    ) {
      nextAssets[asset.id] = {
        ...asset,
        ownerId: heirId,
      };
    }
  }

  const nextPeople = {
    ...settledState.people,
    [deceased.id]: {
      ...settledState.people[deceased.id]!,
      isPlayer: false,
      simulationTier: 'historical' as const,
    },
    [heirId]: {
      ...currentHeir,
      isPlayer: true,
      simulationTier: 'protagonist' as const,
    },
  };

  return {
    ok: true,
    state: {
      ...settledState,
      meta: {
        ...settledState.meta,
        // CRITICAL: World calendarYearCE NEVER rewinds!
        generationIndex: settledState.meta.generationIndex + 1,
        remainingTimePoints: 12,
        turnLock: null,
      },
      protagonistId: heirId,
      people: nextPeople,
      finance: {
        ...settledState.finance,
        cashTHB: heirActualCash,
        bankBalanceTHB: 0,
        assets: nextAssets,
      },
      world: {
        ...settledState.world,
        currentLocationId: currentHeir.residencyLocationId,
      },
      dynasty: {
        ...settledState.dynasty,
        lifeLog: [
          ...settledState.dynasty.lifeLog,
          {
            id: `log_heir_takeover_${settledState.meta.calendarYearCE}_${heirId}`,
            yearCE: settledState.meta.calendarYearCE,
            subMonth: settledState.meta.subMonth,
            age: currentHeir.age,
            category: 'dynasty',
            textTH: `สืบทอดตระกูลรุ่นที่ ${settledState.meta.generationIndex + 1}: ${currentHeir.firstNameTH} ${currentHeir.lastNameTH} (อายุ ${currentHeir.age} ปี)`,
          },
        ],
      },
    },
    messageTH: `สืบทอดบทบาทเป็น ${currentHeir.firstNameTH} (อายุ ${currentHeir.age} ปี) ในปี พ.ศ. ${toBuddhistEraYear(settledState.meta.calendarYearCE)}`,
  };
}

export function endDynastyGameOver(state: GameState): {
  gameOver: boolean;
  preservedAchievements: string[];
  preservedCompendium: string[];
  carryoverCashTHB: number;
} {
  return {
    gameOver: true,
    preservedAchievements: [...state.dynasty.unlockedAchievementIds],
    preservedCompendium: [...state.dynasty.compendiumIds],
    carryoverCashTHB: 0, // Account rewards isolated from character wealth!
  };
}

export function validateFamilyDAG(people: Record<string, Person>): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  for (const person of Object.values(people)) {
    const parentIds = [...person.biologicalParentIds, ...person.adoptiveParentIds];
    for (const pid of parentIds) {
      const parent = people[pid];
      if (parent && parent.birthYearCE >= person.birthYearCE) {
        issues.push({
          code: 'DAG_INVALID_PARENT_BIRTH_YEAR',
          severity: 'error',
          messageTH: `ปีเกิดของผู้ปกครอง (${pid}) ต้องน้อยกว่าบุตร (${person.id})`,
          path: `people.${person.id}`,
        });
      }
    }

    // Cycle detection via DFS
    const visited = new Set<string>();
    const stack = [...parentIds];
    while (stack.length > 0) {
      const curr = stack.pop()!;
      if (curr === person.id) {
        issues.push({
          code: 'DAG_CYCLE_DETECTED',
          severity: 'error',
          messageTH: `พบวงจรบรรพบุรุษย้อนกลับในผังตระกูลที่ ${person.id}`,
          path: `people.${person.id}`,
        });
        break;
      }
      if (visited.has(curr)) continue;
      visited.add(curr);
      const currPerson = people[curr];
      if (currPerson) {
        stack.push(...currPerson.biologicalParentIds, ...currPerson.adoptiveParentIds);
      }
    }
  }

  return issues;
}

export function pruneDistantHistoricalNPCs(
  state: GameState,
  _maxGenerationsKeep = 3,
): GameState {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist) return state;

  const immediateIds = new Set<string>([
    protagonist.id,
    ...protagonist.biologicalParentIds,
    ...protagonist.adoptiveParentIds,
    ...protagonist.childIds,
    ...(protagonist.spouseId ? [protagonist.spouseId] : []),
  ]);

  const nextPeople = { ...state.people };
  for (const [id, person] of Object.entries(nextPeople)) {
    if (!person.isAlive && !immediateIds.has(id) && person.simulationTier !== 'historical') {
      nextPeople[id] = {
        ...person,
        simulationTier: 'historical',
      };
    }
  }

  return {
    ...state,
    people: nextPeople,
  };
}
