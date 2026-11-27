import {
  clampStat,
  roundTHB,
  type Application,
  type GameState,
  type Occupation,
} from '../../domain/index.ts';
import { getOccupationById } from '../../data/careers/index.ts';
import {
  appendLifeLog,
  createCareerRng,
  getActiveRuleSet,
  getProtagonist,
  persistCareerRng,
  postFinanceLedger,
} from './careerHelpers.ts';
import { acceptJobOffer, applyToVacancy, computeSimulatedMonthlySalary } from './laborMarket.ts';
import { getRankById } from '../../data/careers/index.ts';

export type CivilServiceSubTrack = NonNullable<Occupation['civilServiceSubTrack']>;

export interface CivilServiceTrackRule {
  subTrack: CivilServiceSubTrack;
  nameTH: string;
  examCutoff: number;
  pensionFormulaType: 'gp_fund_capped' | 'social_security_lump' | 'state_enterprise_provident';
  maxPensionReplacementRatio: number;
  mandatoryRetirementAge: number;
}

export const CIVIL_SERVICE_TRACK_RULES: Record<CivilServiceSubTrack, CivilServiceTrackRule> = {
  civilian_korkor: {
    subTrack: 'civilian_korkor',
    nameTH: 'ข้าราชการพลเรือน (ก.พ.)',
    examCutoff: 60,
    pensionFormulaType: 'gp_fund_capped',
    maxPensionReplacementRatio: 0.7,
    mandatoryRetirementAge: 60,
  },
  public_teacher: {
    subTrack: 'public_teacher',
    nameTH: 'ข้าราชการครูและบุคลากรทางการศึกษา',
    examCutoff: 60,
    pensionFormulaType: 'gp_fund_capped',
    maxPensionReplacementRatio: 0.7,
    mandatoryRetirementAge: 60,
  },
  police: {
    subTrack: 'police',
    nameTH: 'ข้าราชการตำรวจ',
    examCutoff: 60,
    pensionFormulaType: 'gp_fund_capped',
    maxPensionReplacementRatio: 0.7,
    mandatoryRetirementAge: 60,
  },
  military: {
    subTrack: 'military',
    nameTH: 'ข้าราชการทหาร',
    examCutoff: 60,
    pensionFormulaType: 'gp_fund_capped',
    maxPensionReplacementRatio: 0.7,
    mandatoryRetirementAge: 60,
  },
  local_admin: {
    subTrack: 'local_admin',
    nameTH: 'ข้าราชการส่วนท้องถิ่น (อปท.)',
    examCutoff: 60,
    pensionFormulaType: 'gp_fund_capped',
    maxPensionReplacementRatio: 0.65,
    mandatoryRetirementAge: 60,
  },
  government_employee: {
    subTrack: 'government_employee',
    nameTH: 'พนักงานราชการ',
    examCutoff: 60,
    pensionFormulaType: 'social_security_lump',
    maxPensionReplacementRatio: 0.35,
    mandatoryRetirementAge: 60,
  },
  state_worker: {
    subTrack: 'state_worker',
    nameTH: 'ลูกจ้างประจำ / ลูกจ้างชั่วคราวภาครัฐ',
    examCutoff: 50,
    pensionFormulaType: 'social_security_lump',
    maxPensionReplacementRatio: 0.3,
    mandatoryRetirementAge: 60,
  },
  state_enterprise: {
    subTrack: 'state_enterprise',
    nameTH: 'พนักงานรัฐวิสาหกิจ',
    examCutoff: 62,
    pensionFormulaType: 'state_enterprise_provident',
    maxPensionReplacementRatio: 0.55,
    mandatoryRetirementAge: 60,
  },
};

export interface CivilServiceDisciplinaryCase {
  caseId: string;
  contractId: string;
  stage: 'complaint' | 'fact_finding' | 'verdict' | 'appealed' | 'closed';
  severity: 'minor' | 'serious';
  verdict: 'pending' | 'cleared' | 'reprimand' | 'suspended' | 'dismissed';
  appealSubmitted: boolean;
}

export function takeCivilServiceExamAndWaitlist(
  state: GameState,
  vacancyId: string,
  studyHoursPrepared = 40,
): { ok: boolean; state: GameState; application?: Application; messageTH: string } {
  const applyRes = applyToVacancy(state, vacancyId);
  if (!applyRes.ok || !applyRes.application) {
    return {
      ok: false,
      state: applyRes.state,
      application: applyRes.application,
      messageTH: applyRes.messageTH ?? 'ไม่ผ่านคุณสมบัติเบื้องต้น',
    };
  }

  let nextState = applyRes.state;
  const app = applyRes.application;
  const occ = getOccupationById(app.occupationId);
  const subTrack: CivilServiceSubTrack = occ?.civilServiceSubTrack ?? 'civilian_korkor';
  const trackRule = CIVIL_SERVICE_TRACK_RULES[subTrack];

  const person = getProtagonist(nextState);
  const yearCE = nextState.meta.calendarYearCE;
  const rng = createCareerRng(nextState);
  const rngBase = rng.nextInt('outcome', yearCE, `cs-exam-${app.id}`, 40, 88);
  const recId = rng.getRecords().at(-1)?.id;

  const prepBonus = Math.min(20, Math.round(studyHoursPrepared * 0.25));
  const smartsBonus = Math.round((person.stats.smarts - 50) * 0.2);
  const healthPenalty = person.stats.health < 40 ? -10 : 0;
  const examScore = clampStat(rngBase + prepBonus + smartsBonus + healthPenalty);

  const passed = examScore >= trackRule.examCutoff;
  const rankedPos = rng.nextInt('outcome', yearCE, `cs-rank-${app.id}`, 1, 80);

  const updatedApp: Application = {
    ...app,
    status: passed ? 'pending_result' : 'rejected',
    endDate: passed ? null : { year: yearCE, subMonth: nextState.meta.subMonth },
    writtenExamScore: examScore,
    stageRngRecordIds: recId ? [...app.stageRngRecordIds, recId] : app.stageRngRecordIds,
    civilServiceRosterInfo: passed
      ? {
          rankedPosition: rankedPos,
          rosterExpiresYearCE: yearCE + 2,
          appointed: false,
        }
      : null,
  };

  nextState = persistCareerRng(
    {
      ...nextState,
      career: {
        ...nextState.career,
        civilServiceStatus: passed ? 'waitlisted_roster' : 'exam_failed',
        applications: {
          ...nextState.career.applications,
          [app.id]: updatedApp,
        },
      },
    },
    rng,
    yearCE,
  );

  nextState = appendLifeLog(
    nextState,
    'civil_service',
    passed
      ? `สอบผ่านเกณฑ์ ${trackRule.nameTH} ได้ขึ้นบัญชีลำดับที่ ${rankedPos} (รอเรียกบรรจุตามอัตราว่าง)`
      : `สอบไม่ผ่านเกณฑ์ ${trackRule.nameTH} (คะแนน ${examScore}/${trackRule.examCutoff})`,
  );

  return {
    ok: true,
    state: nextState,
    application: updatedApp,
    messageTH: passed
      ? `ขึ้นบัญชีลำดับที่ ${rankedPos} เรียบร้อย (ยังไม่บรรจุทันที ต้องรออัตราว่าง)`
      : 'สอบไม่ผ่านเกณฑ์คัดเลือก',
  };
}

export function processCivilServiceRosterCall(
  state: GameState,
  applicationId: string,
  openQuotaCount: number,
): { ok: boolean; appointed: boolean; state: GameState; messageTH: string } {
  const app = state.career.applications[applicationId];
  if (!app || !app.civilServiceRosterInfo) {
    return { ok: false, appointed: false, state, messageTH: 'ไม่พบข้อมูลการขึ้นบัญชีข้าราชการ' };
  }

  const roster = app.civilServiceRosterInfo;
  const yearCE = state.meta.calendarYearCE;
  if (yearCE > roster.rosterExpiresYearCE) {
    const expiredApp: Application = {
      ...app,
      status: 'rejected',
      endDate: { year: yearCE, subMonth: state.meta.subMonth },
    };
    return {
      ok: true,
      appointed: false,
      state: {
        ...state,
        career: {
          ...state.career,
          civilServiceStatus: 'roster_expired',
          applications: { ...state.career.applications, [app.id]: expiredApp },
        },
      },
      messageTH: 'บัญชีรายชื่อหมดอายุแล้ว',
    };
  }

  if (openQuotaCount < roster.rankedPosition) {
    return {
      ok: true,
      appointed: false,
      state,
      messageTH: `อัตราว่างรอบนี้ (${openQuotaCount}) ยังไม่ถึงลำดับที่ ${roster.rankedPosition}`,
    };
  }

  const occ = getOccupationById(app.occupationId);
  const rank = getRankById(app.rankId);
  const employer = state.career.employers[app.employerId];
  if (!occ || !rank || !employer) {
    return { ok: false, appointed: false, state, messageTH: 'ข้อมูลหน่วยงานไม่สมบูรณ์' };
  }

  const salary = computeSimulatedMonthlySalary({ state, occupation: occ, rank, employer });
  const offeredApp: Application = {
    ...app,
    status: 'offer_received',
    civilServiceRosterInfo: { ...roster, appointed: true },
    jobOffer: {
      offeredPayTHB: salary,
      payUnit: 'monthly',
      weeklyHours: 40,
      probationMonths: 6,
      contractDurationMonths: null,
      signingBonusTHB: 0,
      canNegotiate: false,
      negotiationAttempted: false,
      offerExpiresAt: { year: yearCE, subMonth: 12 },
    },
  };

  let nextState: GameState = {
    ...state,
    career: {
      ...state.career,
      civilServiceStatus: 'appointed',
      applications: { ...state.career.applications, [app.id]: offeredApp },
    },
  };
  const acceptRes = acceptJobOffer(nextState, app.id);
  nextState = appendLifeLog(acceptRes.state, 'civil_service', `ได้รับการเรียกบรรจุเข้ารับราชการ (${occ.nameTH})`);

  return {
    ok: true,
    appointed: true,
    state: nextState,
    messageTH: `ได้รับการบรรจุเข้ารับราชการในตำแหน่ง ${occ.nameTH}`,
  };
}

export function computeCivilServicePensionOrGratuity(params: {
  subTrack: CivilServiceSubTrack;
  yearsOfService: number;
  finalMonthlySalaryTHB: number;
}): {
  type: 'monthly_pension' | 'lump_sum_gratuity' | 'provident_lump_sum';
  monthlyPensionTHB: number;
  lumpSumGratuityTHB: number;
} {
  const rule = CIVIL_SERVICE_TRACK_RULES[params.subTrack];
  const years = Math.max(0, params.yearsOfService);
  const salary = Math.max(0, params.finalMonthlySalaryTHB);

  if (rule.pensionFormulaType === 'social_security_lump') {
    const lump = roundTHB(salary * Math.min(years, 25) * 0.5);
    return {
      type: 'lump_sum_gratuity',
      monthlyPensionTHB: 0,
      lumpSumGratuityTHB: lump,
    };
  }

  if (rule.pensionFormulaType === 'state_enterprise_provident') {
    const provident = roundTHB(salary * 12 * years * 0.14);
    return {
      type: 'provident_lump_sum',
      monthlyPensionTHB: 0,
      lumpSumGratuityTHB: provident,
    };
  }

  // gp_fund_capped: never 100% final salary default; capped at maxPensionReplacementRatio (0.65-0.70)
  if (years < 10) {
    return {
      type: 'lump_sum_gratuity',
      monthlyPensionTHB: 0,
      lumpSumGratuityTHB: roundTHB(salary * years),
    };
  }

  const ratio = Math.min(rule.maxPensionReplacementRatio, (years / 50));
  return {
    type: 'monthly_pension',
    monthlyPensionTHB: roundTHB(salary * ratio),
    lumpSumGratuityTHB: 0,
  };
}

export function fileCivilServiceDisciplinaryAppeal(
  state: GameState,
  contractId: string,
): { ok: boolean; state: GameState; upheld: boolean; messageTH: string } {
  const contract = state.career.contracts[contractId];
  if (!contract) {
    return { ok: false, state, upheld: false, messageTH: 'ไม่พบสัญญา/คำสั่งรับราชการ' };
  }

  const rng = createCareerRng(state);
  const yearCE = state.meta.calendarYearCE;
  const { success: appealWon } = rng.rollProbability('outcome', yearCE, `cs-appeal-${contractId}`, 0.45);
  let nextState = persistCareerRng(state, rng, yearCE);

  const nextContract = {
    ...contract,
    status: appealWon ? ('active' as const) : contract.status,
    disciplinaryState: {
      ...contract.disciplinaryState,
      activeInvestigation: false,
      onImprovementPlan: appealWon ? false : contract.disciplinaryState.onImprovementPlan,
    },
  };

  nextState = {
    ...nextState,
    career: {
      ...nextState.career,
      contracts: { ...nextState.career.contracts, [contractId]: nextContract },
    },
  };
  nextState = appendLifeLog(
    nextState,
    'civil_service',
    appealWon ? 'อุทธรณ์คำสั่งทางวินัยสำเร็จ กลับเข้าปฏิบัติหน้าที่ปกติ' : 'คำอุทธรณ์ทางวินัยถูกยกคำร้อง',
  );

  return {
    ok: true,
    state: nextState,
    upheld: !appealWon,
    messageTH: appealWon ? 'อุทธรณ์สำเร็จ' : 'ยืนตามคำสั่งวินัยเดิม',
  };
}

export function retireCivilServant(
  state: GameState,
  contractId: string,
): { ok: boolean; state: GameState; messageTH: string } {
  const contract = state.career.contracts[contractId];
  if (!contract) {
    return { ok: false, state, messageTH: 'ไม่พบสัญญาข้าราชการ' };
  }
  const person = getProtagonist(state);
  const ruleSet = getActiveRuleSet(state);
  const occ = getOccupationById(contract.occupationId);
  const subTrack: CivilServiceSubTrack = occ?.civilServiceSubTrack ?? 'civilian_korkor';
  const yearsOfService = Math.max(1, Math.floor(contract.totalMonthsCompleted / 12));

  if (person.age < ruleSet.legalAges.civilServiceRetirementAge && yearsOfService < 25) {
    return {
      ok: false,
      state,
      messageTH: `ยังไม่ครบอายุเกษียณ (${ruleSet.legalAges.civilServiceRetirementAge} ปี) หรืออายุราชการ 25 ปี`,
    };
  }

  const benefit = computeCivilServicePensionOrGratuity({
    subTrack,
    yearsOfService,
    finalMonthlySalaryTHB: contract.payRateTHB,
  });

  let nextState: GameState = {
    ...state,
    career: {
      ...state.career,
      civilServiceStatus: 'retired',
      contracts: {
        ...state.career.contracts,
        [contractId]: {
          ...contract,
          status: 'retired',
          endDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
          exitReason: 'retired',
          accruedPensionOrProvidentTHB: benefit.lumpSumGratuityTHB || benefit.monthlyPensionTHB * 12,
        },
      },
    },
  };

  if (benefit.lumpSumGratuityTHB > 0) {
    nextState = postFinanceLedger(nextState, {
      accountScope: 'bank_deposit',
      direction: 'inflow',
      category: 'civil_service_gratuity',
      amountTHB: benefit.lumpSumGratuityTHB,
      descriptionTH: 'เงินบำเหน็จ / กองทุนสำรองเลี้ยงชีพหลังเกษียณ',
      transactionId: `TX-CS-RETIRE-${state.meta.calendarYearCE}-${contractId}`,
    });
  }

  nextState = appendLifeLog(
    nextState,
    'civil_service',
    benefit.monthlyPensionTHB > 0
      ? `เกษียณอายุราชการ ได้รับบำนาญเดือนละ ${benefit.monthlyPensionTHB.toLocaleString()} บาท`
      : `เกษียณอายุงาน ได้รับเงินบำเหน็จ/กองทุนก้อน ${benefit.lumpSumGratuityTHB.toLocaleString()} บาท`,
  );

  return { ok: true, state: nextState, messageTH: 'เกษียณอายุราชการเรียบร้อยแล้ว' };
}
