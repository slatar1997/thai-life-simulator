import {
  BUDDHIST_ERA_OFFSET,
  fromBuddhistEraYear,
  getLifeStageFromAge,
  toBuddhistEraYear,
} from '../../domain/index.ts';
import type { GameState, LifeStage, RuleSet } from '../../domain/index.ts';

export const SUB_MONTHS_PER_YEAR = 12;
export const DEFAULT_ANNUAL_TIME_POINTS = 12;

export type AgeBracketId = LifeStage;

export function getAgeBracket(age: number): AgeBracketId {
  return getLifeStageFromAge(age);
}

export type LegalAgeDomain =
  | 'part_time_work'
  | 'full_time_work'
  | 'motorcycle_license'
  | 'car_license'
  | 'marriage_with_consent'
  | 'marriage_independent'
  | 'lottery'
  | 'casino'
  | 'elective_surgery'
  | 'criminal_responsibility'
  | 'standard_retirement'
  | 'civil_service_retirement'
  | 'conscription'
  | 'voting';

export function getLegalAgeThreshold(ruleSet: RuleSet, domain: LegalAgeDomain): number {
  switch (domain) {
    case 'part_time_work':
      return ruleSet.legalAges.partTimeWorkMinAge;
    case 'full_time_work':
      return ruleSet.legalAges.fullTimeWorkMinAge;
    case 'motorcycle_license':
      return ruleSet.legalAges.motorcycleLicenseMinAge;
    case 'car_license':
      return ruleSet.legalAges.carLicenseMinAge;
    case 'marriage_with_consent':
      return ruleSet.legalAges.marriageWithParentalConsentMinAge;
    case 'marriage_independent':
      return ruleSet.legalAges.marriageIndependentMinAge;
    case 'lottery':
      return ruleSet.legalAges.lotteryPurchaseMinAge;
    case 'casino':
      return ruleSet.legalAges.casinoEntryMinAge;
    case 'elective_surgery':
      return ruleSet.legalAges.electiveSurgeryConsentMinAge;
    case 'criminal_responsibility':
      return ruleSet.legalAges.criminalResponsibilityMinAge;
    case 'standard_retirement':
      return ruleSet.legalAges.standardRetirementAge;
    case 'civil_service_retirement':
      return ruleSet.legalAges.civilServiceRetirementAge;
    case 'conscription':
      return ruleSet.conscriptionPolicy.draftAge;
    case 'voting':
      return 18;
  }
}

export function formatCalendarYear(
  yearCE: number,
  style: 'BE' | 'CE' | 'BE_AND_CE' = 'BE',
): string {
  const yearBE = toBuddhistEraYear(yearCE);
  if (style === 'CE') return `ค.ศ. ${yearCE}`;
  if (style === 'BE_AND_CE') return `พ.ศ. ${yearBE} (ค.ศ. ${yearCE})`;
  return `พ.ศ. ${yearBE}`;
}

export function computeCharacterAge(calendarYearCE: number, birthYearCE: number): number {
  return Math.max(0, calendarYearCE - birthYearCE);
}

export interface SubMonthSpan {
  startYearCE: number;
  startMonth: number;
  endYearCE?: number | null;
  endMonth?: number | null;
}

export function computeEligibleSubMonths(
  span: SubMonthSpan,
  targetYearCE: number,
  cutoffMonth?: number,
): { eligibleMonths: number[]; proRataFraction: number } {
  const maxMonth = cutoffMonth !== undefined ? Math.min(12, Math.max(0, cutoffMonth)) : 12;
  if (maxMonth <= 0) {
    return { eligibleMonths: [], proRataFraction: 0 };
  }
  if (targetYearCE < span.startYearCE) {
    return { eligibleMonths: [], proRataFraction: 0 };
  }
  if (span.endYearCE !== undefined && span.endYearCE !== null && targetYearCE > span.endYearCE) {
    return { eligibleMonths: [], proRataFraction: 0 };
  }

  const startM = targetYearCE === span.startYearCE ? Math.max(1, Math.min(12, span.startMonth)) : 1;
  const endM =
    span.endYearCE !== undefined && span.endYearCE !== null && targetYearCE === span.endYearCE
      ? Math.max(1, Math.min(maxMonth, span.endMonth ?? 12))
      : maxMonth;

  if (endM < startM) {
    return { eligibleMonths: [], proRataFraction: 0 };
  }

  const eligibleMonths: number[] = [];
  for (let m = startM; m <= endM; m += 1) {
    eligibleMonths.push(m);
  }
  return {
    eligibleMonths,
    proRataFraction: eligibleMonths.length / SUB_MONTHS_PER_YEAR,
  };
}

export function spendTimePoints(
  state: GameState,
  cost: number,
): { ok: boolean; state: GameState; errorCode?: string } {
  if (cost <= 0) {
    return { ok: true, state };
  }
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, errorCode: 'PROTAGONIST_DECEASED' };
  }
  if (state.meta.turnLock !== null) {
    return { ok: false, state, errorCode: 'TURN_LOCKED' };
  }
  const hasBlockingEvent = Object.values(state.events.instances).some(
    (ev) => ev.status === 'displayed' || ev.status === 'awaiting_choice' || ev.status === 'processing',
  );
  if (hasBlockingEvent) {
    return { ok: false, state, errorCode: 'PENDING_EVENT' };
  }
  if (state.meta.remainingTimePoints < cost) {
    return { ok: false, state, errorCode: 'INSUFFICIENT_TIME_POINTS' };
  }

  return {
    ok: true,
    state: {
      ...state,
      meta: {
        ...state.meta,
        remainingTimePoints: state.meta.remainingTimePoints - cost,
      },
    },
  };
}

export function resetAnnualTimePoints(state: GameState, budget = DEFAULT_ANNUAL_TIME_POINTS): GameState {
  return {
    ...state,
    meta: {
      ...state.meta,
      remainingTimePoints: Math.max(0, Math.min(24, budget)),
    },
  };
}

export { BUDDHIST_ERA_OFFSET, toBuddhistEraYear, fromBuddhistEraYear };
