import { describe, expect, it } from 'vitest';
import {
  HOUSING_CATALOG,
  INSURANCE_CATALOG,
  LOAN_PRODUCT_CATALOG,
  THAI_WELFARE_PROGRAMS,
  VEHICLE_CATALOG,
} from '../../../src/data/assets/index.ts';
import { createNewLife } from '../../../src/engine/core/index.ts';
import {
  buyRealEstate,
  buyVehicle,
  computeAnnualCashFlowSummary,
  computeMonthlyCOL,
  computeNetWorth,
  computeSimulatedThaiPIT,
  declareBankruptcy,
  evaluateWelfareEligibility,
  FinanceModule,
  obtainDriverLicense,
  originateLoan,
  postLedgerTransaction,
  processMonthlyDebtService,
  sellAsset,
  transferBetweenAccounts,
  updateAnnualAssetValuations,
} from '../../../src/engine/finance/index.ts';

function makeFinState(cashTHB = 50000, bankBalanceTHB = 100000) {
  let state = createNewLife({ lifeSeed: 'f16-fin', birthYearCE: 1995 });
  state = {
    ...state,
    meta: { ...state.meta, calendarYearCE: 2025 },
    people: {
      ...state.people,
      [state.protagonistId]: {
        ...state.people[state.protagonistId]!,
        age: 30,
        lifeStage: 'adult',
      },
    },
    finance: {
      ...state.finance,
      cashTHB,
      bankBalanceTHB,
    },
  };
  return state;
}

describe('F16: Double-Entry Finance, Banking, Tax, Welfare, Housing & Vehicles', () => {
  it('provides approved datasets for housing (>=15), vehicles (>=15), 4 insurance types, 6+ loans, and 8 welfare programs', () => {
    expect(HOUSING_CATALOG.length).toBeGreaterThanOrEqual(15);
    expect(VEHICLE_CATALOG.length).toBeGreaterThanOrEqual(15);
    expect(INSURANCE_CATALOG.length).toBe(4);
    expect(LOAN_PRODUCT_CATALOG.length).toBeGreaterThanOrEqual(6);
    expect(THAI_WELFARE_PROGRAMS.length).toBe(8);
  });

  it('enforces idempotent LedgerEntry, internal transfer neutrality, and unrealized-gain exclusion', () => {
    const state = makeFinState(20000, 10000);
    const tx1 = postLedgerTransaction(state, {
      transactionId: 'sal_2025_1',
      yearCE: 2025,
      subMonth: 1,
      accountScope: 'personal_cash',
      direction: 'inflow',
      category: 'salary',
      amountTHB: 30000,
      descriptionTH: 'เงินเดือน',
    });
    expect(tx1.ok).toBe(true);
    // Duplicate transactionId is a no-op
    const dup = postLedgerTransaction(tx1.state, {
      transactionId: 'sal_2025_1',
      yearCE: 2025,
      subMonth: 1,
      accountScope: 'personal_cash',
      direction: 'inflow',
      category: 'salary',
      amountTHB: 30000,
      descriptionTH: 'เงินเดือน',
    });
    expect(dup.duplicate).toBe(true);
    expect(dup.state.finance.cashTHB).toBe(50000);

    // Internal transfer does NOT inflate taxable income
    const xfer = transferBetweenAccounts(dup.state, {
      transactionId: 'xfer_1',
      fromScope: 'personal_cash',
      toScope: 'bank_deposit',
      amountTHB: 15000,
      descriptionTH: 'โอนเงินเข้าธนาคาร',
    });
    expect(xfer.ok).toBe(true);
    expect(xfer.state.finance.cashTHB).toBe(35000);
    expect(xfer.state.finance.bankBalanceTHB).toBe(25000);

    const summary = computeAnnualCashFlowSummary(xfer.state, 2025, 'personal_cash');
    expect(summary.taxableIncomeTHB).toBe(30000);
  });

  it('rejects vehicle purchase with insufficient funds (Sec 54) and pays off mortgage on property sale', () => {
    const poorState = makeFinState(1000, 0);
    const failedCar = buyVehicle(poorState, { templateId: 'veh_car_new_ecocar' });
    expect(failedCar.ok).toBe(false);
    expect(failedCar.errorCode).toBe('INSUFFICIENT_FUNDS');
    expect(failedCar.state.finance.cashTHB).toBe(1000);
    expect(Object.keys(failedCar.state.finance.assets)).toHaveLength(0);

    // Real estate with mortgage -> unrealized appreciation -> sell pays off mortgage first
    const richState = makeFinState(100000, 1000000);
    const bought = buyRealEstate(richState, {
      templateId: 'house_condo_studio_bkk', // 1,450,000 THB
      useMortgage: true,
      downPaymentRatio: 0.2, // 290,000 THB
      monthlyIncomeTHB: 80000,
    });
    expect(bought.ok).toBe(true);
    expect(bought.asset).toBeDefined();
    const cashBeforeAppreciation = bought.state.finance.cashTHB + bought.state.finance.bankBalanceTHB;

    const appreciated = updateAnnualAssetValuations(bought.state);
    // Unrealized gain does NOT increase spendable cash
    expect(appreciated.finance.cashTHB + appreciated.finance.bankBalanceTHB).toBe(cashBeforeAppreciation);

    const sold = sellAsset(appreciated, bought.asset!.id);
    expect(sold.ok).toBe(true);
    const mortgage = sold.state.finance.liabilities[bought.asset!.linkedLiabilityId!]!;
    expect(mortgage.status).toBe('paid_off');
    expect(mortgage.remainingBalanceTHB).toBe(0);
  });

  it('computes progressive Thai PIT, provincial COL tiers, welfare eligibility, driver licenses, and non-free-wipe bankruptcy', () => {
    const state = makeFinState(10000, 50000);
    const lowTax = computeSimulatedThaiPIT(state, 200000);
    const highTax = computeSimulatedThaiPIT(state, 2000000);
    expect(lowTax.taxOwedTHB).toBe(0);
    expect(highTax.effectiveRate).toBeGreaterThan(0.1);

    const colFrugal = computeMonthlyCOL(state, 'frugal');
    const colLavish = computeMonthlyCOL(state, 'lavish');
    expect(colLavish).toBeGreaterThan(colFrugal * 2);

    const licRes = obtainDriverLicense(state, 'LIC_CAR');
    expect(licRes.ok).toBe(true);
    expect(Object.values(licRes.state.education.credentials).some((c) => c.code === 'LIC_CAR')).toBe(true);

    const welfare = evaluateWelfareEligibility(state);
    expect(welfare).toContain('universal_gold_card');

    // Non-free-wipe bankruptcy with student loan preserved
    const slf = originateLoan(state, {
      liabilityType: 'student_loan_slf',
      principalTHB: 100000,
      termMonths: 120,
      bypassFormalUnderwriting: true,
    });
    const personal = originateLoan(slf.state, {
      liabilityType: 'informal_loan',
      principalTHB: 200000,
      termMonths: 12,
      bypassFormalUnderwriting: true,
    });
    expect(computeNetWorth(personal.state)).toBeLessThan(0);

    const bankrupt = declareBankruptcy(personal.state);
    expect(bankrupt.ok).toBe(true);
    expect(bankrupt.state.finance.isBankrupt).toBe(true);
    expect(bankrupt.state.finance.creditScore).toBeLessThan(400);
    // Student loan is non-dischargeable!
    const slfLiab = Object.values(bankrupt.state.finance.liabilities).find((l) => l.liabilityType === 'student_loan_slf')!;
    expect(slfLiab.status).toBe('active');

    // Missed payment & default check
    const broke = { ...personal.state, finance: { ...personal.state.finance, cashTHB: 0, bankBalanceTHB: 0 } };
    const after1 = processMonthlyDebtService(broke, 2025, 1);
    const after2 = processMonthlyDebtService(after1, 2025, 2);
    const after3 = processMonthlyDebtService(after2, 2025, 3);
    const defaulted = Object.values(after3.finance.liabilities).some((l) => l.status === 'defaulted');
    expect(defaulted).toBe(true);

    const mod = new FinanceModule();
    expect(mod.validateInvariants(bankrupt.state)).toHaveLength(0);
  });
});
