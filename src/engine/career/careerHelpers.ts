import {
  clampStat,
  roundTHB,
  type EducationLevel,
  type GameState,
  type LedgerEntry,
  type Person,
  type RuleSet,
} from '../../domain/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';
import { DEFAULT_TH_RULESET, getThaiProvinceOrDefault } from '../core/index.ts';

export const EDUCATION_LEVEL_ORDER: Record<EducationLevel, number> = {
  preschool: 0,
  non_formal_nfe: 3,
  primary: 1,
  lower_secondary: 2,
  upper_secondary: 3,
  vocational_cert_pwc: 4,
  vocational_diploma_pws: 5,
  bachelor: 6,
  master: 7,
  doctorate: 8,
};

export function createCareerRng(state: GameState): SeededRNGEngine {
  return SeededRNGEngine.fromSerialized({
    lifeId: state.meta.saveId,
    lifeSeed: state.meta.lifeSeed,
    rngVersion: 'tls-rng-v1',
    ruleSetVersion: state.world.ruleSetId,
    streamCursors: state.events.rngCursors,
    records: state.events.rngRecords,
  });
}

export function persistCareerRng(state: GameState, rng: SeededRNGEngine, yearCE: number): GameState {
  const serialized = rng.serialize(10, yearCE);
  return {
    ...state,
    events: {
      ...state.events,
      rngRecords: serialized.records,
      rngCursors: serialized.streamCursors,
    },
  };
}

export function getActiveRuleSet(state: GameState): RuleSet {
  // Currently DEFAULT_TH_RULESET is the authoritative baseline Thai ruleset
  if (state.world.ruleSetId === DEFAULT_TH_RULESET.id) {
    return DEFAULT_TH_RULESET;
  }
  return DEFAULT_TH_RULESET;
}

export function getProtagonist(state: GameState): Person {
  const person = state.people[state.protagonistId];
  if (!person) {
    throw new Error(`Protagonist ${state.protagonistId} not found in GameState`);
  }
  return person;
}

export function updateProtagonist(state: GameState, updater: (p: Person) => Person): GameState {
  const person = getProtagonist(state);
  return {
    ...state,
    people: {
      ...state.people,
      [person.id]: updater(person),
    },
  };
}

export function appendLifeLog(
  state: GameState,
  category: string,
  textTH: string,
  subMonth = state.meta.subMonth,
): GameState {
  const person = getProtagonist(state);
  const id = `LOG-${state.meta.calendarYearCE}-${subMonth}-${state.dynasty.lifeLog.length + 1}`;
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      lifeLog: [
        ...state.dynasty.lifeLog,
        {
          id,
          yearCE: state.meta.calendarYearCE,
          subMonth,
          age: person.age,
          category,
          textTH,
        },
      ],
    },
  };
}

export function postFinanceLedger(
  state: GameState,
  params: {
    accountScope: LedgerEntry['accountScope'];
    direction: 'inflow' | 'outflow';
    category: string;
    amountTHB: number;
    descriptionTH: string;
    transactionId: string;
    subMonth?: number;
    explicitBalanceAfterTHB?: number;
  },
): GameState {
  const amount = roundTHB(Math.max(0, params.amountTHB));
  if (amount <= 0) return state;

  // Idempotency guard
  if (
    state.finance.ledger.some(
      (e) =>
        e.transactionId === params.transactionId ||
        e.transactionId === `${params.transactionId}-part1` ||
        e.transactionId === `${params.transactionId}-part2`,
    )
  ) {
    return state;
  }

  const subMonth = params.subMonth ?? state.meta.subMonth;

  if (
    params.direction === 'outflow' &&
    (params.accountScope === 'personal_cash' || params.accountScope === 'bank_deposit')
  ) {
    const availCash = Math.max(0, state.finance.cashTHB);
    const availBank = Math.max(0, state.finance.bankBalanceTHB);
    if (roundTHB(availCash + availBank) < amount) {
      return state;
    }

    const primaryAvail = params.accountScope === 'personal_cash' ? availCash : availBank;
    if (primaryAvail < amount) {
      const otherScope: LedgerEntry['accountScope'] =
        params.accountScope === 'personal_cash' ? 'bank_deposit' : 'personal_cash';
      const firstPart = roundTHB(primaryAvail);
      const secondPart = roundTHB(amount - firstPart);
      let splitState = state;
      if (firstPart > 0) {
        splitState = postFinanceLedger(splitState, {
          ...params,
          accountScope: params.accountScope,
          amountTHB: firstPart,
          transactionId: `${params.transactionId}-part1`,
        });
      }
      if (secondPart > 0) {
        splitState = postFinanceLedger(splitState, {
          ...params,
          accountScope: otherScope,
          amountTHB: secondPart,
          transactionId: `${params.transactionId}-part2`,
        });
      }
      return splitState;
    }
  }

  let nextCash = state.finance.cashTHB;
  let nextBank = state.finance.bankBalanceTHB;
  let balanceAfter = params.explicitBalanceAfterTHB ?? 0;

  if (params.accountScope === 'personal_cash') {
    nextCash = roundTHB(params.direction === 'inflow' ? nextCash + amount : nextCash - amount);
    balanceAfter = nextCash;
  } else if (params.accountScope === 'bank_deposit') {
    nextBank = roundTHB(params.direction === 'inflow' ? nextBank + amount : nextBank - amount);
    balanceAfter = nextBank;
  }

  const entry: LedgerEntry = {
    id: `LED-${state.meta.calendarYearCE}-${subMonth}-${state.finance.ledger.length + 1}`,
    version: 1,
    status: 'posted',
    startDate: { year: state.meta.calendarYearCE, subMonth },
    endDate: null,
    ownerId: state.protagonistId,
    yearCE: state.meta.calendarYearCE,
    subMonth,
    accountScope: params.accountScope,
    direction: params.direction,
    category: params.category,
    amountTHB: amount,
    balanceAfterTHB: balanceAfter,
    descriptionTH: params.descriptionTH,
    transactionId: params.transactionId,
  };

  return {
    ...state,
    finance: {
      ...state.finance,
      cashTHB: nextCash,
      bankBalanceTHB: nextBank,
      ledger: [...state.finance.ledger, entry],
    },
  };
}

export function getSkillLevel(state: GameState, skillCode: string): number {
  const direct = state.skills[skillCode];
  if (direct) return direct.level;
  const prefixed = state.skills[`skill-${skillCode}`];
  if (prefixed) return prefixed.level;
  for (const s of Object.values(state.skills)) {
    if (s.skillCode === skillCode) return s.level;
  }
  return 0;
}

export function getHighestEducationRank(state: GameState): {
  highestRank: number;
  levels: Set<EducationLevel>;
  majors: Set<string>;
} {
  const levels = new Set<EducationLevel>();
  const majors = new Set<string>();
  let highestRank = 0;

  for (const cred of Object.values(state.education.credentials)) {
    if (cred.status !== 'active') continue;
    if (cred.educationLevel) {
      levels.add(cred.educationLevel);
      const rank = EDUCATION_LEVEL_ORDER[cred.educationLevel] ?? 0;
      if (rank > highestRank) highestRank = rank;
    }
    if (cred.majorId) {
      majors.add(cred.majorId);
    }
  }

  return { highestRank, levels, majors };
}

export function getActiveCredentialCodes(state: GameState, yearCE: number): Set<string> {
  const codes = new Set<string>();
  for (const cred of Object.values(state.education.credentials)) {
    if (cred.status !== 'active') continue;
    if (cred.endDate && cred.endDate.year < yearCE) continue;
    codes.add(cred.code);
  }
  return codes;
}

export function getProvinceMarketMultiplier(state: GameState): number {
  const loc = getThaiProvinceOrDefault(state.world.currentLocationId);
  return loc.wageMarketMultiplier;
}

export function applyStressDelta(person: Person, delta: number): Person {
  return {
    ...person,
    secondaryStats: {
      ...person.secondaryStats,
      stress: clampStat(person.secondaryStats.stress + delta),
    },
  };
}
