import {
  ActionExecutionResult,
  GameState,
  LifestyleTier,
  PlayerActionRequest,
  roundTHB,
  SimulationModule,
  TurnContext,
  ValidationIssue,
} from '../../domain/index.ts';
import type { InsuranceType } from '../../data/assets/index.ts';
import { spendTimePoints } from '../core/index.ts';
import {
  declareBankruptcy,
  originateLoan,
  processMonthlyDebtService,
  restructureLiability,
} from './bankingAndLoans.ts';
import {
  buyRealEstate,
  buyVehicle,
  obtainDriverLicense,
  sellAsset,
  updateAnnualAssetValuations,
} from './assetsAndVehicles.ts';
import {
  computeMonthlyCOL,
  postLedgerTransaction,
  transferBetweenAccounts,
} from './ledger.ts';
import {
  processMonthlyWelfareBenefits,
  purchaseInsurancePolicy,
  settleAnnualIncomeTax,
} from './taxAndWelfare.ts';

export class FinanceModule implements SimulationModule {
  public readonly id = 'finance';

  public onSubMonthTick(state: GameState, ctx: TurnContext, month: number): GameState {
    const protagonist = state.people[state.protagonistId];
    if (!protagonist || !protagonist.isAlive) return state;

    let nextState = state;

    // 1. Bank savings interest (1.0% p.a. / 12)
    if (nextState.finance.bankBalanceTHB > 0) {
      const interest = roundTHB(nextState.finance.bankBalanceTHB * (0.01 / 12));
      if (interest > 0) {
        const res = postLedgerTransaction(nextState, {
          transactionId: `bank_int_${ctx.yearCE}_${month}`,
          yearCE: ctx.yearCE,
          subMonth: month,
          accountScope: 'bank_deposit',
          direction: 'inflow',
          category: 'interest',
          amountTHB: interest,
          descriptionTH: 'ดอกเบี้ยเงินฝากออมทรัพย์รายเดือน',
        });
        if (res.ok) nextState = res.state;
      }
    }

    // 2. Monthly Cost of Living (adult / household head)
    const monthlyCOL = computeMonthlyCOL(nextState);
    if (monthlyCOL > 0) {
      if (nextState.finance.cashTHB >= monthlyCOL) {
        const res = postLedgerTransaction(nextState, {
          transactionId: `col_${ctx.yearCE}_${month}`,
          yearCE: ctx.yearCE,
          subMonth: month,
          accountScope: 'personal_cash',
          direction: 'outflow',
          category: 'cost_of_living',
          amountTHB: monthlyCOL,
          descriptionTH: 'ค่าครองชีพรายเดือน',
        });
        if (res.ok) nextState = res.state;
      } else if (nextState.finance.bankBalanceTHB >= monthlyCOL) {
        const res = postLedgerTransaction(nextState, {
          transactionId: `col_${ctx.yearCE}_${month}`,
          yearCE: ctx.yearCE,
          subMonth: month,
          accountScope: 'bank_deposit',
          direction: 'outflow',
          category: 'cost_of_living',
          amountTHB: monthlyCOL,
          descriptionTH: 'ค่าครองชีพรายเดือน (หักบัญชีธนาคาร)',
        });
        if (res.ok) nextState = res.state;
      } else {
        // Auto-downgrade to frugal if unable to afford current tier
        const hh = protagonist.householdId ? nextState.households[protagonist.householdId] : undefined;
        if (hh && hh.lifestyleTier !== 'frugal') {
          nextState = {
            ...nextState,
            households: {
              ...nextState.households,
              [hh.id]: { ...hh, lifestyleTier: 'frugal' },
            },
          };
        }
      }
    }

    // 3. Household Rent (if renting)
    const hh = protagonist.householdId ? nextState.households[protagonist.householdId] : undefined;
    if (hh && hh.headPersonIds.includes(protagonist.id) && hh.activeRentMonthlyTHB > 0) {
      const rent = hh.activeRentMonthlyTHB;
      const scope = nextState.finance.cashTHB >= rent ? 'personal_cash' : nextState.finance.bankBalanceTHB >= rent ? 'bank_deposit' : null;
      if (scope) {
        const res = postLedgerTransaction(nextState, {
          transactionId: `rent_${hh.id}_${ctx.yearCE}_${month}`,
          yearCE: ctx.yearCE,
          subMonth: month,
          accountScope: scope,
          direction: 'outflow',
          category: 'housing_rent',
          amountTHB: rent,
          descriptionTH: 'ค่าเช่าที่อยู่อาศัยรายเดือน',
        });
        if (res.ok) nextState = res.state;
      }
    }

    // 4. Rental Income from owned properties rented out
    for (const asset of Object.values(nextState.finance.assets)) {
      if (
        (asset.status === 'owned' || asset.status === 'mortgaged') &&
        asset.isRentedOut &&
        asset.monthlyRentalIncomeTHB > 0
      ) {
        const res = postLedgerTransaction(nextState, {
          transactionId: `rental_inc_${asset.id}_${ctx.yearCE}_${month}`,
          yearCE: ctx.yearCE,
          subMonth: month,
          accountScope: 'bank_deposit',
          direction: 'inflow',
          category: 'rental_income',
          amountTHB: asset.monthlyRentalIncomeTHB,
          descriptionTH: `รับค่าเช่า: ${asset.nameTH}`,
        });
        if (res.ok) nextState = res.state;
      }
    }

    // 5. Monthly Debt Service
    nextState = processMonthlyDebtService(nextState, ctx.yearCE, month);

    // 6. Monthly Welfare Benefits
    nextState = processMonthlyWelfareBenefits(nextState, ctx.yearCE, month);

    return nextState;
  }

  public onYearEnd(state: GameState, ctx: TurnContext): GameState {
    const protagonist = state.people[state.protagonistId];
    if (!protagonist || !protagonist.isAlive) return state;

    let nextState = state;

    // 1. Settle simulated Thai Progressive PIT
    nextState = settleAnnualIncomeTax(nextState, ctx.yearCE);

    // 2. Annual asset maintenance
    let totalMaint = 0;
    for (const asset of Object.values(nextState.finance.assets)) {
      if (asset.status === 'owned' || asset.status === 'mortgaged') {
        totalMaint += asset.annualMaintenanceCostTHB;
      }
    }
    if (totalMaint > 0) {
      const scope =
        nextState.finance.bankBalanceTHB >= totalMaint
          ? 'bank_deposit'
          : nextState.finance.cashTHB >= totalMaint
            ? 'personal_cash'
            : null;
      if (scope) {
        const res = postLedgerTransaction(nextState, {
          transactionId: `asset_maint_${ctx.yearCE}`,
          yearCE: ctx.yearCE,
          subMonth: 12,
          accountScope: scope,
          direction: 'outflow',
          category: 'maintenance',
          amountTHB: totalMaint,
          descriptionTH: 'ค่าบำรุงรักษาทรัพย์สินและยานพาหนะประจำปี',
        });
        if (res.ok) nextState = res.state;
      }
    }

    // 3. Unrealized market value updates
    nextState = updateAnnualAssetValuations(nextState);

    // 4. Lift bankruptcy restriction after term expires
    const bankruptcyEnd = nextState.world.flags.bankruptcyEndYearCE;
    if (nextState.finance.isBankrupt && typeof bankruptcyEnd === 'number' && ctx.yearCE >= bankruptcyEnd) {
      nextState = {
        ...nextState,
        finance: {
          ...nextState.finance,
          isBankrupt: false,
        },
      };
    }

    return nextState;
  }

  public executePlayerAction(
    state: GameState,
    action: PlayerActionRequest,
    _ctx: TurnContext,
  ): ActionExecutionResult {
    const tp = spendTimePoints(state, action.timePointsCost);
    if (!tp.ok) {
      return { ok: false, state, errorCode: tp.errorCode, messageTH: 'แต้มเวลาไม่เพียงพอหรือไม่สามารถทำรายการได้' };
    }
    const workingState = tp.state;
    const payload = action.payload ?? {};

    switch (action.actionId) {
      case 'transfer_to_bank': {
        const amount = Number(payload.amountTHB ?? 0);
        const res = transferBetweenAccounts(workingState, {
          transactionId: `tx_bank_in_${workingState.meta.calendarYearCE}_${workingState.finance.ledger.length + 1}`,
          fromScope: 'personal_cash',
          toScope: 'bank_deposit',
          amountTHB: amount,
          descriptionTH: 'ฝากเงินเข้าบัญชีธนาคาร',
        });
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          errorCode: res.errorCode,
          messageTH: res.ok ? 'ฝากเงินเข้าบัญชีสำเร็จ' : 'ยอดเงินสดไม่เพียงพอ',
        };
      }

      case 'withdraw_from_bank': {
        const amount = Number(payload.amountTHB ?? 0);
        const res = transferBetweenAccounts(workingState, {
          transactionId: `tx_bank_out_${workingState.meta.calendarYearCE}_${workingState.finance.ledger.length + 1}`,
          fromScope: 'bank_deposit',
          toScope: 'personal_cash',
          amountTHB: amount,
          descriptionTH: 'ถอนเงินจากบัญชีธนาคาร',
        });
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          errorCode: res.errorCode,
          messageTH: res.ok ? 'ถอนเงินสำเร็จ' : 'ยอดเงินในบัญชีไม่เพียงพอ',
        };
      }

      case 'set_lifestyle_tier': {
        const tier = payload.lifestyleTier as LifestyleTier;
        const protagonist = workingState.people[workingState.protagonistId];
        if (!protagonist?.householdId || !workingState.households[protagonist.householdId]) {
          return { ok: false, state, errorCode: 'NO_HOUSEHOLD', messageTH: 'ไม่พบข้อมูลครัวเรือน' };
        }
        if (workingState.finance.isBankrupt && tier !== 'frugal') {
          return { ok: false, state, errorCode: 'BANKRUPTCY_CAP', messageTH: 'อยู่ระหว่างล้มละลาย ต้องใช้ระดับประหยัดเท่านั้น' };
        }
        const hh = workingState.households[protagonist.householdId]!;
        return {
          ok: true,
          state: {
            ...workingState,
            households: {
              ...workingState.households,
              [hh.id]: { ...hh, lifestyleTier: tier },
            },
          },
          messageTH: `เปลี่ยนระดับการใช้ชีวิตเป็น ${tier} แล้ว`,
        };
      }

      case 'buy_real_estate': {
        const res = buyRealEstate(workingState, {
          templateId: String(payload.templateId ?? ''),
          useMortgage: Boolean(payload.useMortgage),
          downPaymentRatio: payload.downPaymentRatio !== undefined ? Number(payload.downPaymentRatio) : undefined,
          termMonths: payload.termMonths !== undefined ? Number(payload.termMonths) : undefined,
          monthlyIncomeTHB: payload.monthlyIncomeTHB !== undefined ? Number(payload.monthlyIncomeTHB) : undefined,
        });
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          errorCode: res.errorCode,
          messageTH: res.messageTH,
        };
      }

      case 'sell_asset': {
        const res = sellAsset(workingState, String(payload.assetId ?? ''));
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          errorCode: res.errorCode,
          messageTH: res.messageTH,
        };
      }

      case 'buy_vehicle': {
        const res = buyVehicle(workingState, {
          templateId: String(payload.templateId ?? ''),
          useAutoLoan: Boolean(payload.useAutoLoan),
          downPaymentRatio: payload.downPaymentRatio !== undefined ? Number(payload.downPaymentRatio) : undefined,
          termMonths: payload.termMonths !== undefined ? Number(payload.termMonths) : undefined,
          monthlyIncomeTHB: payload.monthlyIncomeTHB !== undefined ? Number(payload.monthlyIncomeTHB) : undefined,
        });
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          errorCode: res.errorCode,
          messageTH: res.messageTH,
        };
      }

      case 'obtain_driver_license': {
        const res = obtainDriverLicense(
          workingState,
          payload.licenseCode as 'LIC_MOTO' | 'LIC_CAR' | 'LIC_BOAT' | 'LIC_PILOT_PPL',
        );
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          errorCode: res.errorCode,
          messageTH: res.messageTH,
        };
      }

      case 'apply_loan': {
        const res = originateLoan(workingState, {
          liabilityType: payload.liabilityType as Parameters<typeof originateLoan>[1]['liabilityType'],
          principalTHB: Number(payload.principalTHB ?? 0),
          termMonths: Number(payload.termMonths ?? 12),
          monthlyIncomeTHB: payload.monthlyIncomeTHB !== undefined ? Number(payload.monthlyIncomeTHB) : undefined,
        });
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          errorCode: res.errorCode,
          messageTH: res.messageTH,
        };
      }

      case 'restructure_debt': {
        const res = restructureLiability(workingState, String(payload.liabilityId ?? ''));
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          messageTH: res.messageTH,
        };
      }

      case 'declare_bankruptcy': {
        const res = declareBankruptcy(workingState);
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          messageTH: res.messageTH,
        };
      }

      case 'purchase_insurance': {
        const res = purchaseInsurancePolicy(workingState, payload.insuranceType as InsuranceType);
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          messageTH: res.messageTH,
        };
      }

      default:
        return { ok: false, state, errorCode: 'UNKNOWN_ACTION', messageTH: `ไม่รู้จักคำสั่งการเงิน: ${action.actionId}` };
    }
  }

  public validateInvariants(state: GameState): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    if (state.finance.cashTHB < 0) {
      issues.push({
        code: 'FIN_NEGATIVE_CASH',
        severity: 'error',
        messageTH: 'เงินสดส่วนบุคคลติดลบโดยไม่ได้รับอนุญาต',
        path: 'finance.cashTHB',
      });
    }
    if (state.finance.creditScore < 300 || state.finance.creditScore > 900) {
      issues.push({
        code: 'FIN_CREDIT_SCORE_OUT_OF_RANGE',
        severity: 'error',
        messageTH: 'คะแนนเครดิตอยู่นอกช่วง [300, 900]',
        path: 'finance.creditScore',
      });
    }
    for (const liab of Object.values(state.finance.liabilities)) {
      if (liab.remainingBalanceTHB < 0) {
        issues.push({
          code: 'FIN_NEGATIVE_LIABILITY',
          severity: 'error',
          messageTH: `ยอดหนี้คงเหลือติดลบ: ${liab.id}`,
          path: `finance.liabilities.${liab.id}`,
        });
      }
    }
    return issues;
  }
}
