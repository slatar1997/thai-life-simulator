import {
  clampStat,
  roundTHB,
  type Application,
  type CareerGroupId,
  type ContractKind,
  type EducationLevel,
  type Employer,
  type EmploymentContract,
  type GameState,
  type Occupation,
  type Rank,
  type SalaryBaseTier,
  type Vacancy,
} from '../../domain/index.ts';
import {
  FREELANCE_SERVICES,
  getOccupationById,
  getRankById,
  OCCUPATIONS,
  OCCUPATIONS_BY_GROUP,
  PART_TIME_JOBS,
} from '../../data/careers/index.ts';
import { SOFTWARE_PORTFOLIO_OCCUPATIONS, SOFTWARE_PORTFOLIO_REQUIRED_SUCCESSES } from '../../data/careers/workAssignments.ts';
import { computeEligibleSubMonths, THAI_PROVINCE_BY_ID } from '../core/index.ts';
import {
  createCareerRng,
  EDUCATION_LEVEL_ORDER,
  getActiveCredentialCodes,
  getActiveRuleSet,
  getHighestEducationRank,
  getProtagonist,
  getProvinceMarketMultiplier,
  getSkillLevel,
  persistCareerRng,
} from './careerHelpers.ts';

export interface HardGateResult {
  passed: boolean;
  missingReasonsTH: string[];
  remediationHintsTH: string[];
}

export interface JobBoardFilterOptions {
  locationId?: string;
  remoteOnly?: boolean;
  contractKind?: ContractKind;
  requiredEducationLevel?: EducationLevel;
  salaryTier?: SalaryBaseTier;
  groupId?: CareerGroupId;
  maxWeeklyHours?: number;
  riskLevel?: 'low' | 'medium' | 'high';
  eligibility?: 'all' | 'eligible_only' | 'ineligible_only';
  keyword?: string;
}

export interface FilteredVacancyItem {
  vacancy: Vacancy;
  occupation: Occupation;
  employer: Employer | undefined;
  rank: Rank | undefined;
  hardGateCheck: HardGateResult;
}

export function evaluateHardRequirements(
  state: GameState,
  occupation: Occupation,
  vacancyLocationId?: string,
): HardGateResult {
  const person = getProtagonist(state);
  const ruleSet = getActiveRuleSet(state);
  const yearCE = state.meta.calendarYearCE;
  const req = occupation.hardRequirements;

  const missingReasonsTH: string[] = [];
  const remediationHintsTH: string[] = [];

  // 1. Age & RuleSet legal working age
  const legalMinAge = Math.max(
    req.minAge,
    occupation.allowedContractKinds.includes('part_time_hourly_or_shift')
      ? ruleSet.legalAges.partTimeWorkMinAge
      : ruleSet.legalAges.fullTimeWorkMinAge,
  );
  if (person.age < legalMinAge) {
    missingReasonsTH.push(`อายุต่ำกว่าเกณฑ์ขั้นต่ำ (${legalMinAge} ปี)`);
    remediationHintsTH.push(`รอจนอายุครบ ${legalMinAge} ปีตามกฎหมายและข้อกำหนดอาชีพ`);
  }
  if (req.maxEntryAge !== null && person.age > req.maxEntryAge) {
    missingReasonsTH.push(`อายุเกินเกณฑ์รับสมัครสูงสุด (${req.maxEntryAge} ปี)`);
    remediationHintsTH.push('เลือกตำแหน่งหรือสายงานที่ไม่จำกัดอายุแรกเข้า');
  }

  // 2. Education level & major
  const edu = getHighestEducationRank(state);
  const supportsPortfolio = occupation.id === 'C06-05';
  const portfolioSuccesses = supportsPortfolio
    ? Object.values(state.career.contracts).reduce((count, contract) =>
        contract.employeePersonId === person.id && SOFTWARE_PORTFOLIO_OCCUPATIONS.includes(contract.occupationId)
          ? count + (contract.workAssignmentProgress?.successes ?? 0)
          : count, 0)
    : 0;
  const meetsPortfolioRequirement = portfolioSuccesses >= SOFTWARE_PORTFOLIO_REQUIRED_SUCCESSES;
  if (!meetsPortfolioRequirement && req.requiredEducationLevels.length > 0) {
    const minReqRank = Math.min(
      ...req.requiredEducationLevels.map((lvl) => EDUCATION_LEVEL_ORDER[lvl] ?? 99),
    );
    if (edu.highestRank < minReqRank) {
      missingReasonsTH.push(`วุฒิการศึกษาไม่ถึงเกณฑ์ (${req.requiredEducationLevels.join(' / ')})`);
      remediationHintsTH.push(supportsPortfolio
        ? `ใช้วุฒิตามเกณฑ์หรือสะสมผลงานซอฟต์แวร์สำเร็จ ${SOFTWARE_PORTFOLIO_REQUIRED_SUCCESSES} ครั้ง (ปัจจุบัน ${portfolioSuccesses})`
        : 'ศึกษาต่อในระดับวุฒิการศึกษาที่กำหนดก่อนสมัคร');
    }
  }
  if (!meetsPortfolioRequirement && req.acceptedMajorIds.length > 0 && req.requiredEducationLevels.some((l) => l === 'bachelor' || l === 'master' || l === 'doctorate')) {
    const hasAcceptedMajor = req.acceptedMajorIds.some((m) => edu.majors.has(m));
    if (!hasAcceptedMajor) {
      missingReasonsTH.push(`สาขาวิชาไม่ตรงกับที่กำหนด (${req.acceptedMajorIds.join(', ')})`);
      remediationHintsTH.push('สำเร็จการศึกษาในสาขาวิชาที่อาชีพนี้ยอมรับ');
    }
  }

  // 3. Active unexpired licenses / credentials
  const activeCodes = getActiveCredentialCodes(state, yearCE);
  for (const credCode of req.requiredCredentialCodes) {
    if (!activeCodes.has(credCode)) {
      missingReasonsTH.push(`ขาดใบอนุญาต/คุณวุฒิที่ยังใช้งานได้ (${credCode})`);
      remediationHintsTH.push(`สอบหรือต่ออายุใบอนุญาต ${credCode} ให้มีสถานะ active`);
    }
  }

  // 4. Skills
  for (const [skillCode, minLevel] of Object.entries(req.minSkillLevels)) {
    const cur = getSkillLevel(state, skillCode);
    if (cur < minLevel) {
      missingReasonsTH.push(`ทักษะ ${skillCode} ต่ำกว่าเกณฑ์ (${cur}/${minLevel})`);
      remediationHintsTH.push(`ฝึกพัฒนาทักษะ ${skillCode} ให้ถึงระดับ ${minLevel}`);
    }
  }

  // 5. Health & Fitness
  if (person.stats.health < req.minHealth) {
    missingReasonsTH.push(`สุขภาพต่ำกว่าเกณฑ์ (${person.stats.health}/${req.minHealth})`);
    remediationHintsTH.push('รักษาตัวและฟื้นฟูสุขภาพให้ถึงเกณฑ์');
  }
  if (req.minFitness !== undefined && person.secondaryStats.fitness < req.minFitness) {
    missingReasonsTH.push(`สมรรถภาพร่างกายต่ำกว่าเกณฑ์ (${person.secondaryStats.fitness}/${req.minFitness})`);
    remediationHintsTH.push('ออกกำลังกายและฝึกสมรรถภาพให้ถึงเกณฑ์');
  }

  // 6. Criminal record & Ethics
  for (const cat of req.disqualifyingCriminalCategories) {
    if (state.law.criminalRecordCodes.includes(cat)) {
      missingReasonsTH.push(`มีประวัติอาชญากรรมต้องห้าม (${cat})`);
      remediationHintsTH.push('ไม่สามารถสมัครตำแหน่งควบคุมที่ห้ามประวัติคดีนี้ได้');
    }
  }
  if (req.requiresCleanEthicsRecord && (state.law.isIncarcerated || person.secondaryStats.conduct < 30)) {
    missingReasonsTH.push('ไม่ผ่านเกณฑ์ความประพฤติและจริยธรรมวิชาชีพ');
    remediationHintsTH.push('รักษาความประพฤติ (Conduct >= 30) และพ้นโทษตามกฎหมาย');
  }

  // 7. Citizenship / Work permit / Region scope
  const targetLocId = vacancyLocationId ?? state.world.currentLocationId;
  const isThaiProv = THAI_PROVINCE_BY_ID.has(targetLocId) || targetLocId.startsWith('TH-');
  const isCitizen =
    person.citizenshipLocationIds.includes(targetLocId) ||
    (isThaiProv && person.citizenshipLocationIds.some((c) => c.startsWith('TH-')));

  if (req.requiresWorkCountryCitizenship && !isCitizen) {
    missingReasonsTH.push('ต้องมีสัญชาติของประเทศที่ปฏิบัติงาน');
    remediationHintsTH.push('ใช้สิทธิตามสัญชาติหรือยื่นขอสัญชาติตามกฎหมาย');
  }

  if (occupation.allowedRegionScope === 'thailand_only' && !isThaiProv) {
    missingReasonsTH.push('อาชีพนี้จำกัดเฉพาะพื้นที่ประเทศไทย');
    remediationHintsTH.push('ย้ายกลับไปหางานในจังหวัดของประเทศไทย');
  }

  if (occupation.allowedRegionScope === 'jurisdiction_casino_enabled' && !ruleSet.jurisdictionPermissions.legalCasinoVenueAllowed) {
    missingReasonsTH.push('เขตพื้นที่ปัจจุบันไม่อนุญาตกิจการคาสิโนจำลอง');
    remediationHintsTH.push('ย้ายไปยังประเทศ/เขตที่กฎหมายอนุญาต');
  }

  return {
    passed: missingReasonsTH.length === 0,
    missingReasonsTH,
    remediationHintsTH,
  };
}

export function computeCandidateScore(params: {
  state: GameState;
  occupation: Occupation;
  relevantExperienceYears: number;
  interviewScore: number;
  portfolioOrRefScore: number;
}): number {
  const { state, occupation, relevantExperienceYears, interviewScore, portfolioOrRefScore } = params;
  const person = getProtagonist(state);
  const weights = occupation.candidateScoreWeights;

  // DirectSkill (0-100)
  const reqSkillEntries = Object.entries(occupation.hardRequirements.minSkillLevels);
  const directSkill =
    reqSkillEntries.length > 0
      ? clampStat(
          reqSkillEntries.reduce((sum, [code]) => sum + getSkillLevel(state, code), 0) /
            reqSkillEntries.length,
        )
      : clampStat(person.secondaryStats.skillsSummary);

  // Experience (0-100): 10 years = 100
  const experience = clampStat(relevantExperienceYears * 10);

  // RelevantDegree (0-100)
  const edu = getHighestEducationRank(state);
  const hasMajorMatch =
    occupation.hardRequirements.acceptedMajorIds.length === 0 ||
    occupation.hardRequirements.acceptedMajorIds.some((m) => edu.majors.has(m));
  const relevantDegree = clampStat(
    edu.highestRank * 10 + (hasMajorMatch ? 20 : 0),
  );

  const boundedInterview = clampStat(interviewScore);
  const boundedPortfolio = clampStat(portfolioOrRefScore);

  const score =
    weights.directSkill * directSkill +
    weights.experience * experience +
    weights.relevantDegree * relevantDegree +
    weights.interview * boundedInterview +
    weights.portfolioOrRef * boundedPortfolio;

  return clampStat(score);
}

export function computeInterviewPassProbability(params: {
  candidateScore: number;
  competitionThreshold: number;
  marketModifier?: number;
}): number {
  const { candidateScore, competitionThreshold, marketModifier = 0 } = params;
  const raw = 50 + 0.8 * (candidateScore - competitionThreshold) + marketModifier;
  return Math.max(5, Math.min(95, Math.round(raw * 100) / 100));
}

export function computeSimulatedMonthlySalary(params: {
  state: GameState;
  occupation: Occupation;
  rank: Rank;
  employer: Employer;
}): number {
  const { state, occupation, rank, employer } = params;
  if (occupation.payModel === 'monastic_non_salaried') {
    return 0;
  }

  const ruleSet = getActiveRuleSet(state);
  const groupBase =
    (occupation.baseMonthlySalaryRangeTHB.min + occupation.baseMonthlySalaryRangeTHB.max) / 2;
  const provinceMod = getProvinceMarketMultiplier(state);
  const employerMod = employer.employerPayMultiplier;

  const reqSkillEntries = Object.entries(occupation.hardRequirements.minSkillLevels);
  const avgSkill =
    reqSkillEntries.length > 0
      ? reqSkillEntries.reduce((s, [c]) => s + getSkillLevel(state, c), 0) / reqSkillEntries.length
      : 40;
  const skillMod = 0.9 + Math.min(0.3, (avgSkill / 100) * 0.3);

  let computed = roundTHB(groupBase * rank.salaryMultiplier * provinceMod * employerMod * skillMod);

  if (
    occupation.allowedContractKinds.includes('full_time_permanent') ||
    occupation.allowedContractKinds.includes('civil_service_appointed')
  ) {
    computed = Math.max(computed, ruleSet.minimumWage.monthlyFullTimeFloorTHB);
  }
  if (rank.monthlySalaryCeilingTHB > 0) {
    computed = Math.min(computed, rank.monthlySalaryCeilingTHB);
  }
  return roundTHB(computed);
}

export function computeProRataContractPay(params: {
  contract: EmploymentContract;
  targetYearCE: number;
  cutoffSubMonth?: number;
}): {
  eligibleMonths: number[];
  proRataFraction: number;
  grossPayTHB: number;
} {
  const { contract, targetYearCE, cutoffSubMonth } = params;
  if (contract.payUnit === 'non_salaried') {
    return { eligibleMonths: [], proRataFraction: 0, grossPayTHB: 0 };
  }

  const span = {
    startYearCE: contract.startDate.year,
    startMonth: contract.startDate.subMonth,
    endYearCE: contract.endDate?.year ?? null,
    endMonth: contract.endDate?.subMonth ?? null,
  };

  const { eligibleMonths } = computeEligibleSubMonths(
    span,
    targetYearCE,
    cutoffSubMonth,
  );

  // Intersect with recorded eligibleSubMonthsWorkedThisYear if populated
  const workedSet =
    contract.eligibleSubMonthsWorkedThisYear.length > 0
      ? new Set(contract.eligibleSubMonthsWorkedThisYear)
      : new Set(eligibleMonths);
  const finalMonths = eligibleMonths.filter((m) => workedSet.has(m));
  const effectiveMonthsCount = finalMonths.length;

  let grossPayTHB: number;
  if (contract.payUnit === 'monthly') {
    grossPayTHB = roundTHB(contract.payRateTHB * effectiveMonthsCount);
  } else if (contract.payUnit === 'daily') {
    grossPayTHB = roundTHB(contract.payRateTHB * effectiveMonthsCount * 22);
  } else if (contract.payUnit === 'hourly') {
    grossPayTHB = roundTHB(contract.payRateTHB * contract.weeklyHours * 4 * effectiveMonthsCount);
  } else if (contract.payUnit === 'per_season') {
    grossPayTHB = roundTHB(contract.payRateTHB * (effectiveMonthsCount / 12));
  } else {
    grossPayTHB = 0;
  }

  return {
    eligibleMonths: finalMonths,
    proRataFraction: effectiveMonthsCount / 12,
    grossPayTHB,
  };
}

function ensureEmployerForOccupation(
  employers: Record<string, Employer>,
  occ: Occupation,
  locationId: string,
  yearCE: number,
  rng: ReturnType<typeof createCareerRng>,
): Employer {
  const employerId = `EMP-${occ.groupId}-${locationId}`;
  const existing = employers[employerId];
  if (existing) return existing;

  const payModInt = rng.nextInt('world', yearCE, `emp-pay-${employerId}`, 85, 130);
  const created: Employer = {
    id: employerId,
    version: 1,
    status: 'active',
    startDate: { year: yearCE, subMonth: 1 },
    endDate: null,
    ownerId: null,
    nameTH: `องค์กรสายงาน${occ.groupNameTH} (${locationId})`,
    orgType:
      occ.civilServiceSubTrack === 'military'
        ? 'military_force'
        : occ.civilServiceSubTrack === 'police'
          ? 'police_bureau'
          : occ.civilServiceSubTrack
            ? 'civil_ministry'
            : occ.groupId === 'C10'
              ? 'public_hospital'
              : occ.groupId === 'C23'
                ? 'pro_sports_club'
                : occ.groupId === 'C22'
                  ? 'entertainment_label_studio'
                  : 'private_enterprise',
    size: 'medium',
    primaryGroupId: occ.groupId,
    locationId,
    supportsRemote: occ.workloadProfile.supportsRemoteWork,
    culture: 'balanced',
    employerPayMultiplier: payModInt / 100,
    annualWageBudgetTHB: 10_000_000,
    maxHeadcount: 50,
    filledHeadcount: 35,
    benefitsPackage: {
      healthcareTier: 'social_security',
      annualLeaveDays: 10,
      targetBonusMonths: 1,
      socialSecurity: true,
      pensionType: occ.civilServiceSubTrack ? 'civil_service_pension_gratuity' : 'provident_fund',
    },
    stabilityScore: 75,
    financialHealth: 'healthy',
    dedicatedLedgerBalanceTHB: occ.groupId === 'C23' || occ.civilServiceSubTrack ? 5_000_000 : undefined,
  };
  employers[employerId] = created;
  return created;
}

function buildVacancyRecord(params: {
  vacancyId: string;
  occ: Occupation;
  rank: Rank;
  employer: Employer;
  locationId: string;
  yearCE: number;
  provMult: number;
  rng: ReturnType<typeof createCareerRng>;
}): Vacancy {
  const { vacancyId, occ, rank, employer, locationId, yearCE, provMult, rng } = params;
  const minSalary = roundTHB(occ.baseMonthlySalaryRangeTHB.min * rank.salaryMultiplier * provMult);
  const maxSalary = roundTHB(occ.baseMonthlySalaryRangeTHB.max * rank.salaryMultiplier * provMult);
  const thresholdRoll = rng.nextInt('world', yearCE, `vac-comp-${vacancyId}`, 0, 2);
  const competitionThreshold = thresholdRoll === 0 ? 45 : thresholdRoll === 1 ? 60 : 75;

  return {
    id: vacancyId,
    version: 1,
    status: 'open',
    startDate: { year: yearCE, subMonth: 1 },
    endDate: { year: yearCE, subMonth: 12 },
    ownerId: employer.id,
    employerId: employer.id,
    occupationId: occ.id,
    rankId: rank.id,
    locationId,
    isRemoteAllowed: occ.workloadProfile.supportsRemoteWork,
    contractKind: occ.allowedContractKinds[0] ?? 'full_time_permanent',
    offeredMonthlySalaryRangeTHB: { min: minSalary, max: maxSalary },
    weeklyHours: occ.workloadProfile.standardWeeklyHours,
    riskLevel:
      occ.workloadProfile.annualInjuryRisk >= 0.1
        ? 'high'
        : occ.workloadProfile.annualInjuryRisk >= 0.04
          ? 'medium'
          : 'low',
    competitionThreshold,
    openPositionsCount: 3,
    simulatedApplicantCount: 15,
  };
}

export function generateAnnualVacancies(
  state: GameState,
  count = 87,
): GameState {
  const yearCE = state.meta.calendarYearCE;
  // Anti-spam guard: never regenerate if open vacancies for this year already exist
  const existingThisYear = Object.values(state.career.vacancies).filter(
    (v) => v.startDate.year === yearCE && v.status === 'open',
  );
  if (existingThisYear.length > 0) {
    return state;
  }

  const rng = createCareerRng(state);
  const nextEmployers = { ...state.career.employers };
  const nextVacancies: Record<string, Vacancy> = {};

  // Expire prior year vacancies
  for (const [vid, vac] of Object.entries(state.career.vacancies)) {
    nextVacancies[vid] =
      vac.status === 'open' ? { ...vac, status: 'expired' } : vac;
  }

  const locationId = state.world.currentLocationId;
  const provMult = getProvinceMarketMultiplier(state);

  const selectedOccs: Occupation[] = [];
  const allGroupIds = Object.keys(OCCUPATIONS_BY_GROUP) as CareerGroupId[];

  // Guarantee at least 1 vacancy from every career group when count >= 29
  if (count >= allGroupIds.length) {
    for (const gid of allGroupIds) {
      const list = OCCUPATIONS_BY_GROUP[gid];
      if (!list || list.length === 0) continue;
      const idx = rng.nextInt('world', yearCE, `vacancy-grp-${gid}-${yearCE}`, 0, list.length - 1);
      const occ = list[idx];
      if (occ) selectedOccs.push(occ);
    }
  }

  // Fill remaining slots from the full 330-occupation catalog
  while (selectedOccs.length < count) {
    const occIdx = rng.nextInt('world', yearCE, `vacancy-occ-${yearCE}`, 0, OCCUPATIONS.length - 1);
    const occ = OCCUPATIONS[occIdx];
    if (occ) selectedOccs.push(occ);
    else break;
  }

  for (let i = 0; i < selectedOccs.length; i++) {
    const occ = selectedOccs[i]!;
    const entryRankId = occ.entryRankIds[0] ?? occ.rankIds[0];
    if (!entryRankId) continue;
    const rank = getRankById(entryRankId);
    if (!rank) continue;

    const employer = ensureEmployerForOccupation(nextEmployers, occ, locationId, yearCE, rng);
    const vacancyId = `VAC-${yearCE}-${i + 1}-${occ.id}`;
    nextVacancies[vacancyId] = buildVacancyRecord({
      vacancyId,
      occ,
      rank,
      employer,
      locationId,
      yearCE,
      provMult,
      rng,
    });
  }

  const nextState: GameState = {
    ...state,
    career: {
      ...state.career,
      employers: nextEmployers,
      vacancies: nextVacancies,
    },
  };

  return persistCareerRng(nextState, rng, yearCE);
}

export function applyToOccupation(
  state: GameState,
  occupationId: string,
): { ok: boolean; state: GameState; application?: Application; errorCode?: string; messageTH?: string } {
  const existingOpen = Object.values(state.career.vacancies).find(
    (v) => v.status === 'open' && v.occupationId === occupationId,
  );
  if (existingOpen) {
    return applyToVacancy(state, existingOpen.id);
  }

  const occ = getOccupationById(occupationId);
  if (!occ) {
    return { ok: false, state, errorCode: 'OCCUPATION_NOT_FOUND', messageTH: 'ไม่พบข้อมูลอาชีพที่เลือก' };
  }
  const entryRankId = occ.entryRankIds[0] ?? occ.rankIds[0];
  const rank = entryRankId ? getRankById(entryRankId) : undefined;
  if (!rank) {
    return { ok: false, state, errorCode: 'RANK_NOT_FOUND', messageTH: 'ไม่พบตำแหน่งเริ่มต้นของอาชีพนี้' };
  }

  const yearCE = state.meta.calendarYearCE;
  const locationId = state.world.currentLocationId;
  const provMult = getProvinceMarketMultiplier(state);
  const rng = createCareerRng(state);
  const nextEmployers = { ...state.career.employers };
  const employer = ensureEmployerForOccupation(nextEmployers, occ, locationId, yearCE, rng);
  const vacancyId = `VAC-${yearCE}-DIR-${occ.id}`;
  const vacancy = buildVacancyRecord({
    vacancyId,
    occ,
    rank,
    employer,
    locationId,
    yearCE,
    provMult,
    rng,
  });

  const stateWithVacancy = persistCareerRng(
    {
      ...state,
      career: {
        ...state.career,
        employers: nextEmployers,
        vacancies: {
          ...state.career.vacancies,
          [vacancyId]: vacancy,
        },
      },
    },
    rng,
    yearCE,
  );

  return applyToVacancy(stateWithVacancy, vacancyId);
}

export function filterVacancies(
  state: GameState,
  filters: JobBoardFilterOptions = {},
): FilteredVacancyItem[] {
  const results: FilteredVacancyItem[] = [];
  const keyword = filters.keyword?.trim().toLowerCase();

  for (const vacancy of Object.values(state.career.vacancies)) {
    if (vacancy.status !== 'open') continue;
    const occupation = getOccupationById(vacancy.occupationId);
    if (!occupation) continue;

    if (filters.locationId && vacancy.locationId !== filters.locationId) continue;
    if (filters.remoteOnly && !vacancy.isRemoteAllowed) continue;
    if (filters.contractKind && vacancy.contractKind !== filters.contractKind) continue;
    if (
      filters.requiredEducationLevel &&
      !occupation.hardRequirements.requiredEducationLevels.includes(filters.requiredEducationLevel)
    ) {
      continue;
    }
    if (filters.salaryTier && occupation.salaryBaseTier !== filters.salaryTier) continue;
    if (filters.groupId && occupation.groupId !== filters.groupId) continue;
    if (filters.maxWeeklyHours !== undefined && vacancy.weeklyHours > filters.maxWeeklyHours) continue;
    if (filters.riskLevel && vacancy.riskLevel !== filters.riskLevel) continue;

    if (keyword) {
      const hay = [
        occupation.id,
        occupation.nameTH,
        occupation.nameEN,
        ...occupation.searchKeywords,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(keyword)) continue;
    }

    const hardGateCheck = evaluateHardRequirements(state, occupation, vacancy.locationId);
    if (filters.eligibility === 'eligible_only' && !hardGateCheck.passed) continue;
    if (filters.eligibility === 'ineligible_only' && hardGateCheck.passed) continue;

    results.push({
      vacancy,
      occupation,
      employer: state.career.employers[vacancy.employerId],
      rank: getRankById(vacancy.rankId),
      hardGateCheck,
    });
  }

  return results;
}

export function applyToVacancy(
  state: GameState,
  vacancyId: string,
): { ok: boolean; state: GameState; application?: Application; errorCode?: string; messageTH?: string } {
  const vacancy = state.career.vacancies[vacancyId];
  if (!vacancy || vacancy.status !== 'open') {
    return { ok: false, state, errorCode: 'VACANCY_NOT_OPEN', messageTH: 'ตำแหน่งงานนี้ปิดรับสมัครแล้ว' };
  }

  const occupation = getOccupationById(vacancy.occupationId);
  if (!occupation) {
    return { ok: false, state, errorCode: 'OCCUPATION_NOT_FOUND', messageTH: 'ไม่พบข้อมูลอาชีพ' };
  }

  const hardGateCheck = evaluateHardRequirements(state, occupation, vacancy.locationId);
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;
  const appId = `APP-${yearCE}-${subMonth}-${vacancyId}-${Object.keys(state.career.applications).length + 1}`;

  if (!hardGateCheck.passed) {
    // 0% chance to bypass hard requirements; record immediate rejection with exact reasons
    const rejectedApp: Application = {
      id: appId,
      version: 1,
      status: 'rejected',
      startDate: { year: yearCE, subMonth },
      endDate: { year: yearCE, subMonth },
      ownerId: state.protagonistId,
      applicantPersonId: state.protagonistId,
      vacancyId: vacancy.id,
      employerId: vacancy.employerId,
      occupationId: vacancy.occupationId,
      rankId: vacancy.rankId,
      hardGateCheck,
      writtenExamScore: null,
      candidateScore: 0,
      interviewPassProb: 0,
      stageRngRecordIds: [],
      civilServiceRosterInfo: null,
      jobOffer: null,
    };

    const nextState: GameState = {
      ...state,
      career: {
        ...state.career,
        applications: {
          ...state.career.applications,
          [appId]: rejectedApp,
        },
      },
    };
    return {
      ok: false,
      state: nextState,
      application: rejectedApp,
      errorCode: 'HARD_GATE_FAILED',
      messageTH: hardGateCheck.missingReasonsTH[0] ?? 'ไม่ผ่านคุณสมบัติเบื้องต้น',
    };
  }

  const submittedApp: Application = {
    id: appId,
    version: 1,
    status: 'submitted',
    startDate: { year: yearCE, subMonth },
    endDate: null,
    ownerId: state.protagonistId,
    applicantPersonId: state.protagonistId,
    vacancyId: vacancy.id,
    employerId: vacancy.employerId,
    occupationId: vacancy.occupationId,
    rankId: vacancy.rankId,
    hardGateCheck,
    writtenExamScore: null,
    candidateScore: null,
    interviewPassProb: null,
    stageRngRecordIds: [],
    civilServiceRosterInfo: null,
    jobOffer: null,
  };

  return {
    ok: true,
    state: {
      ...state,
      career: {
        ...state.career,
        applications: {
          ...state.career.applications,
          [appId]: submittedApp,
        },
      },
    },
    application: submittedApp,
  };
}

export function advanceApplicationStage(
  state: GameState,
  applicationId: string,
  relevantExperienceYears = 0,
): { ok: boolean; state: GameState; application?: Application; messageTH?: string } {
  const app = state.career.applications[applicationId];
  if (!app) {
    return { ok: false, state, messageTH: 'ไม่พบใบสมัครงาน' };
  }
  if (app.status === 'rejected' || app.status === 'withdrawn' || app.status === 'offer_received') {
    return { ok: true, state, application: app };
  }

  const occupation = getOccupationById(app.occupationId);
  const vacancy = state.career.vacancies[app.vacancyId];
  const employer = state.career.employers[app.employerId];
  const rank = getRankById(app.rankId);
  if (!occupation || !vacancy || !employer || !rank) {
    return { ok: false, state, messageTH: 'ข้อมูลอ้างอิงตำแหน่งไม่สมบูรณ์' };
  }

  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;
  const rng = createCareerRng(state);
  const person = getProtagonist(state);

  if (app.status === 'submitted') {
    const needsExam =
      Boolean(occupation.civilServiceSubTrack) || rank.promotionGate.requiresPromotionExam;
    if (needsExam) {
      const examRngScore = rng.nextInt('outcome', yearCE, `app-exam-${app.id}`, 45, 98);
      const recId = rng.getRecords().at(-1)?.id;
      const prepBonus = Math.round((person.stats.smarts - 50) * 0.25);
      const writtenExamScore = clampStat(examRngScore + prepBonus);
      const cutoff = rank.promotionGate.examPassScore ?? 60;
      const passedExam = writtenExamScore >= cutoff;

      const updated: Application = {
        ...app,
        status: passedExam ? 'exam_called' : 'rejected',
        endDate: passedExam ? null : { year: yearCE, subMonth },
        writtenExamScore,
        stageRngRecordIds: recId ? [...app.stageRngRecordIds, recId] : app.stageRngRecordIds,
      };

      const nextState = persistCareerRng(
        {
          ...state,
          career: {
            ...state.career,
            applications: { ...state.career.applications, [app.id]: updated },
          },
        },
        rng,
        yearCE,
      );
      return { ok: true, state: nextState, application: updated };
    }

    const updated: Application = { ...app, status: 'interview' };
    return {
      ok: true,
      state: {
        ...state,
        career: {
          ...state.career,
          applications: { ...state.career.applications, [app.id]: updated },
        },
      },
      application: updated,
    };
  }

  if (app.status === 'exam_called') {
    const updated: Application = { ...app, status: 'interview' };
    return {
      ok: true,
      state: {
        ...state,
        career: {
          ...state.career,
          applications: { ...state.career.applications, [app.id]: updated },
        },
      },
      application: updated,
    };
  }

  if (app.status === 'interview') {
    const interviewRoll = rng.nextInt('outcome', yearCE, `app-interview-${app.id}`, 40, 95);
    const intRecId = rng.getRecords().at(-1)?.id;
    const candidateScore = computeCandidateScore({
      state,
      occupation,
      relevantExperienceYears,
      interviewScore: interviewRoll,
      portfolioOrRefScore: Math.min(100, person.secondaryStats.skillsSummary + 10),
    });
    const interviewPassProb = computeInterviewPassProbability({
      candidateScore,
      competitionThreshold: vacancy.competitionThreshold,
    });

    const updated: Application = {
      ...app,
      status: 'pending_result',
      candidateScore,
      interviewPassProb,
      stageRngRecordIds: intRecId ? [...app.stageRngRecordIds, intRecId] : app.stageRngRecordIds,
    };
    const nextState = persistCareerRng(
      {
        ...state,
        career: {
          ...state.career,
          applications: { ...state.career.applications, [app.id]: updated },
        },
      },
      rng,
      yearCE,
    );
    return { ok: true, state: nextState, application: updated };
  }

  // pending_result -> offer_received or rejected (single persisted RNG roll!)
  const prob = (app.interviewPassProb ?? 50) / 100;
  const { success, record: resultRec } = rng.rollProbability(
    'outcome',
    yearCE,
    `app-result-${app.id}`,
    prob,
  );

  let updated: Application;
  if (success) {
    const offeredPayTHB = computeSimulatedMonthlySalary({ state, occupation, rank, employer });
    updated = {
      ...app,
      status: 'offer_received',
      stageRngRecordIds: [...app.stageRngRecordIds, resultRec.id],
      jobOffer: {
        offeredPayTHB,
        payUnit: occupation.payModel === 'monastic_non_salaried' ? 'non_salaried' : 'monthly',
        weeklyHours: vacancy.weeklyHours,
        probationMonths: occupation.civilServiceSubTrack ? 6 : 3,
        contractDurationMonths: vacancy.contractKind === 'fixed_term' ? 12 : null,
        signingBonusTHB: 0,
        canNegotiate: !occupation.civilServiceSubTrack,
        negotiationAttempted: false,
        offerExpiresAt: { year: yearCE, subMonth: Math.min(12, subMonth + 2) },
      },
    };
  } else {
    updated = {
      ...app,
      status: 'rejected',
      endDate: { year: yearCE, subMonth },
      stageRngRecordIds: [...app.stageRngRecordIds, resultRec.id],
    };
  }

  const nextState = persistCareerRng(
    {
      ...state,
      career: {
        ...state.career,
        applications: { ...state.career.applications, [app.id]: updated },
      },
    },
    rng,
    yearCE,
  );
  return { ok: true, state: nextState, application: updated };
}

export function negotiateJobOffer(
  state: GameState,
  applicationId: string,
  requestedIncreasePct = 10,
): { ok: boolean; state: GameState; messageTH: string } {
  const app = state.career.applications[applicationId];
  if (!app || app.status !== 'offer_received' || !app.jobOffer) {
    return { ok: false, state, messageTH: 'ไม่มีข้อเสนองานที่สามารถต่อรองได้' };
  }
  if (!app.jobOffer.canNegotiate || app.jobOffer.negotiationAttempted) {
    return { ok: false, state, messageTH: 'ไม่สามารถต่อรองซ้ำหรือตำแหน่งนี้ไม่เปิดให้ต่อรอง' };
  }

  const rng = createCareerRng(state);
  const yearCE = state.meta.calendarYearCE;
  const boundedPct = Math.max(1, Math.min(25, requestedIncreasePct));
  const successProb = Math.max(0.2, 0.85 - boundedPct * 0.025);
  const { success } = rng.rollProbability('outcome', yearCE, `app-nego-${app.id}`, successProb);

  const nextOffer = {
    ...app.jobOffer,
    negotiationAttempted: true,
    offeredPayTHB: success
      ? roundTHB(app.jobOffer.offeredPayTHB * (1 + boundedPct / 100))
      : app.jobOffer.offeredPayTHB,
  };

  const nextState = persistCareerRng(
    {
      ...state,
      career: {
        ...state.career,
        applications: {
          ...state.career.applications,
          [app.id]: { ...app, jobOffer: nextOffer },
        },
      },
    },
    rng,
    yearCE,
  );

  return {
    ok: true,
    state: nextState,
    messageTH: success ? 'นายจ้างตกลงปรับเพิ่มค่าตอบแทนตามคำขอ' : 'นายจ้างยืนยันอัตราค่าตอบแทนเดิม',
  };
}

export function acceptJobOffer(
  state: GameState,
  applicationId: string,
): { ok: boolean; state: GameState; contract?: EmploymentContract; messageTH: string } {
  const app = state.career.applications[applicationId];
  if (!app || app.status !== 'offer_received' || !app.jobOffer) {
    return { ok: false, state, messageTH: 'ไม่พบข้อเสนองานสำหรับตอบรับ' };
  }

  const occupation = getOccupationById(app.occupationId);
  const vacancy = state.career.vacancies[app.vacancyId];
  if (!occupation || !vacancy) {
    return { ok: false, state, messageTH: 'ข้อมูลตำแหน่งงานไม่สมบูรณ์' };
  }

  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;
  const contractId = `CTR-${yearCE}-${subMonth}-${occupation.id}-${Object.keys(state.career.contracts).length + 1}`;
  const person = getProtagonist(state);

  const academyTrack = occupation.civilServiceSubTrack === 'police' ? 'POLICE'
    : occupation.id === 'C15-05' ? 'ARMY' : null;
  const offeredRank = getRankById(app.rankId);
  const credentials = academyTrack && offeredRank?.tierIndex === 1 && app.jobOffer.payUnit === 'monthly'
    ? getActiveCredentialCodes(state, yearCE) : null;
  const academyTier = credentials?.has(`CRED_SERVICE_${academyTrack}_OFFICER`) ? 4
    : credentials?.has(`CRED_SERVICE_${academyTrack}_NCO`) ? 2 : null;
  const entryRank = academyTier === null ? undefined : getRankById(`RANK-${occupation.id}-${academyTier}`);
  const employer = state.career.employers[app.employerId];
  const entryPayTHB = entryRank && employer
    ? computeSimulatedMonthlySalary({ state, occupation, rank: entryRank, employer })
    : app.jobOffer.offeredPayTHB;

  // Close existing primary contract if replacing
  const updatedContracts: Record<string, EmploymentContract> = {};
  for (const [cid, c] of Object.entries(state.career.contracts)) {
    if (c.slotType === 'primary' && (c.status === 'active' || c.status === 'probation' || c.status === 'on_leave')) {
      updatedContracts[cid] = {
        ...c,
        status: 'resigned',
        endDate: { year: yearCE, subMonth: Math.max(1, subMonth - 1) },
        exitReason: 'resigned',
      };
    } else {
      updatedContracts[cid] = c;
    }
  }

  const contract: EmploymentContract = {
    id: contractId,
    version: 1,
    status: app.jobOffer.probationMonths > 0 ? 'probation' : 'active',
    startDate: { year: yearCE, subMonth },
    endDate: null,
    ownerId: state.protagonistId,
    employeePersonId: state.protagonistId,
    employerId: app.employerId,
    occupationId: occupation.id,
    rankId: entryRank?.id ?? app.rankId,
    slotType: 'primary',
    contractKind: vacancy.contractKind,
    gigCatalogId: null,
    workLocationId: vacancy.locationId,
    isRemote: vacancy.isRemoteAllowed,
    payRateTHB: entryPayTHB,
    payUnit: app.jobOffer.payUnit,
    weeklyHours: app.jobOffer.weeklyHours,
    annualTimePointsCommitted: occupation.workloadProfile.annualTimePointsQuota,
    probationMonthsLeft: app.jobOffer.probationMonths,
    paidLeaveDaysLeft: 10,
    supervisorPersonId: null,
    coworkerPersonIds: [],
    subordinatePersonIds: [],
    effortLevel: 'normal',
    lastYearPerformance: 60,
    currentPerformance: 60,
    disciplinaryState: {
      warnings: 0,
      onImprovementPlan: false,
      activeInvestigation: false,
    },
    eligibleSubMonthsWorkedThisYear: Array.from(
      { length: 12 - subMonth + 1 },
      (_, idx) => subMonth + idx,
    ),
    totalMonthsCompleted: 0,
    accruedPensionOrProvidentTHB: 0,
    exitReason: null,
  };

  updatedContracts[contractId] = contract;

  // Mark other open offers withdrawn
  const updatedApps: Record<string, Application> = {};
  for (const [aid, a] of Object.entries(state.career.applications)) {
    if (aid === applicationId) {
      updatedApps[aid] = { ...a, endDate: { year: yearCE, subMonth } };
    } else if (a.status === 'offer_received') {
      updatedApps[aid] = { ...a, status: 'withdrawn', endDate: { year: yearCE, subMonth } };
    } else {
      updatedApps[aid] = a;
    }
  }

  const nextPerson = {
    ...person,
    employmentStatus: contract.status === 'probation' ? ('probation' as const) : ('employed' as const),
    primaryContractId: contractId,
  };

  return {
    ok: true,
    state: {
      ...state,
      people: { ...state.people, [person.id]: nextPerson },
      career: {
        ...state.career,
        contracts: updatedContracts,
        applications: updatedApps,
      },
    },
    contract,
    messageTH: `เริ่มงานในตำแหน่ง ${occupation.nameTH} เรียบร้อยแล้ว`,
  };
}

export function withdrawOrDeclineOffer(state: GameState, applicationId: string): GameState {
  const app = state.career.applications[applicationId];
  if (!app) return state;
  return {
    ...state,
    career: {
      ...state.career,
      applications: {
        ...state.career.applications,
        [applicationId]: {
          ...app,
          status: 'withdrawn',
          endDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
        },
      },
    },
  };
}

export function getPartTimeAndFreelanceCatalog() {
  return {
    partTimeJobs: PART_TIME_JOBS,
    freelanceServices: FREELANCE_SERVICES,
  };
}
