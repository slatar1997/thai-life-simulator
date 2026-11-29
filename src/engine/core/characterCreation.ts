import {
  clampStat,
  DEFAULT_RANK_MULTIPLIERS,
  GameMode,
  GameState,
  GameStateSchema,
  Household,
  Person,
  Relationship,
  WealthTier,
} from '../../domain/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';
import { getLifeChallenge, resolveCreationMethod } from './modes.ts';
import { FAMILY_OCCUPATIONS_BY_TIER, formatTHBShort } from '../../data/familyBackgrounds.ts';
import { rollBirthAttributes, SocioeconomicTier } from './statsAndPersonality.ts';
import {
  getDefaultPronounCode,
  sanitizeThaiUserText,
  THAI_GIVEN_NAMES_FEMALE,
  THAI_GIVEN_NAMES_MALE,
  THAI_GIVEN_NAMES_NEUTRAL,
  THAI_SURNAMES,
} from './thaiIdentity.ts';
import { DEFAULT_TH_RULESET, getThaiProvinceOrDefault, THAI_PROVINCES_77 } from './thaiLocations.ts';

export type FamilyStructureType =
  | 'two_parent'
  | 'single_parent'
  | 'kinship_guardian'
  | 'adoptive';

export interface CreateNewLifeOptions {
  saveId?: string;
  lifeSeed?: string;
  mode?: GameMode;
  birthYearCE?: number;
  birthProvinceId?: string;
  firstNameTH?: string;
  lastNameTH?: string;
  genderIdentity?: Person['genderIdentity'];
  birthSex?: Person['birthSex'];
  scenarioId?: string | null;
  challengeId?: string | null;
  fantasyEnabled?: boolean;
  outdoorEnabled?: boolean;
  familyStructureOverride?: FamilyStructureType;
  socioTierOverride?: SocioeconomicTier;
  sandboxOverrides?: {
    stats?: Partial<Person['stats']>;
    startingCashTHB?: number;
  };
}

const SOCIO_TIER_WEIGHTS: Array<{ tier: SocioeconomicTier; weight: number }> = [
  { tier: 'destitute', weight: 3 },
  { tier: 'poor', weight: 20 },
  { tier: 'working_class', weight: 30 },
  { tier: 'middle_class', weight: 28 },
  { tier: 'upper_middle', weight: 12 },
  { tier: 'wealthy', weight: 6.5 },
  { tier: 'billionaire_heir', weight: 0.5 },
];

const FAMILY_STRUCTURE_WEIGHTS: Array<{ type: FamilyStructureType; weight: number }> = [
  { type: 'two_parent', weight: 62 },
  { type: 'single_parent', weight: 22 },
  { type: 'kinship_guardian', weight: 10 },
  { type: 'adoptive', weight: 6 },
];

function mapSocioToWealthTier(tier: SocioeconomicTier): WealthTier {
  switch (tier) {
    case 'destitute':
      return 'destitute';
    case 'poor':
      return 'low_income';
    case 'working_class':
      return 'working_class';
    case 'middle_class':
      return 'middle_class';
    case 'upper_middle':
      return 'upper_middle';
    case 'wealthy':
      return 'wealthy';
    case 'billionaire_heir':
      return 'ultra_wealthy';
  }
}

function getHousingForSocioTier(tier: SocioeconomicTier): Household['housingType'] {
  switch (tier) {
    case 'destitute':
      return 'homeless_or_shelter';
    case 'poor':
      return 'rented_room';
    case 'working_class':
      return 'rented_house';
    case 'middle_class':
    case 'upper_middle':
    case 'wealthy':
    case 'billionaire_heir':
      return 'owned_house';
  }
}

export function createNewLife(options: CreateNewLifeOptions = {}): GameState {
  const mode: GameMode = options.mode ?? 'normal';
  const birthYearCE = options.birthYearCE ?? 2000;
  const saveId = options.saveId ?? `life_${birthYearCE}_${Math.floor(Math.random() * 1e9)}`;
  const rng = new SeededRNGEngine({
    lifeId: saveId,
    lifeSeed: options.lifeSeed,
    ruleSetVersion: DEFAULT_TH_RULESET.id,
  });

  const hasCustomIdentity = Boolean(
    options.firstNameTH || options.lastNameTH || options.genderIdentity || options.birthProvinceId,
  );
  const creationMethod = resolveCreationMethod(mode, hasCustomIdentity);

  // Province
  const province = options.birthProvinceId
    ? getThaiProvinceOrDefault(options.birthProvinceId)
    : THAI_PROVINCES_77[rng.nextInt('character', birthYearCE, 'birth_province', 0, THAI_PROVINCES_77.length - 1)]!;

  // Gender & sex
  const genderRoll = rng.nextInt('character', birthYearCE, 'birth_gender', 0, 99);
  const rolledGender: Person['genderIdentity'] =
    genderRoll < 48 ? 'male' : genderRoll < 96 ? 'female' : 'non_binary';
  const genderIdentity = options.genderIdentity ?? rolledGender;
  const birthSex: Person['birthSex'] =
    options.birthSex ??
    (genderIdentity === 'male' || genderIdentity === 'trans_male'
      ? 'male'
      : genderIdentity === 'female' || genderIdentity === 'trans_female'
        ? 'female'
        : rng.nextInt('character', birthYearCE, 'birth_sex', 0, 1) === 0
          ? 'male'
          : 'female');

  // Names
  const namePool =
    genderIdentity === 'male' || genderIdentity === 'trans_male'
      ? THAI_GIVEN_NAMES_MALE
      : genderIdentity === 'female' || genderIdentity === 'trans_female'
        ? THAI_GIVEN_NAMES_FEMALE
        : THAI_GIVEN_NAMES_NEUTRAL;
  const defaultFirst = namePool[rng.nextInt('character', birthYearCE, 'birth_name', 0, namePool.length - 1)]!;
  const defaultLast =
    THAI_SURNAMES[rng.nextInt('character', birthYearCE, 'birth_surname', 0, THAI_SURNAMES.length - 1)]!;

  const sanitizedFirst = options.firstNameTH ? sanitizeThaiUserText(options.firstNameTH, 60) : '';
  const sanitizedLast = options.lastNameTH ? sanitizeThaiUserText(options.lastNameTH, 60) : '';
  const firstNameTH = sanitizedFirst.length > 0 ? sanitizedFirst : defaultFirst;
  const lastNameTH = sanitizedLast.length > 0 ? sanitizedLast : defaultLast;

  // Scenario / Socioeconomic tier
  let socioTier: SocioeconomicTier =
    options.socioTierOverride ??
    (rng.selectWeighted(
      'character',
      birthYearCE,
      'birth_socio',
      SOCIO_TIER_WEIGHTS.map((s) => ({ item: s.tier, eligible: true, baseWeight: s.weight })),
    ).selected ?? 'working_class');

  if (mode === 'challenge') socioTier = 'poor';

  if (mode === 'scenario' && options.scenarioId) {
    if (options.scenarioId === 'poverty') socioTier = 'poor';
    if (options.scenarioId === 'homeless_start') socioTier = 'destitute';
    if (options.scenarioId === 'billionaire_heir') socioTier = 'billionaire_heir';
  }

  const familyStructure: FamilyStructureType =
    options.familyStructureOverride ??
    (rng.selectWeighted(
      'character',
      birthYearCE,
      'birth_family_structure',
      FAMILY_STRUCTURE_WEIGHTS.map((f) => ({ item: f.type, eligible: true, baseWeight: f.weight })),
    ).selected ?? 'two_parent');

  const rolledAttrs = rollBirthAttributes(rng, birthYearCE, socioTier);
  const stats =
    mode === 'sandbox' && options.sandboxOverrides?.stats
      ? {
          happiness: clampStat(options.sandboxOverrides.stats.happiness ?? rolledAttrs.stats.happiness),
          health: clampStat(options.sandboxOverrides.stats.health ?? rolledAttrs.stats.health),
          smarts: clampStat(options.sandboxOverrides.stats.smarts ?? rolledAttrs.stats.smarts),
          looks: clampStat(options.sandboxOverrides.stats.looks ?? rolledAttrs.stats.looks),
        }
      : rolledAttrs.stats;

  const protagonistId = 'p_protagonist_1';
  const householdId = 'hh_birth_1';

  const people: Record<string, Person> = {};
  const relationships: Record<string, Relationship> = {};
  const guardianIds: string[] = [];
  const biologicalParentIds: string[] = [];
  const adoptiveParentIds: string[] = [];

  const rollOccupation = (npcId: string) => {
    const pool = FAMILY_OCCUPATIONS_BY_TIER[socioTier];
    const picked = rng.selectWeighted(
      'character',
      birthYearCE,
      `birth_occ_${npcId}`,
      pool.map((o) => ({ item: o, eligible: true, baseWeight: o.weight })),
    ).selected ?? pool[0]!;
    const income = rng.nextInt('character', birthYearCE, `birth_occ_income_${npcId}`, picked.incomeTHB[0], picked.incomeTHB[1]);
    const cash = rng.nextInt('character', birthYearCE, `birth_occ_cash_${npcId}`, picked.cashTHB[0], picked.cashTHB[1]);
    return { def: picked, income, cash };
  };

  const makeNpc = (params: {
    id: string;
    first: string;
    last: string;
    age: number;
    gender: Person['genderIdentity'];
    sex: Person['birthSex'];
    roleToPlayer: Relationship['roleAtoB'];
    roleFromPlayer: Relationship['roleBtoA'];
    cat: Relationship['relationCategory'];
    spouseId?: string | null;
    withOccupation?: boolean;
  }) => {
    const occ = params.withOccupation ? rollOccupation(params.id) : null;
    const npcBirthYear = birthYearCE - params.age;
    const npc: Person = {
      id: params.id,
      version: 1,
      status: 'alive',
      startDate: { year: npcBirthYear, subMonth: 1 },
      endDate: null,
      ownerId: saveId,
      firstNameTH: params.first,
      lastNameTH: params.last,
      birthYearCE: npcBirthYear,
      birthSubMonth: 1,
      age: params.age,
      isAlive: true,
      lifeStage: params.age < 3 ? 'infant' : params.age < 12 ? 'child' : params.age < 18 ? 'teen' : params.age < 60 ? 'adult' : 'senior',
      genderIdentity: params.gender,
      birthSex: params.sex,
      pronounCode: getDefaultPronounCode(params.gender),
      appearance: {
        hairStyle: 'natural',
        skinTone: 'medium',
        attireStyle: 'everyday',
        cosmeticModifications: [],
      },
      birthLocationId: province.id,
      residencyLocationId: province.id,
      citizenshipLocationIds: ['TH'],
      stats: {
        happiness: 65,
        health: 75,
        smarts: 55,
        looks: 55,
      },
      secondaryStats: {
        stress: 20,
        energy: 75,
        fitness: 60,
        conduct: 80,
        fame: 0,
        skillsSummary: 30,
        lifeSatisfaction: 68,
      },
      fameProfile: {
        localFame: 0,
        nationalFame: 0,
        internationalFame: 0,
        popularity: 0,
        publicImage: 50,
        lastActivePublicYear: null,
      },
      hiddenTraits: {
        riskPropensity: 40,
        endurance: 60,
        specificAptitude: 55,
        emotionalResilience: 60,
        personalPreferenceIndex: 50,
      },
      personalPreferences: ['family'],
      innatePersonality: { ...rolledAttrs.innatePersonality },
      personality: { ...rolledAttrs.innatePersonality },
      aptitudes: { ...rolledAttrs.aptitudes },
      isPlayer: false,
      simulationTier: 'inner_circle',
      householdId,
      biologicalParentIds: [],
      adoptiveParentIds: [],
      guardianIds: [],
      spouseId: params.spouseId ?? null,
      childIds: params.cat === 'family' && params.age >= 18 ? [protagonistId] : [],
      employmentStatus: params.age >= 18 ? 'employed' : 'student',
      primaryContractId: null,
      secondaryContractIds: [],
      skillIds: [],
      credentialIds: [],
      activeConditionIds: [],
      disabilities: [],
      npcAutonomy: {
        goals: ['family_care'],
        cashTHB: occ ? occ.cash : 25000,
        annualIncomeTHB: occ ? occ.income : 240000,
        wealthTier: mapSocioToWealthTier(socioTier),
        ...(occ ? { occupationTH: occ.def.occupationTH, isPrestigeOccupation: occ.def.prestige === true } : {}),
        knownFactMemoryIds: [],
        lastSimulatedYear: birthYearCE,
      },
    };
    people[npc.id] = npc;

    const relId = `rel_${params.id}_${protagonistId}`;
    relationships[relId] = {
      id: relId,
      version: 1,
      status: 'active',
      startDate: { year: birthYearCE, subMonth: 1 },
      endDate: null,
      ownerId: params.id,
      personAId: params.id,
      personBId: protagonistId,
      relationCategory: params.cat,
      roleAtoB: params.roleToPlayer,
      roleBtoA: params.roleFromPlayer,
      closeness: rng.nextInt('character', birthYearCE, 'birth_rel', 88, 100),
      trust: rng.nextInt('character', birthYearCE, 'birth_rel', 88, 100),
      respect: rng.nextInt('character', birthYearCE, 'birth_rel', 80, 95),
      conflict: 0,
      lastContactYearCE: birthYearCE,
      annualInteractionCount: 0,
      historyNotesTH: [],
    };
  };

  if (familyStructure === 'two_parent') {
    const isSameSex = rng.nextInt('character', birthYearCE, 'birth_samesex', 0, 99) < 12;
    const p1Age = rng.nextInt('character', birthYearCE, 'birth_parent_age', 22, 42);
    const p2Age = rng.nextInt('character', birthYearCE, 'birth_parent_age', 22, 42);
    const p1Gender: Person['genderIdentity'] = isSameSex
      ? rng.nextInt('character', birthYearCE, 'birth_ss_gender', 0, 1) === 0
        ? 'male'
        : 'female'
      : 'female';
    const p2Gender: Person['genderIdentity'] = isSameSex ? p1Gender : 'male';
    const p1Pool = p1Gender === 'male' ? THAI_GIVEN_NAMES_MALE : THAI_GIVEN_NAMES_FEMALE;
    const p2Pool = p2Gender === 'male' ? THAI_GIVEN_NAMES_MALE : THAI_GIVEN_NAMES_FEMALE;
    makeNpc({
      id: 'npc_parent_1',
      first: p1Pool[rng.nextInt('character', birthYearCE, 'p1_name', 0, p1Pool.length - 1)]!,
      last: lastNameTH,
      age: p1Age,
      gender: p1Gender,
      sex: p1Gender === 'male' ? 'male' : 'female',
      roleToPlayer: 'biological_parent',
      roleFromPlayer: 'child',
      cat: 'family',
      withOccupation: true,
      spouseId: 'npc_parent_2',
    });
    makeNpc({
      id: 'npc_parent_2',
      first: p2Pool[rng.nextInt('character', birthYearCE, 'p2_name', 0, p2Pool.length - 1)]!,
      last: lastNameTH,
      age: p2Age,
      gender: p2Gender,
      sex: p2Gender === 'male' ? 'male' : 'female',
      roleToPlayer: 'biological_parent',
      roleFromPlayer: 'child',
      cat: 'family',
      withOccupation: true,
      spouseId: 'npc_parent_1',
    });
    biologicalParentIds.push('npc_parent_1', 'npc_parent_2');
    guardianIds.push('npc_parent_1', 'npc_parent_2');
  } else if (familyStructure === 'single_parent') {
    const pAge = rng.nextInt('character', birthYearCE, 'birth_parent_age', 20, 42);
    const isMother = rng.nextInt('character', birthYearCE, 'single_p_sex', 0, 99) < 80;
    const pool = isMother ? THAI_GIVEN_NAMES_FEMALE : THAI_GIVEN_NAMES_MALE;
    makeNpc({
      id: 'npc_parent_1',
      first: pool[rng.nextInt('character', birthYearCE, 'p1_name', 0, pool.length - 1)]!,
      last: lastNameTH,
      age: pAge,
      gender: isMother ? 'female' : 'male',
      sex: isMother ? 'female' : 'male',
      roleToPlayer: 'biological_parent',
      roleFromPlayer: 'child',
      cat: 'family',
      withOccupation: true,
    });
    biologicalParentIds.push('npc_parent_1');
    guardianIds.push('npc_parent_1');
  } else if (familyStructure === 'kinship_guardian') {
    const gAge = rng.nextInt('character', birthYearCE, 'birth_grandparent_age', 48, 70);
    makeNpc({
      id: 'npc_guardian_1',
      first: THAI_GIVEN_NAMES_FEMALE[rng.nextInt('character', birthYearCE, 'g1_name', 0, THAI_GIVEN_NAMES_FEMALE.length - 1)]!,
      last: lastNameTH,
      age: gAge,
      gender: 'female',
      sex: 'female',
      roleToPlayer: 'guardian',
      roleFromPlayer: 'grandchild',
      cat: 'family',
      withOccupation: true,
    });
    guardianIds.push('npc_guardian_1');
  } else {
    const aAge = rng.nextInt('character', birthYearCE, 'birth_adoptive_age', 28, 45);
    makeNpc({
      id: 'npc_adoptive_1',
      first: THAI_GIVEN_NAMES_FEMALE[rng.nextInt('character', birthYearCE, 'a1_name', 0, THAI_GIVEN_NAMES_FEMALE.length - 1)]!,
      last: lastNameTH,
      age: aAge,
      gender: 'female',
      sex: 'female',
      roleToPlayer: 'adoptive_parent',
      roleFromPlayer: 'child',
      cat: 'family',
      withOccupation: true,
    });
    adoptiveParentIds.push('npc_adoptive_1');
    guardianIds.push('npc_adoptive_1');
  }

  // Older siblings (0..2)
  const siblingCount = rng.nextInt('character', birthYearCE, 'birth_siblings', 0, 2);
  for (let s = 1; s <= siblingCount; s += 1) {
    const sibAge = rng.nextInt('character', birthYearCE, `sib_age_${s}`, 2, 12);
    const sibFemale = rng.nextInt('character', birthYearCE, `sib_sex_${s}`, 0, 1) === 1;
    const sPool = sibFemale ? THAI_GIVEN_NAMES_FEMALE : THAI_GIVEN_NAMES_MALE;
    makeNpc({
      id: `npc_sibling_${s}`,
      first: sPool[rng.nextInt('character', birthYearCE, `sib_name_${s}`, 0, sPool.length - 1)]!,
      last: lastNameTH,
      age: sibAge,
      gender: sibFemale ? 'female' : 'male',
      sex: sibFemale ? 'female' : 'male',
      roleToPlayer: 'sibling',
      roleFromPlayer: 'sibling',
      cat: 'family',
    });
  }

  const protagonist: Person = {
    id: protagonistId,
    version: 1,
    status: 'alive',
    startDate: { year: birthYearCE, subMonth: 1 },
    endDate: null,
    ownerId: saveId,
    firstNameTH,
    lastNameTH,
    birthYearCE,
    birthSubMonth: 1,
    age: 0,
    isAlive: true,
    deathCauseTH: null,
    lifeStage: 'infant',
    genderIdentity,
    birthSex,
    pronounCode: getDefaultPronounCode(genderIdentity),
    appearance: {
      hairStyle: 'infant',
      skinTone: 'natural',
      attireStyle: 'casual',
      cosmeticModifications: [],
    },
    birthLocationId: province.id,
    residencyLocationId: province.id,
    citizenshipLocationIds: ['TH'],
    activeVisa: null,
    stats,
    secondaryStats: rolledAttrs.secondaryStats,
    fameProfile: {
      localFame: mode === 'scenario' && options.scenarioId === 'famous_family' ? 25 : 0,
      nationalFame: mode === 'scenario' && options.scenarioId === 'famous_family' ? 15 : 0,
      internationalFame: 0,
      popularity: 0,
      publicImage: 50,
      lastActivePublicYear: null,
    },
    hiddenTraits: rolledAttrs.hiddenTraits,
    personalPreferences: [],
    innatePersonality: rolledAttrs.innatePersonality,
    personality: { ...rolledAttrs.innatePersonality },
    aptitudes: rolledAttrs.aptitudes,
    isPlayer: true,
    simulationTier: 'protagonist',
    householdId,
    biologicalParentIds,
    adoptiveParentIds,
    guardianIds,
    spouseId: null,
    childIds: [],
    employmentStatus: 'not_in_labor_force',
    primaryContractId: null,
    secondaryContractIds: [],
    skillIds: [],
    credentialIds: [],
    activeConditionIds: [],
    disabilities: [],
    alternativePathState: null,
    npcAutonomy: null,
  };
  people[protagonistId] = protagonist;

  const memberIds = Object.keys(people);
  const household: Household = {
    id: householdId,
    version: 1,
    status: 'active',
    startDate: { year: birthYearCE, subMonth: 1 },
    endDate: null,
    ownerId: guardianIds[0] ?? null,
    nameTH: `บ้านครอบครัว${lastNameTH}`,
    locationId: province.id,
    housingType: getHousingForSocioTier(socioTier),
    residenceAssetId: null,
    activeRentMonthlyTHB: socioTier === 'poor' ? 3500 : socioTier === 'working_class' ? 6000 : 0,
    memberPersonIds: memberIds,
    headPersonIds: [...guardianIds],
    expenseShareRatioByPersonId: guardianIds.length > 0 ? { [guardianIds[0]!]: 1 } : {},
    minorCaregiverMap: { [protagonistId]: [...guardianIds] },
    sharedAssetIds: [],
    sharedLiabilityIds: [],
    wealthTier: mapSocioToWealthTier(socioTier),
    lifestyleTier: socioTier === 'destitute' || socioTier === 'poor' ? 'frugal' : socioTier === 'wealthy' || socioTier === 'billionaire_heir' ? 'lavish' : 'normal',
    maxPetsAllowed: 2,
    petIds: [],
  };

  const serializedRng = rng.serialize();
  const startingCashTHB =
    mode === 'sandbox' && options.sandboxOverrides?.startingCashTHB !== undefined
      ? Math.max(0, options.sandboxOverrides.startingCashTHB)
      : 0;

  const state: GameState = {
    meta: {
      schemaVersion: 1,
      saveId,
      lifeSeed: serializedRng.lifeSeed,
      mode,
      creationMethod,
      scenarioId: options.scenarioId ?? null,
      challengeId: mode === 'challenge' ? getLifeChallenge(options.challengeId).id : null,
      fantasyEnabled: options.fantasyEnabled ?? false,
      outdoorEnabled: options.outdoorEnabled ?? false,
      isSandboxTagged: mode === 'sandbox',
      timeRewindUsed: false,
      rewoundFromSnapshotId: null,
      calendarYearCE: birthYearCE,
      subMonth: 1,
      remainingTimePoints: 12,
      generationIndex: 1,
      turnLock: null,
    },
    protagonistId,
    people,
    households: { [householdId]: household },
    relationships,
    skills: {},
    education: {
      enrolledProgramIds: [],
      credentialIds: [],
      credentials: {},
      currentGPA: null,
      studentLoanBalanceTHB: 0,
      clubIds: [],
    },
    career: {
      contracts: {},
      applications: {},
      vacancies: {},
      employers: {},
      workProjects: {},
      civilServiceStatus: null,
      conscriptionStatus: null,
      licenseCredentialIds: [],
      specialCareerData: {},
    },
    finance: {
      cashTHB: startingCashTHB,
      bankBalanceTHB: 0,
      creditScore: 650,
      assets: {},
      liabilities: {},
      ledger: [],
      isBankrupt: false,
      welfareFlags: [],
    },
    ventures: {
      businesses: {},
      products: {},
      pets: {},
      rentalLeaseIds: [],
      farmPlots: [],
      museums: [],
      zoos: [],
    },
    health: {
      conditions: {},
      treatments: {},
      mentalHealthScore: 75,
      addictions: [],
      hospitalTier: 'universal_gold_card',
    },
    law: {
      cases: {},
      criminalRecordCodes: [],
      isIncarcerated: false,
      paroleActive: false,
    },
    world: {
      currentLocationId: province.id,
      ruleSetId: DEFAULT_TH_RULESET.id,
      market: null,
      flags: {},
    },
    events: {
      instances: {},
      chains: {},
      cooldownsByTemplateId: {},
      memories: [],
      appliedTransactionIds: [],
      rngRecords: serializedRng.records,
      rngCursors: serializedRng.streamCursors,
      aiRecords: [],
      annualActivityCounts: {},
    },
    dynasty: {
      deceasedAncestorIds: [],
      wills: {},
      estates: {},
      unlockedAchievementIds: [],
      ribbonIds: [],
      compendiumIds: [],
      lifeLog: [
        {
          id: `log_birth_${birthYearCE}`,
          yearCE: birthYearCE,
          subMonth: 1,
          age: 0,
          category: 'birth',
          textTH: (() => {
            const tierLabel: Record<string, string> = {
              destitute: 'ขัดสนมาก',
              poor: 'รายได้น้อย',
              working_class: 'หาเช้ากินค่ำ',
              middle_class: 'ชนชั้นกลาง',
              upper_middle: 'ฐานะดี',
              wealthy: 'มั่งคั่ง',
              billionaire_heir: 'มหาเศรษฐี',
            };
            const parentDesc = biologicalParentIds
              .map((pid) => {
                const par = people[pid];
                if (!par) return null;
                const prefix = par.birthSex === 'male' ? 'คุณพ่อ' : 'คุณแม่';
                const occTH = par.npcAutonomy?.occupationTH;
                return `${prefix}${par.firstNameTH} (อายุ ${par.age} ปี${occTH ? ` · อาชีพ${occTH}` : ''})`;
              })
              .filter(Boolean)
              .join(' และ ');
            const guardianDesc =
              parentDesc ||
              guardianIds
                .map((gid) => {
                  const g = people[gid];
                  return g ? `ผู้ปกครอง${g.firstNameTH} (อายุ ${g.age} ปี${g.npcAutonomy?.occupationTH ? ` · อาชีพ${g.npcAutonomy.occupationTH}` : ''})` : null;
                })
                .filter(Boolean)
                .join(' และ ') ||
              'สถานสงเคราะห์เด็ก';
            const householdIncome = guardianIds.reduce((sum, gid) => sum + (people[gid]?.npcAutonomy?.annualIncomeTHB ?? 0), 0);
            const sibNames = Object.values(people)
              .filter((x) => x.id.startsWith('npc_sibling_'))
              .map((x) => `${x.birthSex === 'male' ? 'พี่ชาย' : 'พี่สาว'}${x.firstNameTH} (${x.age} ปี)`);
            const sibPart = sibNames.length > 0 ? ` · มีพี่น้อง: ${sibNames.join(', ')}` : '';
            return `ถือกำเนิดในจังหวัด${province.nameTH} ชื่อ ${firstNameTH} ${lastNameTH} · ครอบครัวฐานะ${tierLabel[socioTier] ?? socioTier} (รายได้ครัวเรือนประมาณ ${formatTHBShort(householdIncome)}/ปี) · ${guardianDesc}${sibPart}`;
          })(),
        },
      ],
    },
  };

  // Validate against canonical GameStateSchema
  GameStateSchema.parse(state);
  void DEFAULT_RANK_MULTIPLIERS;
  return state;
}
