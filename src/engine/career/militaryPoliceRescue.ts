import {
  clampStat,
  type EmploymentContract,
  type GameState,
  type LegalCase,
} from '../../domain/index.ts';
import { getRankById } from '../../data/careers/index.ts';
import {
  appendLifeLog,
  createCareerRng,
  getActiveRuleSet,
  getProtagonist,
  persistCareerRng,
  updateProtagonist,
} from './careerHelpers.ts';

export type LawfulConscriptionChoice =
  | 'voluntary_enlistment'
  | 'student_or_rotc_deferment'
  | 'medical_exemption_check'
  | 'lottery_draw';

export interface ConscriptionEligibility {
  required: boolean;
  availableOptions: LawfulConscriptionChoice[];
  reasonTH: string;
}

export function evaluateConscriptionEligibility(state: GameState): ConscriptionEligibility {
  const person = getProtagonist(state);
  const ruleSet = getActiveRuleSet(state);
  const policy = ruleSet.conscriptionPolicy;

  if (!policy.enabled || policy.appliesToBirthSex === 'none') {
    return {
      required: false,
      availableOptions: [],
      reasonTH: 'กฎหมายประเทศ/ยุคปัจจุบันไม่บังคับเกณฑ์ทหาร',
    };
  }

  if (policy.appliesToBirthSex === 'male' && person.birthSex !== 'male') {
    return {
      required: false,
      availableOptions: [],
      reasonTH: 'ไม่เข้าข่ายการตรวจเลือกทหารกองเกินตามเพศกำเนิดในกฎเกณฑ์',
    };
  }

  if (person.age < policy.draftAge) {
    return {
      required: false,
      availableOptions: [],
      reasonTH: `ยังไม่ถึงเกณฑ์อายุตรวจเลือก (${policy.draftAge} ปี)`,
    };
  }

  if (
    state.career.conscriptionStatus === 'exempted' ||
    state.career.conscriptionStatus === 'completed' ||
    state.career.conscriptionStatus === 'lottery_black_card' ||
    state.career.conscriptionStatus === 'voluntary_serving' ||
    state.career.conscriptionStatus === 'lottery_red_card_serving'
  ) {
    return {
      required: false,
      availableOptions: [],
      reasonTH: 'ดำเนินการหรือกำลังรับราชการทหารกองประจำการเรียบร้อยแล้ว',
    };
  }

  const options: LawfulConscriptionChoice[] = ['voluntary_enlistment', 'medical_exemption_check', 'lottery_draw'];
  if (
    (state.education.enrolledProgramIds.length > 0 || policy.territorialDefenseExemptionSupported) &&
    person.age <= policy.studentDefermentMaxAge
  ) {
    options.push('student_or_rotc_deferment');
  }

  return {
    required: true,
    availableOptions: options,
    reasonTH: 'ถึงเกณฑ์เข้ารับการตรวจเลือกทหารกองประจำการตามกฎหมาย',
  };
}

export function resolveConscriptionChoice(
  state: GameState,
  choice: LawfulConscriptionChoice,
  hasCompletedRotc = false,
): { ok: boolean; state: GameState; drafted: boolean; messageTH: string } {
  const elig = evaluateConscriptionEligibility(state);
  if (!elig.required) {
    return { ok: false, state, drafted: false, messageTH: elig.reasonTH };
  }
  if (!elig.availableOptions.includes(choice)) {
    return { ok: false, state, drafted: false, messageTH: 'ตัวเลือกนี้ไม่เข้าเงื่อนไขตามกฎหมายปัจจุบัน' };
  }

  const person = getProtagonist(state);
  const ruleSet = getActiveRuleSet(state);
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;

  if (choice === 'student_or_rotc_deferment') {
    const status = hasCompletedRotc ? 'exempted' : 'deferred_student';
    let nextState: GameState = {
      ...state,
      career: { ...state.career, conscriptionStatus: status },
    };
    nextState = appendLifeLog(
      nextState,
      'military',
      hasCompletedRotc
        ? 'จบหลักสูตรนักศึกษาวิชาทหาร (รด.) ได้รับการยกเว้นการจับสลาก'
        : 'ยื่นผ่อนผันการเกณฑ์ทหารตามสิทธิการศึกษาตามกฎหมาย',
    );
    return {
      ok: true,
      state: nextState,
      drafted: false,
      messageTH: hasCompletedRotc ? 'ได้รับการยกเว้นจาก รด.' : 'ผ่อนผันการเกณฑ์ทหารสำเร็จ',
    };
  }

  if (choice === 'medical_exemption_check') {
    const exempt = person.stats.health < 40 || person.disabilities.length > 0;
    if (exempt) {
      let nextState: GameState = {
        ...state,
        career: { ...state.career, conscriptionStatus: 'exempted' },
      };
      nextState = appendLifeLog(nextState, 'military', 'ผ่านการตรวจร่างกายทางการแพทย์ ได้รับการยกเว้นไม่ต้องรับราชการทหาร');
      return { ok: true, state: nextState, drafted: false, messageTH: 'ได้รับการยกเว้นตามเกณฑ์แพทย์' };
    }
    return {
      ok: false,
      state,
      drafted: false,
      messageTH: 'สุขภาพผ่านเกณฑ์สมบูรณ์ ต้องเลือกสมัครใจหรือจับสลากใบดำ-ใบแดง',
    };
  }

  let drafted: boolean;
  let serviceMonths = ruleSet.conscriptionPolicy.fullLotteryServiceMonths;
  let nextState = state;

  if (choice === 'voluntary_enlistment') {
    drafted = true;
    serviceMonths = ruleSet.conscriptionPolicy.voluntaryEnlistmentMonths;
  } else {
    // lottery_draw (single persisted RNG roll)
    const rng = createCareerRng(state);
    const { success: redCard } = rng.rollProbability('outcome', yearCE, `conscript-lotto-${person.id}-${yearCE}`, 0.35);
    nextState = persistCareerRng(nextState, rng, yearCE);
    drafted = redCard;
  }

  if (!drafted) {
    nextState = {
      ...nextState,
      career: { ...nextState.career, conscriptionStatus: 'lottery_black_card' },
    };
    nextState = appendLifeLog(nextState, 'military', 'จับได้ใบดำ พ้นภาระการเกณฑ์ทหาร');
    return { ok: true, state: nextState, drafted: false, messageTH: 'จับได้ใบดำ! ไม่ต้องเข้ารับราชการทหาร' };
  }

  // Enlist into C15-05 (Royal Thai Army) at entry rank RANK-C15-05-1
  const contractId = `CTR-CONS-${yearCE}-${subMonth}`;
  const contract: EmploymentContract = {
    id: contractId,
    version: 1,
    status: 'active',
    startDate: { year: yearCE, subMonth },
    endDate: { year: yearCE + Math.floor(serviceMonths / 12), subMonth: 12 },
    ownerId: person.id,
    employeePersonId: person.id,
    employerId: 'EMP-RTA-TH-10',
    occupationId: 'C15-05',
    rankId: 'RANK-C15-05-1',
    slotType: 'primary',
    contractKind: 'military_service',
    gigCatalogId: null,
    workLocationId: nextState.world.currentLocationId,
    isRemote: false,
    payRateTHB: 11000,
    payUnit: 'monthly',
    weeklyHours: 48,
    annualTimePointsCommitted: 6,
    probationMonthsLeft: 0,
    paidLeaveDaysLeft: 10,
    supervisorPersonId: null,
    coworkerPersonIds: [],
    subordinatePersonIds: [],
    effortLevel: 'normal',
    lastYearPerformance: 65,
    currentPerformance: 65,
    disciplinaryState: { warnings: 0, onImprovementPlan: false, activeInvestigation: false },
    eligibleSubMonthsWorkedThisYear: Array.from({ length: 12 - subMonth + 1 }, (_, i) => subMonth + i),
    totalMonthsCompleted: 0,
    accruedPensionOrProvidentTHB: 0,
    exitReason: null,
  };

  nextState = {
    ...nextState,
    career: {
      ...nextState.career,
      conscriptionStatus: choice === 'voluntary_enlistment' ? 'voluntary_serving' : 'lottery_red_card_serving',
      contracts: { ...nextState.career.contracts, [contractId]: contract },
    },
  };
  nextState = updateProtagonist(nextState, (p) => ({
    ...p,
    employmentStatus: 'employed',
    primaryContractId: contractId,
  }));
  nextState = appendLifeLog(
    nextState,
    'military',
    choice === 'voluntary_enlistment'
      ? `สมัครใจเข้ารับราชการทหารกองประจำการ (${serviceMonths} เดือน)`
      : `จับได้ใบแดง เข้ารับราชการทหารกองประจำการ (${serviceMonths} เดือน)`,
  );

  return {
    ok: true,
    state: nextState,
    drafted: true,
    messageTH: `เข้ารับราชการทหารกองประจำการเป็นเวลา ${serviceMonths} เดือน`,
  };
}

export function awardServiceMedalOrHonor(
  state: GameState,
  contractId: string,
  medalTitleTH: string,
): { ok: boolean; state: GameState; messageTH: string } {
  const contract = state.career.contracts[contractId];
  if (!contract || contract.totalMonthsCompleted < 12) {
    return {
      ok: false,
      state,
      messageTH: 'ต้องมีประวัติการปฏิบัติหน้าที่จริงอย่างน้อย 1 ปีจึงจะได้รับเหรียญ/เครื่องราชอิสริยาภรณ์',
    };
  }
  const rank = contract.rankId ? getRankById(contract.rankId) : undefined;
  const currentMedals = (state.career.specialCareerData.serviceMedals as string[] | undefined) ?? [];
  const nextState: GameState = {
    ...state,
    career: {
      ...state.career,
      specialCareerData: {
        ...state.career.specialCareerData,
        serviceMedals: [...currentMedals, `${medalTitleTH} (${rank?.titleTH ?? 'ผู้ปฏิบัติงาน'})`],
      },
    },
  };
  return {
    ok: true,
    state: appendLifeLog(nextState, 'military', `ได้รับเกียรติยศ: ${medalTitleTH}`),
    messageTH: `บันทึกเหรียญเชิดชูเกียรติ ${medalTitleTH} แล้ว`,
  };
}

export function executePoliceOrRescueMission(
  state: GameState,
  contractId: string,
  decision: 'protocol_compliant' | 'high_risk_heroic' | 'abuse_of_power',
): { ok: boolean; state: GameState; messageTH: string } {
  const contract = state.career.contracts[contractId];
  if (!contract) {
    return { ok: false, state, messageTH: 'ไม่พบสัญญาปฏิบัติหน้าที่' };
  }

  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;
  const rng = createCareerRng(state);

  if (decision === 'abuse_of_power') {
    const caseId = `CASE-ABUSE-${yearCE}-${subMonth}-${Object.keys(state.law.cases).length + 1}`;
    const legalCase: LegalCase = {
      id: caseId,
      version: 1,
      status: 'investigation',
      startDate: { year: yearCE, subMonth },
      endDate: null,
      ownerId: state.protagonistId,
      caseCategory: 'criminal',
      titleTH: 'คดีปฏิบัติหน้าที่โดยมิชอบ / ใช้อำนาจเกินขอบเขต',
      fineOrDamagesTHB: 50000,
      sentenceMonths: 0,
      monthsServed: 0,
    };

    let nextState: GameState = {
      ...state,
      career: {
        ...state.career,
        contracts: {
          ...state.career.contracts,
          [contractId]: {
            ...contract,
            status: 'suspended',
            disciplinaryState: {
              ...contract.disciplinaryState,
              warnings: contract.disciplinaryState.warnings + 1,
              activeInvestigation: true,
            },
          },
        },
      },
      law: {
        ...state.law,
        cases: { ...state.law.cases, [caseId]: legalCase },
      },
    };
    nextState = updateProtagonist(nextState, (p) => ({
      ...p,
      employmentStatus: 'suspended',
      secondaryStats: {
        ...p.secondaryStats,
        conduct: clampStat(p.secondaryStats.conduct - 25),
      },
    }));
    nextState = appendLifeLog(nextState, 'law', 'ถูกพักงานและตั้งกรรมการสอบสวนฐานใช้อำนาจโดยมิชอบ');
    return { ok: true, state: nextState, messageTH: 'การใช้อำนาจโดยมิชอบส่งผลให้ถูกพักงานและดำเนินคดี' };
  }

  const injuryProb = decision === 'high_risk_heroic' ? 0.2 : 0.04;
  const { success: injured } = rng.rollProbability('health', yearCE, `mission-inj-${contractId}-${subMonth}`, injuryProb);
  let nextState = persistCareerRng(state, rng, yearCE);

  nextState = updateProtagonist(nextState, (p) => ({
    ...p,
    stats: {
      ...p.stats,
      health: clampStat(p.stats.health - (injured ? 15 : 0)),
    },
    secondaryStats: {
      ...p.secondaryStats,
      conduct: clampStat(p.secondaryStats.conduct + (decision === 'high_risk_heroic' ? 5 : 2)),
      stress: clampStat(p.secondaryStats.stress + (decision === 'high_risk_heroic' ? 8 : 3)),
    },
  }));

  nextState = {
    ...nextState,
    career: {
      ...nextState.career,
      contracts: {
        ...nextState.career.contracts,
        [contractId]: {
          ...contract,
          currentPerformance: clampStat(contract.currentPerformance + (decision === 'high_risk_heroic' ? 7 : 3)),
        },
      },
    },
  };

  return {
    ok: true,
    state: nextState,
    messageTH: injured
      ? 'ปฏิบัติภารกิจสำเร็จตามระเบียบความปลอดภัย แต่ได้รับบาดเจ็บเล็กน้อยระหว่างหน้าที่'
      : 'ปฏิบัติภารกิจดูแลประชาชนและกู้ภัยสำเร็จลุล่วงด้วยดี',
  };
}
