import {
  clampStat,
  roundTHB,
  type ActionExecutionResult,
  type EmploymentContract,
  type EmploymentStatus,
  type GameState,
  type PlayerActionRequest,
  type Rank,
  type SkillCode,
  type WorkplaceActionType,
} from '../../domain/index.ts';
import { getOccupationById, getPartTimeJobById, getRankById } from '../../data/careers/index.ts';
import { spendTimePoints } from '../core/index.ts';
import { practiceSkill } from '../education/skillsAndActivities.ts';
import {
  appendLifeLog,
  applyStressDelta,
  createCareerRng,
  getActiveCredentialCodes,
  getHighestEducationRank,
  getProtagonist,
  getSkillLevel,
  persistCareerRng,
  postFinanceLedger,
  updateProtagonist,
  EDUCATION_LEVEL_ORDER,
} from './careerHelpers.ts';
import { computeProRataContractPay } from './laborMarket.ts';

export type CareerEventArchetype =
  | 'apply'
  | 'annual_work'
  | 'success'
  | 'mistake'
  | 'conflict'
  | 'development'
  | 'exit';

export type CareerEventPoolCategory =
  | 'general_work'
  | 'group_specific'
  | 'rank_specific'
  | 'chain_or_world';

export function resolveEmploymentStatus(state: GameState): EmploymentStatus {
  const person = getProtagonist(state);
  if (person.employmentStatus === 'retired') {
    const hasActivePostRetire = Object.values(state.career.contracts).some(
      (c) => (c.status === 'active' || c.status === 'probation') && c.employeePersonId === person.id,
    );
    return hasActivePostRetire ? 'returned_post_retirement' : 'retired';
  }

  const primary = person.primaryContractId
    ? state.career.contracts[person.primaryContractId]
    : undefined;

  if (primary) {
    if (primary.status === 'probation') return 'probation';
    if (primary.status === 'active') {
      if (primary.contractKind === 'daily_casual' || primary.contractKind === 'part_time_hourly_or_shift') {
        return 'temporary_worker';
      }
      if (primary.contractKind === 'freelance_deliverable') {
        return 'freelance';
      }
      return 'employed';
    }
    if (primary.status === 'on_leave') return 'on_leave';
    if (primary.status === 'suspended') return 'suspended';
    if (primary.status === 'terminated') return 'terminated';
  }

  if (Object.values(state.ventures.businesses).some((b) => b.status === 'active' && b.ownerId === person.id)) {
    return 'business_owner';
  }

  const hasSecondaryFreelance = Object.values(state.career.contracts).some(
    (c) => Boolean(c) && c.status === 'active' && c.slotType === 'freelance_service',
  );
  if (hasSecondaryFreelance) return 'freelance';

  if (state.education.enrolledProgramIds.length > 0) return 'student';

  const hasPendingApps = Object.values(state.career.applications).some(
    (a) => a.status !== 'rejected' && a.status !== 'withdrawn',
  );
  if (hasPendingApps) return 'job_seeking';

  return person.employmentStatus;
}

export function computeAnnualPerformance(params: {
  skillScore: number;
  effortLevel: EmploymentContract['effortLevel'];
  reliabilityScore: number;
  healthReadinessScore: number;
  cooperationScore: number;
  priorPerformance: number;
  stressPenalty?: number;
}): number {
  const effortScore =
    params.effortLevel === 'dedicate' ? 90 : params.effortLevel === 'normal' ? 68 : 40;
  const raw =
    0.3 * clampStat(params.skillScore) +
    0.25 * effortScore +
    0.15 * clampStat(params.reliabilityScore) +
    0.1 * clampStat(params.healthReadinessScore) +
    0.1 * clampStat(params.cooperationScore) +
    0.1 * clampStat(params.priorPerformance) -
    (params.stressPenalty ?? 0);

  return clampStat(raw);
}

export function canAddSecondaryContract(
  state: GameState,
  additionalTimePoints: number,
  additionalWeeklyHours: number,
): { allowed: boolean; reasonTH?: string } {
  const person = getProtagonist(state);
  const primary = person.primaryContractId
    ? state.career.contracts[person.primaryContractId]
    : undefined;

  if (primary && (primary.status === 'active' || primary.status === 'probation')) {
    const occ = getOccupationById(primary.occupationId);
    if (occ?.workloadProfile.blocksConflictingSideJobs) {
      return {
        allowed: false,
        reasonTH: `อาชีพหลัก (${occ.nameTH}) ห้ามรับงานเสริมที่ขัดกันตามนโยบายองค์กร`,
      };
    }
  }

  const activeContracts = Object.values(state.career.contracts).filter(
    (c) => c.status === 'active' || c.status === 'probation',
  );
  const usedTP = activeContracts.reduce((s, c) => s + c.annualTimePointsCommitted, 0);
  const usedHours = activeContracts.reduce((s, c) => s + c.weeklyHours, 0);

  if (usedTP + additionalTimePoints > 12) {
    return {
      allowed: false,
      reasonTH: 'เวลาว่างประจำปี (12 Time Points) ไม่เพียงพอสำหรับงานเสริมเพิ่มเติม',
    };
  }
  if (usedHours + additionalWeeklyHours > 80) {
    return {
      allowed: false,
      reasonTH: 'ชั่วโมงทำงานรวมต่อสัปดาห์เกินขีดจำกัด (80 ชม./สัปดาห์)',
    };
  }

  return { allowed: true };
}

export function startPartTimeContract(
  state: GameState,
  partTimeJobId: string,
): ActionExecutionResult {
  const pt = getPartTimeJobById(partTimeJobId);
  if (!pt) {
    return { ok: false, state, errorCode: 'PT_NOT_FOUND', messageTH: 'ไม่พบงานพาร์ทไทม์ที่เลือก' };
  }
  const person = getProtagonist(state);
  if (person.age < pt.minAge) {
    return { ok: false, state, errorCode: 'AGE_TOO_LOW', messageTH: `ต้องมีอายุอย่างน้อย ${pt.minAge} ปี` };
  }

  const capCheck = canAddSecondaryContract(state, pt.timePointsCost, 16);
  if (!capCheck.allowed) {
    return { ok: false, state, errorCode: 'SIDE_JOB_CONFLICT', messageTH: capCheck.reasonTH };
  }

  const tpRes = spendTimePoints(state, pt.timePointsCost);
  if (!tpRes.ok) {
    return { ok: false, state, errorCode: tpRes.errorCode, messageTH: 'Time Points ไม่เพียงพอ' };
  }

  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;
  const contractId = `CTR-PT-${yearCE}-${subMonth}-${pt.id}-${Object.keys(state.career.contracts).length + 1}`;
  const contract: EmploymentContract = {
    id: contractId,
    version: 1,
    status: 'active',
    startDate: { year: yearCE, subMonth },
    endDate: null,
    ownerId: person.id,
    employeePersonId: person.id,
    employerId: `EMP-PT-${pt.id}`,
    occupationId: pt.id,
    rankId: null,
    slotType: 'secondary_part_time',
    contractKind: 'part_time_hourly_or_shift',
    gigCatalogId: pt.id,
    workLocationId: state.world.currentLocationId,
    isRemote: false,
    payRateTHB: pt.hourlyOrShiftPayTHB,
    payUnit: 'daily',
    weeklyHours: 16,
    annualTimePointsCommitted: pt.timePointsCost,
    probationMonthsLeft: 0,
    paidLeaveDaysLeft: 0,
    supervisorPersonId: null,
    coworkerPersonIds: [],
    subordinatePersonIds: [],
    effortLevel: 'normal',
    lastYearPerformance: 60,
    currentPerformance: 60,
    disciplinaryState: { warnings: 0, onImprovementPlan: false, activeInvestigation: false },
    eligibleSubMonthsWorkedThisYear: Array.from({ length: 12 - subMonth + 1 }, (_, i) => subMonth + i),
    totalMonthsCompleted: 0,
    accruedPensionOrProvidentTHB: 0,
    exitReason: null,
  };

  let nextState = updateProtagonist(tpRes.state, (p) => ({
    ...applyStressDelta(p, pt.stressDelta),
    secondaryContractIds: [...p.secondaryContractIds, contractId],
  }));

  nextState = {
    ...nextState,
    career: {
      ...nextState.career,
      contracts: {
        ...nextState.career.contracts,
        [contractId]: contract,
      },
    },
  };

  return {
    ok: true,
    state: appendLifeLog(nextState, 'career', `เริ่มทำงานพาร์ทไทม์: ${pt.nameTH}`),
    messageTH: `เริ่มงานพาร์ทไทม์ ${pt.nameTH} สำเร็จ`,
  };
}

export function checkPromotionEligibility(
  state: GameState,
  contract: EmploymentContract,
  targetRank: Rank,
): { eligible: boolean; reasonsTH: string[] } {
  const reasonsTH: string[] = [];
  const gate = targetRank.promotionGate;
  const yearsCompleted = Math.floor(contract.totalMonthsCompleted / 12);

  if (yearsCompleted < gate.minTotalRelevantExpYears) {
    reasonsTH.push(`ต้องมีประสบการณ์ทำงานในสายนี้ครบ ${gate.minTotalRelevantExpYears} ปี`);
  }
  if (contract.currentPerformance < gate.minPerformanceScore) {
    reasonsTH.push(`คะแนนผลงานต้องถึง ${gate.minPerformanceScore} (ปัจจุบัน ${contract.currentPerformance})`);
  }

  const activeCodes = getActiveCredentialCodes(state, state.meta.calendarYearCE);
  for (const code of gate.requiredCredentialCodes) {
    if (!activeCodes.has(code)) {
      reasonsTH.push(`ต้องมีใบอนุญาต/คุณวุฒิ ${code}`);
    }
  }

  if (gate.requiredEducationLevel) {
    const edu = getHighestEducationRank(state);
    const reqOrder = EDUCATION_LEVEL_ORDER[gate.requiredEducationLevel] ?? 99;
    if (edu.highestRank < reqOrder) {
      reasonsTH.push(`ต้องมีวุฒิการศึกษาขั้นต่ำ ${gate.requiredEducationLevel}`);
    }
  }

  const employer = state.career.employers[contract.employerId];
  if (gate.requiresOpenHeadcountSlot && employer && employer.filledHeadcount >= employer.maxHeadcount) {
    reasonsTH.push('ไม่มีตำแหน่งว่าง (Headcount Slot) ในองค์กรขณะนี้');
  }

  return { eligible: reasonsTH.length === 0, reasonsTH };
}

function getSalaryCeiling(contract: EmploymentContract): number {
  const ceiling = contract.payUnit === 'monthly' && contract.rankId
    ? getRankById(contract.rankId)?.monthlySalaryCeilingTHB
    : undefined;
  return ceiling && ceiling > 0 ? ceiling : Infinity;
}

export function getSalaryRaiseBlockTH(contract: EmploymentContract, yearCE: number): string | null {
  if (contract.lastRaiseRequestYearCE === yearCE) {
    return 'ยื่นขอขึ้นเงินเดือนแล้วในปีนี้';
  }
  if (contract.payRateTHB >= getSalaryCeiling(contract)) {
    return 'เงินเดือนถึงเพดานของตำแหน่งนี้แล้ว';
  }
  return null;
}

export function executeWorkplaceAction(
  state: GameState,
  actionType: WorkplaceActionType | 'work_normal',
  request: PlayerActionRequest,
): ActionExecutionResult {
  const person = getProtagonist(state);
  const contractId =
    (request.payload?.contractId as string | undefined) ?? person.primaryContractId;
  if (!contractId) {
    return { ok: false, state, errorCode: 'NO_ACTIVE_CONTRACT', messageTH: 'ไม่มีสัญญาจ้างงานที่กำลังทำงานอยู่' };
  }

  const contract = state.career.contracts[contractId];
  if (!contract || (contract.status !== 'active' && contract.status !== 'probation' && contract.status !== 'on_leave')) {
    return { ok: false, state, errorCode: 'CONTRACT_INACTIVE', messageTH: 'สัญญาจ้างไม่ได้อยู่ในสถานะปฏิบัติงาน' };
  }

  const tpCost = request.timePointsCost;
  const tpRes = tpCost > 0 ? spendTimePoints(state, tpCost) : { ok: true, state };
  if (!tpRes.ok) {
    return { ok: false, state, errorCode: tpRes.errorCode, messageTH: 'Time Points ไม่เพียงพอ' };
  }

  let nextState = tpRes.state;
  const yearCE = nextState.meta.calendarYearCE;
  const subMonth = nextState.meta.subMonth;

  if (actionType === 'work_normal') {
    const nextContract: EmploymentContract = {
      ...contract,
      effortLevel: 'normal',
      currentPerformance: clampStat(contract.currentPerformance + 2),
    };
    nextState = {
      ...nextState,
      career: { ...nextState.career, contracts: { ...nextState.career.contracts, [contractId]: nextContract } },
    };
    return { ok: true, state: nextState, messageTH: 'ทำงานตามปกติอย่างสม่ำเสมอ' };
  }

  if (actionType === 'work_hard') {
    const nextContract: EmploymentContract = {
      ...contract,
      effortLevel: 'dedicate',
      currentPerformance: clampStat(contract.currentPerformance + 8),
    };
    nextState = updateProtagonist(nextState, (p) => applyStressDelta(p, 8));
    nextState = {
      ...nextState,
      career: { ...nextState.career, contracts: { ...nextState.career.contracts, [contractId]: nextContract } },
    };
    return { ok: true, state: nextState, messageTH: 'ทุ่มเททำงานหนัก ผลงานโดดเด่นขึ้น (+8) แต่ความเครียดเพิ่มขึ้น' };
  }

  if (actionType === 'ease_off') {
    const nextContract: EmploymentContract = {
      ...contract,
      effortLevel: 'ease_off',
      currentPerformance: clampStat(contract.currentPerformance - 6),
    };
    nextState = updateProtagonist(nextState, (p) => applyStressDelta(p, -8));
    nextState = {
      ...nextState,
      career: { ...nextState.career, contracts: { ...nextState.career.contracts, [contractId]: nextContract } },
    };
    return { ok: true, state: nextState, messageTH: 'ลดภาระงานลง ความเครียดลดลง (-8)' };
  }

  if (actionType === 'request_overtime') {
    const otPay = roundTHB(Math.max(500, contract.payRateTHB * 0.08));
    nextState = postFinanceLedger(nextState, {
      accountScope: 'bank_deposit',
      direction: 'inflow',
      category: 'overtime_pay',
      amountTHB: otPay,
      descriptionTH: 'ค่าล่วงเวลา (OT)',
      transactionId: `TX-OT-${yearCE}-${subMonth}-${contractId}-${nextState.finance.ledger.length}`,
    });
    nextState = updateProtagonist(nextState, (p) => applyStressDelta(p, 7));
    return { ok: true, state: nextState, messageTH: `ทำล่วงเวลาสำเร็จ ได้รับค่าตอบแทน ${otPay.toLocaleString()} บาท` };
  }

  if (actionType === 'develop_skill') {
    const occ = getOccupationById(contract.occupationId);
    const primarySkill = (Object.keys(occ?.hardRequirements.minSkillLevels ?? {})[0] ?? 'communication') as SkillCode;
    const practice = practiceSkill(nextState, primarySkill, 6);
    if (!practice.ok) {
      return { ok: false, state, messageTH: practice.messageTH };
    }
    nextState = {
      ...practice.state,
      career: {
        ...practice.state.career,
        contracts: {
          ...practice.state.career.contracts,
          [contractId]: { ...contract, currentPerformance: clampStat(contract.currentPerformance + 4) },
        },
      },
    };
    return { ok: true, state: nextState, messageTH: practice.messageTH };
  }

  if (actionType === 'request_promotion') {
    const currentRank = contract.rankId ? getRankById(contract.rankId) : undefined;
    if (!currentRank || currentRank.nextRankIds.length === 0) {
      return { ok: false, state, errorCode: 'MAX_RANK', messageTH: 'อยู่ในระดับตำแหน่งสูงสุดของสายงานนี้แล้ว' };
    }
    const targetRankId =
      (request.payload?.targetRankId as string | undefined) ?? currentRank.nextRankIds[0]!;
    const targetRank = getRankById(targetRankId);
    if (!targetRank || !currentRank.nextRankIds.includes(targetRankId)) {
      return { ok: false, state, errorCode: 'INVALID_TARGET_RANK', messageTH: 'ไม่สามารถข้ามขั้นไปยังตำแหน่งที่ระบุได้' };
    }

    const check = checkPromotionEligibility(nextState, contract, targetRank);
    if (!check.eligible) {
      return {
        ok: false,
        state,
        errorCode: 'PROMOTION_DENIED',
        messageTH: check.reasonsTH.join('; '),
      };
    }

    const isUniformed = currentRank.ladderFamily === 'police_rank' || currentRank.ladderFamily === 'military_rank';
    let promotionContract = contract;
    if (isUniformed) {
      if (!person.isAlive || state.law.isIncarcerated || contract.employeePersonId !== person.id) {
        return { ok: false, state, messageTH: 'ไม่สามารถขอเลื่อนยศในสถานะนี้' };
      }
      const monthsInRank = contract.totalMonthsCompleted - (contract.serviceRankStartedAtMonths ?? 0);
      if (monthsInRank < targetRank.promotionGate.minYearsInRank * 12) {
        return { ok: false, state, messageTH: `ต้องดำรงยศเดิมอย่างน้อย ${targetRank.promotionGate.minYearsInRank} ปี` };
      }

      const assignment = request.payload?.serviceAssignment;
      const isAssignment = assignment === 'community' || assignment === 'fast_track';
      const attemptField = isAssignment ? 'lastServiceAssignmentYearCE' : 'lastServiceExamYearCE';
      if (contract[attemptField] === yearCE) {
        return { ok: false, state, messageTH: 'ใช้สิทธิ์ในช่องทางนี้แล้ว ลองอีกครั้งได้ปีหน้า' };
      }
      const rng = createCareerRng(nextState);
      const score = Math.round(person.stats.smarts * 0.35 + contract.currentPerformance * 0.45 +
        getSkillLevel(state, 'tactical_rescue') * 0.2 +
        rng.nextInt('outcome', yearCE, `service-promotion-${contractId}-${attemptField}`, -12, 16));
      const fastTrack = assignment === 'fast_track';
      const passed = score >= (targetRank.promotionGate.examPassScore ?? 60) +
        (assignment === 'community' ? 8 : fastTrack ? -8 : 0);
      nextState = persistCareerRng(nextState, rng, yearCE);
      promotionContract = { ...contract, [attemptField]: yearCE };
      if (fastTrack) {
        nextState = updateProtagonist(nextState, (current) => ({
          ...current,
          secondaryStats: {
            ...current.secondaryStats,
            conduct: clampStat(current.secondaryStats.conduct - (passed ? 5 : 15)),
          },
        }));
      }
      if (!passed) {
        const failedContract = fastTrack
          ? {
            ...promotionContract,
            currentPerformance: clampStat(contract.currentPerformance - 15),
            disciplinaryState: { ...contract.disciplinaryState, warnings: contract.disciplinaryState.warnings + 1 },
          }
          : promotionContract;
        const messageTH = fastTrack ? 'ถูกสอบวินัยจากการเร่งประเมินโดยลัดขั้นตอน ผลงานและความประพฤติลดลง'
          : isAssignment ? 'ผลงานบริการชุมชนยังไม่ถึงเกณฑ์เลื่อนยศ' : `สอบเลื่อนยศไม่ผ่าน ได้ ${score} คะแนน`;
        nextState = { ...nextState, career: { ...nextState.career, contracts: { ...nextState.career.contracts, [contractId]: failedContract } } };
        return { ok: true, state: appendLifeLog(nextState, 'career', messageTH), messageTH };
      }
      promotionContract = { ...promotionContract, serviceRankStartedAtMonths: contract.totalMonthsCompleted };
    }

    const newPay = roundTHB(
      Math.min(
        targetRank.monthlySalaryCeilingTHB || contract.payRateTHB * 1.35,
        (contract.payRateTHB / currentRank.salaryMultiplier) * targetRank.salaryMultiplier,
      ),
    );
    const updatedContract: EmploymentContract = {
      ...promotionContract,
      rankId: targetRank.id,
      payRateTHB: newPay,
    };
    nextState = {
      ...nextState,
      career: { ...nextState.career, contracts: { ...nextState.career.contracts, [contractId]: updatedContract } },
    };
    nextState = appendLifeLog(nextState, 'career', `ได้เลื่อนตำแหน่งเป็น ${targetRank.titleTH}`);
    return { ok: true, state: nextState, messageTH: `เลื่อนตำแหน่งเป็น ${targetRank.titleTH} สำเร็จ` };
  }

  if (actionType === 'request_raise') {
    const block = getSalaryRaiseBlockTH(contract, yearCE);
    if (block) return { ok: false, state, messageTH: block };

    const rng = createCareerRng(nextState);
    const prob = contract.currentPerformance >= 75 ? 0.65 : contract.currentPerformance >= 60 ? 0.35 : 0.1;
    const { success } = rng.rollProbability('outcome', yearCE, `raise-${contractId}-${subMonth}`, prob);
    nextState = persistCareerRng(nextState, rng, yearCE);
    const raised = success
      ? roundTHB(Math.min(contract.payRateTHB * 1.07, getSalaryCeiling(contract)))
      : contract.payRateTHB;
    nextState = {
      ...nextState,
      career: {
        ...nextState.career,
        contracts: {
          ...nextState.career.contracts,
          [contractId]: { ...contract, payRateTHB: raised, lastRaiseRequestYearCE: yearCE },
        },
      },
    };
    return {
      ok: true,
      state: nextState,
      messageTH: success
        ? `ได้รับการปรับขึ้นเงินเดือนเป็น ${raised.toLocaleString()} บาท/เดือน`
        : 'คำขอปรับขึ้นเงินเดือนยังไม่ผ่านการอนุมัติในปีนี้',
    };
  }

  if (actionType === 'request_transfer') {
    const targetLocationId = (request.payload?.targetLocationId as string | undefined) ?? nextState.world.currentLocationId;
    nextState = {
      ...nextState,
      career: {
        ...nextState.career,
        contracts: {
          ...nextState.career.contracts,
          [contractId]: { ...contract, workLocationId: targetLocationId },
        },
      },
    };
    return { ok: true, state: nextState, messageTH: `ย้ายพื้นที่/หน่วยงานปฏิบัติงานไปยัง ${targetLocationId} แล้ว` };
  }

  if (actionType === 'take_leave') {
    if (contract.paidLeaveDaysLeft <= 0) {
      return { ok: false, state, errorCode: 'NO_LEAVE_DAYS', messageTH: 'วันลาพักร้อนคงเหลือไม่เพียงพอ' };
    }
    nextState = updateProtagonist(nextState, (p) => applyStressDelta(p, -12));
    nextState = {
      ...nextState,
      career: {
        ...nextState.career,
        contracts: {
          ...nextState.career.contracts,
          [contractId]: {
            ...contract,
            paidLeaveDaysLeft: Math.max(0, contract.paidLeaveDaysLeft - 2),
          },
        },
      },
    };
    return { ok: true, state: nextState, messageTH: 'ใช้วันลาพักผ่อน ความเครียดลดลงอย่างมาก' };
  }

  if (actionType === 'report_misconduct') {
    nextState = {
      ...nextState,
      career: {
        ...nextState.career,
        contracts: {
          ...nextState.career.contracts,
          [contractId]: {
            ...contract,
            disciplinaryState: {
              ...contract.disciplinaryState,
              activeInvestigation: true,
            },
          },
        },
      },
    };
    nextState = appendLifeLog(nextState, 'career', 'ยื่นเรื่องร้องเรียนพฤติกรรมไม่เหมาะสมในที่ทำงานเพื่อเข้าสู่การสอบสวน');
    return { ok: true, state: nextState, messageTH: 'ส่งเรื่องร้องเรียนเข้าสู่กระบวนการตรวจสอบแล้ว' };
  }

  if (actionType === 'network_coworkers') {
    nextState = updateProtagonist(nextState, (p) => ({
      ...p,
      stats: { ...p.stats, happiness: clampStat(p.stats.happiness + 3) },
    }));
    nextState = {
      ...nextState,
      career: {
        ...nextState.career,
        contracts: {
          ...nextState.career.contracts,
          [contractId]: { ...contract, currentPerformance: clampStat(contract.currentPerformance + 3) },
        },
      },
    };
    return { ok: true, state: nextState, messageTH: 'สร้างเครือข่ายความสัมพันธ์กับเพื่อนร่วมงานและหัวหน้างาน' };
  }

  // resign
  const resignedContract: EmploymentContract = {
    ...contract,
    status: 'resigned',
    endDate: { year: yearCE, subMonth },
    exitReason: 'resigned',
  };
  nextState = {
    ...nextState,
    career: {
      ...nextState.career,
      contracts: { ...nextState.career.contracts, [contractId]: resignedContract },
    },
  };
  nextState = updateProtagonist(nextState, (p) => ({
    ...p,
    primaryContractId: p.primaryContractId === contractId ? null : p.primaryContractId,
    employmentStatus: 'job_seeking',
  }));
  nextState = appendLifeLog(nextState, 'career', 'ลาออกจากตำแหน่งงานเดิม');
  return { ok: true, state: nextState, messageTH: 'ลาออกจากงานเรียบร้อยแล้ว' };
}

export function buildCareerEventContext(state: GameState, contractId: string) {
  const contract = state.career.contracts[contractId];
  const person = getProtagonist(state);
  if (!contract) return null;
  const occupation = getOccupationById(contract.occupationId);
  const rank = contract.rankId ? getRankById(contract.rankId) : null;
  const employer = state.career.employers[contract.employerId];

  return {
    occupationId: contract.occupationId,
    groupId: occupation?.groupId ?? null,
    rankId: contract.rankId,
    rankTitleTH: rank?.titleTH ?? null,
    employerNameTH: employer?.nameTH ?? null,
    contractStatus: contract.status,
    performance: contract.currentPerformance,
    stress: person.secondaryStats.stress,
    involvedNpcIds: [
      ...(contract.supervisorPersonId ? [contract.supervisorPersonId] : []),
      ...contract.coworkerPersonIds,
      ...contract.subordinatePersonIds,
    ],
  };
}

export function selectCareerEventCategory(
  state: GameState,
  contractId: string,
): { category: CareerEventPoolCategory; archetype: CareerEventArchetype } {
  const rng = createCareerRng(state);
  const yearCE = state.meta.calendarYearCE;
  const { selected } = rng.selectWeighted(
    'event',
    yearCE,
    `career-evt-pool-${contractId}`,
    [
      { item: 'general_work' as const, eligible: true, baseWeight: 45 },
      { item: 'group_specific' as const, eligible: true, baseWeight: 30 },
      { item: 'rank_specific' as const, eligible: true, baseWeight: 15 },
      { item: 'chain_or_world' as const, eligible: true, baseWeight: 10 },
    ],
  );
  const archetypes: CareerEventArchetype[] = [
    'apply',
    'annual_work',
    'success',
    'mistake',
    'conflict',
    'development',
    'exit',
  ];
  const archIdx = rng.nextInt('event', yearCE, `career-evt-arch-${contractId}`, 0, archetypes.length - 1);
  return {
    category: selected ?? 'general_work',
    archetype: archetypes[archIdx] ?? 'annual_work',
  };
}

export function processCareerYearEnd(state: GameState): GameState {
  let nextState = state;
  const yearCE = nextState.meta.calendarYearCE;
  const person = getProtagonist(nextState);

  for (const [cid, contract] of Object.entries(nextState.career.contracts)) {
    if (contract.employeePersonId !== person.id) continue;
    if (contract.status !== 'active' && contract.status !== 'probation') continue;

    // 1. Pro-rata payroll settlement (guarded by idempotent transactionId)
    const { eligibleMonths, grossPayTHB } = computeProRataContractPay({
      contract,
      targetYearCE: yearCE,
    });

    if (grossPayTHB > 0) {
      nextState = postFinanceLedger(nextState, {
        accountScope: 'bank_deposit',
        direction: 'inflow',
        category: 'salary_income',
        amountTHB: grossPayTHB,
        descriptionTH: `รายได้ประจำปี ${yearCE} (${eligibleMonths.length} เดือน)`,
        transactionId: `TX-PAY-${yearCE}-${cid}`,
        subMonth: 12,
      });
    }

    // 2. Annual Performance & PIP evaluation
    const occ = getOccupationById(contract.occupationId);
    const reqSkills = Object.keys(occ?.hardRequirements.minSkillLevels ?? {});
    const avgSkill =
      reqSkills.length > 0
        ? reqSkills.reduce((s, k) => s + getSkillLevel(nextState, k), 0) / reqSkills.length
        : person.secondaryStats.skillsSummary;

    const perf = computeAnnualPerformance({
      skillScore: avgSkill,
      effortLevel: contract.effortLevel,
      reliabilityScore: person.innatePersonality.discipline,
      healthReadinessScore: person.stats.health,
      cooperationScore: person.personality.sociability,
      priorPerformance: contract.currentPerformance,
      stressPenalty: person.secondaryStats.stress > 85 ? 10 : 0,
    });

    let nextWarnings = contract.disciplinaryState.warnings;
    let nextPip = contract.disciplinaryState.onImprovementPlan;
    let nextStatus: EmploymentContract['status'] =
      contract.status === 'probation' ? 'active' : contract.status;
    let exitReason = contract.exitReason ?? null;
    let endDate = contract.endDate;

    if (perf < 35) {
      if (nextPip) {
        nextWarnings += 1;
      }
      nextPip = true;
      if (nextWarnings >= 2) {
        nextStatus = 'terminated';
        exitReason = 'fired_cause';
        endDate = { year: yearCE, subMonth: 12 };
      }
    } else if (perf >= 55) {
      nextPip = false;
    }

    const updatedContract: EmploymentContract = {
      ...contract,
      status: nextStatus,
      endDate,
      exitReason,
      probationMonthsLeft: 0,
      lastYearPerformance: contract.currentPerformance,
      currentPerformance: perf,
      totalMonthsCompleted: contract.totalMonthsCompleted + eligibleMonths.length,
      eligibleSubMonthsWorkedThisYear: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      disciplinaryState: {
        ...contract.disciplinaryState,
        warnings: nextWarnings,
        onImprovementPlan: nextPip,
      },
    };

    nextState = {
      ...nextState,
      career: {
        ...nextState.career,
        contracts: {
          ...nextState.career.contracts,
          [cid]: updatedContract,
        },
      },
    };

    if (nextStatus === 'terminated') {
      nextState = updateProtagonist(nextState, (p) => ({
        ...p,
        primaryContractId: p.primaryContractId === cid ? null : p.primaryContractId,
        secondaryContractIds: p.secondaryContractIds.filter((id) => id !== cid),
        employmentStatus: p.primaryContractId === cid ? 'terminated' : p.employmentStatus,
      }));
    }
  }

  // Sync protagonist employmentStatus
  const resolved = resolveEmploymentStatus(nextState);
  nextState = updateProtagonist(nextState, (p) => ({
    ...p,
    employmentStatus: resolved,
  }));

  return nextState;
}
