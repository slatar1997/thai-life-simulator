import {
  clampStat,
  roundTHB,
  type GameState,
  type WorkProject,
} from '../../domain/index.ts';
import {
  appendLifeLog,
  createCareerRng,
  getProtagonist,
  getSkillLevel,
  persistCareerRng,
  postFinanceLedger,
  updateProtagonist,
} from '../career/careerHelpers.ts';

export function createAndReleaseMusicProject(params: {
  state: GameState;
  projectType: 'music_single' | 'music_album' | 'concert_or_tour';
  titleTH: string;
  genre: string;
  budgetTHB: number;
  collaboratorPersonIds?: string[];
  protagonistShare?: number;
}): { ok: boolean; state: GameState; project?: WorkProject; messageTH: string } {
  const {
    state,
    projectType,
    titleTH,
    genre,
    budgetTHB,
    collaboratorPersonIds = [],
    protagonistShare = 1.0,
  } = params;

  const person = getProtagonist(state);
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;

  if (!Number.isFinite(budgetTHB) || budgetTHB < 0) {
    return { ok: false, state, messageTH: 'งบประมาณผลิตผลงานดนตรีต้องไม่ติดลบ' };
  }

  if (budgetTHB > state.finance.cashTHB + state.finance.bankBalanceTHB) {
    return { ok: false, state, messageTH: 'งบประมาณส่วนตัวไม่เพียงพอสำหรับผลิตผลงานดนตรี' };
  }

  let nextState = state;
  if (budgetTHB > 0) {
    const baseTxId = `TX-MUS-PROD-${yearCE}-${subMonth}-${Object.keys(nextState.career.workProjects).length + 1}`;
    const cashPart = roundTHB(Math.min(Math.max(0, nextState.finance.cashTHB), budgetTHB));
    const bankPart = roundTHB(budgetTHB - cashPart);
    if (cashPart > 0) {
      nextState = postFinanceLedger(nextState, {
        accountScope: 'personal_cash',
        direction: 'outflow',
        category: 'music_production_cost',
        amountTHB: cashPart,
        descriptionTH: `ลงทุนผลิตผลงานเพลง: ${titleTH}`,
        transactionId: bankPart > 0 ? `${baseTxId}-cash` : baseTxId,
      });
    }
    if (bankPart > 0) {
      nextState = postFinanceLedger(nextState, {
        accountScope: 'bank_deposit',
        direction: 'outflow',
        category: 'music_production_cost',
        amountTHB: bankPart,
        descriptionTH: `ลงทุนผลิตผลงานเพลง: ${titleTH}`,
        transactionId: cashPart > 0 ? `${baseTxId}-bank` : baseTxId,
      });
    }
  }

  const rng = createCareerRng(nextState);
  const projectId = `PROJ-MUS-${yearCE}-${subMonth}-${Object.keys(nextState.career.workProjects).length + 1}`;
  const musicSkill = getSkillLevel(nextState, 'music');
  const qualityRoll = rng.nextInt('outcome', yearCE, `mus-qual-${projectId}`, 35, 92);
  const qualityScore = clampStat(0.5 * musicSkill + 0.5 * qualityRoll);

  const streamsBase = rng.nextInt('finance', yearCE, `mus-streams-${projectId}`, 1000, 120000);
  const fameMult = 1 + (person.fameProfile.nationalFame + person.fameProfile.localFame) / 50;
  const periodUnitsOrStreams = Math.round(streamsBase * (qualityScore / 50) * fameMult);

  const normalizedProtagonistShare =
    collaboratorPersonIds.length > 0 ? Math.max(0.1, Math.min(1, protagonistShare)) : 1.0;
  const revenueSplitByPersonId: Record<string, number> = {
    [person.id]: normalizedProtagonistShare,
  };
  if (collaboratorPersonIds.length > 0 && normalizedProtagonistShare < 1) {
    const remaining = Math.max(0, 1 - normalizedProtagonistShare);
    const each = remaining / collaboratorPersonIds.length;
    for (const cid of collaboratorPersonIds) {
      revenueSplitByPersonId[cid] = each;
    }
  }

  const project: WorkProject = {
    id: projectId,
    version: 1,
    status: 'released_earning',
    startDate: { year: yearCE, subMonth },
    endDate: null,
    ownerId: person.id,
    ownerScope: 'person',
    projectType,
    titleTH,
    genreOrCategory: genre,
    budgetTHB,
    actualSpendTHB: budgetTHB,
    clientDepositTHB: 0,
    qualityScore,
    criticalReceptionScore: clampStat(qualityScore + 4),
    audienceReceptionScore: clampStat(qualityScore + 6),
    collaboratorPersonIds,
    revenueSplitByPersonId,
    periodUnitsOrStreams,
    lifetimeGrossRevenueTHB: 0,
    lastRoyaltyPaidYearCE: null,
    persistsPosthumously: true,
    inheritableRoyaltyRight: true,
    awardsWonTH: [],
  };

  nextState = persistCareerRng(
    {
      ...nextState,
      career: {
        ...nextState.career,
        workProjects: { ...nextState.career.workProjects, [projectId]: project },
      },
    },
    rng,
    yearCE,
  );
  nextState = appendLifeLog(nextState, 'music', `เผยแพร่ผลงานดนตรี "${titleTH}" (คุณภาพ ${qualityScore}/100)`);

  return { ok: true, state: nextState, project, messageTH: `เผยแพร่ผลงาน "${titleTH}" เรียบร้อยแล้ว` };
}

export function settleMusicAndFilmRoyalties(state: GameState): GameState {
  let nextState = state;
  const yearCE = nextState.meta.calendarYearCE;
  const person = getProtagonist(nextState);

  for (const [pid, project] of Object.entries(nextState.career.workProjects)) {
    if (project.ownerId !== person.id) continue;
    if (project.status !== 'released_earning') continue;
    if (
      project.projectType !== 'music_single' &&
      project.projectType !== 'music_album' &&
      project.projectType !== 'concert_or_tour' &&
      project.projectType !== 'film_directing' &&
      project.projectType !== 'acting_role' &&
      project.projectType !== 'book_or_publication'
    ) {
      continue;
    }

    // Anti-double-pay guard: never pay royalties twice for the same calendar year
    if (project.lastRoyaltyPaidYearCE === yearCE) {
      continue;
    }

    const share = project.revenueSplitByPersonId[person.id] ?? 1.0;
    const ratePerUnit =
      project.projectType === 'film_directing'
        ? 0.45
        : project.projectType === 'concert_or_tour'
          ? 2.5
          : 0.12;
    const grossPeriod = roundTHB(project.periodUnitsOrStreams * ratePerUnit);
    const playerRoyalty = roundTHB(grossPeriod * share);

    if (playerRoyalty > 0) {
      nextState = postFinanceLedger(nextState, {
        accountScope: 'bank_deposit',
        direction: 'inflow',
        category: 'royalty_income',
        amountTHB: playerRoyalty,
        descriptionTH: `ค่าลิขสิทธิ์/ส่วนแบ่งรายได้ผลงาน "${project.titleTH}" ปี ${yearCE}`,
        transactionId: `TX-ROYALTY-${yearCE}-${pid}`,
        subMonth: 12,
      });
    }

    // Natural decay of period streams/units over time (no unlimited flat passive income)
    const decayedUnits = Math.round(project.periodUnitsOrStreams * 0.65);
    const updatedProject: WorkProject = {
      ...project,
      periodUnitsOrStreams: decayedUnits,
      lifetimeGrossRevenueTHB: roundTHB(project.lifetimeGrossRevenueTHB + grossPeriod),
      lastRoyaltyPaidYearCE: yearCE,
      status: decayedUnits < 100 ? 'completed_archived' : 'released_earning',
    };

    nextState = {
      ...nextState,
      career: {
        ...nextState.career,
        workProjects: { ...nextState.career.workProjects, [pid]: updatedProject },
      },
    };
  }

  return nextState;
}

export function produceFilmOrActingProject(params: {
  state: GameState;
  projectType: 'film_directing' | 'acting_role' | 'modeling_campaign';
  titleTH: string;
  genre: string;
  plannedBudgetTHB: number;
  fundedBudgetTHB: number;
}): { ok: boolean; state: GameState; project?: WorkProject; messageTH: string } {
  const { state, projectType, titleTH, genre, plannedBudgetTHB, fundedBudgetTHB } = params;
  const person = getProtagonist(state);
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;

  if (!Number.isFinite(plannedBudgetTHB) || plannedBudgetTHB < 0 || !Number.isFinite(fundedBudgetTHB) || fundedBudgetTHB < 0) {
    return {
      ok: false,
      state,
      messageTH: 'งบประมาณโครงการต้องไม่ติดลบ',
    };
  }

  // Sec 107 safety invariant: zero sexualized content involving minors
  if (projectType === 'modeling_campaign' && person.age < 18 && genre.toLowerCase().includes('glamour')) {
    return {
      ok: false,
      state,
      messageTH: 'ผู้เยาว์ไม่สามารถรับแคมเปญถ่ายแบบผู้ใหญ่ได้ตามหลักคุ้มครองเด็กและเยาวชน',
    };
  }

  const projectId = `PROJ-FILM-${yearCE}-${subMonth}-${Object.keys(state.career.workProjects).length + 1}`;

  // Budget shortfall rule: if funded < 50% of planned, cancel; if 50%-99%, reduce scope
  if (projectType === 'film_directing' && fundedBudgetTHB < plannedBudgetTHB * 0.5) {
    const cancelled: WorkProject = {
      id: projectId,
      version: 1,
      status: 'cancelled',
      startDate: { year: yearCE, subMonth },
      endDate: { year: yearCE, subMonth },
      ownerId: person.id,
      ownerScope: 'person',
      projectType,
      titleTH,
      genreOrCategory: genre,
      budgetTHB: plannedBudgetTHB,
      actualSpendTHB: 0,
      clientDepositTHB: 0,
      qualityScore: 0,
      criticalReceptionScore: null,
      audienceReceptionScore: null,
      collaboratorPersonIds: [],
      revenueSplitByPersonId: { [person.id]: 1 },
      periodUnitsOrStreams: 0,
      lifetimeGrossRevenueTHB: 0,
      lastRoyaltyPaidYearCE: null,
      persistsPosthumously: false,
      inheritableRoyaltyRight: false,
      awardsWonTH: [],
    };
    return {
      ok: false,
      state: {
        ...state,
        career: {
          ...state.career,
          workProjects: { ...state.career.workProjects, [projectId]: cancelled },
        },
      },
      project: cancelled,
      messageTH: 'งบประมาณระดมทุนไม่ถึงเกณฑ์ขั้นต่ำ (50%) โครงการภาพยนตร์ถูกยกเลิก',
    };
  }

  const rng = createCareerRng(state);
  const actingSkill = getSkillLevel(state, 'acting_performance');
  const critRoll = rng.nextInt('outcome', yearCE, `film-crit-${projectId}`, 30, 95);
  const audRoll = rng.nextInt('outcome', yearCE, `film-aud-${projectId}`, 30, 95);
  const scopePenalty = fundedBudgetTHB < plannedBudgetTHB ? -10 : 0;

  const criticalReceptionScore = clampStat(0.4 * actingSkill + 0.6 * critRoll + scopePenalty);
  const audienceReceptionScore = clampStat(0.3 * actingSkill + 0.7 * audRoll + scopePenalty);
  const qualityScore = clampStat((criticalReceptionScore + audienceReceptionScore) / 2);
  const boxOfficeUnits = Math.round((audienceReceptionScore / 50) * Math.max(5000, fundedBudgetTHB * 0.05));

  const project: WorkProject = {
    id: projectId,
    version: 1,
    status: 'released_earning',
    startDate: { year: yearCE, subMonth },
    endDate: null,
    ownerId: person.id,
    ownerScope: 'person',
    projectType,
    titleTH,
    genreOrCategory: genre,
    budgetTHB: plannedBudgetTHB,
    actualSpendTHB: fundedBudgetTHB,
    clientDepositTHB: 0,
    qualityScore,
    criticalReceptionScore,
    audienceReceptionScore,
    collaboratorPersonIds: [],
    revenueSplitByPersonId: { [person.id]: projectType === 'film_directing' ? 0.35 : 0.1 },
    periodUnitsOrStreams: boxOfficeUnits,
    lifetimeGrossRevenueTHB: 0,
    lastRoyaltyPaidYearCE: null,
    persistsPosthumously: true,
    inheritableRoyaltyRight: true,
    awardsWonTH: criticalReceptionScore >= 85 ? ['รางวัลนักวิจารณ์ยอดเยี่ยมจำลอง'] : [],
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
  nextState = updateProtagonist(nextState, (p) => ({
    ...p,
    fameProfile: {
      ...p.fameProfile,
      nationalFame: clampStat(p.fameProfile.nationalFame + Math.round(audienceReceptionScore / 15)),
      lastActivePublicYear: yearCE,
    },
  }));
  nextState = appendLifeLog(
    nextState,
    'entertainment',
    `ปล่อยผลงาน "${titleTH}" (คะแนนนักวิจารณ์ ${criticalReceptionScore}, ผู้ชม ${audienceReceptionScore})`,
  );

  return { ok: true, state: nextState, project, messageTH: `สร้างและเผยแพร่ผลงาน "${titleTH}" สำเร็จ` };
}
