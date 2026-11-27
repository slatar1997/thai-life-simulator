import {
  clampStat,
  getLifeStageFromAge,
  GameState,
  Person,
  Relationship,
  roundTHB,
  RuleSet,
} from '../../domain/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';
import {
  DEFAULT_TH_RULESET,
  THAI_GIVEN_NAMES_FEMALE,
  THAI_GIVEN_NAMES_MALE,
  THAI_SURNAMES,
} from '../core/index.ts';
import { postLedgerTransaction } from '../finance/index.ts';
import { findRelationshipBetween } from './relationships.ts';

export function computeCompatibilityScore(
  player: Person,
  npc: Person,
  rel?: Relationship,
): number {
  const axesKeys = ['sociability', 'caution', 'discipline', 'impulsiveness', 'riskTaking', 'compassion', 'ambition'] as const;
  let diffSum = 0;
  for (const k of axesKeys) {
    diffSum += Math.abs(player.personality[k] - npc.personality[k]);
  }
  const personalityAlignment = clampStat(100 - diffSum / axesKeys.length);

  const sharedGoals = rel?.romanticAxes?.sharedGoals ?? clampStat(100 - Math.abs(player.personality.ambition - npc.personality.ambition));
  const trust = rel?.romanticAxes?.trust ?? rel?.trust ?? 50;
  const attachment = rel?.romanticAxes?.attachment ?? rel?.closeness ?? 50;
  const conflict = rel?.romanticAxes?.conflict ?? rel?.conflict ?? 10;

  const relationshipQuality = 0.4 * trust + 0.4 * attachment + 0.2 * (100 - conflict);
  const economicStability = clampStat(50 + ((npc.npcAutonomy?.annualIncomeTHB ?? 240000) >= 180000 ? 25 : 10));

  const score =
    0.3 * personalityAlignment +
    0.25 * sharedGoals +
    0.25 * relationshipQuality +
    0.2 * economicStability;

  return clampStat(Math.round(score * 100) / 100);
}

export function meetRomanticPartner(
  state: GameState,
  channel: 'school' | 'workplace' | 'friends' | 'activity' | 'dating_app' = 'activity',
): { ok: boolean; state: GameState; partner?: Person; relationship?: Relationship; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครหลักเสียชีวิตแล้ว' };
  }
  if (protagonist.age < 15) {
    return { ok: false, state, messageTH: 'ต้องมีอายุ 15 ปีขึ้นไปจึงจะเริ่มความสัมพันธ์เชิงชู้สาวได้' };
  }

  const rng = SeededRNGEngine.fromSerialized({
    lifeId: state.meta.saveId,
    lifeSeed: state.meta.lifeSeed,
    rngVersion: 'tls-rng-v1',
    ruleSetVersion: state.world.ruleSetId,
    streamCursors: state.events.rngCursors,
    records: state.events.rngRecords,
  });

  const yearCE = state.meta.calendarYearCE;
  const isTeen = protagonist.age < 18;
  const minNpcAge = isTeen ? 15 : 18;
  const maxNpcAge = isTeen ? 17 : Math.min(80, protagonist.age + 10);
  const npcAge = rng.nextInt('npc', yearCE, `partner_age_${channel}`, minNpcAge, Math.max(minNpcAge, maxNpcAge));

  const isFemale = rng.rollProbability('npc', yearCE, 'partner_gender', 0.5).success;
  const firstNames = isFemale ? THAI_GIVEN_NAMES_FEMALE : THAI_GIVEN_NAMES_MALE;
  const firstNameTH = firstNames[rng.nextInt('npc', yearCE, 'partner_fname', 0, firstNames.length - 1)]!;
  const lastNameTH = THAI_SURNAMES[rng.nextInt('npc', yearCE, 'partner_lname', 0, THAI_SURNAMES.length - 1)]!;

  const npcId = `npc_partner_${yearCE}_${Object.keys(state.people).length + 1}`;
  const npc: Person = {
    id: npcId,
    version: 1,
    status: 'alive',
    startDate: { year: yearCE - npcAge, subMonth: 1 },
    endDate: null,
    ownerId: null,
    firstNameTH,
    lastNameTH,
    birthYearCE: yearCE - npcAge,
    birthSubMonth: 1,
    age: npcAge,
    isAlive: true,
    deathCauseTH: null,
    lifeStage: npcAge < 18 ? 'teen' : npcAge >= 60 ? 'senior' : 'adult',
    genderIdentity: isFemale ? 'female' : 'male',
    birthSex: isFemale ? 'female' : 'male',
    pronounCode: isFemale ? 'chan' : 'phom',
    appearance: {
      hairStyle: 'natural',
      skinTone: 'medium',
      attireStyle: 'casual',
      cosmeticModifications: [],
    },
    birthLocationId: protagonist.residencyLocationId,
    residencyLocationId: protagonist.residencyLocationId,
    citizenshipLocationIds: ['TH-10'],
    activeVisa: null,
    stats: {
      happiness: 70,
      health: 80,
      smarts: rng.nextInt('npc', yearCE, 'partner_smarts', 40, 85),
      looks: rng.nextInt('npc', yearCE, 'partner_looks', 40, 85),
    },
    secondaryStats: {
      stress: 20,
      energy: 80,
      fitness: 65,
      conduct: 75,
      fame: 0,
      skillsSummary: 40,
      lifeSatisfaction: 70,
    },
    fameProfile: {
      localFame: 0,
      nationalFame: 0,
      internationalFame: 0,
      popularity: 20,
      publicImage: 60,
      lastActivePublicYear: null,
    },
    hiddenTraits: {
      riskPropensity: 45,
      endurance: 60,
      specificAptitude: 60,
      emotionalResilience: 65,
      personalPreferenceIndex: 50,
    },
    personalPreferences: [],
    innatePersonality: {
      sociability: rng.nextInt('npc', yearCE, 'partner_p1', 35, 85),
      caution: rng.nextInt('npc', yearCE, 'partner_p2', 35, 85),
      discipline: rng.nextInt('npc', yearCE, 'partner_p3', 35, 85),
      impulsiveness: rng.nextInt('npc', yearCE, 'partner_p4', 20, 65),
      riskTaking: rng.nextInt('npc', yearCE, 'partner_p5', 25, 75),
      compassion: rng.nextInt('npc', yearCE, 'partner_p6', 40, 90),
      ambition: rng.nextInt('npc', yearCE, 'partner_p7', 35, 85),
    },
    personality: {
      sociability: 60,
      caution: 55,
      discipline: 60,
      impulsiveness: 40,
      riskTaking: 45,
      compassion: 65,
      ambition: 60,
    },
    aptitudes: {
      sports: 50,
      music: 50,
      art: 50,
      academics: 60,
      business: 55,
      acting: 45,
      technology: 55,
    },
    isPlayer: false,
    simulationTier: 'inner_circle',
    householdId: null,
    biologicalParentIds: [],
    adoptiveParentIds: [],
    guardianIds: [],
    spouseId: null,
    childIds: [],
    employmentStatus: npcAge >= 18 ? 'employed' : 'student',
    primaryContractId: null,
    secondaryContractIds: [],
    skillIds: [],
    credentialIds: [],
    activeConditionIds: [],
    disabilities: [],
    alternativePathState: null,
    npcAutonomy: {
      goals: ['stability', 'relationship'],
      cashTHB: npcAge >= 18 ? 60000 : 2000,
      annualIncomeTHB: npcAge >= 18 ? 240000 : 0,
      wealthTier: 'middle_class',
      occupationId: null,
      rankId: null,
      knownFactMemoryIds: [],
      lastSimulatedYear: yearCE,
    },
  };
  npc.personality = { ...npc.innatePersonality };

  const relId = `rel_rom_${protagonist.id}_${npcId}`;
  const rel: Relationship = {
    id: relId,
    version: 1,
    status: 'active',
    startDate: { year: yearCE, subMonth: state.meta.subMonth },
    endDate: null,
    ownerId: protagonist.id,
    personAId: protagonist.id,
    personBId: npcId,
    relationCategory: 'romantic',
    roleAtoB: 'talking_stage',
    roleBtoA: 'talking_stage',
    closeness: 45,
    trust: 50,
    respect: 55,
    conflict: 5,
    lastContactYearCE: yearCE,
    romanticAxes: {
      trust: 50,
      attachment: 45,
      conflict: 5,
      sharedGoals: 55,
      stage: 'talking',
    },
    maritalTerms: null,
    annualInteractionCount: 1,
    historyNotesTH: [{ year: yearCE, code: 'MET', summaryTH: `รู้จักกันผ่านช่องทาง ${channel}` }],
  };

  const serialized = rng.serialize(10, yearCE);
  return {
    ok: true,
    partner: npc,
    relationship: rel,
    state: {
      ...state,
      people: { ...state.people, [npcId]: npc },
      relationships: { ...state.relationships, [relId]: rel },
      events: {
        ...state.events,
        rngRecords: serialized.records,
        rngCursors: serialized.streamCursors,
      },
    },
    messageTH: `ได้รู้จักกับ ${npc.firstNameTH} ${npc.lastNameTH} (อายุ ${npc.age} ปี)`,
  };
}

export function advanceRomanticStage(
  state: GameState,
  partnerId: string,
  targetStage: 'dating' | 'exclusive' | 'cohabiting' | 'engaged',
): { ok: boolean; state: GameState; accepted: boolean; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  const partner = state.people[partnerId];
  if (!protagonist || !protagonist.isAlive || !partner || !partner.isAlive) {
    return { ok: false, state, accepted: false, messageTH: 'ไม่พบคู่สนทนาหรือเสียชีวิตแล้ว' };
  }

  // Never allow adult-minor romantic pairing
  if ((protagonist.age >= 18 && partner.age < 18) || (protagonist.age < 18 && partner.age >= 18)) {
    return { ok: false, state, accepted: false, messageTH: 'ไม่สามารถสานสัมพันธ์ข้ามเกณฑ์ผู้ใหญ่และผู้เยาว์ได้' };
  }

  const rel = findRelationshipBetween(state, protagonist.id, partner.id);
  if (!rel || !rel.romanticAxes) {
    return { ok: false, state, accepted: false, messageTH: 'ไม่พบความสัมพันธ์เชิงชู้สาวกับบุคคลนี้' };
  }

  const compat = computeCompatibilityScore(protagonist, partner, rel);
  if (compat < 35 || rel.romanticAxes.conflict > 70 || rel.romanticAxes.trust < 25) {
    return {
      ok: true,
      state,
      accepted: false,
      messageTH: `${partner.firstNameTH} ปฏิเสธการเลื่อนสถานะ (ความเข้ากันได้ ${compat}/100 หรือความขัดแย้งสูงเกินไป)`,
    };
  }

  const roleMap: Record<typeof targetStage, Relationship['roleAtoB']> = {
    dating: 'dating',
    exclusive: 'partner',
    cohabiting: 'cohabiting_partner',
    engaged: 'fiance',
  };

  const nextRel: Relationship = {
    ...rel,
    roleAtoB: roleMap[targetStage],
    roleBtoA: roleMap[targetStage],
    closeness: clampStat(rel.closeness + 10),
    romanticAxes: {
      ...rel.romanticAxes,
      attachment: clampStat(rel.romanticAxes.attachment + 12),
      trust: clampStat(rel.romanticAxes.trust + 6),
      stage: targetStage,
    },
    historyNotesTH: [
      ...rel.historyNotesTH,
      { year: state.meta.calendarYearCE, code: `STAGE_${targetStage.toUpperCase()}`, summaryTH: `เลื่อนสถานะเป็น ${targetStage}` },
    ],
  };

  return {
    ok: true,
    accepted: true,
    state: {
      ...state,
      relationships: {
        ...state.relationships,
        [rel.id]: nextRel,
      },
    },
    messageTH: `${partner.firstNameTH} ตกลงเลื่อนสถานะเป็น ${targetStage} แล้ว`,
  };
}

export function marryPartner(
  state: GameState,
  partnerId: string,
  options: {
    weddingTier?: 'simple_registry' | 'traditional_thai' | 'grand_hotel';
    hasPrenup?: boolean;
    ruleSet?: RuleSet;
  } = {},
): { ok: boolean; state: GameState; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  const partner = state.people[partnerId];
  if (!protagonist || !protagonist.isAlive || !partner || !partner.isAlive) {
    return { ok: false, state, messageTH: 'ไม่พบคู่สมรสหรือเสียชีวิตแล้ว' };
  }
  if (protagonist.spouseId || partner.spouseId) {
    return { ok: false, state, messageTH: 'มีสถานะสมรสอยู่แล้ว ไม่สามารถจดทะเบียนซ้อนได้' };
  }

  const ruleSet = options.ruleSet ?? DEFAULT_TH_RULESET;
  const minIndependentAge = ruleSet.legalAges.marriageIndependentMinAge;
  const minConsentAge = ruleSet.legalAges.marriageWithParentalConsentMinAge;

  const hasLivingGuardian = protagonist.guardianIds.some((gid) => state.people[gid]?.isAlive);
  const ageOk =
    protagonist.age >= minIndependentAge ||
    (protagonist.age >= minConsentAge && hasLivingGuardian);

  if (!ageOk || partner.age < minConsentAge) {
    return { ok: false, state, messageTH: `อายุยังไม่ถึงเกณฑ์สมรสตามกฎหมาย (${minConsentAge}/${minIndependentAge} ปี)` };
  }

  const sameGender = protagonist.genderIdentity === partner.genderIdentity;
  if (sameGender && !ruleSet.marriageEqualityAllowed) {
    return {
      ok: false,
      state,
      messageTH: 'กฎหมายในยุค/ประเทศนี้ยังไม่รองรับการสมรสเท่าเทียม (สามารถอยู่ร่วมกันแบบคู่ชีวิตได้)',
    };
  }

  const rel = findRelationshipBetween(state, protagonist.id, partner.id);
  if (!rel || !rel.romanticAxes) {
    return { ok: false, state, messageTH: 'ต้องมีความสัมพันธ์เชิงชู้สาวก่อนสมรส' };
  }

  const tier = options.weddingTier ?? 'simple_registry';
  const weddingCost = tier === 'grand_hotel' ? 350000 : tier === 'traditional_thai' ? 120000 : 2000;

  let nextState = state;
  if (weddingCost > 0) {
    const scope = nextState.finance.cashTHB >= weddingCost ? 'personal_cash' : 'bank_deposit';
    const led = postLedgerTransaction(nextState, {
      transactionId: `wedding_${rel.id}_${state.meta.calendarYearCE}`,
      yearCE: state.meta.calendarYearCE,
      subMonth: state.meta.subMonth,
      accountScope: scope,
      direction: 'outflow',
      category: 'wedding',
      amountTHB: weddingCost,
      descriptionTH: `ค่าจัดงานแต่งงานและจดทะเบียนสมรส (${tier})`,
    });
    if (!led.ok) {
      return { ok: false, state, messageTH: `เงินไม่เพียงพอสำหรับงานแต่งงาน (${weddingCost.toLocaleString('th-TH')} บาท)` };
    }
    nextState = led.state;
  }

  // Record pre-marital separate assets (สินส่วนตัว)
  const playerSeparateAssets = Object.values(nextState.finance.assets)
    .filter((a) => a.ownerId === protagonist.id && (a.status === 'owned' || a.status === 'mortgaged'))
    .map((a) => a.id);

  const nextRel: Relationship = {
    ...rel,
    roleAtoB: 'spouse',
    roleBtoA: 'spouse',
    romanticAxes: {
      ...rel.romanticAxes,
      stage: 'married',
      trust: clampStat(rel.romanticAxes.trust + 10),
      attachment: clampStat(rel.romanticAxes.attachment + 15),
    },
    maritalTerms: {
      marriageYearCE: state.meta.calendarYearCE,
      weddingCostTHB: weddingCost,
      hasPrenup: Boolean(options.hasPrenup),
      separateAssetIdsByPerson: {
        [protagonist.id]: playerSeparateAssets,
        [partner.id]: [],
      },
      maritalAssetIds: [],
      jointLiabilityIds: [],
      divorceYearCE: null,
      custodyAssignmentsByChildId: {},
      monthlyChildSupportTHB: 0,
      monthlyAlimonyTHB: 0,
    },
    historyNotesTH: [
      ...rel.historyNotesTH,
      { year: state.meta.calendarYearCE, code: 'MARRIED', summaryTH: 'จดทะเบียนสมรสอย่างถูกต้องตามกฎหมาย' },
    ],
  };

  return {
    ok: true,
    state: {
      ...nextState,
      people: {
        ...nextState.people,
        [protagonist.id]: { ...protagonist, spouseId: partner.id },
        [partner.id]: { ...partner, spouseId: protagonist.id },
      },
      relationships: {
        ...nextState.relationships,
        [rel.id]: nextRel,
      },
    },
    messageTH: `จดทะเบียนสมรสกับ ${partner.firstNameTH} เรียบร้อยแล้ว`,
  };
}

export function attendCouplesCounseling(
  state: GameState,
  partnerId: string,
): { ok: boolean; state: GameState; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  const rel = protagonist ? findRelationshipBetween(state, protagonist.id, partnerId) : undefined;
  if (!protagonist || !rel || !rel.romanticAxes) {
    return { ok: false, state, messageTH: 'ไม่พบความสัมพันธ์คู่รัก' };
  }
  const cost = 2500;
  let nextState = state;
  if (state.finance.cashTHB >= cost) {
    const led = postLedgerTransaction(state, {
      transactionId: `counseling_${rel.id}_${state.meta.calendarYearCE}_${state.finance.ledger.length + 1}`,
      yearCE: state.meta.calendarYearCE,
      subMonth: state.meta.subMonth,
      accountScope: 'personal_cash',
      direction: 'outflow',
      category: 'social',
      amountTHB: cost,
      descriptionTH: 'เข้าปรึกษาผู้เชี่ยวชาญด้านความสัมพันธ์คู่สมรส',
    });
    if (led.ok) nextState = led.state;
  }

  return {
    ok: true,
    state: {
      ...nextState,
      relationships: {
        ...nextState.relationships,
        [rel.id]: {
          ...rel,
          conflict: clampStat(rel.conflict - 15),
          romanticAxes: {
            ...rel.romanticAxes,
            conflict: clampStat(rel.romanticAxes.conflict - 15),
            sharedGoals: clampStat(rel.romanticAxes.sharedGoals + 10),
            trust: clampStat(rel.romanticAxes.trust + 8),
          },
        },
      },
    },
    messageTH: 'เข้ารับคำปรึกษาคู่รัก ความขัดแย้งลดลงและเป้าหมายร่วมกันชัดเจนขึ้น',
  };
}

export function divorceSpouse(
  state: GameState,
  partnerId: string,
  custodialParentByChildId?: Record<string, string>,
): { ok: boolean; state: GameState; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  const partner = state.people[partnerId];
  if (!protagonist || !partner) {
    return { ok: false, state, messageTH: 'ไม่พบข้อมูลคู่สมรส' };
  }
  const rel = findRelationshipBetween(state, protagonist.id, partner.id);
  if (!rel || !rel.romanticAxes || rel.romanticAxes.stage !== 'married') {
    return { ok: false, state, messageTH: 'ไม่ได้อยู่ในสถานะสมรส' };
  }

  const yearCE = state.meta.calendarYearCE;
  const terms = rel.maritalTerms;

  // Custody invariant: EVERY minor child of the couple must be assigned a living custodial parent
  const sharedMinorChildIds = protagonist.childIds.filter((cid) => {
    const child = state.people[cid];
    return child && child.isAlive && child.age < 18;
  });

  const custodyAssignments: Record<string, string> = {};
  const nextPeople = { ...state.people };
  const nextHouseholds = { ...state.households };

  for (const cid of sharedMinorChildIds) {
    const chosenParent = custodialParentByChildId?.[cid];
    const guardianId =
      chosenParent && nextPeople[chosenParent]?.isAlive
        ? chosenParent
        : protagonist.isAlive
          ? protagonist.id
          : partner.id;
    custodyAssignments[cid] = guardianId;

    const child = nextPeople[cid]!;
    nextPeople[cid] = {
      ...child,
      guardianIds: [guardianId],
    };

    const gHhId = nextPeople[guardianId]?.householdId;
    if (gHhId && nextHouseholds[gHhId]) {
      const hh = nextHouseholds[gHhId]!;
      nextHouseholds[gHhId] = {
        ...hh,
        minorCaregiverMap: {
          ...hh.minorCaregiverMap,
          [cid]: [guardianId],
        },
      };
    }
  }

  const hasChildren = sharedMinorChildIds.length > 0;
  const monthlyChildSupportTHB = hasChildren ? sharedMinorChildIds.length * 4000 : 0;
  const monthlyAlimonyTHB = terms?.hasPrenup ? 0 : 2500;

  // Split marital assets 50/50 if no prenup (separateAssetIdsByPerson remain untouched)
  let nextState = state;
  if (terms && !terms.hasPrenup && terms.maritalAssetIds.length > 0) {
    let maritalHalfValue = 0;
    for (const assetId of terms.maritalAssetIds) {
      const a = nextState.finance.assets[assetId];
      if (a && (a.status === 'owned' || a.status === 'mortgaged')) {
        maritalHalfValue += roundTHB(a.currentMarketValueTHB * 0.5);
      }
    }
    if (maritalHalfValue > 0 && nextState.finance.bankBalanceTHB >= maritalHalfValue) {
      const led = postLedgerTransaction(nextState, {
        transactionId: `divorce_split_${rel.id}_${yearCE}`,
        yearCE,
        subMonth: state.meta.subMonth,
        accountScope: 'bank_deposit',
        direction: 'outflow',
        category: 'divorce_settlement',
        amountTHB: maritalHalfValue,
        descriptionTH: 'แบ่งสินสมรสตามกฎหมายหลังหย่าร้าง',
      });
      if (led.ok) nextState = led.state;
    }
  }

  const nextRel: Relationship = {
    ...rel,
    status: hasChildren ? 'active' : 'divorced_ended',
    roleAtoB: hasChildren ? 'co_parent' : 'ex_spouse',
    roleBtoA: hasChildren ? 'co_parent' : 'ex_spouse',
    romanticAxes: {
      ...rel.romanticAxes,
      stage: hasChildren ? 'co_parenting_only' : 'divorced',
    },
    maritalTerms: terms
      ? {
          ...terms,
          divorceYearCE: yearCE,
          custodyAssignmentsByChildId: custodyAssignments,
          monthlyChildSupportTHB,
          monthlyAlimonyTHB,
        }
      : null,
    historyNotesTH: [
      ...rel.historyNotesTH,
      { year: yearCE, code: 'DIVORCED', summaryTH: 'หย่าร้างและจัดสรรสิทธิ์ดูแลบุตร/สินสมรสเรียบร้อย' },
    ],
  };

  nextPeople[protagonist.id] = { ...nextPeople[protagonist.id]!, spouseId: null };
  nextPeople[partner.id] = { ...nextPeople[partner.id]!, spouseId: null };

  return {
    ok: true,
    state: {
      ...nextState,
      people: nextPeople,
      households: nextHouseholds,
      relationships: {
        ...nextState.relationships,
        [rel.id]: nextRel,
      },
    },
    messageTH: 'ดำเนินการหย่าร้าง จัดสรรสิทธิ์เลี้ยงดูบุตรและสินสมรสเรียบร้อยแล้ว',
  };
}

export function processMonthlySpousalAndChildSupport(
  state: GameState,
  yearCE: number,
  month: number,
): GameState {
  let nextState = state;
  for (const rel of Object.values(state.relationships)) {
    if (
      rel.romanticAxes?.stage !== 'divorced' &&
      rel.romanticAxes?.stage !== 'co_parenting_only'
    ) {
      continue;
    }
    const terms = rel.maritalTerms;
    if (!terms) continue;
    const totalSupport = roundTHB(terms.monthlyAlimonyTHB + terms.monthlyChildSupportTHB);
    if (totalSupport <= 0) continue;

    const scope =
      nextState.finance.bankBalanceTHB >= totalSupport
        ? 'bank_deposit'
        : nextState.finance.cashTHB >= totalSupport
          ? 'personal_cash'
          : null;
    if (scope) {
      const led = postLedgerTransaction(nextState, {
        transactionId: `support_${rel.id}_${yearCE}_${month}`,
        yearCE,
        subMonth: month,
        accountScope: scope,
        direction: 'outflow',
        category: 'childcare',
        amountTHB: totalSupport,
        descriptionTH: 'ค่าอุปการะเลี้ยงดูบุตรและค่าเลี้ยงชีพหลังหย่า',
      });
      if (led.ok) nextState = led.state;
    }
  }
  return nextState;
}

export function makeFriendOrConnection(
  state: GameState,
  channel: 'school' | 'social' | 'workplace' = 'social',
): { ok: boolean; state: GameState; friend?: Person; relationship?: Relationship; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครหลักเสียชีวิตแล้ว' };
  }
  if (channel === 'school' && state.education.enrolledProgramIds.length === 0) {
    return { ok: false, state, messageTH: 'ต้องกำลังศึกษาอยู่จึงจะหาเพื่อนที่โรงเรียนได้' };
  }
  if (channel === 'workplace' && protagonist.age < 15) {
    return { ok: false, state, messageTH: 'ต้องมีอายุ 15 ปีขึ้นไปจึงจะสร้างคอนเนกชันการทำงานได้' };
  }

  const rng = SeededRNGEngine.fromSerialized({
    lifeId: state.meta.saveId,
    lifeSeed: state.meta.lifeSeed,
    rngVersion: 'tls-rng-v1',
    ruleSetVersion: state.world.ruleSetId,
    streamCursors: state.events.rngCursors,
    records: state.events.rngRecords,
  });

  const yearCE = state.meta.calendarYearCE;
  const minNpcAge =
    channel === 'school'
      ? Math.max(3, protagonist.age - 1)
      : channel === 'workplace'
        ? Math.max(18, protagonist.age - 5)
        : Math.max(4, protagonist.age - 4);
  const maxNpcAge =
    channel === 'school'
      ? protagonist.age + 1
      : channel === 'workplace'
        ? Math.min(65, protagonist.age + 15)
        : Math.min(80, protagonist.age + 6);
  const npcAge = rng.nextInt('npc', yearCE, `friend_age_${channel}_${Object.keys(state.people).length}`, minNpcAge, Math.max(minNpcAge, maxNpcAge));

  const isFemale = rng.rollProbability('npc', yearCE, `friend_gender_${Object.keys(state.people).length}`, 0.5).success;
  const firstNames = isFemale ? THAI_GIVEN_NAMES_FEMALE : THAI_GIVEN_NAMES_MALE;
  const firstNameTH = firstNames[rng.nextInt('npc', yearCE, `friend_fname_${Object.keys(state.people).length}`, 0, firstNames.length - 1)]!;
  const lastNameTH = THAI_SURNAMES[rng.nextInt('npc', yearCE, `friend_lname_${Object.keys(state.people).length}`, 0, THAI_SURNAMES.length - 1)]!;

  const npcId = `npc_${channel}_${yearCE}_${Object.keys(state.people).length + 1}`;
  const innate = {
    sociability: rng.nextInt('npc', yearCE, `friend_p1_${npcId}`, 40, 90),
    caution: rng.nextInt('npc', yearCE, `friend_p2_${npcId}`, 30, 80),
    discipline: rng.nextInt('npc', yearCE, `friend_p3_${npcId}`, 35, 85),
    impulsiveness: rng.nextInt('npc', yearCE, `friend_p4_${npcId}`, 20, 65),
    riskTaking: rng.nextInt('npc', yearCE, `friend_p5_${npcId}`, 25, 75),
    compassion: rng.nextInt('npc', yearCE, `friend_p6_${npcId}`, 45, 90),
    ambition: rng.nextInt('npc', yearCE, `friend_p7_${npcId}`, 35, 85),
  };

  const npc: Person = {
    id: npcId,
    version: 1,
    status: 'alive',
    startDate: { year: yearCE - npcAge, subMonth: 1 },
    endDate: null,
    ownerId: null,
    firstNameTH,
    lastNameTH,
    birthYearCE: yearCE - npcAge,
    birthSubMonth: 1,
    age: npcAge,
    isAlive: true,
    deathCauseTH: null,
    lifeStage: getLifeStageFromAge(npcAge),
    genderIdentity: isFemale ? 'female' : 'male',
    birthSex: isFemale ? 'female' : 'male',
    pronounCode: isFemale ? 'chan' : 'phom',
    appearance: {
      hairStyle: 'natural',
      skinTone: 'medium',
      attireStyle: channel === 'workplace' ? 'formal' : 'casual',
      cosmeticModifications: [],
    },
    birthLocationId: protagonist.residencyLocationId,
    residencyLocationId: protagonist.residencyLocationId,
    citizenshipLocationIds: ['TH-10'],
    activeVisa: null,
    stats: {
      happiness: 72,
      health: 80,
      smarts: rng.nextInt('npc', yearCE, `friend_smarts_${npcId}`, 45, 88),
      looks: rng.nextInt('npc', yearCE, `friend_looks_${npcId}`, 40, 85),
    },
    secondaryStats: {
      stress: 20,
      energy: 80,
      fitness: 60,
      conduct: 75,
      fame: 0,
      skillsSummary: 45,
      lifeSatisfaction: 70,
    },
    fameProfile: {
      localFame: 0,
      nationalFame: 0,
      internationalFame: 0,
      popularity: 25,
      publicImage: 65,
      lastActivePublicYear: null,
    },
    hiddenTraits: {
      riskPropensity: 45,
      endurance: 60,
      specificAptitude: 60,
      emotionalResilience: 65,
      personalPreferenceIndex: 50,
    },
    personalPreferences: [],
    innatePersonality: innate,
    personality: { ...innate },
    aptitudes: {
      sports: 50,
      music: 50,
      art: 50,
      academics: 60,
      business: 60,
      acting: 45,
      technology: 55,
    },
    isPlayer: false,
    simulationTier: 'inner_circle',
    householdId: null,
    biologicalParentIds: [],
    adoptiveParentIds: [],
    guardianIds: [],
    spouseId: null,
    childIds: [],
    employmentStatus: npcAge >= 18 ? 'employed' : 'student',
    primaryContractId: null,
    secondaryContractIds: [],
    skillIds: [],
    credentialIds: [],
    activeConditionIds: [],
    disabilities: [],
    alternativePathState: null,
    npcAutonomy: {
      goals: ['friendship', 'career'],
      cashTHB: npcAge >= 18 ? 75000 : 1500,
      annualIncomeTHB: npcAge >= 18 ? 280000 : 0,
      wealthTier: 'middle_class',
      occupationId: null,
      rankId: null,
      knownFactMemoryIds: [],
      lastSimulatedYear: yearCE,
    },
  };

  const role = channel === 'school' ? 'classmate' : channel === 'workplace' ? 'coworker' : 'friend';
  const relId = `rel_${channel}_${protagonist.id}_${npcId}`;
  const rel: Relationship = {
    id: relId,
    version: 1,
    status: 'active',
    startDate: { year: yearCE, subMonth: state.meta.subMonth },
    endDate: null,
    ownerId: protagonist.id,
    personAId: protagonist.id,
    personBId: npcId,
    relationCategory: channel,
    roleAtoB: role,
    roleBtoA: role,
    closeness: 45,
    trust: 50,
    respect: channel === 'workplace' ? 60 : 50,
    conflict: 0,
    lastContactYearCE: yearCE,
    annualInteractionCount: 1,
    historyNotesTH: [],
    romanticAxes: null,
  };

  const labelTH =
    channel === 'school'
      ? `ได้เพื่อนร่วมเรียนใหม่: ${firstNameTH} ${lastNameTH}`
      : channel === 'workplace'
        ? `สร้างคอนเนกชันสายงานกับ ${firstNameTH} ${lastNameTH}`
        : `รู้จักเพื่อนใหม่: ${firstNameTH} ${lastNameTH}`;

  const serialized = rng.serialize(10, yearCE);
  return {
    ok: true,
    friend: npc,
    relationship: rel,
    messageTH: labelTH,
    state: {
      ...state,
      people: {
        ...state.people,
        [npcId]: npc,
        [protagonist.id]: {
          ...protagonist,
          stats: {
            ...protagonist.stats,
            happiness: clampStat(protagonist.stats.happiness + 3),
          },
        },
      },
      relationships: {
        ...state.relationships,
        [relId]: rel,
      },
      events: {
        ...state.events,
        rngRecords: serialized.records,
        rngCursors: serialized.streamCursors,
      },
      dynasty: {
        ...state.dynasty,
        lifeLog: [
          ...state.dynasty.lifeLog,
          {
            id: `log_friend_${npcId}`,
            yearCE,
            subMonth: state.meta.subMonth,
            age: protagonist.age,
            category: 'relationship',
            textTH: labelTH,
          },
        ],
      },
    },
  };
}

export function flirtWithPerson(
  state: GameState,
  targetPersonId: string,
): { ok: boolean; state: GameState; messageTH: string } {
  const prot = state.people[state.protagonistId];
  const target = state.people[targetPersonId];
  if (!prot || !prot.isAlive || !target || !target.isAlive) {
    return { ok: false, state, messageTH: 'ไม่พบบุคคลที่ต้องการจีบ' };
  }
  if (prot.age < 15 || target.age < 15) {
    return { ok: false, state, messageTH: 'ต้องมีอายุ 15 ปีขึ้นไปจึงจะจีบได้' };
  }
  if ((prot.age < 18 && target.age >= 18) || (prot.age >= 18 && target.age < 18)) {
    return { ok: false, state, messageTH: 'ไม่สามารถจีบข้ามช่วงวัยผู้เยาว์กับผู้ใหญ่ได้' };
  }
  const relEntry = Object.values(state.relationships).find(
    (r) =>
      (r.personAId === prot.id && r.personBId === target.id) ||
      (r.personBId === prot.id && r.personAId === target.id),
  );
  if (!relEntry) {
    return { ok: false, state, messageTH: 'ยังไม่ได้รู้จักกับบุคคลนี้' };
  }
  if (relEntry.relationCategory === 'family') {
    return { ok: false, state, messageTH: 'ไม่สามารถจีบสมาชิกในครอบครัวได้' };
  }

  const yearCE = state.meta.calendarYearCE;
  const alreadyRomantic = relEntry.relationCategory === 'romantic' && relEntry.romanticAxes;
  const nextRel: Relationship = alreadyRomantic
    ? {
        ...relEntry,
        closeness: clampStat(relEntry.closeness + 8),
        trust: clampStat(relEntry.trust + 5),
        lastContactYearCE: yearCE,
        romanticAxes: {
          ...relEntry.romanticAxes!,
          attachment: clampStat(relEntry.romanticAxes!.attachment + 10),
          trust: clampStat(relEntry.romanticAxes!.trust + 5),
        },
      }
    : {
        ...relEntry,
        relationCategory: 'romantic',
        roleAtoB: 'talking_stage',
        roleBtoA: 'talking_stage',
        closeness: clampStat(relEntry.closeness + 10),
        lastContactYearCE: yearCE,
        romanticAxes: {
          trust: clampStat(relEntry.trust),
          attachment: clampStat(relEntry.closeness + 10),
          conflict: relEntry.conflict,
          sharedGoals: 55,
          stage: 'talking',
        },
      };

  const msg = alreadyRomantic
    ? `หยอดคำหวานและออกเดตกับ ${target.firstNameTH} ความสัมพันธ์หวานชื่นขึ้น!`
    : `จีบ ${target.firstNameTH} สำเร็จ! เริ่มสถานะคนคุยกันแล้ว`;

  const baseNextState: GameState = {
      ...state,
      people: {
        ...state.people,
        [prot.id]: {
          ...prot,
          stats: { ...prot.stats, happiness: clampStat(prot.stats.happiness + 4) },
        },
      },
      relationships: {
        ...state.relationships,
        [relEntry.id]: nextRel,
      },
      dynasty: {
        ...state.dynasty,
        lifeLog: [
          ...state.dynasty.lifeLog,
          {
            id: `log_flirt_${target.id}_${yearCE}_${state.dynasty.lifeLog.length + 1}`,
            yearCE,
            subMonth: state.meta.subMonth,
            age: prot.age,
            category: 'relationship',
            textTH: msg,
          },
        ],
      },
  };
  const infRes = applyInfidelityCheckIfCommitted(baseNextState, targetPersonId, 'flirt');
  return { ok: true, messageTH: msg + infRes.noticeSuffixTH, state: infRes.state };
}

function applyInfidelityCheckIfCommitted(
  state: GameState,
  targetPersonId: string,
  actionTag: string,
): { state: GameState; noticeSuffixTH: string } {
  const prot = state.people[state.protagonistId];
  const target = state.people[targetPersonId];
  if (!prot || !target || prot.age < 18 || target.age < 18) {
    return { state, noticeSuffixTH: '' };
  }
  const committedRel = Object.values(state.relationships).find((r) => {
    if (r.status !== 'active') return false;
    const otherId = r.personAId === prot.id ? r.personBId : r.personBId === prot.id ? r.personAId : null;
    if (!otherId || otherId === targetPersonId) return false;
    const otherPerson = state.people[otherId];
    if (!otherPerson || !otherPerson.isAlive) return false;
    if (prot.spouseId === otherId) return true;
    const stage = r.romanticAxes?.stage;
    return stage === 'exclusive' || stage === 'cohabiting' || stage === 'engaged' || stage === 'married';
  });
  if (!committedRel) return { state, noticeSuffixTH: '' };

  const partnerId = committedRel.personAId === prot.id ? committedRel.personBId : committedRel.personAId;
  const partner = state.people[partnerId];
  if (!partner) return { state, noticeSuffixTH: '' };

  const rng = SeededRNGEngine.fromSerialized({
    lifeId: state.meta.saveId,
    lifeSeed: state.meta.lifeSeed,
    rngVersion: 'tls-rng-v1',
    ruleSetVersion: state.world.ruleSetId,
    streamCursors: state.events.rngCursors,
    records: state.events.rngRecords,
  });
  const yearCE = state.meta.calendarYearCE;
  const { success: caught } = rng.rollProbability(
    'npc',
    yearCE,
    `infidelity_${actionTag}_${targetPersonId}_${state.dynasty.lifeLog.length}`,
    0.45,
  );
  const serialized = rng.serialize(10, yearCE);

  if (caught) {
    const updatedRel: Relationship = {
      ...committedRel,
      closeness: clampStat(committedRel.closeness - 25),
      trust: clampStat(committedRel.trust - 35),
      conflict: clampStat(committedRel.conflict + 40),
      romanticAxes: committedRel.romanticAxes
        ? {
            ...committedRel.romanticAxes,
            trust: clampStat(committedRel.romanticAxes.trust - 35),
            conflict: clampStat(committedRel.romanticAxes.conflict + 40),
          }
        : committedRel.romanticAxes,
      historyNotesTH: [
        ...committedRel.historyNotesTH,
        { code: 'infidelity_caught', year: yearCE, summaryTH: `จับได้ว่านอกใจกับ ${target.firstNameTH}` },
      ],
    };
    const dramaMsg = `ความลับแตก! ${partner.firstNameTH} จับได้ว่าคุณนอกใจกับ ${target.firstNameTH}`;
    return {
      noticeSuffixTH: ` ⚠️ ${dramaMsg}`,
      state: {
        ...state,
        people: {
          ...state.people,
          [prot.id]: {
            ...prot,
            secondaryStats: { ...prot.secondaryStats, stress: clampStat(prot.secondaryStats.stress + 15) },
          },
        },
        relationships: { ...state.relationships, [committedRel.id]: updatedRel },
        events: { ...state.events, rngRecords: serialized.records, rngCursors: serialized.streamCursors },
        dynasty: {
          ...state.dynasty,
          lifeLog: [
            ...state.dynasty.lifeLog,
            {
              id: `log_infidelity_${yearCE}_${state.dynasty.lifeLog.length + 1}`,
              yearCE,
              subMonth: state.meta.subMonth,
              age: prot.age,
              category: 'relationship',
              textTH: dramaMsg,
            },
          ],
        },
      },
    };
  }

  return {
    noticeSuffixTH: ' (คุณเก็บเรื่องนี้เป็นความลับจากคู่ของคุณ)',
    state: {
      ...state,
      people: {
        ...state.people,
        [prot.id]: {
          ...prot,
          secondaryStats: { ...prot.secondaryStats, stress: clampStat(prot.secondaryStats.stress + 6) },
        },
      },
      events: { ...state.events, rngRecords: serialized.records, rngCursors: serialized.streamCursors },
    },
  };
}

export function adultRomanticIntimacy(
  state: GameState,
  targetPersonId: string,
  options: { protectedIntimacy?: boolean } = { protectedIntimacy: true },
): { ok: boolean; state: GameState; messageTH: string } {
  const prot = state.people[state.protagonistId];
  const target = state.people[targetPersonId];
  if (!prot || !prot.isAlive || !target || !target.isAlive) {
    return { ok: false, state, messageTH: 'ไม่พบบุคคลที่เลือก' };
  }
  // Strict safety rule: adult-only (18+ for both protagonist and partner)
  if (prot.age < 18 || target.age < 18) {
    return { ok: false, state, messageTH: 'กิจกรรมความใกล้ชิดนี้จำกัดเฉพาะผู้ที่มีอายุ 18 ปีขึ้นไปเท่านั้น' };
  }
  const relEntry = Object.values(state.relationships).find(
    (r) =>
      (r.personAId === prot.id && r.personBId === target.id) ||
      (r.personBId === prot.id && r.personAId === target.id),
  );
  if (!relEntry || relEntry.status === 'blocked' || relEntry.status === 'estranged') {
    return { ok: false, state, messageTH: 'ความสัมพันธ์ไม่พร้อมสำหรับกิจกรรมนี้' };
  }
  if (relEntry.relationCategory === 'family') {
    return { ok: false, state, messageTH: 'ไม่สามารถทำกิจกรรมนี้กับสมาชิกในครอบครัวได้' };
  }
  if (relEntry.closeness < 45 || relEntry.conflict >= 65) {
    return { ok: false, state, messageTH: `${target.firstNameTH} ปฏิเสธ (ต้องสนิทกันมากขึ้นและไม่มีความขัดแย้งสูง)` };
  }

  const yearCE = state.meta.calendarYearCE;
  const nextRel: Relationship = {
    ...relEntry,
    closeness: clampStat(relEntry.closeness + 6),
    lastContactYearCE: yearCE,
    annualInteractionCount: relEntry.annualInteractionCount + 1,
    romanticAxes: relEntry.romanticAxes
      ? {
          ...relEntry.romanticAxes,
          attachment: clampStat(relEntry.romanticAxes.attachment + 8),
        }
      : {
          trust: relEntry.trust,
          attachment: clampStat(relEntry.closeness + 6),
          conflict: relEntry.conflict,
          sharedGoals: 45,
          stage: 'talking',
        },
  };

  let nextState: GameState = {
    ...state,
    people: {
      ...state.people,
      [prot.id]: {
        ...prot,
        stats: { ...prot.stats, happiness: clampStat(prot.stats.happiness + 6) },
        secondaryStats: { ...prot.secondaryStats, stress: clampStat(prot.secondaryStats.stress - 5) },
      },
    },
    relationships: { ...state.relationships, [relEntry.id]: nextRel },
  };

  let msg = `ใช้เวลาใกล้ชิดกับ ${target.firstNameTH} (${options.protectedIntimacy === false ? 'ไม่ได้ป้องกัน' : 'ป้องกันเรียบร้อย'}) ความผูกพันเพิ่มขึ้น`;

  const infRes = applyInfidelityCheckIfCommitted(nextState, targetPersonId, 'intimacy');
  nextState = infRes.state;
  msg += infRes.noticeSuffixTH;

  nextState = {
    ...nextState,
    dynasty: {
      ...nextState.dynasty,
      lifeLog: [
        ...nextState.dynasty.lifeLog,
        {
          id: `log_intimacy_${target.id}_${yearCE}_${nextState.dynasty.lifeLog.length + 1}`,
          yearCE,
          subMonth: nextState.meta.subMonth,
          age: prot.age,
          category: 'relationship',
          textTH: `ใช้เวลาใกล้ชิดกับ ${target.firstNameTH}`,
        },
      ],
    },
  };

  return { ok: true, state: nextState, messageTH: msg };
}
