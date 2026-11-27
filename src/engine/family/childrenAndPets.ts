import {
  clampStat,
  GameState,
  Person,
  Pet,
  Relationship,
  roundTHB,
} from '../../domain/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';
import {
  THAI_GIVEN_NAMES_FEMALE,
  THAI_GIVEN_NAMES_MALE,
} from '../core/index.ts';
import { postLedgerTransaction } from '../finance/index.ts';

export interface PregnancyRecord {
  id: string;
  pregnantPersonId: string;
  coParentPersonId: string | null;
  conceivedYearCE: number;
  conceivedSubMonth: number;
  gestationMonthsCompleted: number;
  isIVF: boolean;
}

export function getActivePregnancies(state: GameState): PregnancyRecord[] {
  const raw = state.world.flags.activePregnancies;
  if (!Array.isArray(raw)) return [];
  return raw as PregnancyRecord[];
}

function setActivePregnancies(state: GameState, list: PregnancyRecord[]): GameState {
  return {
    ...state,
    world: {
      ...state.world,
      flags: {
        ...state.world.flags,
        activePregnancies: list,
      },
    },
  };
}

export function conceivePregnancy(
  state: GameState,
  coParentPersonId: string | null,
  isIVF = false,
): { ok: boolean; state: GameState; pregnancy?: PregnancyRecord; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครหลักเสียชีวิตแล้ว' };
  }
  if (protagonist.age < 18 || protagonist.age > 50) {
    return { ok: false, state, messageTH: 'อายุไม่อยู่ในช่วงที่เหมาะสมสำหรับการตั้งครรภ์' };
  }

  const active = getActivePregnancies(state);
  if (active.some((p) => p.pregnantPersonId === protagonist.id || p.coParentPersonId === protagonist.id)) {
    return { ok: false, state, messageTH: 'มีการตั้งครรภ์ที่กำลังดำเนินอยู่แล้ว' };
  }

  let nextState = state;
  if (isIVF) {
    const ivfCost = 180000;
    const scope = nextState.finance.bankBalanceTHB >= ivfCost ? 'bank_deposit' : 'personal_cash';
    const led = postLedgerTransaction(nextState, {
      transactionId: `ivf_${nextState.meta.calendarYearCE}_${nextState.finance.ledger.length + 1}`,
      yearCE: nextState.meta.calendarYearCE,
      subMonth: nextState.meta.subMonth,
      accountScope: scope,
      direction: 'outflow',
      category: 'health',
      amountTHB: ivfCost,
      descriptionTH: 'ค่าบริการรักษาภาวะมีบุตรยาก (IVF)',
    });
    if (!led.ok) {
      return { ok: false, state, messageTH: 'เงินไม่เพียงพอสำหรับค่ารักษา IVF (180,000 บาท)' };
    }
    nextState = led.state;

    const rng = SeededRNGEngine.fromSerialized({
      lifeId: nextState.meta.saveId,
      lifeSeed: nextState.meta.lifeSeed,
      rngVersion: 'tls-rng-v1',
      ruleSetVersion: nextState.world.ruleSetId,
      streamCursors: nextState.events.rngCursors,
      records: nextState.events.rngRecords,
    });
    const { success: conceived } = rng.rollProbability('health', nextState.meta.calendarYearCE, 'ivf_attempt', 0.65);
    const serialized = rng.serialize(10, nextState.meta.calendarYearCE);
    nextState = {
      ...nextState,
      events: {
        ...nextState.events,
        rngRecords: serialized.records,
        rngCursors: serialized.streamCursors,
      },
    };
    if (!conceived) {
      return { ok: true, state: nextState, messageTH: 'การทำ IVF รอบนี้ยังไม่สำเร็จ สามารถลองใหม่ได้' };
    }
  }

  const pregnantPersonId =
    protagonist.birthSex === 'female'
      ? protagonist.id
      : coParentPersonId && nextState.people[coParentPersonId]?.birthSex === 'female'
        ? coParentPersonId
        : protagonist.id;

  const preg: PregnancyRecord = {
    id: `preg_${nextState.meta.calendarYearCE}_${nextState.meta.subMonth}_${active.length + 1}`,
    pregnantPersonId,
    coParentPersonId: pregnantPersonId === protagonist.id ? coParentPersonId : protagonist.id,
    conceivedYearCE: nextState.meta.calendarYearCE,
    conceivedSubMonth: nextState.meta.subMonth,
    gestationMonthsCompleted: 0,
    isIVF,
  };

  return {
    ok: true,
    pregnancy: preg,
    state: setActivePregnancies(nextState, [...active, preg]),
    messageTH: 'ตั้งครรภ์สำเร็จ เริ่มนับอายุครรภ์ (9 เดือน)',
  };
}

function createChildPerson(
  state: GameState,
  rng: SeededRNGEngine,
  yearCE: number,
  subMonth: number,
  parentA: Person,
  parentB: Person | null,
  childAge = 0,
  isAdopted = false,
): Person {
  const isFemale = rng.rollProbability('character', yearCE, 'child_sex', 0.5).success;
  const names = isFemale ? THAI_GIVEN_NAMES_FEMALE : THAI_GIVEN_NAMES_MALE;
  const firstNameTH = names[rng.nextInt('character', yearCE, 'child_fname', 0, names.length - 1)]!;
  const childId = `child_${yearCE}_${subMonth}_${Object.keys(state.people).length + 1}`;

  const blend = (a: number, b: number | undefined, key: string): number => {
    const base = b !== undefined ? (a + b) / 2 : a;
    const variance = rng.nextInt('character', yearCE, key, -15, 15);
    return clampStat(Math.round(base * 0.6 + 50 * 0.4 + variance));
  };

  const innatePersonality: Person['innatePersonality'] = {
    sociability: blend(parentA.innatePersonality.sociability, parentB?.innatePersonality.sociability, 'c_p1'),
    caution: blend(parentA.innatePersonality.caution, parentB?.innatePersonality.caution, 'c_p2'),
    discipline: blend(parentA.innatePersonality.discipline, parentB?.innatePersonality.discipline, 'c_p3'),
    impulsiveness: blend(parentA.innatePersonality.impulsiveness, parentB?.innatePersonality.impulsiveness, 'c_p4'),
    riskTaking: blend(parentA.innatePersonality.riskTaking, parentB?.innatePersonality.riskTaking, 'c_p5'),
    compassion: blend(parentA.innatePersonality.compassion, parentB?.innatePersonality.compassion, 'c_p6'),
    ambition: blend(parentA.innatePersonality.ambition, parentB?.innatePersonality.ambition, 'c_p7'),
  };

  const aptitudes: Person['aptitudes'] = {
    sports: blend(parentA.aptitudes.sports, parentB?.aptitudes.sports, 'c_a1'),
    music: blend(parentA.aptitudes.music, parentB?.aptitudes.music, 'c_a2'),
    art: blend(parentA.aptitudes.art, parentB?.aptitudes.art, 'c_a3'),
    academics: blend(parentA.aptitudes.academics, parentB?.aptitudes.academics, 'c_a4'),
    business: blend(parentA.aptitudes.business, parentB?.aptitudes.business, 'c_a5'),
    acting: blend(parentA.aptitudes.acting, parentB?.aptitudes.acting, 'c_a6'),
    technology: blend(parentA.aptitudes.technology, parentB?.aptitudes.technology, 'c_a7'),
  };

  const parentIds = parentB ? [parentA.id, parentB.id] : [parentA.id];

  return {
    id: childId,
    version: 1,
    status: 'alive',
    startDate: { year: yearCE - childAge, subMonth },
    endDate: null,
    ownerId: null,
    firstNameTH,
    lastNameTH: parentA.lastNameTH,
    birthYearCE: yearCE - childAge,
    birthSubMonth: subMonth,
    age: childAge,
    isAlive: true,
    deathCauseTH: null,
    lifeStage: childAge <= 2 ? 'infant' : 'child',
    genderIdentity: isFemale ? 'female' : 'male',
    birthSex: isFemale ? 'female' : 'male',
    pronounCode: isFemale ? 'chan' : 'phom',
    appearance: {
      hairStyle: 'child_short',
      skinTone: parentA.appearance.skinTone,
      attireStyle: 'casual',
      cosmeticModifications: [],
    },
    birthLocationId: parentA.residencyLocationId,
    residencyLocationId: parentA.residencyLocationId,
    citizenshipLocationIds: [...parentA.citizenshipLocationIds],
    activeVisa: null,
    stats: {
      happiness: 80,
      health: 85,
      smarts: Math.round((aptitudes.academics + 50) / 2),
      looks: rng.nextInt('character', yearCE, 'child_looks', 40, 85),
    },
    secondaryStats: {
      stress: 5,
      energy: 90,
      fitness: 70,
      conduct: 75,
      fame: 0,
      skillsSummary: 10,
      lifeSatisfaction: 80,
    },
    fameProfile: {
      localFame: 0,
      nationalFame: 0,
      internationalFame: 0,
      popularity: 10,
      publicImage: 60,
      lastActivePublicYear: null,
    },
    hiddenTraits: {
      riskPropensity: 45,
      endurance: 65,
      specificAptitude: 60,
      emotionalResilience: 65,
      personalPreferenceIndex: 50,
    },
    personalPreferences: [],
    innatePersonality,
    personality: { ...innatePersonality },
    aptitudes,
    isPlayer: false,
    simulationTier: 'inner_circle',
    householdId: parentA.householdId,
    biologicalParentIds: isAdopted ? [] : parentIds,
    adoptiveParentIds: isAdopted ? parentIds : [],
    guardianIds: parentIds,
    spouseId: null,
    childIds: [],
    employmentStatus: childAge >= 6 ? 'student' : 'not_in_labor_force',
    primaryContractId: null,
    secondaryContractIds: [],
    skillIds: [],
    credentialIds: [],
    activeConditionIds: [],
    disabilities: [],
    alternativePathState: null,
    npcAutonomy: {
      goals: ['grow_up', 'education'],
      cashTHB: 0,
      annualIncomeTHB: 0,
      wealthTier: 'middle_class',
      occupationId: null,
      rankId: null,
      knownFactMemoryIds: [],
      lastSimulatedYear: yearCE,
    },
  };
}

export function advancePregnanciesSubMonth(
  state: GameState,
  yearCE: number,
  month: number,
): GameState {
  const active = getActivePregnancies(state);
  if (active.length === 0) return state;

  let nextState = state;
  const remaining: PregnancyRecord[] = [];
  const rng = SeededRNGEngine.fromSerialized({
    lifeId: nextState.meta.saveId,
    lifeSeed: nextState.meta.lifeSeed,
    rngVersion: 'tls-rng-v1',
    ruleSetVersion: nextState.world.ruleSetId,
    streamCursors: nextState.events.rngCursors,
    records: nextState.events.rngRecords,
  });

  for (const preg of active) {
    const nextMonths = preg.gestationMonthsCompleted + 1;
    if (nextMonths < 9) {
      remaining.push({ ...preg, gestationMonthsCompleted: nextMonths });
      continue;
    }

    // Birth triggered at 9 months!
    const protagonist = nextState.people[nextState.protagonistId];
    if (!protagonist) continue;

    const parentA = nextState.people[preg.pregnantPersonId] ?? protagonist;
    const parentB = preg.coParentPersonId ? nextState.people[preg.coParentPersonId] ?? null : null;

    // Hospital delivery cost (covered/reduced by gold card / social security)
    const isCovered =
      nextState.finance.welfareFlags.includes('universal_gold_card') ||
      nextState.finance.welfareFlags.includes('social_security');
    const deliveryFee = isCovered ? 30 : 18000;
    if (deliveryFee > 0 && nextState.finance.cashTHB >= deliveryFee) {
      const led = postLedgerTransaction(nextState, {
        transactionId: `delivery_${preg.id}`,
        yearCE,
        subMonth: month,
        accountScope: 'personal_cash',
        direction: 'outflow',
        category: 'health',
        amountTHB: deliveryFee,
        descriptionTH: 'ค่าคลอดบุตรที่โรงพยาบาล',
      });
      if (led.ok) nextState = led.state;
    }

    const child = createChildPerson(nextState, rng, yearCE, month, parentA, parentB, 0, false);
    const relId = `rel_parent_child_${protagonist.id}_${child.id}`;
    const rel: Relationship = {
      id: relId,
      version: 1,
      status: 'active',
      startDate: { year: yearCE, subMonth: month },
      endDate: null,
      ownerId: protagonist.id,
      personAId: protagonist.id,
      personBId: child.id,
      relationCategory: 'family',
      roleAtoB: 'biological_parent',
      roleBtoA: 'child',
      closeness: 90,
      trust: 85,
      respect: 80,
      conflict: 0,
      lastContactYearCE: yearCE,
      romanticAxes: null,
      maritalTerms: null,
      annualInteractionCount: 0,
      historyNotesTH: [{ year: yearCE, code: 'BIRTH', summaryTH: 'ให้กำเนิดบุตร' }],
    };

    const nextPeople = { ...nextState.people, [child.id]: child };
    nextPeople[parentA.id] = {
      ...nextPeople[parentA.id]!,
      childIds: [...nextPeople[parentA.id]!.childIds, child.id],
    };
    if (parentB && nextPeople[parentB.id]) {
      nextPeople[parentB.id] = {
        ...nextPeople[parentB.id]!,
        childIds: [...nextPeople[parentB.id]!.childIds, child.id],
      };
    }

    const nextHouseholds = { ...nextState.households };
    if (protagonist.householdId && nextHouseholds[protagonist.householdId]) {
      const hh = nextHouseholds[protagonist.householdId]!;
      nextHouseholds[hh.id] = {
        ...hh,
        memberPersonIds: [...hh.memberPersonIds, child.id],
        minorCaregiverMap: {
          ...hh.minorCaregiverMap,
          [child.id]: child.guardianIds,
        },
      };
    }

    nextState = {
      ...nextState,
      people: nextPeople,
      households: nextHouseholds,
      relationships: {
        ...nextState.relationships,
        [relId]: rel,
      },
      dynasty: {
        ...nextState.dynasty,
        lifeLog: [
          ...nextState.dynasty.lifeLog,
          {
            id: `log_birth_${child.id}`,
            yearCE,
            subMonth: month,
            age: protagonist.age,
            category: 'family',
            textTH: `ต้อนรับสมาชิกใหม่: ${child.firstNameTH} ${child.lastNameTH}`,
          },
        ],
      },
    };
  }

  const serialized = rng.serialize(10, yearCE);
  nextState = {
    ...nextState,
    events: {
      ...nextState.events,
      rngRecords: serialized.records,
      rngCursors: serialized.streamCursors,
    },
  };

  return setActivePregnancies(nextState, remaining);
}

export function adoptChild(
  state: GameState,
  childAge = 3,
): { ok: boolean; state: GameState; child?: Person; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }
  if (protagonist.age < 25) {
    return { ok: false, state, messageTH: 'ผู้ขอรับบุตรบุญธรรมต้องมีอายุ 25 ปีขึ้นไป' };
  }
  if (protagonist.age - childAge < 15) {
    return { ok: false, state, messageTH: 'ต้องมีอายุมากกว่าบุตรบุญธรรมอย่างน้อย 15 ปี' };
  }
  if (state.law.criminalRecordCodes.length > 0) {
    return { ok: false, state, messageTH: 'ประวัติอาชญากรรมไม่ผ่านเกณฑ์การรับบุตรบุญธรรม' };
  }

  const adoptionFee = 15000;
  let nextState = state;
  const scope = nextState.finance.cashTHB >= adoptionFee ? 'personal_cash' : 'bank_deposit';
  const led = postLedgerTransaction(nextState, {
    transactionId: `adopt_${nextState.meta.calendarYearCE}_${nextState.finance.ledger.length + 1}`,
    yearCE: nextState.meta.calendarYearCE,
    subMonth: nextState.meta.subMonth,
    accountScope: scope,
    direction: 'outflow',
    category: 'legal',
    amountTHB: adoptionFee,
    descriptionTH: 'ค่าธรรมเนียมการจดทะเบียนรับบุตรบุญธรรม',
  });
  if (!led.ok) {
    return { ok: false, state, messageTH: 'เงินไม่เพียงพอสำหรับค่าธรรมเนียมรับบุตรบุญธรรม (15,000 บาท)' };
  }
  nextState = led.state;

  const rng = SeededRNGEngine.fromSerialized({
    lifeId: nextState.meta.saveId,
    lifeSeed: nextState.meta.lifeSeed,
    rngVersion: 'tls-rng-v1',
    ruleSetVersion: nextState.world.ruleSetId,
    streamCursors: nextState.events.rngCursors,
    records: nextState.events.rngRecords,
  });

  const spouse = protagonist.spouseId ? nextState.people[protagonist.spouseId] ?? null : null;
  const child = createChildPerson(
    nextState,
    rng,
    nextState.meta.calendarYearCE,
    nextState.meta.subMonth,
    protagonist,
    spouse,
    childAge,
    true,
  );
  const serialized = rng.serialize(10, nextState.meta.calendarYearCE);

  const relId = `rel_adopt_${protagonist.id}_${child.id}`;
  const rel: Relationship = {
    id: relId,
    version: 1,
    status: 'active',
    startDate: { year: nextState.meta.calendarYearCE, subMonth: nextState.meta.subMonth },
    endDate: null,
    ownerId: protagonist.id,
    personAId: protagonist.id,
    personBId: child.id,
    relationCategory: 'family',
    roleAtoB: 'adoptive_parent',
    roleBtoA: 'child',
    closeness: 75,
    trust: 75,
    respect: 75,
    conflict: 0,
    lastContactYearCE: nextState.meta.calendarYearCE,
    romanticAxes: null,
    maritalTerms: null,
    annualInteractionCount: 0,
    historyNotesTH: [{ year: nextState.meta.calendarYearCE, code: 'ADOPTED', summaryTH: 'รับบุตรบุญธรรม' }],
  };

  const nextHouseholds = { ...nextState.households };
  if (protagonist.householdId && nextHouseholds[protagonist.householdId]) {
    const hh = nextHouseholds[protagonist.householdId]!;
    nextHouseholds[hh.id] = {
      ...hh,
      memberPersonIds: [...hh.memberPersonIds, child.id],
      minorCaregiverMap: {
        ...hh.minorCaregiverMap,
        [child.id]: child.guardianIds,
      },
    };
  }

  return {
    ok: true,
    child,
    state: {
      ...nextState,
      people: {
        ...nextState.people,
        [protagonist.id]: {
          ...protagonist,
          childIds: [...protagonist.childIds, child.id],
        },
        [child.id]: child,
      },
      households: nextHouseholds,
      relationships: {
        ...nextState.relationships,
        [relId]: rel,
      },
      events: {
        ...nextState.events,
        rngRecords: serialized.records,
        rngCursors: serialized.streamCursors,
      },
    },
    messageTH: `รับ ${child.firstNameTH} เป็นบุตรบุญธรรมเรียบร้อยแล้ว`,
  };
}

export function ensureMinorGuardianship(state: GameState): GameState {
  const nextPeople = { ...state.people };
  const nextHouseholds = { ...state.households };

  for (const person of Object.values(nextPeople)) {
    if (!person.isAlive || person.age >= 18) continue;

    const livingGuardians = person.guardianIds.filter((gid) => nextPeople[gid]?.isAlive);
    if (livingGuardians.length > 0) continue;

    // Reassign to surviving parent, adult sibling, grandparent, or institutional foster care
    const candidateIds = [
      ...person.biologicalParentIds,
      ...person.adoptiveParentIds,
      ...Object.values(nextPeople)
        .filter((p) => p.isAlive && p.age >= 18 && p.id !== person.id)
        .map((p) => p.id),
    ];

    const newGuardianId = candidateIds.find((id) => nextPeople[id]?.isAlive);
    if (newGuardianId) {
      nextPeople[person.id] = {
        ...person,
        guardianIds: [newGuardianId],
        householdId: nextPeople[newGuardianId]!.householdId ?? person.householdId,
      };
    } else {
      // State foster care fallback
      const fosterId = 'foster_care_institution';
      nextPeople[person.id] = {
        ...person,
        guardianIds: [fosterId],
      };
      if (person.householdId && nextHouseholds[person.householdId]) {
        const hh = nextHouseholds[person.householdId]!;
        nextHouseholds[hh.id] = {
          ...hh,
          housingType: 'monastic_or_institutional',
          minorCaregiverMap: {
            ...hh.minorCaregiverMap,
            [person.id]: [fosterId],
          },
        };
      }
    }
  }

  return {
    ...state,
    people: nextPeople,
    households: nextHouseholds,
  };
}

export function adoptOrBuyPet(
  state: GameState,
  params: { nameTH: string; species: 'dog' | 'cat' | 'bird' | 'fish' | 'exotic'; fromShelter?: boolean },
): { ok: boolean; state: GameState; pet?: Pet; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }
  const hh = protagonist.householdId ? state.households[protagonist.householdId] : undefined;
  if (!hh) {
    return { ok: false, state, messageTH: 'ไม่พบข้อมูลครัวเรือน' };
  }
  const activePets = hh.petIds.filter((pid) => state.ventures.pets[pid]?.status === 'alive');
  if (activePets.length >= hh.maxPetsAllowed) {
    return {
      ok: false,
      state,
      messageTH: `ที่อยู่อาศัยปัจจุบันอนุญาตให้เลี้ยงสัตว์ได้สูงสุด ${hh.maxPetsAllowed} ตัว`,
    };
  }

  const fee = params.fromShelter ? 500 : params.species === 'exotic' ? 12000 : 3500;
  let nextState = state;
  const led = postLedgerTransaction(nextState, {
    transactionId: `pet_buy_${nextState.meta.calendarYearCE}_${nextState.finance.ledger.length + 1}`,
    yearCE: nextState.meta.calendarYearCE,
    subMonth: nextState.meta.subMonth,
    accountScope: 'personal_cash',
    direction: 'outflow',
    category: 'pet_care',
    amountTHB: fee,
    descriptionTH: `รับเลี้ยง/ซื้อสัตว์เลี้ยง (${params.nameTH})`,
  });
  if (!led.ok) {
    return { ok: false, state, messageTH: `เงินสดไม่เพียงพอ (${fee.toLocaleString('th-TH')} บาท)` };
  }
  nextState = led.state;

  const petId = `pet_${nextState.meta.calendarYearCE}_${Object.keys(nextState.ventures.pets).length + 1}`;
  const annualCareCostTHB =
    params.species === 'fish' ? 1200 : params.species === 'bird' ? 2400 : params.species === 'cat' ? 4800 : 6000;

  const pet: Pet = {
    id: petId,
    version: 1,
    status: 'alive',
    startDate: { year: nextState.meta.calendarYearCE, subMonth: nextState.meta.subMonth },
    endDate: null,
    ownerId: protagonist.id,
    nameTH: params.nameTH,
    species: params.species,
    ageYears: 1,
    health: 90,
    happiness: 85,
    annualCareCostTHB,
  };

  return {
    ok: true,
    pet,
    state: {
      ...nextState,
      households: {
        ...nextState.households,
        [hh.id]: {
          ...hh,
          petIds: [...hh.petIds, petId],
        },
      },
      ventures: {
        ...nextState.ventures,
        pets: {
          ...nextState.ventures.pets,
          [petId]: pet,
        },
      },
    },
    messageTH: `รับเลี้ยง ${pet.nameTH} เรียบร้อยแล้ว`,
  };
}

export function careForPet(
  state: GameState,
  petId: string,
  action: 'feed' | 'play' | 'walk' | 'train' | 'vet' | 'rehome',
): { ok: boolean; state: GameState; messageTH: string } {
  const pet = state.ventures.pets[petId];
  if (!pet || pet.status !== 'alive') {
    return { ok: false, state, messageTH: 'ไม่พบสัตว์เลี้ยงที่มีชีวิตอยู่' };
  }
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }

  let nextState = state;
  const nextPet = { ...pet };

  if (action === 'rehome') {
    nextPet.status = 'rehomed';
    nextPet.endDate = { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth };
    const hh = protagonist.householdId ? state.households[protagonist.householdId] : undefined;
    return {
      ok: true,
      state: {
        ...nextState,
        households: hh
          ? {
              ...nextState.households,
              [hh.id]: { ...hh, petIds: hh.petIds.filter((id) => id !== petId) },
            }
          : nextState.households,
        ventures: {
          ...nextState.ventures,
          pets: { ...nextState.ventures.pets, [petId]: nextPet },
        },
      },
      messageTH: `หาบ้านใหม่ให้ ${pet.nameTH} เรียบร้อยแล้ว`,
    };
  }

  if (action === 'vet') {
    const vetFee = 1500;
    const led = postLedgerTransaction(nextState, {
      transactionId: `pet_vet_${petId}_${nextState.meta.calendarYearCE}_${nextState.finance.ledger.length + 1}`,
      yearCE: nextState.meta.calendarYearCE,
      subMonth: nextState.meta.subMonth,
      accountScope: 'personal_cash',
      direction: 'outflow',
      category: 'pet_care',
      amountTHB: vetFee,
      descriptionTH: `พา ${pet.nameTH} ไปพบสัตวแพทย์`,
    });
    if (!led.ok) {
      return { ok: false, state, messageTH: 'เงินสดไม่เพียงพอสำหรับค่าสัตวแพทย์' };
    }
    nextState = led.state;
    nextPet.health = clampStat(nextPet.health + 30);
  } else if (action === 'feed') {
    nextPet.health = clampStat(nextPet.health + 5);
    nextPet.happiness = clampStat(nextPet.happiness + 5);
  } else if (action === 'play' || action === 'walk' || action === 'train') {
    nextPet.happiness = clampStat(nextPet.happiness + 12);
  }

  return {
    ok: true,
    state: {
      ...nextState,
      people: {
        ...nextState.people,
        [protagonist.id]: {
          ...protagonist,
          stats: {
            ...protagonist.stats,
            happiness: clampStat(protagonist.stats.happiness + 2),
          },
        },
      },
      ventures: {
        ...nextState.ventures,
        pets: { ...nextState.ventures.pets, [petId]: nextPet },
      },
    },
    messageTH: `ดูแล ${pet.nameTH} (${action}) เรียบร้อยแล้ว`,
  };
}

export function processAnnualPets(state: GameState, yearCE: number): GameState {
  let nextState = state;
  const nextPets = { ...nextState.ventures.pets };

  for (const pet of Object.values(nextPets)) {
    if (pet.status !== 'alive') continue;

    // Deduct annual care cost if affordable
    if (pet.annualCareCostTHB > 0 && nextState.finance.cashTHB >= pet.annualCareCostTHB) {
      const led = postLedgerTransaction(nextState, {
        transactionId: `pet_annual_${pet.id}_${yearCE}`,
        yearCE,
        subMonth: 12,
        accountScope: 'personal_cash',
        direction: 'outflow',
        category: 'pet_care',
        amountTHB: roundTHB(pet.annualCareCostTHB),
        descriptionTH: `ค่าอาหารและดูแล ${pet.nameTH} ประจำปี`,
      });
      if (led.ok) nextState = led.state;
    }

    const maxLifespan = pet.species === 'fish' ? 4 : pet.species === 'bird' ? 18 : 15;
    const nextAge = pet.ageYears + 1;
    if (nextAge > maxLifespan) {
      nextPets[pet.id] = {
        ...pet,
        ageYears: nextAge,
        status: 'deceased',
        endDate: { year: yearCE, subMonth: 12 },
      };
    } else {
      nextPets[pet.id] = {
        ...pet,
        ageYears: nextAge,
        happiness: clampStat(pet.happiness - 5),
      };
    }
  }

  return {
    ...nextState,
    ventures: {
      ...nextState.ventures,
      pets: nextPets,
    },
  };
}
