import {
  Asset,
  Credential,
  GameState,
  roundTHB,
} from '../../domain/index.ts';
import {
  HOUSING_BY_ID,
  VEHICLE_BY_ID,
} from '../../data/assets/index.ts';
import { originateLoan } from './bankingAndLoans.ts';
import { deductBankFirst, postLedgerTransaction } from './ledger.ts';

export interface BuyPropertyParams {
  templateId: string;
  useMortgage?: boolean;
  downPaymentRatio?: number;
  termMonths?: number;
  monthlyIncomeTHB?: number;
}

export function buyRealEstate(
  state: GameState,
  params: BuyPropertyParams,
): { ok: boolean; state: GameState; asset?: Asset; errorCode?: string; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, errorCode: 'PROTAGONIST_DECEASED', messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }

  const template = HOUSING_BY_ID.get(params.templateId);
  if (!template || template.purchasePriceTHB <= 0) {
    return { ok: false, state, errorCode: 'INVALID_PROPERTY', messageTH: 'ไม่พบอสังหาริมทรัพย์สำหรับซื้อ' };
  }

  const price = template.purchasePriceTHB;
  const useMortgage = Boolean(params.useMortgage);
  const downRatio = useMortgage ? Math.max(0.15, Math.min(0.9, params.downPaymentRatio ?? 0.2)) : 1.0;
  const downPayment = roundTHB(price * downRatio);
  const loanAmount = roundTHB(price - downPayment);

  const canAfford = roundTHB(Math.max(0, state.finance.bankBalanceTHB) + Math.max(0, state.finance.cashTHB)) >= downPayment;
  const payScope: 'personal_cash' | 'bank_deposit' | null = canAfford
    ? state.finance.bankBalanceTHB >= downPayment
      ? 'bank_deposit'
      : 'personal_cash'
    : null;

  if (!payScope) {
    return {
      ok: false,
      state,
      errorCode: 'INSUFFICIENT_FUNDS',
      messageTH: `เงินไม่เพียงพอสำหรับ${useMortgage ? 'เงินดาวน์' : 'ซื้อ'} (${downPayment.toLocaleString('th-TH')} บาท)`,
    };
  }

  let nextState = state;
  let linkedLiabilityId: string | null = null;

  if (useMortgage && loanAmount > 0) {
    const loanRes = originateLoan(nextState, {
      liabilityType: 'mortgage',
      principalTHB: loanAmount,
      termMonths: params.termMonths ?? 240,
      collateralAssetValueTHB: price,
      monthlyIncomeTHB: params.monthlyIncomeTHB,
    });
    if (!loanRes.ok || !loanRes.liability) {
      return {
        ok: false,
        state,
        errorCode: loanRes.errorCode ?? 'MORTGAGE_REJECTED',
        messageTH: loanRes.messageTH ?? 'ไม่ผ่านเกณฑ์อนุมัติสินเชื่อบ้าน',
      };
    }
    nextState = loanRes.state;
    linkedLiabilityId = loanRes.liability.id;
  }

  const assetId = `asset_re_${state.meta.calendarYearCE}_${state.meta.subMonth}_${Object.keys(nextState.finance.assets).length + 1}`;
  const payRes = deductBankFirst(nextState, {
    transactionId: `buy_re_${assetId}`,
    yearCE: state.meta.calendarYearCE,
    subMonth: state.meta.subMonth,
    category: 'real_estate_purchase',
    amountTHB: downPayment,
    descriptionTH: `ซื้อ${template.nameTH}${useMortgage ? ' (ดาวน์)' : ''}`,
  });

  if (!payRes.ok) {
    return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS', messageTH: 'ยอดเงินไม่เพียงพอ' };
  }
  nextState = payRes.state;

  const asset: Asset = {
    id: assetId,
    version: 1,
    status: useMortgage ? 'mortgaged' : 'owned',
    startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
    endDate: null,
    ownerId: protagonist.id,
    assetType: 'real_estate',
    subType: template.subType,
    nameTH: template.nameTH,
    locationId: state.world.currentLocationId,
    purchasePriceTHB: price,
    currentMarketValueTHB: price,
    annualMaintenanceCostTHB: template.annualMaintenanceCostTHB,
    isRentedOut: false,
    monthlyRentalIncomeTHB: 0,
    linkedLiabilityId,
  };

  nextState = {
    ...nextState,
    finance: {
      ...nextState.finance,
      assets: {
        ...nextState.finance.assets,
        [assetId]: asset,
      },
    },
  };

  // Update primary household if moving into owned property
  if (protagonist.householdId && nextState.households[protagonist.householdId]) {
    const hh = nextState.households[protagonist.householdId]!;
    if (hh.housingType === 'with_parents_or_kin' || hh.housingType === 'rented_room' || hh.housingType === 'rented_house' || hh.housingType === 'homeless_or_shelter') {
      nextState = {
        ...nextState,
        households: {
          ...nextState.households,
          [hh.id]: {
            ...hh,
            housingType: template.housingType,
            residenceAssetId: assetId,
            activeRentMonthlyTHB: 0,
            maxPetsAllowed: template.maxPetsAllowed,
          },
        },
      };
    }
  }

  return {
    ok: true,
    state: nextState,
    asset,
    messageTH: `ซื้อ${template.nameTH}เรียบร้อยแล้ว`,
  };
}

export function sellAsset(
  state: GameState,
  assetId: string,
): { ok: boolean; state: GameState; netProceedsTHB: number; errorCode?: string; messageTH: string } {
  const asset = state.finance.assets[assetId];
  if (!asset || (asset.status !== 'owned' && asset.status !== 'mortgaged' && asset.status !== 'listed_for_sale')) {
    return { ok: false, state, netProceedsTHB: 0, errorCode: 'ASSET_NOT_SELLABLE', messageTH: 'ไม่พบทรัพย์สินที่สามารถขายได้' };
  }

  const grossSaleTHB = asset.currentMarketValueTHB;
  const sellingFeeTHB = asset.assetType === 'real_estate' ? roundTHB(grossSaleTHB * 0.03) : 0;
  let remainingDebt = 0;

  let nextState = state;
  if (asset.linkedLiabilityId) {
    const liab = nextState.finance.liabilities[asset.linkedLiabilityId];
    if (liab && (liab.status === 'active' || liab.status === 'restructured' || liab.status === 'defaulted')) {
      remainingDebt = liab.remainingBalanceTHB;
      const paidOffAmount = Math.min(remainingDebt, Math.max(0, grossSaleTHB - sellingFeeTHB));
      const leftoverDebt = roundTHB(remainingDebt - paidOffAmount);

      nextState = {
        ...nextState,
        finance: {
          ...nextState.finance,
          liabilities: {
            ...nextState.finance.liabilities,
            [liab.id]: {
              ...liab,
              remainingBalanceTHB: leftoverDebt,
              status: leftoverDebt <= 0 ? 'paid_off' : 'active',
              endDate: leftoverDebt <= 0 ? { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth } : null,
            },
          },
        },
      };
    }
  }

  const netProceedsTHB = roundTHB(Math.max(0, grossSaleTHB - sellingFeeTHB - remainingDebt));

  if (netProceedsTHB > 0) {
    const led = postLedgerTransaction(nextState, {
      transactionId: `sell_asset_${assetId}_${state.meta.calendarYearCE}`,
      yearCE: state.meta.calendarYearCE,
      subMonth: state.meta.subMonth,
      accountScope: 'bank_deposit',
      direction: 'inflow',
      category: 'asset_sale',
      amountTHB: netProceedsTHB,
      descriptionTH: `ขาย${asset.nameTH} (หักค่าธรรมเนียมและปิดหนี้จำนองแล้ว)`,
    });
    if (led.ok) nextState = led.state;
  }

  nextState = {
    ...nextState,
    finance: {
      ...nextState.finance,
      assets: {
        ...nextState.finance.assets,
        [assetId]: {
          ...asset,
          status: 'sold',
          isRentedOut: false,
          monthlyRentalIncomeTHB: 0,
          endDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
        },
      },
    },
  };

  return {
    ok: true,
    state: nextState,
    netProceedsTHB,
    messageTH: `ขาย${asset.nameTH}สำเร็จ รับเงินสุทธิ ${netProceedsTHB.toLocaleString('th-TH')} บาท`,
  };
}

export function buyVehicle(
  state: GameState,
  params: { templateId: string; useAutoLoan?: boolean; downPaymentRatio?: number; termMonths?: number; monthlyIncomeTHB?: number; isUsed?: boolean },
): { ok: boolean; state: GameState; asset?: Asset; errorCode?: string; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, errorCode: 'PROTAGONIST_DECEASED', messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }

  const template = VEHICLE_BY_ID.get(params.templateId);
  if (!template) {
    return { ok: false, state, errorCode: 'VEHICLE_NOT_FOUND', messageTH: 'ไม่พบยานพาหนะที่เลือก' };
  }

  const isUsedPurchase = Boolean(params.isUsed) && template.conditionTier !== 'used';
  const price = isUsedPurchase ? roundTHB(template.purchasePriceTHB * 0.6) : template.purchasePriceTHB;
  const useLoan = Boolean(params.useAutoLoan);
  const downRatio = useLoan ? Math.max(0.2, Math.min(0.9, params.downPaymentRatio ?? 0.25)) : 1.0;
  const downPayment = roundTHB(price * downRatio);
  const loanAmount = roundTHB(price - downPayment);

  const canAfford = roundTHB(Math.max(0, state.finance.bankBalanceTHB) + Math.max(0, state.finance.cashTHB)) >= downPayment;
  const payScope: 'personal_cash' | 'bank_deposit' | null = canAfford
    ? state.finance.bankBalanceTHB >= downPayment
      ? 'bank_deposit'
      : 'personal_cash'
    : null;

  if (!payScope) {
    return {
      ok: false,
      state,
      errorCode: 'INSUFFICIENT_FUNDS',
      messageTH: `เงินสดไม่เพียงพอสำหรับซื้อ${template.nameTH} (ต้องใช้ ${downPayment.toLocaleString('th-TH')} บาท)`,
    };
  }

  let nextState = state;
  let linkedLiabilityId: string | null = null;

  if (useLoan && loanAmount > 0) {
    const loanRes = originateLoan(nextState, {
      liabilityType: 'auto_loan',
      principalTHB: loanAmount,
      termMonths: params.termMonths ?? 48,
      collateralAssetValueTHB: price,
      monthlyIncomeTHB: params.monthlyIncomeTHB,
    });
    if (!loanRes.ok || !loanRes.liability) {
      return {
        ok: false,
        state,
        errorCode: loanRes.errorCode ?? 'AUTO_LOAN_REJECTED',
        messageTH: loanRes.messageTH ?? 'ไม่ผ่านเกณฑ์อนุมัติสินเชื่อรถยนต์',
      };
    }
    nextState = loanRes.state;
    linkedLiabilityId = loanRes.liability.id;
  }

  const assetId = `asset_veh_${state.meta.calendarYearCE}_${state.meta.subMonth}_${Object.keys(nextState.finance.assets).length + 1}`;
  const payRes = deductBankFirst(nextState, {
    transactionId: `buy_veh_${assetId}`,
    yearCE: state.meta.calendarYearCE,
    subMonth: state.meta.subMonth,
    category: 'vehicle_purchase',
    amountTHB: downPayment,
    descriptionTH: `ซื้อ${isUsedPurchase ? `${template.nameTH} (มือสอง)` : template.nameTH}`,
  });

  if (!payRes.ok) {
    return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS', messageTH: 'ยอดเงินไม่เพียงพอ' };
  }
  nextState = payRes.state;

  const asset: Asset = {
    id: assetId,
    version: 1,
    status: useLoan ? 'mortgaged' : 'owned',
    startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
    endDate: null,
    ownerId: protagonist.id,
    assetType: 'vehicle',
    subType: template.subType,
    nameTH: isUsedPurchase ? `${template.nameTH} (มือสอง)` : template.nameTH,
    locationId: state.world.currentLocationId,
    purchasePriceTHB: price,
    currentMarketValueTHB: price,
    annualMaintenanceCostTHB: template.annualMaintenanceCostTHB + template.annualFuelAndTaxTHB,
    isRentedOut: false,
    monthlyRentalIncomeTHB: 0,
    linkedLiabilityId,
  };

  return {
    ok: true,
    state: {
      ...nextState,
      finance: {
        ...nextState.finance,
        assets: {
          ...nextState.finance.assets,
          [assetId]: asset,
        },
      },
    },
    asset,
    messageTH: `ซื้อ${template.nameTH}เรียบร้อยแล้ว`,
  };
}

export function obtainDriverLicense(
  state: GameState,
  licenseCode: 'LIC_MOTO' | 'LIC_CAR' | 'LIC_BOAT' | 'LIC_PILOT_PPL',
): { ok: boolean; state: GameState; credential?: Credential; errorCode?: string; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, errorCode: 'PROTAGONIST_DECEASED', messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }

  const minAge = licenseCode === 'LIC_MOTO' ? 15 : 18;
  if (protagonist.age < minAge) {
    return {
      ok: false,
      state,
      errorCode: 'UNDERAGE_FOR_LICENSE',
      messageTH: `ต้องมีอายุ ${minAge} ปีขึ้นไปจึงจะสอบใบอนุญาตขับขี่ประเภทนี้ได้`,
    };
  }

  const alreadyHas = Object.values(state.education.credentials).some(
    (c) => c.code === licenseCode && c.status === 'active',
  );
  if (alreadyHas) {
    return { ok: false, state, errorCode: 'ALREADY_LICENSED', messageTH: 'มีใบอนุญาตประเภทนี้อยู่แล้ว' };
  }

  const fee = licenseCode === 'LIC_PILOT_PPL' ? 25000 : 500;
  if (state.finance.cashTHB < fee) {
    return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS', messageTH: 'เงินสดไม่เพียงพอสำหรับค่าธรรมเนียมสอบใบอนุญาต' };
  }

  const led = deductBankFirst(state, {
    transactionId: `lic_fee_${licenseCode}_${state.meta.calendarYearCE}`,
    yearCE: state.meta.calendarYearCE,
    subMonth: state.meta.subMonth,
    category: 'license_fee',
    amountTHB: fee,
    descriptionTH: `ค่าธรรมเนียมสอบใบอนุญาต (${licenseCode})`,
  });
  if (!led.ok) return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS', messageTH: 'ยอดเงินไม่เพียงพอ' };

  const credId = `cred_${licenseCode}_${state.meta.calendarYearCE}`;
  const nameMap: Record<typeof licenseCode, string> = {
    LIC_MOTO: 'ใบอนุญาตขับขี่รถจักรยานยนต์',
    LIC_CAR: 'ใบอนุญาตขับขี่รถยนต์ส่วนบุคคล',
    LIC_BOAT: 'ประกาศนียบัตรนายท้ายเรือ',
    LIC_PILOT_PPL: 'ใบอนุญาตนักบินส่วนบุคคล (PPL)',
  };

  const cred: Credential = {
    id: credId,
    version: 1,
    status: 'active',
    startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
    endDate: null,
    ownerId: protagonist.id,
    holderPersonId: protagonist.id,
    credentialType: licenseCode === 'LIC_PILOT_PPL' ? 'aviation_license' : 'driver_license',
    code: licenseCode,
    nameTH: nameMap[licenseCode],
    issuingInstitutionTH: 'กรมการขนส่งทางบก / หน่วยงานที่เกี่ยวข้อง (จำลอง)',
    loggedPracticeOrFlightHours: 10,
  };

  return {
    ok: true,
    credential: cred,
    state: {
      ...led.state,
      people: {
        ...led.state.people,
        [protagonist.id]: {
          ...protagonist,
          credentialIds: [...protagonist.credentialIds, credId],
        },
      },
      education: {
        ...led.state.education,
        credentialIds: [...led.state.education.credentialIds, credId],
        credentials: {
          ...led.state.education.credentials,
          [credId]: cred,
        },
      },
    },
    messageTH: `สอบผ่านและได้รับ${cred.nameTH}เรียบร้อยแล้ว`,
  };
}

export function updateAnnualAssetValuations(state: GameState): GameState {
  const regime = state.world.market?.economicRegime ?? 'neutral';
  const reDelta =
    regime === 'boom'
      ? 0.05
      : regime === 'expansion'
        ? 0.03
        : regime === 'neutral'
          ? 0.015
          : regime === 'slowdown'
            ? -0.02
            : -0.05;

  const nextAssets = { ...state.finance.assets };
  for (const asset of Object.values(nextAssets)) {
    if (asset.status !== 'owned' && asset.status !== 'mortgaged' && asset.status !== 'listed_for_sale') {
      continue;
    }
    if (asset.assetType === 'real_estate') {
      // Unrealized market value change — NEVER added to cashTHB
      nextAssets[asset.id] = {
        ...asset,
        currentMarketValueTHB: roundTHB(Math.max(10000, asset.currentMarketValueTHB * (1 + reDelta))),
      };
    } else if (asset.assetType === 'vehicle') {
      nextAssets[asset.id] = {
        ...asset,
        currentMarketValueTHB: roundTHB(Math.max(5000, asset.currentMarketValueTHB * 0.88)),
      };
    }
  }

  return {
    ...state,
    finance: {
      ...state.finance,
      assets: nextAssets,
    },
  };
}

export function toggleRentRealEstate(
  state: GameState,
  assetId: string,
): { ok: boolean; state: GameState; messageTH: string } {
  const asset = state.finance.assets[assetId];
  if (!asset || (asset.status !== 'owned' && asset.status !== 'mortgaged')) {
    return { ok: false, state, messageTH: 'ไม่พบทรัพย์สินที่สามารถปล่อยเช่าได้' };
  }
  if (asset.assetType !== 'real_estate') {
    return { ok: false, state, messageTH: 'สามารถปล่อยเช่าได้เฉพาะอสังหาริมทรัพย์เท่านั้น' };
  }
  const currentlyRented = asset.monthlyRentalIncomeTHB > 0;
  const computedRent = roundTHB(Math.max(2500, asset.currentMarketValueTHB * 0.0055));
  const nextRent = currentlyRented ? 0 : computedRent;
  const nextState: GameState = {
    ...state,
    finance: {
      ...state.finance,
      assets: {
        ...state.finance.assets,
        [asset.id]: {
          ...asset,
          monthlyRentalIncomeTHB: nextRent,
        },
      },
    },
  };
  return {
    ok: true,
    state: nextState,
    messageTH: currentlyRented
      ? `หยุดปล่อยเช่า ${asset.nameTH} แล้ว`
      : `ปล่อยเช่า ${asset.nameTH} สำเร็จ! รับค่าเช่า ฿${nextRent.toLocaleString()}/เดือน (฿${(nextRent * 12).toLocaleString()}/ปี)`,
  };
}

export function renovateOrRepairAsset(
  state: GameState,
  assetId: string,
): { ok: boolean; state: GameState; messageTH: string } {
  const asset = state.finance.assets[assetId];
  if (!asset || (asset.status !== 'owned' && asset.status !== 'mortgaged')) {
    return { ok: false, state, messageTH: 'ไม่พบทรัพย์สินที่ต้องการปรับปรุง' };
  }
  const isHouse = asset.assetType === 'real_estate';
  const cost = roundTHB(Math.max(isHouse ? 15000 : 3000, asset.currentMarketValueTHB * (isHouse ? 0.1 : 0.05)));
  const paid = deductBankFirst(state, {
    transactionId: `maint_${asset.id}_${state.meta.calendarYearCE}_${state.finance.ledger.length + 1}`,
    yearCE: state.meta.calendarYearCE,
    subMonth: state.meta.subMonth,
    category: 'maintenance',
    amountTHB: cost,
    descriptionTH: isHouse ? `รีโนเวตอสังหาริมทรัพย์: ${asset.nameTH}` : `ซ่อมบำรุงยานพาหนะ: ${asset.nameTH}`,
  });
  if (!paid.ok) {
    return { ok: false, state, messageTH: `ยอดเงินไม่พอสำหรับค่า${isHouse ? 'รีโนเวต' : 'ซ่อมบำรุง'} (฿${cost.toLocaleString()})` };
  }
  const newVal = roundTHB(asset.currentMarketValueTHB * (isHouse ? 1.18 : 1.08));
  const newRent =
    isHouse && asset.monthlyRentalIncomeTHB > 0
      ? roundTHB(Math.max(2500, newVal * 0.0055))
      : asset.monthlyRentalIncomeTHB;
  const nextState: GameState = {
    ...paid.state,
    finance: {
      ...paid.state.finance,
      assets: {
        ...paid.state.finance.assets,
        [asset.id]: {
          ...asset,
          currentMarketValueTHB: newVal,
          monthlyRentalIncomeTHB: newRent,
        },
      },
    },
  };
  return {
    ok: true,
    state: nextState,
    messageTH: isHouse
      ? `🔨 รีโนเวต ${asset.nameTH} สำเร็จ! (จ่าย ฿${cost.toLocaleString()}) มูลค่าเพิ่มเป็น ฿${newVal.toLocaleString()}${newRent > 0 ? ` · ค่าเช่าใหม่ ฿${newRent.toLocaleString()}/ด.` : ''}`
      : `🔧 ซ่อมบำรุง ${asset.nameTH} สำเร็จ! (จ่าย ฿${cost.toLocaleString()}) มูลค่าตลาดฟื้นเป็น ฿${newVal.toLocaleString()}`,
  };
}
