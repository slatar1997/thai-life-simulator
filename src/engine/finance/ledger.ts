import {
  GameState,
  LedgerEntry,
  LifestyleTier,
  roundTHB,
} from '../../domain/index.ts';
import { getThaiProvinceOrDefault } from '../core/index.ts';

export type LedgerAccountScope = LedgerEntry['accountScope'];
export type LedgerDirection = LedgerEntry['direction'];

export interface PostLedgerParams {
  transactionId: string;
  ownerId?: string;
  yearCE: number;
  subMonth: number;
  accountScope: LedgerAccountScope;
  direction: LedgerDirection;
  category: string;
  amountTHB: number;
  descriptionTH: string;
  allowNegativeBalance?: boolean;
  /** Optional businessId when accountScope === 'business_cash' */
  businessId?: string;
}

export interface PostLedgerResult {
  ok: boolean;
  state: GameState;
  duplicate?: boolean;
  errorCode?: 'INVALID_AMOUNT' | 'INSUFFICIENT_FUNDS';
  entry?: LedgerEntry;
}

export function postLedgerTransaction(
  state: GameState,
  params: PostLedgerParams,
): PostLedgerResult {
  const amount = roundTHB(params.amountTHB);
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, state, errorCode: 'INVALID_AMOUNT' };
  }

  // Idempotency: duplicate transactionId is a no-op
  const existing = state.finance.ledger.find(
    (e) =>
      e.transactionId === params.transactionId &&
      e.accountScope === params.accountScope &&
      e.direction === params.direction &&
      e.status === 'posted',
  );
  if (existing) {
    return { ok: true, state, duplicate: true, entry: existing };
  }

  const ownerId = params.ownerId ?? state.protagonistId;
  let nextCash = state.finance.cashTHB;
  let nextBank = state.finance.bankBalanceTHB;
  let nextBusinesses = state.ventures.businesses;
  let balanceAfter = 0;

  if (params.accountScope === 'personal_cash') {
    const delta = params.direction === 'inflow' ? amount : -amount;
    const candidate = roundTHB(nextCash + delta);
    if (candidate < 0 && !params.allowNegativeBalance) {
      return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS' };
    }
    nextCash = candidate;
    balanceAfter = nextCash;
  } else if (params.accountScope === 'bank_deposit') {
    const delta = params.direction === 'inflow' ? amount : -amount;
    const candidate = roundTHB(nextBank + delta);
    if (candidate < 0 && !params.allowNegativeBalance) {
      return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS' };
    }
    nextBank = candidate;
    balanceAfter = nextBank;
  } else if (params.accountScope === 'business_cash' && params.businessId) {
    const biz = state.ventures.businesses[params.businessId];
    if (biz) {
      const delta = params.direction === 'inflow' ? amount : -amount;
      const candidate = roundTHB(biz.corporateCashTHB + delta);
      if (candidate < 0 && !params.allowNegativeBalance) {
        return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS' };
      }
      balanceAfter = candidate;
      nextBusinesses = {
        ...state.ventures.businesses,
        [biz.id]: {
          ...biz,
          corporateCashTHB: candidate,
        },
      };
    }
  } else {
    // 'investment' or 'club_or_public': tracked in ledger without touching personal cash
    balanceAfter = amount;
  }

  const entry: LedgerEntry = {
    id: `led_${params.transactionId}_${params.accountScope}_${params.direction}`,
    version: 1,
    status: 'posted',
    startDate: { year: params.yearCE, subMonth: params.subMonth },
    endDate: null,
    ownerId,
    yearCE: params.yearCE,
    subMonth: params.subMonth,
    accountScope: params.accountScope,
    direction: params.direction,
    category: params.category,
    amountTHB: amount,
    balanceAfterTHB: balanceAfter,
    descriptionTH: params.descriptionTH,
    transactionId: params.transactionId,
  };

  return {
    ok: true,
    entry,
    state: {
      ...state,
      finance: {
        ...state.finance,
        cashTHB: nextCash,
        bankBalanceTHB: nextBank,
        ledger: [...state.finance.ledger, entry],
      },
      ventures:
        nextBusinesses === state.ventures.businesses
          ? state.ventures
          : { ...state.ventures, businesses: nextBusinesses },
    },
  };
}


/**
 * หักเงินจากบัญชีธนาคาร (bank_deposit) ก่อน หากไม่พอจึงหักส่วนที่เหลือจากเงินสด (personal_cash)
 */
export function deductBankFirst(
  state: GameState,
  params: Omit<PostLedgerParams, 'accountScope' | 'direction'>,
): PostLedgerResult {
  const amount = roundTHB(params.amountTHB);
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, state, errorCode: 'INVALID_AMOUNT' };
  }
  if (amount === 0) {
    return { ok: true, state };
  }
  const availBank = Math.max(0, state.finance.bankBalanceTHB);
  const availCash = Math.max(0, state.finance.cashTHB);
  if (roundTHB(availBank + availCash) < amount && !params.allowNegativeBalance) {
    return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS' };
  }

  if (availBank >= amount) {
    return postLedgerTransaction(state, {
      ...params,
      accountScope: 'bank_deposit',
      direction: 'outflow',
      amountTHB: amount,
    });
  }

  let nextState = state;
  let lastEntry: LedgerEntry | undefined;
  if (availBank > 0) {
    const bankRes = postLedgerTransaction(nextState, {
      ...params,
      transactionId: `${params.transactionId}_bank`,
      accountScope: 'bank_deposit',
      direction: 'outflow',
      amountTHB: availBank,
      descriptionTH: `${params.descriptionTH} (หักบัญชีธนาคาร)`,
    });
    if (!bankRes.ok) return bankRes;
    nextState = bankRes.state;
    lastEntry = bankRes.entry;
  }

  const cashPart = roundTHB(amount - availBank);
  if (cashPart > 0) {
    const cashRes = postLedgerTransaction(nextState, {
      ...params,
      transactionId: availBank > 0 ? `${params.transactionId}_cash` : params.transactionId,
      accountScope: 'personal_cash',
      direction: 'outflow',
      amountTHB: cashPart,
    });
    if (!cashRes.ok) return cashRes;
    nextState = cashRes.state;
    lastEntry = cashRes.entry;
  }

  return { ok: true, state: nextState, entry: lastEntry };
}

export function transferBetweenAccounts(
  state: GameState,
  params: {
    transactionId: string;
    fromScope: 'personal_cash' | 'bank_deposit';
    toScope: 'personal_cash' | 'bank_deposit';
    amountTHB: number;
    descriptionTH: string;
  },
): PostLedgerResult {
  if (params.fromScope === params.toScope) {
    return { ok: true, state };
  }
  const outRes = postLedgerTransaction(state, {
    transactionId: params.transactionId,
    yearCE: state.meta.calendarYearCE,
    subMonth: state.meta.subMonth,
    accountScope: params.fromScope,
    direction: 'outflow',
    category: 'internal_transfer',
    amountTHB: params.amountTHB,
    descriptionTH: params.descriptionTH,
  });
  if (!outRes.ok) return outRes;

  return postLedgerTransaction(outRes.state, {
    transactionId: params.transactionId,
    yearCE: state.meta.calendarYearCE,
    subMonth: state.meta.subMonth,
    accountScope: params.toScope,
    direction: 'inflow',
    category: 'internal_transfer',
    amountTHB: params.amountTHB,
    descriptionTH: params.descriptionTH,
  });
}

export function computeNetWorth(state: GameState): number {
  let assetTotal = 0;
  for (const asset of Object.values(state.finance.assets)) {
    if (asset.status === 'owned' || asset.status === 'mortgaged' || asset.status === 'listed_for_sale') {
      assetTotal += asset.currentMarketValueTHB;
    }
  }
  let liabilityTotal = 0;
  for (const liab of Object.values(state.finance.liabilities)) {
    if (liab.status === 'active' || liab.status === 'restructured' || liab.status === 'defaulted') {
      liabilityTotal += liab.remainingBalanceTHB;
    }
  }
  return roundTHB(state.finance.cashTHB + state.finance.bankBalanceTHB + assetTotal - liabilityTotal);
}

export function computeAnnualCashFlowSummary(
  state: GameState,
  yearCE: number,
  accountScope: LedgerAccountScope = 'personal_cash',
): { inflowsTHB: number; outflowsTHB: number; netChangeTHB: number; taxableIncomeTHB: number } {
  let inflowsTHB = 0;
  let outflowsTHB = 0;
  let taxableIncomeTHB = 0;

  const TAXABLE_CATEGORIES = new Set([
    'salary',
    'salary_income',
    'wage',
    'bonus',
    'business_dividend',
    'rental_income',
    'freelance_income',
  ]);

  for (const entry of state.finance.ledger) {
    if (entry.status !== 'posted' || entry.yearCE !== yearCE) continue;
    if (entry.accountScope === accountScope) {
      if (entry.direction === 'inflow') {
        inflowsTHB += entry.amountTHB;
      } else {
        outflowsTHB += entry.amountTHB;
      }
    }
    if (
      entry.direction === 'inflow' &&
      (entry.accountScope === 'personal_cash' || entry.accountScope === 'bank_deposit') &&
      TAXABLE_CATEGORIES.has(entry.category)
    ) {
      taxableIncomeTHB += entry.amountTHB;
    }
  }

  return {
    inflowsTHB: roundTHB(inflowsTHB),
    outflowsTHB: roundTHB(outflowsTHB),
    netChangeTHB: roundTHB(inflowsTHB - outflowsTHB),
    taxableIncomeTHB: roundTHB(taxableIncomeTHB),
  };
}

export const LIFESTYLE_COL_MULTIPLIER: Record<LifestyleTier, number> = {
  frugal: 0.7,
  normal: 1.0,
  lavish: 1.85,
};

export const BASE_MONTHLY_COL_THB = 6500;

export function computeMonthlyCOL(state: GameState, lifestyleOverride?: LifestyleTier): number {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist) return 0;

  const hh = protagonist.householdId ? state.households[protagonist.householdId] : undefined;
  const lifestyle: LifestyleTier = lifestyleOverride ?? hh?.lifestyleTier ?? 'normal';
  const province = getThaiProvinceOrDefault(state.world.currentLocationId);
  const cpi = state.world.market?.cumulativeCpiIndex ?? 1.0;

  // Count minor dependents in protagonist's household if protagonist is a head
  let dependentCount = 0;
  if (hh && hh.headPersonIds.includes(protagonist.id)) {
    for (const memberId of hh.memberPersonIds) {
      if (memberId === protagonist.id) continue;
      const member = state.people[memberId];
      if (member && member.isAlive && member.age < 18) {
        dependentCount += 1;
      }
    }
  }

  // Minors or students still living with guardians (not household head) have basic COL covered by family
  const livingWithGuardians = Boolean(hh && !hh.headPersonIds.includes(protagonist.id));
  const isStudying = state.education.enrolledProgramIds.length > 0;
  if (livingWithGuardians && (protagonist.age < 18 || isStudying)) {
    return 0;
  }

  const raw =
    province.costOfLivingMultiplier *
    BASE_MONTHLY_COL_THB *
    LIFESTYLE_COL_MULTIPLIER[lifestyle] *
    (1 + 0.35 * dependentCount) *
    cpi;

  return roundTHB(raw);
}
