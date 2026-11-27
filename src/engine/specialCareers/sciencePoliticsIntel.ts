import {
  clampStat,
  roundTHB,
  type GameState,
  type WorkProject,
} from '../../domain/index.ts';
import { THAI_PROVINCE_BY_ID } from '../core/index.ts';
import {
  appendLifeLog,
  createCareerRng,
  getProtagonist,
  getSkillLevel,
  persistCareerRng,
  postFinanceLedger,
  updateProtagonist,
} from '../career/careerHelpers.ts';

export function runSpaceOrScienceMission(params: {
  state: GameState;
  projectType: 'space_mission' | 'scientific_research';
  titleTH: string;
  agencyLocationId?: string;
}): { ok: boolean; state: GameState; project?: WorkProject; succeeded: boolean; messageTH: string } {
  const { state, projectType, titleTH, agencyLocationId } = params;
  const person = getProtagonist(state);
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;

  if (projectType === 'space_mission') {
    const locId = agencyLocationId ?? state.world.currentLocationId;
    const isIntlLoc = !THAI_PROVINCE_BY_ID.has(locId) && !locId.startsWith('TH-');
    const hasIntlPath =
      isIntlLoc ||
      state.career.specialCareerData.intlSpacePartnershipApproved === true;
    if (!hasIntlPath) {
      return {
        ok: false,
        state,
        succeeded: false,
        messageTH: 'ต้องเข้าร่วมโครงการผ่านหน่วยงานอวกาศต่างประเทศหรือความร่วมมือนานาชาติ',
      };
    }
    if (person.stats.health < 75 || person.secondaryStats.fitness < 75) {
      return {
        ok: false,
        state,
        succeeded: false,
        messageTH: 'ไม่ผ่านเกณฑ์ความพร้อมทางการแพทย์และสมรรถภาพสำหรับภารกิจอวกาศ',
      };
    }
  }

  const rng = createCareerRng(state);
  const scienceSkill = getSkillLevel(state, 'science_research');
  const aviationSkill = getSkillLevel(state, 'aviation_marine');
  const readiness =
    projectType === 'space_mission'
      ? 0.4 * scienceSkill + 0.3 * aviationSkill + 0.3 * person.secondaryStats.fitness
      : 0.7 * scienceSkill + 0.3 * person.stats.smarts;

  const prob = Math.max(0.25, Math.min(0.92, readiness / 100));
  const { success: succeeded } = rng.rollProbability(
    'outcome',
    yearCE,
    `sci-mission-${projectType}-${Object.keys(state.career.workProjects).length + 1}`,
    prob,
  );

  const projectId = `PROJ-SCI-${yearCE}-${subMonth}-${Object.keys(state.career.workProjects).length + 1}`;
  const project: WorkProject = {
    id: projectId,
    version: 1,
    status: succeeded ? 'completed_archived' : 'cancelled',
    startDate: { year: yearCE, subMonth },
    endDate: { year: yearCE, subMonth },
    ownerId: person.id,
    ownerScope: 'employer',
    projectType,
    titleTH,
    genreOrCategory: projectType === 'space_mission' ? 'aerospace' : 'high_science',
    budgetTHB: 5_000_000,
    actualSpendTHB: 5_000_000,
    clientDepositTHB: 0,
    qualityScore: succeeded ? clampStat(readiness + 15) : clampStat(readiness - 10),
    criticalReceptionScore: null,
    audienceReceptionScore: null,
    collaboratorPersonIds: [],
    revenueSplitByPersonId: { [person.id]: 0 },
    periodUnitsOrStreams: 0,
    lifetimeGrossRevenueTHB: 0,
    lastRoyaltyPaidYearCE: null,
    persistsPosthumously: true,
    inheritableRoyaltyRight: false,
    awardsWonTH: succeeded ? ['เกียรติบัตรความสำเร็จทางวิทยาศาสตร์จำลอง'] : [],
  };

  let nextState = persistCareerRng(
    {
      ...state,
      career: {
        ...state.career,
        workProjects: { ...state.career.workProjects, [projectId]: project },
      },
    },
    rng,
    yearCE,
  );

  if (succeeded) {
    nextState = updateProtagonist(nextState, (p) => ({
      ...p,
      fameProfile: {
        ...p.fameProfile,
        nationalFame: clampStat(p.fameProfile.nationalFame + 15),
        internationalFame: clampStat(
          p.fameProfile.internationalFame + (projectType === 'space_mission' ? 20 : 8),
        ),
        lastActivePublicYear: yearCE,
      },
    }));
  }
  nextState = appendLifeLog(
    nextState,
    'science',
    succeeded ? `ภารกิจ "${titleTH}" ประสบความสำเร็จ` : `ภารกิจ "${titleTH}" ต้องยุติลงเพื่อความปลอดภัย`,
  );

  return {
    ok: true,
    state: nextState,
    project,
    succeeded,
    messageTH: succeeded ? 'ภารกิจสำเร็จลุล่วงด้วยดี' : 'ภารกิจถูกยกเลิกตามมาตรการความปลอดภัย',
  };
}

export function runPoliticalElection(params: {
  state: GameState;
  officeTier: 'local_politician' | 'mp' | 'minister';
  campaignBudgetTHB: number;
  policyCredibilityScore: number;
  rivalStrengthScore: number;
}): { ok: boolean; state: GameState; won: boolean; voteSharePct: number; messageTH: string } {
  const { state, officeTier, campaignBudgetTHB, policyCredibilityScore, rivalStrengthScore } = params;
  const person = getProtagonist(state);
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;

  if (person.age < 25) {
    return {
      ok: false,
      state,
      won: false,
      voteSharePct: 0,
      messageTH: 'ต้องมีอายุอย่างน้อย 25 ปีจึงจะลงสมัครรับเลือกตั้งได้',
    };
  }

  if (!Number.isFinite(campaignBudgetTHB) || campaignBudgetTHB < 0) {
    return {
      ok: false,
      state,
      won: false,
      voteSharePct: 0,
      messageTH: 'งบประมาณหาเสียงต้องไม่ติดลบ',
    };
  }

  if (campaignBudgetTHB > state.finance.cashTHB + state.finance.bankBalanceTHB) {
    return {
      ok: false,
      state,
      won: false,
      voteSharePct: 0,
      messageTH: 'เงินทุนหาเสียงส่วนตัวไม่เพียงพอ',
    };
  }

  let nextState = state;
  if (campaignBudgetTHB > 0) {
    nextState = postFinanceLedger(nextState, {
      accountScope: nextState.finance.bankBalanceTHB >= campaignBudgetTHB ? 'bank_deposit' : 'personal_cash',
      direction: 'outflow',
      category: 'political_campaign_spend',
      amountTHB: campaignBudgetTHB,
      descriptionTH: `ค่าใช้จ่ายหาเสียงเลือกตั้ง (${officeTier})`,
      transactionId: `TX-ELECT-${yearCE}-${subMonth}-${officeTier}`,
    });
  }

  // Simulated Election Formula: spending has diminishing logarithmic cap (NEVER guarantees win!)
  const rng = createCareerRng(nextState);
  const spendingBonus = Math.min(12, Math.log10(Math.max(1, campaignBudgetTHB)) * 2);
  const macroPenalty = nextState.world.market?.economicRegime === 'recession' ? -6 : 0;
  const rngSwing = rng.nextInt('outcome', yearCE, `election-${officeTier}-${yearCE}`, -18, 18);

  const candidateStrength =
    0.35 * person.fameProfile.popularity +
    0.25 * person.fameProfile.publicImage +
    0.25 * clampStat(policyCredibilityScore) +
    spendingBonus +
    macroPenalty +
    rngSwing;

  const rawShare = 50 + 0.5 * (candidateStrength - clampStat(rivalStrengthScore));
  const voteSharePct = Math.max(10, Math.min(85, Math.round(rawShare * 100) / 100));
  const won = voteSharePct > 50;

  nextState = persistCareerRng(nextState, rng, yearCE);
  if (won) {
    const allocatedPublicBudget =
      officeTier === 'local_politician' ? 10_000_000 : officeTier === 'mp' ? 30_000_000 : 200_000_000;
    nextState = {
      ...nextState,
      career: {
        ...nextState.career,
        specialCareerData: {
          ...nextState.career.specialCareerData,
          heldPoliticalOffice: officeTier,
          publicOfficeBudgetTHB: allocatedPublicBudget,
          publicApprovalRating: 60,
        },
      },
    };
  }

  nextState = appendLifeLog(
    nextState,
    'politics',
    won
      ? `ชนะการเลือกตั้ง (${officeTier}) ด้วยคะแนน ${voteSharePct}%`
      : `พ่ายแพ้การเลือกตั้ง (${officeTier}) ด้วยคะแนน ${voteSharePct}%`,
  );

  return {
    ok: true,
    state: nextState,
    won,
    voteSharePct,
    messageTH: won ? `ชนะการเลือกตั้ง (${voteSharePct}%)` : `ไม่ผ่านการเลือกตั้ง (${voteSharePct}%)`,
  };
}

export function spendPublicOfficeBudget(params: {
  state: GameState;
  amountTHB: number;
  projectTitleTH: string;
}): { ok: boolean; state: GameState; messageTH: string } {
  const { state, amountTHB, projectTitleTH } = params;
  const currentBudget = Number(state.career.specialCareerData.publicOfficeBudgetTHB ?? 0);

  if (amountTHB <= 0 || amountTHB > currentBudget) {
    return {
      ok: false,
      state,
      messageTH: 'งบประมาณสาธารณะไม่เพียงพอ (แยกขาดจากเงินส่วนตัว)',
    };
  }

  const nextBudget = roundTHB(currentBudget - amountTHB);
  const currentApproval = Number(state.career.specialCareerData.publicApprovalRating ?? 55);

  let nextState: GameState = {
    ...state,
    career: {
      ...state.career,
      specialCareerData: {
        ...state.career.specialCareerData,
        publicOfficeBudgetTHB: nextBudget,
        publicApprovalRating: clampStat(currentApproval + 4),
      },
    },
  };

  // Post strictly to 'club_or_public' — personal cashTHB & bankBalanceTHB remain untouched!
  nextState = postFinanceLedger(nextState, {
    accountScope: 'club_or_public',
    direction: 'outflow',
    category: 'public_office_project',
    amountTHB,
    descriptionTH: `อนุมัติงบประมาณสาธารณะ: ${projectTitleTH}`,
    transactionId: `TX-PUB-${state.meta.calendarYearCE}-${state.meta.subMonth}-${nextState.finance.ledger.length}`,
    explicitBalanceAfterTHB: nextBudget,
  });

  return {
    ok: true,
    state: nextState,
    messageTH: `จัดสรรงบสาธารณะสำหรับ "${projectTitleTH}" สำเร็จ (คงเหลือ ${nextBudget.toLocaleString()} บาท)`,
  };
}

export function executeAbstractIntelligenceOp(
  state: GameState,
  titleTH: string,
): { ok: boolean; state: GameState; succeeded: boolean; messageTH: string } {
  const rng = createCareerRng(state);
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;
  const researchSkill = getSkillLevel(state, 'science_research');
  const prob = Math.max(0.35, Math.min(0.9, (researchSkill + 30) / 100));
  const { success: succeeded } = rng.rollProbability('outcome', yearCE, `intel-op-${subMonth}-${Object.keys(state.events.rngRecords).length}`, prob);

  let nextState = persistCareerRng(state, rng, yearCE);
  nextState = appendLifeLog(
    nextState,
    'intelligence',
    succeeded
      ? `ภารกิจวิเคราะห์ข่าวกรอง "${titleTH}" เสร็จสิ้นตามกรอบจริยธรรม`
      : `ภารกิจวิเคราะห์ข่าวกรอง "${titleTH}" ต้องทบทวนข้อมูลเพิ่มเติม`,
  );
  return {
    ok: true,
    state: nextState,
    succeeded,
    messageTH: succeeded ? 'ภารกิจวิเคราะห์ข้อมูลสำเร็จ' : 'ภารกิจไม่สมบูรณ์',
  };
}
