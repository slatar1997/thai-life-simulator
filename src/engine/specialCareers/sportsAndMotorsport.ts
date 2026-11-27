import {
  clampStat,
  roundTHB,
  type GameState,
  type LegalCase,
} from '../../domain/index.ts';
import {
  appendLifeLog,
  createCareerRng,
  getActiveCredentialCodes,
  getProtagonist,
  getSkillLevel,
  persistCareerRng,
  postFinanceLedger,
  updateProtagonist,
} from '../career/careerHelpers.ts';

export type TrainingRegime = 'balanced' | 'high_intensity' | 'recovery' | 'opponent_analysis';

export interface PersistedMatchResult {
  matchId: string;
  yearCE: number;
  subMonth: number;
  sportCode: string;
  outcome: 'win' | 'draw' | 'loss';
  prizeTHB: number;
  formAfter: number;
}

export function trainAthlete(
  state: GameState,
  regime: TrainingRegime,
): { ok: boolean; state: GameState; injured: boolean; messageTH: string } {
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;
  const rng = createCareerRng(state);

  const injuryProb = regime === 'high_intensity' ? 0.25 : regime === 'balanced' ? 0.05 : 0.01;
  const { success: injured } = rng.rollProbability(
    'health',
    yearCE,
    `athlete-train-${regime}-${subMonth}-${Object.keys(state.events.rngRecords).length}`,
    injuryProb,
  );
  let nextState = persistCareerRng(state, rng, yearCE);

  const fitnessDelta =
    regime === 'high_intensity' ? (injured ? -12 : 8) : regime === 'balanced' ? 4 : regime === 'recovery' ? 6 : 0;
  const stressDelta = regime === 'high_intensity' ? 10 : regime === 'recovery' ? -10 : 2;
  const currentForm = Number(nextState.career.specialCareerData.athleteForm ?? 65);
  const formDelta = injured ? -18 : regime === 'high_intensity' ? 10 : regime === 'opponent_analysis' ? 6 : 4;

  nextState = updateProtagonist(nextState, (p) => ({
    ...p,
    stats: {
      ...p.stats,
      health: clampStat(p.stats.health - (injured ? 12 : 0)),
    },
    secondaryStats: {
      ...p.secondaryStats,
      fitness: clampStat(p.secondaryStats.fitness + fitnessDelta),
      stress: clampStat(p.secondaryStats.stress + stressDelta),
    },
  }));

  nextState = {
    ...nextState,
    career: {
      ...nextState.career,
      specialCareerData: {
        ...nextState.career.specialCareerData,
        athleteForm: clampStat(currentForm + formDelta),
      },
    },
  };

  return {
    ok: true,
    state: nextState,
    injured,
    messageTH: injured
      ? 'เกิดอาการบาดเจ็บระหว่างฝึกซ้อมหนัก ต้องพักฟื้นสภาพร่างกาย'
      : `ฝึกซ้อมรูปแบบ ${regime} สำเร็จ ฟอร์มการเล่นดีขึ้น`,
  };
}

export function playPersistedSportsMatch(params: {
  state: GameState;
  matchId: string;
  sportCode: string;
  opponentStrength: number;
  prizeOnWinTHB: number;
}): { ok: boolean; state: GameState; result?: PersistedMatchResult; messageTH: string } {
  const { state, matchId, sportCode, opponentStrength, prizeOnWinTHB } = params;
  const existingHistory =
    (state.career.specialCareerData.matchHistory as PersistedMatchResult[] | undefined) ?? [];

  // Anti-reroll persistence: return existing match result if already played
  const alreadyPlayed = existingHistory.find((m) => m.matchId === matchId);
  if (alreadyPlayed) {
    return {
      ok: true,
      state,
      result: alreadyPlayed,
      messageTH: `ผลการแข่งขัน ${matchId} ถูกบันทึกไว้แล้ว (${alreadyPlayed.outcome})`,
    };
  }

  if (!Number.isFinite(prizeOnWinTHB) || prizeOnWinTHB < 0) {
    return { ok: false, state, messageTH: 'เงินรางวัลต้องไม่ติดลบ' };
  }

  const person = getProtagonist(state);
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;

  // Combat sports readiness check (non-graphic)
  if ((sportCode === 'C23-03' || sportCode === 'C23-04') && person.stats.health < 45) {
    return {
      ok: false,
      state,
      messageTH: 'ไม่ผ่านเกณฑ์ความพร้อมและตรวจร่างกายก่อนขึ้นชกตามกติกา',
    };
  }

  const rng = createCareerRng(state);
  const sportsSkill = getSkillLevel(state, 'sports');
  const form = Number(state.career.specialCareerData.athleteForm ?? 65);
  const playerPower = 0.45 * sportsSkill + 0.35 * person.secondaryStats.fitness + 0.2 * form;

  const luckRoll = rng.nextInt('outcome', yearCE, `match-${matchId}`, -15, 15);
  const diff = playerPower + luckRoll - clampStat(opponentStrength);
  const outcome: PersistedMatchResult['outcome'] = diff >= 6 ? 'win' : diff <= -6 ? 'loss' : 'draw';
  const prizeTHB = outcome === 'win' ? roundTHB(prizeOnWinTHB) : outcome === 'draw' ? roundTHB(prizeOnWinTHB * 0.25) : 0;
  const formAfter = clampStat(form + (outcome === 'win' ? 6 : outcome === 'loss' ? -5 : 1));

  const result: PersistedMatchResult = {
    matchId,
    yearCE,
    subMonth,
    sportCode,
    outcome,
    prizeTHB,
    formAfter,
  };

  let nextState = persistCareerRng(state, rng, yearCE);
  if (prizeTHB > 0) {
    nextState = postFinanceLedger(nextState, {
      accountScope: 'bank_deposit',
      direction: 'inflow',
      category: 'sports_prize',
      amountTHB: prizeTHB,
      descriptionTH: `เงินรางวัลการแข่งขัน (${matchId})`,
      transactionId: `TX-MATCH-${matchId}`,
    });
  }

  nextState = {
    ...nextState,
    career: {
      ...nextState.career,
      specialCareerData: {
        ...nextState.career.specialCareerData,
        athleteForm: formAfter,
        matchHistory: [...existingHistory, result],
      },
    },
  };
  nextState = appendLifeLog(nextState, 'sports', `ผลการแข่งขัน ${sportCode}: ${outcome.toUpperCase()}`);

  return { ok: true, state: nextState, result, messageTH: `ผลการแข่งขัน: ${outcome}` };
}

export function executeClubManagerTransfer(params: {
  state: GameState;
  employerId: string;
  transferFeeTHB: number;
  playerNameTH: string;
}): { ok: boolean; state: GameState; messageTH: string } {
  const { state, employerId, transferFeeTHB, playerNameTH } = params;
  if (!Number.isFinite(transferFeeTHB) || transferFeeTHB <= 0) {
    return { ok: false, state, messageTH: 'ค่าธรรมเนียมย้ายตัวต้องมากกว่า 0 บาท' };
  }
  const employer = state.career.employers[employerId];
  if (!employer) {
    return { ok: false, state, messageTH: 'ไม่พบข้อมูลสโมสรกีฬา' };
  }

  const clubBalance = employer.dedicatedLedgerBalanceTHB ?? 0;
  if (transferFeeTHB > clubBalance) {
    return {
      ok: false,
      state,
      messageTH: `งบประมาณสโมสรไม่เพียงพอ (${clubBalance.toLocaleString()} / ${transferFeeTHB.toLocaleString()} บาท) — ห้ามใช้เงินส่วนตัวแทนบัญชีสโมสร`,
    };
  }

  const nextBalance = roundTHB(clubBalance - transferFeeTHB);
  let nextState: GameState = {
    ...state,
    career: {
      ...state.career,
      employers: {
        ...state.career.employers,
        [employerId]: {
          ...employer,
          dedicatedLedgerBalanceTHB: nextBalance,
        },
      },
    },
  };

  // Post strictly to 'club_or_public' scope — personal cashTHB and bankBalanceTHB remain untouched!
  nextState = postFinanceLedger(nextState, {
    accountScope: 'club_or_public',
    direction: 'outflow',
    category: 'club_player_transfer',
    amountTHB: transferFeeTHB,
    descriptionTH: `สโมสร ${employer.nameTH} ซื้อตัวนักกีฬา ${playerNameTH}`,
    transactionId: `TX-CLUB-TRANSFER-${state.meta.calendarYearCE}-${state.meta.subMonth}-${nextState.finance.ledger.length}`,
    explicitBalanceAfterTHB: nextBalance,
  });

  return {
    ok: true,
    state: nextState,
    messageTH: `ปิดดีลย้ายตัว ${playerNameTH} สำเร็จผ่านบัญชีสโมสร (คงเหลือ ${nextBalance.toLocaleString()} บาท)`,
  };
}

export function runClosedCircuitRace(params: {
  state: GameState;
  raceId: string;
  carCondition: number;
  riskPolicy: 'conservative' | 'balanced' | 'aggressive';
  prizePoolTHB: number;
}): { ok: boolean; state: GameState; position?: number; messageTH: string } {
  const { state, raceId, carCondition, riskPolicy, prizePoolTHB } = params;
  if (!Number.isFinite(prizePoolTHB) || prizePoolTHB < 0) {
    return { ok: false, state, messageTH: 'เงินรางวัลการแข่งขันต้องไม่ติดลบ' };
  }
  const yearCE = state.meta.calendarYearCE;
  const activeCreds = getActiveCredentialCodes(state, yearCE);
  if (!activeCreds.has('LIC_RACE_CIRCUIT')) {
    return { ok: false, state, messageTH: 'ต้องมีใบอนุญาตนักแข่งรถในสนามปิด (LIC_RACE_CIRCUIT)' };
  }

  const existing = (state.career.specialCareerData.raceResults as Record<string, number> | undefined) ?? {};
  if (existing[raceId] !== undefined) {
    return {
      ok: true,
      state,
      position: existing[raceId],
      messageTH: `ผลการแข่งขัน ${raceId} บันทึกไว้แล้ว (อันดับที่ ${existing[raceId]})`,
    };
  }

  const rng = createCareerRng(state);
  const drivingSkill = getSkillLevel(state, 'driving');
  const riskBonus = riskPolicy === 'aggressive' ? 10 : riskPolicy === 'balanced' ? 4 : 0;
  const raceRoll = rng.nextInt('outcome', yearCE, `race-${raceId}`, 25, 95);
  const perfScore = clampStat(0.45 * drivingSkill + 0.3 * carCondition + 0.25 * raceRoll + riskBonus);
  const position = Math.max(1, Math.min(20, Math.round(21 - perfScore / 5)));

  const prize = position === 1 ? prizePoolTHB : position <= 3 ? roundTHB(prizePoolTHB * 0.4) : 0;
  let nextState = persistCareerRng(state, rng, yearCE);

  if (prize > 0) {
    nextState = postFinanceLedger(nextState, {
      accountScope: 'bank_deposit',
      direction: 'inflow',
      category: 'motorsport_prize',
      amountTHB: prize,
      descriptionTH: `เงินรางวัลแข่งขันสนามปิดอันดับที่ ${position} (${raceId})`,
      transactionId: `TX-RACE-${raceId}`,
    });
  }

  nextState = {
    ...nextState,
    career: {
      ...nextState.career,
      specialCareerData: {
        ...nextState.career.specialCareerData,
        raceResults: { ...existing, [raceId]: position },
      },
    },
  };
  nextState = appendLifeLog(nextState, 'motorsport', `แข่งรถสนามปิด ${raceId} จบอันดับที่ ${position}`);

  return { ok: true, state: nextState, position, messageTH: `จบการแข่งขันอันดับที่ ${position}` };
}

export function resolveIllegalStreetRacingPenalty(state: GameState): GameState {
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;
  const caseId = `CASE-RACE-${yearCE}-${subMonth}-${Object.keys(state.law.cases).length + 1}`;
  const legalCase: LegalCase = {
    id: caseId,
    version: 1,
    status: 'charged_or_filed',
    startDate: { year: yearCE, subMonth },
    endDate: null,
    ownerId: state.protagonistId,
    caseCategory: 'criminal',
    titleTH: 'คดีแข่งรถในทางสาธารณะโดยผิดกฎหมาย',
    fineOrDamagesTHB: 30000,
    sentenceMonths: 0,
    monthsServed: 0,
  };

  let nextState: GameState = {
    ...state,
    law: {
      ...state.law,
      cases: { ...state.law.cases, [caseId]: legalCase },
      criminalRecordCodes: state.law.criminalRecordCodes.includes('traffic_felony')
        ? state.law.criminalRecordCodes
        : [...state.law.criminalRecordCodes, 'traffic_felony'],
    },
  };
  nextState = updateProtagonist(nextState, (p) => ({
    ...p,
    stats: { ...p.stats, health: clampStat(p.stats.health - 15) },
  }));
  return appendLifeLog(nextState, 'law', 'ได้รับบาดเจ็บและถูกดำเนินคดีจากเหตุแข่งรถบนถนนสาธารณะ');
}
