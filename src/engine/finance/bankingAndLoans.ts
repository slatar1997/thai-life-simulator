import {
  clampStat,
  GameState,
  Liability,
  roundTHB,
} from '../../domain/index.ts';
import { LOAN_BY_TYPE } from '../../data/assets/index.ts';
import { computeNetWorth, postLedgerTransaction } from './ledger.ts';

export function adjustCreditScore(currentScore: number, delta: number): number {
  return Math.round(clampStat(currentScore + delta, 300, 900));
}

export function computeMonthlyAnnuityPayment(
  principalTHB: number,
  annualRate: number,
  termMonths: number,
): number {
  if (principalTHB <= 0 || termMonths <= 0) return 0;
  const r = annualRate / 12;
  if (r <= 0) return roundTHB(principalTHB / termMonths);
  const factor = Math.pow(1 + r, termMonths);
  return roundTHB((principalTHB * r * factor) / (factor - 1));
}

export function getExistingMonthlyDebtService(state: GameState): number {
  let total = 0;
  for (const liab of Object.values(state.finance.liabilities)) {
    if (liab.status === 'active' || liab.status === 'restructured') {
      total += liab.monthlyPaymentTHB;
    }
  }
  return roundTHB(total);
}

export interface LoanApplicationParams {
  liabilityType: Liability['liabilityType'];
  principalTHB: number;
  termMonths: number;
  lenderNameTH?: string;
  annualInterestRateOverride?: number;
  collateralAssetValueTHB?: number;
  monthlyIncomeTHB?: number;
  /** Student loan or court fine bypass formal underwriting */
  bypassFormalUnderwriting?: boolean;
}

export interface LoanOriginationResult {
  ok: boolean;
  state: GameState;
  liability?: Liability;
  errorCode?: string;
  messageTH?: string;
}

export function originateLoan(
  state: GameState,
  params: LoanApplicationParams,
): LoanOriginationResult {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, errorCode: 'PROTAGONIST_DECEASED', messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }

  const principal = roundTHB(params.principalTHB);
  if (principal <= 0) {
    return { ok: false, state, errorCode: 'INVALID_AMOUNT', messageTH: 'วงเงินกู้ต้องมากกว่า 0 บาท' };
  }

  const product = LOAN_BY_TYPE.get(params.liabilityType);
  const rate = params.annualInterestRateOverride ?? product?.annualInterestRate ?? 0.15;
  const monthlyPayment =
    params.liabilityType === 'tenant_security_deposit'
      ? 0
      : computeMonthlyAnnuityPayment(principal, rate, params.termMonths);

  const isFormal = product?.isFormal ?? true;
  if (
    isFormal &&
    !params.bypassFormalUnderwriting &&
    params.liabilityType !== 'student_loan_slf' &&
    params.liabilityType !== 'court_fine_or_restitution' &&
    params.liabilityType !== 'tenant_security_deposit'
  ) {
    if (state.finance.isBankrupt) {
      return {
        ok: false,
        state,
        errorCode: 'BANKRUPTCY_BARRED',
        messageTH: 'อยู่ระหว่างสถานะล้มละลาย ไม่สามารถขอสินเชื่อในระบบได้',
      };
    }
    if (protagonist.age < 20) {
      return {
        ok: false,
        state,
        errorCode: 'UNDERAGE_BORROWER',
        messageTH: 'ต้องมีอายุ 20 ปีขึ้นไปจึงจะขอสินเชื่อในระบบได้',
      };
    }
    const minScore = product?.minCreditScore ?? 580;
    if (state.finance.creditScore < minScore) {
      return {
        ok: false,
        state,
        errorCode: 'LOW_CREDIT_SCORE',
        messageTH: `คะแนนเครดิต (${state.finance.creditScore}) ต่ำกว่าเกณฑ์ขั้นต่ำ (${minScore})`,
      };
    }
    if (params.collateralAssetValueTHB !== undefined && product) {
      if (principal > params.collateralAssetValueTHB * product.maxLtvRatio) {
        return {
          ok: false,
          state,
          errorCode: 'LTV_EXCEEDED',
          messageTH: 'วงเงินกู้เกินสัดส่วนมูลค่าหลักประกัน (LTV)',
        };
      }
    }
    const monthlyIncome =
      params.monthlyIncomeTHB ??
      Math.max(
        0,
        Object.values(state.career.contracts)
          .filter((c) => c.status === 'active')
          .reduce(
            (acc, c) => acc + (c.payUnit === 'monthly' ? c.payRateTHB : c.payUnit === 'daily' ? c.payRateTHB * 22 : c.payRateTHB),
            0,
          ),
      );
    const existingDebt = getExistingMonthlyDebtService(state);
    const dsr = (existingDebt + monthlyPayment) / Math.max(1, monthlyIncome);
    if (monthlyIncome <= 0 || dsr > 0.45) {
      return {
        ok: false,
        state,
        errorCode: 'DSR_EXCEEDED',
        messageTH: 'ภาระหนี้ต่อรายได้ (DSR) เกินเกณฑ์ 45% หรือไม่มีรายได้ประจำ',
      };
    }
  }

  const id = `liab_${params.liabilityType}_${state.meta.calendarYearCE}_${state.meta.subMonth}_${Object.keys(state.finance.liabilities).length + 1}`;
  const liability: Liability = {
    id,
    version: 1,
    status: 'active',
    startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
    endDate: null,
    ownerId: protagonist.id,
    liabilityType: params.liabilityType,
    lenderNameTH: params.lenderNameTH ?? product?.lenderNameTH ?? 'สถาบันการเงินจำลอง',
    principalTHB: principal,
    remainingBalanceTHB: principal,
    annualInterestRate: Math.min(2.0, Math.max(0, rate)),
    monthlyPaymentTHB: monthlyPayment,
    missedPaymentsCount: 0,
  };

  let nextState: GameState = {
    ...state,
    finance: {
      ...state.finance,
      liabilities: {
        ...state.finance.liabilities,
        [id]: liability,
      },
    },
  };

  // Disburse cash for cash-disbursed loans (not mortgage/auto/slf/deposit/fine unless caller handles purchase)
  if (
    params.liabilityType === 'personal_loan' ||
    params.liabilityType === 'informal_loan' ||
    params.liabilityType === 'credit_card'
  ) {
    const led = postLedgerTransaction(nextState, {
      transactionId: `loan_disburse_${id}`,
      yearCE: state.meta.calendarYearCE,
      subMonth: state.meta.subMonth,
      accountScope: 'personal_cash',
      direction: 'inflow',
      category: 'loan_disbursement',
      amountTHB: principal,
      descriptionTH: `รับเงินกู้: ${liability.lenderNameTH}`,
    });
    if (led.ok) nextState = led.state;
  }

  return {
    ok: true,
    state: nextState,
    liability,
    messageTH: `อนุมัติสินเชื่อ ${liability.lenderNameTH} วงเงิน ${principal.toLocaleString('th-TH')} บาท`,
  };
}

export function processMonthlyDebtService(
  state: GameState,
  yearCE: number,
  month: number,
): GameState {
  let nextState = state;

  for (const liab of Object.values(state.finance.liabilities)) {
    if (liab.status !== 'active' && liab.status !== 'restructured') continue;
    if (liab.remainingBalanceTHB <= 0) {
      nextState = {
        ...nextState,
        finance: {
          ...nextState.finance,
          liabilities: {
            ...nextState.finance.liabilities,
            [liab.id]: { ...liab, status: 'paid_off', remainingBalanceTHB: 0 },
          },
        },
      };
      continue;
    }
    if (liab.liabilityType === 'tenant_security_deposit' || liab.monthlyPaymentTHB <= 0) {
      continue;
    }

    const monthlyInterest = roundTHB(liab.remainingBalanceTHB * (liab.annualInterestRate / 12));
    const totalDue = Math.min(roundTHB(liab.remainingBalanceTHB + monthlyInterest), liab.monthlyPaymentTHB);

    // Try paying from personal_cash first, then bank_deposit
    const availableCash = nextState.finance.cashTHB;
    const availableBank = nextState.finance.bankBalanceTHB;
    let payScope: 'personal_cash' | 'bank_deposit' | null = null;
    if (availableCash >= totalDue) payScope = 'personal_cash';
    else if (availableBank >= totalDue) payScope = 'bank_deposit';

    if (payScope) {
      const interestPaid = Math.min(totalDue, monthlyInterest);
      const principalPaid = roundTHB(Math.max(0, totalDue - interestPaid));

      if (interestPaid > 0) {
        const resInt = postLedgerTransaction(nextState, {
          transactionId: `debt_int_${liab.id}_${yearCE}_${month}`,
          yearCE,
          subMonth: month,
          accountScope: payScope,
          direction: 'outflow',
          category: 'debt_interest',
          amountTHB: interestPaid,
          descriptionTH: `จ่ายดอกเบี้ย: ${liab.lenderNameTH}`,
        });
        if (resInt.ok) nextState = resInt.state;
      }

      if (principalPaid > 0) {
        const resPrin = postLedgerTransaction(nextState, {
          transactionId: `debt_prin_${liab.id}_${yearCE}_${month}`,
          yearCE,
          subMonth: month,
          accountScope: payScope,
          direction: 'outflow',
          category: 'debt_principal',
          amountTHB: principalPaid,
          descriptionTH: `จ่ายเงินต้น: ${liab.lenderNameTH}`,
        });
        if (resPrin.ok) nextState = resPrin.state;
      }

      const newRemaining = roundTHB(Math.max(0, liab.remainingBalanceTHB - principalPaid));
      const paidOff = newRemaining <= 0;
      const updatedLiab: Liability = {
        ...liab,
        remainingBalanceTHB: newRemaining,
        status: paidOff ? 'paid_off' : liab.status,
        endDate: paidOff ? { year: yearCE, subMonth: month } : null,
      };

      nextState = {
        ...nextState,
        finance: {
          ...nextState.finance,
          creditScore: adjustCreditScore(nextState.finance.creditScore, paidOff ? 15 : 2),
          liabilities: {
            ...nextState.finance.liabilities,
            [liab.id]: updatedLiab,
          },
        },
      };
    } else {
      // Missed payment!
      const newMissed = liab.missedPaymentsCount + 1;
      const lateFee = roundTHB(Math.max(200, totalDue * 0.02));
      const newBalance = roundTHB(liab.remainingBalanceTHB + monthlyInterest + lateFee);
      const isDefaulted = newMissed >= 3;

      let updatedLiab: Liability = {
        ...liab,
        remainingBalanceTHB: newBalance,
        missedPaymentsCount: newMissed,
        status: isDefaulted ? 'defaulted' : liab.status,
      };

      let nextAssets = nextState.finance.assets;
      if (isDefaulted) {
        // Repossess linked collateral asset if any
        for (const asset of Object.values(nextAssets)) {
          if (asset.linkedLiabilityId === liab.id && (asset.status === 'owned' || asset.status === 'mortgaged')) {
            const recoveryValue = roundTHB(asset.currentMarketValueTHB * 0.8);
            const postRepoBalance = roundTHB(Math.max(0, newBalance - recoveryValue));
            nextAssets = {
              ...nextAssets,
              [asset.id]: {
                ...asset,
                status: 'repossessed',
                endDate: { year: yearCE, subMonth: month },
              },
            };
            updatedLiab = {
              ...updatedLiab,
              remainingBalanceTHB: postRepoBalance,
            };
          }
        }
      }

      const protagonist = nextState.people[nextState.protagonistId];
      nextState = {
        ...nextState,
        people: protagonist
          ? {
              ...nextState.people,
              [protagonist.id]: {
                ...protagonist,
                secondaryStats: {
                  ...protagonist.secondaryStats,
                  stress: clampStat(protagonist.secondaryStats.stress + (liab.liabilityType === 'informal_loan' ? 10 : 5)),
                },
              },
            }
          : nextState.people,
        finance: {
          ...nextState.finance,
          creditScore: adjustCreditScore(nextState.finance.creditScore, isDefaulted ? -80 : -25),
          assets: nextAssets,
          liabilities: {
            ...nextState.finance.liabilities,
            [liab.id]: updatedLiab,
          },
        },
      };
    }
  }

  return nextState;
}

export function restructureLiability(
  state: GameState,
  liabilityId: string,
): { ok: boolean; state: GameState; messageTH: string } {
  const liab = state.finance.liabilities[liabilityId];
  if (!liab || (liab.status !== 'active' && liab.status !== 'defaulted')) {
    return { ok: false, state, messageTH: 'ไม่พบรายการหนี้ที่สามารถปรับโครงสร้างได้' };
  }
  if (liab.missedPaymentsCount < 1 && liab.status !== 'defaulted') {
    return { ok: false, state, messageTH: 'ยังไม่เข้าเงื่อนไขการปรับโครงสร้างหนี้' };
  }
  const newMonthly = roundTHB(Math.max(500, liab.monthlyPaymentTHB * 0.65));
  const updated: Liability = {
    ...liab,
    status: 'restructured',
    monthlyPaymentTHB: newMonthly,
    missedPaymentsCount: 0,
  };
  return {
    ok: true,
    state: {
      ...state,
      finance: {
        ...state.finance,
        liabilities: {
          ...state.finance.liabilities,
          [liabilityId]: updated,
        },
      },
    },
    messageTH: `ปรับโครงสร้างหนี้สำเร็จ ค่างวดใหม่ ${newMonthly.toLocaleString('th-TH')} บาท/เดือน`,
  };
}

export function declareBankruptcy(
  state: GameState,
): { ok: boolean; state: GameState; messageTH: string } {
  if (state.finance.isBankrupt) {
    return { ok: false, state, messageTH: 'อยู่ในสถานะล้มละลายอยู่แล้ว' };
  }
  const netWorth = computeNetWorth(state);
  if (netWorth >= 0) {
    return {
      ok: false,
      state,
      messageTH: 'สินทรัพย์สุทธิยังเป็นบวก ไม่เข้าเงื่อนไขการยื่นล้มละลาย',
    };
  }

  // Liquidate non-exempt assets to pay creditors
  let liquidationCash = roundTHB(state.finance.bankBalanceTHB + state.finance.cashTHB);
  const nextAssets = { ...state.finance.assets };
  for (const asset of Object.values(nextAssets)) {
    if (asset.status === 'owned' || asset.status === 'mortgaged' || asset.status === 'listed_for_sale') {
      liquidationCash = roundTHB(liquidationCash + asset.currentMarketValueTHB * 0.85);
      nextAssets[asset.id] = {
        ...asset,
        status: 'sold',
        endDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
      };
    }
  }

  // Discharge eligible unsecured debts; keep student_loan_slf & court_fine_or_restitution
  const nextLiabilities = { ...state.finance.liabilities };
  for (const liab of Object.values(nextLiabilities)) {
    if (liab.status === 'paid_off' || liab.status === 'discharged_bankruptcy') continue;
    if (
      liab.liabilityType === 'student_loan_slf' ||
      liab.liabilityType === 'court_fine_or_restitution'
    ) {
      continue;
    }
    nextLiabilities[liab.id] = {
      ...liab,
      status: 'discharged_bankruptcy',
      remainingBalanceTHB: 0,
      monthlyPaymentTHB: 0,
      endDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
    };
  }

  // Cap household lifestyle to frugal
  const protagonist = state.people[state.protagonistId];
  let nextHouseholds = state.households;
  if (protagonist?.householdId && nextHouseholds[protagonist.householdId]) {
    const hh = nextHouseholds[protagonist.householdId]!;
    nextHouseholds = {
      ...nextHouseholds,
      [hh.id]: {
        ...hh,
        lifestyleTier: 'frugal',
      },
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      households: nextHouseholds,
      finance: {
        ...state.finance,
        cashTHB: Math.min(10000, Math.max(0, liquidationCash)),
        bankBalanceTHB: 0,
        creditScore: 320,
        isBankrupt: true,
        assets: nextAssets,
        liabilities: nextLiabilities,
      },
      world: {
        ...state.world,
        flags: {
          ...state.world.flags,
          bankruptcyEndYearCE: state.meta.calendarYearCE + 3,
        },
      },
    },
    messageTH: 'เข้าสู่กระบวนการล้มละลาย ทรัพย์สินถูกขายทอดตลาดและจำกัดเครดิตเป็นเวลา 3 ปี',
  };
}

export function getCrisisRecoveryOptions(state: GameState): string[] {
  const options: string[] = [
    'downgrade_lifestyle_frugal',
    'apply_for_welfare',
    'seek_part_time_work',
    'ask_family_for_help',
  ];
  const hasSellableAsset = Object.values(state.finance.assets).some(
    (a) => a.status === 'owned' || a.status === 'mortgaged',
  );
  if (hasSellableAsset) options.push('sell_asset');
  const hasRestructurableDebt = Object.values(state.finance.liabilities).some(
    (l) => l.status === 'active' || l.status === 'defaulted',
  );
  if (hasRestructurableDebt) options.push('restructure_debt');
  if (!state.finance.isBankrupt && computeNetWorth(state) < 0) {
    options.push('declare_bankruptcy');
  }
  return options;
}
