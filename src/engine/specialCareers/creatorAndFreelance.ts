import {
  clampStat,
  roundTHB,
  type GameState,
  type WorkProject,
} from '../../domain/index.ts';
import { getFreelanceServiceById } from '../../data/careers/index.ts';
import {
  appendLifeLog,
  createCareerRng,
  getProtagonist,
  getSkillLevel,
  persistCareerRng,
  postFinanceLedger,
  updateProtagonist,
} from '../career/careerHelpers.ts';

export interface CreatorChannelState {
  platformNameTH: string;
  niche: string;
  followers: number;
  lastPeriodViewsReach: number;
  lastPeriodIncomeTHB: number;
  activeSponsorDeliverables: number;
  lastPostedYearCE: number;
}

export function publishCreatorContent(params: {
  state: GameState;
  platformNameTH: string;
  niche: string;
  gearBudgetTHB?: number;
  hasActiveSponsor?: boolean;
}): { ok: boolean; state: GameState; channel: CreatorChannelState; messageTH: string } {
  const { state, platformNameTH, niche, gearBudgetTHB = 0, hasActiveSponsor = false } = params;
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;

  if (!Number.isFinite(gearBudgetTHB) || gearBudgetTHB < 0) {
    const existing = (state.career.specialCareerData.creatorChannel as CreatorChannelState | undefined) ?? {
      platformNameTH,
      niche,
      followers: 0,
      lastPeriodViewsReach: 0,
      lastPeriodIncomeTHB: 0,
      activeSponsorDeliverables: 0,
      lastPostedYearCE: yearCE,
    };
    return { ok: false, state, channel: existing, messageTH: 'งบประมาณอุปกรณ์ต้องไม่ติดลบ' };
  }

  if (gearBudgetTHB > state.finance.cashTHB + state.finance.bankBalanceTHB) {
    const existing = (state.career.specialCareerData.creatorChannel as CreatorChannelState | undefined) ?? {
      platformNameTH,
      niche,
      followers: 0,
      lastPeriodViewsReach: 0,
      lastPeriodIncomeTHB: 0,
      activeSponsorDeliverables: 0,
      lastPostedYearCE: yearCE,
    };
    return { ok: false, state, channel: existing, messageTH: 'งบประมาณอุปกรณ์ไม่เพียงพอ' };
  }

  let nextState = state;
  if (gearBudgetTHB > 0) {
    nextState = postFinanceLedger(nextState, {
      accountScope: nextState.finance.bankBalanceTHB >= gearBudgetTHB ? 'bank_deposit' : 'personal_cash',
      direction: 'outflow',
      category: 'creator_gear_cost',
      amountTHB: gearBudgetTHB,
      descriptionTH: `ลงทุนอุปกรณ์ผลิตคอนเทนต์ (${platformNameTH})`,
      transactionId: `TX-CREATOR-GEAR-${yearCE}-${subMonth}-${nextState.finance.ledger.length}`,
    });
  }

  const prev = (nextState.career.specialCareerData.creatorChannel as CreatorChannelState | undefined) ?? {
    platformNameTH,
    niche,
    followers: 100,
    lastPeriodViewsReach: 0,
    lastPeriodIncomeTHB: 0,
    activeSponsorDeliverables: 0,
    lastPostedYearCE: yearCE,
  };

  const rng = createCareerRng(nextState);
  const creatorSkill = getSkillLevel(nextState, 'digital_creator');
  const creativeSkill = getSkillLevel(nextState, 'creative_media');
  const quality = clampStat(0.55 * creatorSkill + 0.45 * creativeSkill + 20);

  const trendMultInt = rng.nextInt('event', yearCE, `creator-trend-${subMonth}-${nextState.events.rngRecords.length}`, 60, 180);
  const trendMult = trendMultInt / 100;

  // Separate Followers vs Views/Reach vs Income
  const viewsReach = Math.round((prev.followers * 0.35 + quality * 80) * trendMult);
  const newFollowers = Math.round(viewsReach * 0.04);
  const nextFollowers = prev.followers + newFollowers;

  // Monetization depends on Views/Reach + Active Sponsor, NOT raw Followers alone
  const adIncome = roundTHB((viewsReach / 1000) * 28);
  const sponsorBonus = hasActiveSponsor ? roundTHB(Math.min(50000, viewsReach * 0.15)) : 0;
  const totalIncome = roundTHB(adIncome + sponsorBonus);

  nextState = persistCareerRng(nextState, rng, yearCE);
  if (totalIncome > 0) {
    nextState = postFinanceLedger(nextState, {
      accountScope: 'bank_deposit',
      direction: 'inflow',
      category: 'creator_revenue',
      amountTHB: totalIncome,
      descriptionTH: `รายได้ครีเอเตอร์ ${platformNameTH} (ยอดเข้าชม ${viewsReach.toLocaleString()})`,
      transactionId: `TX-CREATOR-INC-${yearCE}-${subMonth}-${nextState.finance.ledger.length}`,
    });
  }

  const nextChannel: CreatorChannelState = {
    platformNameTH,
    niche,
    followers: nextFollowers,
    lastPeriodViewsReach: viewsReach,
    lastPeriodIncomeTHB: totalIncome,
    activeSponsorDeliverables: hasActiveSponsor ? prev.activeSponsorDeliverables + 1 : prev.activeSponsorDeliverables,
    lastPostedYearCE: yearCE,
  };

  nextState = updateProtagonist(nextState, (p) => ({
    ...p,
    fameProfile: {
      ...p.fameProfile,
      localFame: clampStat(p.fameProfile.localFame + Math.round(viewsReach / 5000)),
      popularity: clampStat(p.fameProfile.popularity + 2),
      lastActivePublicYear: yearCE,
    },
  }));

  nextState = {
    ...nextState,
    career: {
      ...nextState.career,
      specialCareerData: {
        ...nextState.career.specialCareerData,
        creatorChannel: nextChannel,
      },
    },
  };

  return {
    ok: true,
    state: appendLifeLog(nextState, 'creator', `เผยแพร่คอนเทนต์บน ${platformNameTH} มียอดเข้าชม ${viewsReach.toLocaleString()} ครั้ง`),
    channel: nextChannel,
    messageTH: `เผยแพร่คอนเทนต์สำเร็จ ยอดเข้าชม ${viewsReach.toLocaleString()} รายได้ ${totalIncome.toLocaleString()} บาท`,
  };
}

export function createFreelanceQuote(params: {
  state: GameState;
  serviceId: string;
  quotedFeeTHB?: number;
  depositRatio?: number;
}): { ok: boolean; state: GameState; project?: WorkProject; messageTH: string } {
  const { state, serviceId, quotedFeeTHB, depositRatio = 0.3 } = params;
  const service = getFreelanceServiceById(serviceId);
  if (!service) {
    return { ok: false, state, messageTH: 'ไม่พบบริการฟรีแลนซ์ในแค็ตตาล็อก' };
  }

  const person = getProtagonist(state);
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;
  const fee = roundTHB(quotedFeeTHB ?? service.baseFeeTHB);
  if (!Number.isFinite(fee) || fee <= 0) {
    return { ok: false, state, messageTH: 'ค่าบริการฟรีแลนซ์ต้องมากกว่า 0 บาท' };
  }
  const deposit = roundTHB(fee * Math.max(0, Math.min(0.5, depositRatio)));
  const projectId = `PROJ-FL-${yearCE}-${subMonth}-${service.id}-${Object.keys(state.career.workProjects).length + 1}`;

  const project: WorkProject = {
    id: projectId,
    version: 1,
    status: 'in_production',
    startDate: { year: yearCE, subMonth },
    endDate: null,
    ownerId: person.id,
    ownerScope: 'person',
    projectType: 'freelance_client_job',
    titleTH: `งานฟรีแลนซ์: ${service.nameTH}`,
    genreOrCategory: service.id,
    budgetTHB: fee,
    actualSpendTHB: 0,
    clientDepositTHB: deposit,
    qualityScore: 60,
    criticalReceptionScore: null,
    audienceReceptionScore: null,
    collaboratorPersonIds: [],
    revenueSplitByPersonId: { [person.id]: 1 },
    periodUnitsOrStreams: 1,
    lifetimeGrossRevenueTHB: deposit,
    lastRoyaltyPaidYearCE: null,
    persistsPosthumously: false,
    inheritableRoyaltyRight: false,
    awardsWonTH: [],
  };

  let nextState = state;
  if (deposit > 0) {
    nextState = postFinanceLedger(nextState, {
      accountScope: 'bank_deposit',
      direction: 'inflow',
      category: 'freelance_deposit',
      amountTHB: deposit,
      descriptionTH: `เงินมัดจำงานฟรีแลนซ์ ${service.nameTH}`,
      transactionId: `TX-FL-DEP-${projectId}`,
    });
  }

  nextState = {
    ...nextState,
    career: {
      ...nextState.career,
      workProjects: { ...nextState.career.workProjects, [projectId]: project },
    },
  };

  return {
    ok: true,
    state: nextState,
    project,
    messageTH: `รับงาน ${service.nameTH} มูลค่า ${fee.toLocaleString()} บาท (มัดจำ ${deposit.toLocaleString()} บาท)`,
  };
}

export function deliverFreelanceProject(
  state: GameState,
  projectId: string,
): { ok: boolean; state: GameState; outcome: 'completed_archived' | 'revision_requested' | 'disputed'; messageTH: string } {
  const project = state.career.workProjects[projectId];
  if (!project || project.projectType !== 'freelance_client_job') {
    return { ok: false, state, outcome: 'disputed', messageTH: 'ไม่พบงานฟรีแลนซ์ที่ต้องการส่งมอบ' };
  }

  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;
  const rng = createCareerRng(state);
  const roll = rng.nextInt('outcome', yearCE, `fl-deliver-${projectId}-${project.status}`, 1, 100);
  let nextState = persistCareerRng(state, rng, yearCE);

  // If already revised once, higher completion likelihood; low roll triggers revision or dispute
  const revisionThreshold = project.status === 'revision_requested' ? 12 : 25;
  if (roll <= 8) {
    const disputed: WorkProject = { ...project, status: 'disputed' };
    nextState = {
      ...nextState,
      career: { ...nextState.career, workProjects: { ...nextState.career.workProjects, [projectId]: disputed } },
    };
    return { ok: true, state: nextState, outcome: 'disputed', messageTH: 'ลูกค้าโต้แย้งผลงาน เข้าสู่สถานะข้อพิพาท' };
  }

  if (roll <= revisionThreshold) {
    const rev: WorkProject = { ...project, status: 'revision_requested' };
    nextState = {
      ...nextState,
      career: { ...nextState.career, workProjects: { ...nextState.career.workProjects, [projectId]: rev } },
    };
    return { ok: true, state: nextState, outcome: 'revision_requested', messageTH: 'ลูกค้าขอให้แก้ไขงานเพิ่มเติม' };
  }

  const remainingBalance = roundTHB(Math.max(0, project.budgetTHB - project.clientDepositTHB));
  if (remainingBalance > 0) {
    nextState = postFinanceLedger(nextState, {
      accountScope: 'bank_deposit',
      direction: 'inflow',
      category: 'freelance_final_payment',
      amountTHB: remainingBalance,
      descriptionTH: `รับชำระเงินงวดสุดท้าย: ${project.titleTH}`,
      transactionId: `TX-FL-FINAL-${projectId}`,
    });
  }

  const completed: WorkProject = {
    ...project,
    status: 'completed_archived',
    endDate: { year: yearCE, subMonth },
    lifetimeGrossRevenueTHB: project.budgetTHB,
  };
  nextState = {
    ...nextState,
    career: { ...nextState.career, workProjects: { ...nextState.career.workProjects, [projectId]: completed } },
  };

  return {
    ok: true,
    state: nextState,
    outcome: 'completed_archived',
    messageTH: `ส่งมอบงานและรับชำระคงเหลือ ${remainingBalance.toLocaleString()} บาทสำเร็จ`,
  };
}

export function applyFameDecayYearEnd(state: GameState): GameState {
  const person = getProtagonist(state);
  const yearCE = state.meta.calendarYearCE;
  const lastActive = person.fameProfile.lastActivePublicYear;

  // Decay fame if inactive in current year
  if (lastActive !== null && lastActive < yearCE) {
    return updateProtagonist(state, (p) => ({
      ...p,
      fameProfile: {
        ...p.fameProfile,
        localFame: clampStat(p.fameProfile.localFame * 0.85),
        nationalFame: clampStat(p.fameProfile.nationalFame * 0.8),
        internationalFame: clampStat(p.fameProfile.internationalFame * 0.75),
        popularity: clampStat(p.fameProfile.popularity * 0.9),
      },
    }));
  }
  return state;
}
