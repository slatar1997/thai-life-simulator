import {
  GameState,
  roundTHB,
  RuleSet,
} from '../../domain/index.ts';
import {
  DEFAULT_SIMULATED_THAI_PIT_BRACKETS,
  INSURANCE_BY_TYPE,
  InsuranceType,
} from '../../data/assets/index.ts';
import { computeAnnualCashFlowSummary, deductBankFirst, postLedgerTransaction } from './ledger.ts';

export interface AnnualTaxDeductions {
  hospitalEduDonationTHB: number;
  charityDonationTHB: number;
  rmfSsfThaiEsgTHB: number;
  easyEReceiptTHB: number;
  taxShelterLaunderedTHB: number;
}

export function getAnnualTaxDeductions(state: GameState): AnnualTaxDeductions {
  const raw = state.world.flags.taxDeductionsCurrentYear as Partial<AnnualTaxDeductions> | undefined;
  return {
    hospitalEduDonationTHB: Math.max(0, Number(raw?.hospitalEduDonationTHB ?? 0)),
    charityDonationTHB: Math.max(0, Number(raw?.charityDonationTHB ?? 0)),
    rmfSsfThaiEsgTHB: Math.max(0, Number(raw?.rmfSsfThaiEsgTHB ?? 0)),
    easyEReceiptTHB: Math.max(0, Number(raw?.easyEReceiptTHB ?? 0)),
    taxShelterLaunderedTHB: Math.max(0, Number(raw?.taxShelterLaunderedTHB ?? 0)),
  };
}

export interface TaxCalculationResult {
  assessableIncomeTHB: number;
  totalDeductionsTHB: number;
  netTaxableIncomeTHB: number;
  taxOwedTHB: number;
  effectiveRate: number;
}

export function computeSimulatedThaiPIT(
  state: GameState,
  assessableIncomeTHB: number,
  ruleSet?: RuleSet,
): TaxCalculationResult {
  const income = Math.max(0, roundTHB(assessableIncomeTHB));
  if (income <= 0) {
    return {
      assessableIncomeTHB: 0,
      totalDeductionsTHB: 0,
      netTaxableIncomeTHB: 0,
      taxOwedTHB: 0,
      effectiveRate: 0,
    };
  }

  const protagonist = state.people[state.protagonistId];
  const personalAllowance = ruleSet?.taxRules.personalAllowanceTHB ?? 60000;
  const spouseAllowanceBase = ruleSet?.taxRules.spouseAllowanceTHB ?? 60000;
  const childAllowancePerChild = ruleSet?.taxRules.childAllowancePerChildTHB ?? 30000;

  // 50% expense deduction capped at 100,000 THB
  const expenseDeduction = Math.min(100000, income * 0.5);

  let spouseAllowance = 0;
  if (protagonist?.spouseId) {
    const spouse = state.people[protagonist.spouseId];
    if (spouse && spouse.isAlive && (spouse.npcAutonomy?.annualIncomeTHB ?? 0) <= 0) {
      spouseAllowance = spouseAllowanceBase;
    }
  }

  let dependentChildrenCount = 0;
  if (protagonist) {
    for (const childId of protagonist.childIds) {
      const child = state.people[childId];
      if (child && child.isAlive && child.age < 25) {
        dependentChildrenCount += 1;
      }
    }
  }
  const childAllowance = dependentChildrenCount * childAllowancePerChild;

  // Insurance & mortgage interest deductions
  const activePolicies = getActiveInsurancePolicies(state);
  const insuranceDeduction = Math.min(
    100000,
    activePolicies
      .filter((p) => p === 'health_insurance' || p === 'life_insurance')
      .reduce((acc, p) => acc + (INSURANCE_BY_TYPE.get(p)?.baseAnnualPremiumTHB ?? 0), 0),
  );

  const hasMortgage = Object.values(state.finance.liabilities).some(
    (l) => l.liabilityType === 'mortgage' && l.status === 'active',
  );
  const mortgageInterestDeduction = hasMortgage ? 30000 : 0;

  // Voluntary tax deductions (donations, RMF/SSF/ThaiESG, Easy E-Receipt, laundered tax shelter)
  const extra = getAnnualTaxDeductions(state);
  const rmfDeduction = Math.min(500000, extra.rmfSsfThaiEsgTHB);
  const eReceiptDeduction = Math.min(50000, extra.easyEReceiptTHB);
  const preDonationBase = Math.max(
    0,
    income -
      (expenseDeduction +
        personalAllowance +
        spouseAllowance +
        childAllowance +
        insuranceDeduction +
        mortgageInterestDeduction +
        rmfDeduction +
        eReceiptDeduction +
        extra.taxShelterLaunderedTHB),
  );
  // Hospital/Education donation deducts 2x (capped at 10% of net income before donations)
  const hospitalEduDeduction = Math.min(preDonationBase * 0.1, extra.hospitalEduDonationTHB * 2);
  const afterHospBase = Math.max(0, preDonationBase - hospitalEduDeduction);
  // General charity/foundation donation deducts 1x (capped at 10% of remaining net income)
  const charityDeduction = Math.min(afterHospBase * 0.1, extra.charityDonationTHB);

  const totalDeductionsTHB = roundTHB(
    expenseDeduction +
      personalAllowance +
      spouseAllowance +
      childAllowance +
      insuranceDeduction +
      mortgageInterestDeduction +
      rmfDeduction +
      eReceiptDeduction +
      extra.taxShelterLaunderedTHB +
      hospitalEduDeduction +
      charityDeduction,
  );

  const netTaxableIncomeTHB = roundTHB(Math.max(0, income - totalDeductionsTHB));
  const brackets = ruleSet?.taxRules.brackets ?? DEFAULT_SIMULATED_THAI_PIT_BRACKETS;

  let taxOwedTHB = 0;
  for (const b of brackets) {
    if (netTaxableIncomeTHB <= b.minAssessableTHB) break;
    const upper = b.maxAssessableTHB ?? netTaxableIncomeTHB;
    const taxableInBracket = Math.max(0, Math.min(netTaxableIncomeTHB, upper) - b.minAssessableTHB);
    taxOwedTHB += taxableInBracket * b.marginalRate;
  }

  taxOwedTHB = roundTHB(taxOwedTHB);
  const effectiveRate = income > 0 ? Math.round((taxOwedTHB / income) * 10000) / 10000 : 0;

  return {
    assessableIncomeTHB: income,
    totalDeductionsTHB,
    netTaxableIncomeTHB,
    taxOwedTHB,
    effectiveRate,
  };
}

export function settleAnnualIncomeTax(
  state: GameState,
  yearCE: number,
  ruleSet?: RuleSet,
): GameState {
  const { taxableIncomeTHB } = computeAnnualCashFlowSummary(state, yearCE, 'personal_cash');
  const bankSummary = computeAnnualCashFlowSummary(state, yearCE, 'bank_deposit');
  // Avoid double counting; computeAnnualCashFlowSummary already sums taxableIncomeTHB across both scopes
  const totalAssessable = Math.max(taxableIncomeTHB, bankSummary.taxableIncomeTHB);
  const tax = computeSimulatedThaiPIT(state, totalAssessable, ruleSet);

  const resetDeductions = (s: GameState): GameState => {
    if (!s.world.flags.taxDeductionsCurrentYear) return s;
    return {
      ...s,
      world: {
        ...s.world,
        flags: {
          ...s.world.flags,
          taxDeductionsCurrentYear: {
            hospitalEduDonationTHB: 0,
            charityDonationTHB: 0,
            rmfSsfThaiEsgTHB: 0,
            easyEReceiptTHB: 0,
            taxShelterLaunderedTHB: 0,
          },
        },
      },
    };
  };

  if (tax.taxOwedTHB <= 0) return resetDeductions(state);

  const res = deductBankFirst(state, {
    transactionId: `pit_settlement_${yearCE}`,
    yearCE,
    subMonth: 12,
    category: 'tax',
    amountTHB: tax.taxOwedTHB,
    descriptionTH: `ชำระภาษีเงินได้บุคคลธรรมดา (จำลอง) ปี พ.ศ. ${yearCE + 543}`,
    allowNegativeBalance: false,
  });

  if (res.ok) return resetDeductions(res.state);
  return resetDeductions(state);
}

export function evaluateWelfareEligibility(state: GameState): string[] {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) return [];

  const flags = new Set<string>();
  const isThaiCitizen = protagonist.citizenshipLocationIds.some(
    (id) => id === 'TH' || id.startsWith('TH-'),
  );
  const hasActiveContract = Object.values(state.career.contracts).some((c) => c.status === 'active');
  const isCivilServant = Boolean(state.career.civilServiceStatus);

  // 1. Social Security (insured if employed in formal non-civil-service contract)
  if (hasActiveContract && !isCivilServant && protagonist.age >= 15) {
    flags.add('social_security');
  }

  // 2. Universal Gold Card (Thai citizen without social security or civil service)
  if (isThaiCitizen && !flags.has('social_security') && !isCivilServant) {
    flags.add('universal_gold_card');
  }

  // 3. Unemployment benefit (job_seeking + prior contributions/flag)
  if (protagonist.employmentStatus === 'job_seeking' && state.finance.welfareFlags.includes('social_security')) {
    flags.add('unemployment_benefit');
  }

  // 4. Child support grant (low income + child age 0..6)
  const hh = protagonist.householdId ? state.households[protagonist.householdId] : undefined;
  const isLowIncome = hh?.wealthTier === 'destitute' || hh?.wealthTier === 'low_income';
  const hasYoungChild = protagonist.childIds.some((cid) => {
    const child = state.people[cid];
    return child && child.isAlive && child.age <= 6;
  });
  if (isThaiCitizen && isLowIncome && hasYoungChild) {
    flags.add('child_support_grant');
  }

  // 5. Elderly allowance (Thai citizen >= 60 without civil service pension)
  if (isThaiCitizen && protagonist.age >= 60 && !isCivilServant) {
    flags.add('elderly_allowance');
  }

  // 6. Disability allowance
  if (isThaiCitizen && protagonist.disabilities.some((d) => d.welfareEligible)) {
    flags.add('disability_allowance');
  }

  // 7. Student loan SLF (enrolled + balance or flag)
  if (state.education.studentLoanBalanceTHB > 0 || state.education.enrolledProgramIds.length > 0) {
    flags.add('student_loan_slf');
  }

  // 8. Old-age pension (retired >= 60)
  if (protagonist.employmentStatus === 'retired' && protagonist.age >= 60) {
    flags.add('old_age_pension');
  }

  return Array.from(flags);
}

export function processMonthlyWelfareBenefits(
  state: GameState,
  yearCE: number,
  month: number,
): GameState {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) return state;

  const eligible = evaluateWelfareEligibility(state);
  let nextState: GameState = {
    ...state,
    finance: {
      ...state.finance,
      welfareFlags: eligible,
    },
  };

  let monthlyGrantTHB = 0;

  if (eligible.includes('elderly_allowance')) {
    if (protagonist.age >= 90) monthlyGrantTHB += 1000;
    else if (protagonist.age >= 80) monthlyGrantTHB += 800;
    else if (protagonist.age >= 70) monthlyGrantTHB += 700;
    else monthlyGrantTHB += 600;
  }

  if (eligible.includes('disability_allowance')) {
    monthlyGrantTHB += 800;
  }

  if (eligible.includes('child_support_grant')) {
    const youngChildrenCount = protagonist.childIds.filter((cid) => {
      const c = nextState.people[cid];
      return c && c.isAlive && c.age <= 6;
    }).length;
    monthlyGrantTHB += youngChildrenCount * 600;
  }

  if (eligible.includes('old_age_pension')) {
    monthlyGrantTHB += 4500;
  }

  if (monthlyGrantTHB > 0) {
    const res = postLedgerTransaction(nextState, {
      transactionId: `welfare_monthly_${yearCE}_${month}`,
      yearCE,
      subMonth: month,
      accountScope: 'bank_deposit',
      direction: 'inflow',
      category: 'welfare',
      amountTHB: monthlyGrantTHB,
      descriptionTH: 'รับเงินสวัสดิการรัฐรายเดือน (จำลอง)',
    });
    if (res.ok) nextState = res.state;
  }

  return nextState;
}

export function getActiveInsurancePolicies(state: GameState): InsuranceType[] {
  const raw = state.world.flags.activeInsurancePolicies;
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is InsuranceType => typeof item === 'string');
}

export function purchaseInsurancePolicy(
  state: GameState,
  insuranceType: InsuranceType,
): { ok: boolean; state: GameState; messageTH: string } {
  const plan = INSURANCE_BY_TYPE.get(insuranceType);
  if (!plan) {
    return { ok: false, state, messageTH: 'ไม่พบแผนประกันภัยที่เลือก' };
  }
  const active = getActiveInsurancePolicies(state);
  if (active.includes(insuranceType)) {
    return { ok: false, state, messageTH: `มีกรมธรรม์ ${plan.nameTH} อยู่แล้ว` };
  }

  const payScope: 'personal_cash' | 'bank_deposit' =
    state.finance.cashTHB >= plan.baseAnnualPremiumTHB ? 'personal_cash' : 'bank_deposit';

  const res = postLedgerTransaction(state, {
    transactionId: `ins_buy_${insuranceType}_${state.meta.calendarYearCE}`,
    yearCE: state.meta.calendarYearCE,
    subMonth: state.meta.subMonth,
    accountScope: payScope,
    direction: 'outflow',
    category: 'insurance_premium',
    amountTHB: plan.baseAnnualPremiumTHB,
    descriptionTH: `ชำระเบี้ย${plan.nameTH}`,
  });

  if (!res.ok) {
    return { ok: false, state, messageTH: 'ยอดเงินไม่เพียงพอสำหรับชำระเบี้ยประกัน' };
  }

  return {
    ok: true,
    state: {
      ...res.state,
      world: {
        ...res.state.world,
        flags: {
          ...res.state.world.flags,
          activeInsurancePolicies: [...active, insuranceType],
        },
      },
    },
    messageTH: `ทำ${plan.nameTH}สำเร็จ`,
  };
}
