import {
  clampStat,
  type GameState,
  type LedgerEntry,
  type Person,
  roundTHB,
} from '../../domain/index.ts';
import { FOREIGN_COUNTRY_LOCATIONS, getLocationById, getRuleSetForLocation } from '../../data/locations/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';

export interface WorldMigrationResult {
  ok: boolean;
  state: GameState;
  errorCode?: string;
  messageTH: string;
}

const FX_SPREAD_RATE = 0.015;

function appendLedger(
  state: GameState,
  entry: Omit<LedgerEntry, 'id' | 'version' | 'status' | 'startDate' | 'endDate' | 'ownerId'>,
): GameState {
  const newEntry: LedgerEntry = {
    id: `led_${state.meta.calendarYearCE}_${state.meta.subMonth}_${state.finance.ledger.length + 1}`,
    version: 1,
    status: 'posted',
    startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
    endDate: null,
    ownerId: state.protagonistId,
    ...entry,
  };
  return {
    ...state,
    finance: {
      ...state.finance,
      ledger: [...state.finance.ledger, newEntry],
    },
  };
}

function appendLog(state: GameState, category: string, textTH: string): GameState {
  const prot = state.people[state.protagonistId];
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      lifeLog: [
        ...state.dynasty.lifeLog,
        {
          id: `log_world_${state.meta.calendarYearCE}_${state.meta.subMonth}_${state.dynasty.lifeLog.length + 1}`,
          yearCE: state.meta.calendarYearCE,
          subMonth: state.meta.subMonth,
          age: prot?.age ?? 0,
          category,
          textTH,
        },
      ],
    },
  };
}

export function getFxRateToTHB(state: GameState, currencyCode: string, fallbackRate = 1): number {
  if (currencyCode === 'THB') return 1;
  const marketRate = state.world.market?.fxRatesToTHB[currencyCode];
  if (typeof marketRate === 'number' && marketRate > 0) return marketRate;
  const locRate = FOREIGN_COUNTRY_LOCATIONS.find((l) => l.currencyCode === currencyCode)?.baseFxRateToTHB;
  if (typeof locRate === 'number' && locRate > 0) return locRate;
  return fallbackRate;
}

export function getForeignAccountBalances(state: GameState): Record<string, number> {
  const raw = state.world.flags.foreignCurrencyBalances;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      result[k] = roundTHB(v);
    }
  }
  return result;
}

export function convertCurrency(
  state: GameState,
  fromCurrency: string,
  toCurrency: string,
  amountInSource: number,
): WorldMigrationResult {
  if (amountInSource <= 0 || !Number.isFinite(amountInSource)) {
    return { ok: false, state, errorCode: 'INVALID_AMOUNT', messageTH: 'จำนวนเงินไม่ถูกต้อง' };
  }
  if (fromCurrency === toCurrency) {
    return { ok: false, state, errorCode: 'SAME_CURRENCY', messageTH: 'สกุลเงินต้นทางและปลายทางเหมือนกัน' };
  }

  const foreignBalances = getForeignAccountBalances(state);
  const fromRate = fromCurrency === 'THB' ? 1 : getFxRateToTHB(state, fromCurrency, 0);
  const toRate = toCurrency === 'THB' ? 1 : getFxRateToTHB(state, toCurrency, 0);
  if (fromRate <= 0 || toRate <= 0) {
    return { ok: false, state, errorCode: 'UNSUPPORTED_CURRENCY', messageTH: 'ไม่พบอัตราแลกเปลี่ยนสกุลเงินนี้' };
  }

  let nextState = state;
  if (fromCurrency === 'THB') {
    if (nextState.finance.cashTHB < amountInSource) {
      return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS', messageTH: 'เงินสดบาทไม่เพียงพอสำหรับการแลกเปลี่ยน' };
    }
    const thbValue = roundTHB(amountInSource);
    const netThbAfterSpread = roundTHB(thbValue * (1 - FX_SPREAD_RATE));
    const targetAmount = roundTHB(netThbAfterSpread / toRate);
    const newCash = roundTHB(nextState.finance.cashTHB - thbValue);
    nextState = {
      ...nextState,
      finance: { ...nextState.finance, cashTHB: newCash },
      world: {
        ...nextState.world,
        flags: {
          ...nextState.world.flags,
          foreignCurrencyBalances: {
            ...foreignBalances,
            [toCurrency]: roundTHB((foreignBalances[toCurrency] ?? 0) + targetAmount),
          },
        },
      },
    };
    nextState = appendLedger(nextState, {
      yearCE: nextState.meta.calendarYearCE,
      subMonth: nextState.meta.subMonth,
      accountScope: 'personal_cash',
      direction: 'outflow',
      category: 'fx_conversion',
      amountTHB: thbValue,
      balanceAfterTHB: newCash,
      descriptionTH: `แลกเงิน ${thbValue.toLocaleString()} THB เป็น ${targetAmount.toLocaleString()} ${toCurrency} (ค่าธรรมเนียม ${(FX_SPREAD_RATE * 100).toFixed(1)}%)`,
      transactionId: `fx_${nextState.meta.calendarYearCE}_${nextState.meta.subMonth}_${nextState.finance.ledger.length + 1}`,
    });
    return { ok: true, state: nextState, messageTH: `แลกเงินเป็น ${targetAmount} ${toCurrency} สำเร็จ` };
  }

  const currentForeign = foreignBalances[fromCurrency] ?? 0;
  if (currentForeign < amountInSource) {
    return { ok: false, state, errorCode: 'INSUFFICIENT_FOREIGN_FUNDS', messageTH: `ยอดเงิน ${fromCurrency} ไม่เพียงพอ` };
  }

  const grossThb = roundTHB(amountInSource * fromRate);
  const netThb = roundTHB(grossThb * (1 - FX_SPREAD_RATE));
  const updatedForeign = {
    ...foreignBalances,
    [fromCurrency]: roundTHB(currentForeign - amountInSource),
  };

  if (toCurrency === 'THB') {
    const newCash = roundTHB(nextState.finance.cashTHB + netThb);
    nextState = {
      ...nextState,
      finance: { ...nextState.finance, cashTHB: newCash },
      world: {
        ...nextState.world,
        flags: {
          ...nextState.world.flags,
          foreignCurrencyBalances: updatedForeign,
        },
      },
    };
    nextState = appendLedger(nextState, {
      yearCE: nextState.meta.calendarYearCE,
      subMonth: nextState.meta.subMonth,
      accountScope: 'personal_cash',
      direction: 'inflow',
      category: 'fx_conversion',
      amountTHB: netThb,
      balanceAfterTHB: newCash,
      descriptionTH: `แลกเงิน ${amountInSource} ${fromCurrency} เป็น ${netThb.toLocaleString()} THB`,
      transactionId: `fx_${nextState.meta.calendarYearCE}_${nextState.meta.subMonth}_${nextState.finance.ledger.length + 1}`,
    });
    return { ok: true, state: nextState, messageTH: `แลกเงินเป็น ${netThb.toLocaleString()} THB สำเร็จ` };
  }

  const targetAmount = roundTHB(netThb / toRate);
  updatedForeign[toCurrency] = roundTHB((updatedForeign[toCurrency] ?? 0) + targetAmount);
  nextState = {
    ...nextState,
    world: {
      ...nextState.world,
      flags: {
        ...nextState.world.flags,
        foreignCurrencyBalances: updatedForeign,
      },
    },
  };
  return { ok: true, state: nextState, messageTH: `แลกเงินเป็น ${targetAmount} ${toCurrency} สำเร็จ` };
}

export function travelToDestination(
  state: GameState,
  destinationLocationId: string,
  travelCostTHB?: number,
): WorldMigrationResult {
  const prot = state.people[state.protagonistId];
  if (!prot || !prot.isAlive) {
    return { ok: false, state, errorCode: 'PROTAGONIST_DECEASED', messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }
  if (state.law.isIncarcerated || prot.alternativePathState?.pathType === 'incarcerated') {
    return { ok: false, state, errorCode: 'INCARCERATED', messageTH: 'ไม่สามารถเดินทางได้ระหว่างต้องโทษจำคุก' };
  }
  const dest = getLocationById(destinationLocationId);
  if (!dest) {
    return { ok: false, state, errorCode: 'LOCATION_NOT_FOUND', messageTH: 'ไม่พบจุดหมายปลายทาง' };
  }
  if (prot.age < 15 && !prot.guardianIds.length && !prot.biologicalParentIds.length) {
    return { ok: false, state, errorCode: 'MINOR_TRAVEL_RESTRICTED', messageTH: 'ผู้เยาว์ไม่สามารถเดินทางลำพังได้' };
  }

  const defaultCost = dest.isThailand ? 2500 : Math.round(18000 * dest.costOfLivingMultiplier);
  const cost = roundTHB(travelCostTHB ?? defaultCost);
  if (state.finance.cashTHB < cost) {
    return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS', messageTH: `เงินสดไม่พอค่าเดินทาง (ต้องการ ${cost.toLocaleString()} บาท)` };
  }

  const rng = SeededRNGEngine.fromSerialized({
    lifeId: state.meta.saveId,
    lifeSeed: state.meta.lifeSeed,
    rngVersion: 'tls-rng-v1',
    ruleSetVersion: state.world.ruleSetId,
    streamCursors: state.events.rngCursors,
    records: state.events.rngRecords,
  });

  const { success: hasDelay } = rng.rollProbability(
    'world',
    state.meta.calendarYearCE,
    `travel_delay_${destinationLocationId}_${state.meta.subMonth}`,
    0.08,
  );
  const serialized = rng.serialize(10, state.meta.calendarYearCE);

  const newCash = roundTHB(state.finance.cashTHB - cost);
  const happinessDelta = hasDelay ? 2 : 6;
  const stressDelta = hasDelay ? 4 : -4;

  let nextState: GameState = {
    ...state,
    people: {
      ...state.people,
      [prot.id]: {
        ...prot,
        stats: {
          ...prot.stats,
          happiness: clampStat(prot.stats.happiness + happinessDelta),
        },
        secondaryStats: {
          ...prot.secondaryStats,
          stress: clampStat(prot.secondaryStats.stress + stressDelta),
        },
      },
    },
    finance: {
      ...state.finance,
      cashTHB: newCash,
    },
    events: {
      ...state.events,
      rngRecords: serialized.records,
      rngCursors: serialized.streamCursors,
    },
  };

  nextState = appendLedger(nextState, {
    yearCE: nextState.meta.calendarYearCE,
    subMonth: nextState.meta.subMonth,
    accountScope: 'personal_cash',
    direction: 'outflow',
    category: dest.isThailand ? 'domestic_travel' : 'international_travel',
    amountTHB: cost,
    balanceAfterTHB: newCash,
    descriptionTH: `เดินทางท่องเที่ยว${dest.provinceOrStateNameTH} (${dest.countryNameTH})`,
    transactionId: `travel_${nextState.meta.calendarYearCE}_${nextState.meta.subMonth}_${nextState.finance.ledger.length + 1}`,
  });
  nextState = appendLog(
    nextState,
    'world_travel',
    hasDelay
      ? `เดินทางไป${dest.provinceOrStateNameTH} แม้เที่ยวบิน/การเดินทางล่าช้าเล็กน้อย`
      : `เดินทางท่องเที่ยว${dest.provinceOrStateNameTH} อย่างราบรื่น`,
  );

  return {
    ok: true,
    state: nextState,
    messageTH: `เดินทางไป${dest.provinceOrStateNameTH} เรียบร้อย`,
  };
}


function spendLiquidBankFirst(
  finance: GameState['finance'],
  amountTHB: number,
): { ok: boolean; cashTHB: number; bankBalanceTHB: number } {
  const total = roundTHB(Math.max(0, finance.bankBalanceTHB) + Math.max(0, finance.cashTHB));
  if (total < amountTHB) return { ok: false, cashTHB: finance.cashTHB, bankBalanceTHB: finance.bankBalanceTHB };
  const fromBank = roundTHB(Math.min(Math.max(0, finance.bankBalanceTHB), amountTHB));
  const fromCash = roundTHB(amountTHB - fromBank);
  return {
    ok: true,
    bankBalanceTHB: roundTHB(finance.bankBalanceTHB - fromBank),
    cashTHB: roundTHB(finance.cashTHB - fromCash),
  };
}

export function relocateDomesticProvince(
  state: GameState,
  targetProvinceId: string,
  movingCostTHB = 12000,
): WorldMigrationResult {
  const prot = state.people[state.protagonistId];
  if (!prot || !prot.isAlive) {
    return { ok: false, state, errorCode: 'PROTAGONIST_DECEASED', messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }
  if (state.law.isIncarcerated) {
    return { ok: false, state, errorCode: 'INCARCERATED', messageTH: 'ผู้ต้องขังไม่สามารถย้ายถิ่นฐานได้' };
  }
  if (prot.age < 18) {
    return { ok: false, state, errorCode: 'MINOR_CANNOT_RELOCATE', messageTH: 'ผู้เยาว์ไม่สามารถย้ายจังหวัดด้วยตนเองโดยไม่มีผู้ปกครอง' };
  }

  const dest = getLocationById(targetProvinceId);
  if (!dest || !dest.isThailand) {
    return { ok: false, state, errorCode: 'INVALID_THAI_PROVINCE', messageTH: 'ปลายทางไม่ใช่จังหวัดในประเทศไทย' };
  }
  if (prot.residencyLocationId === targetProvinceId) {
    return { ok: false, state, errorCode: 'ALREADY_RESIDING', messageTH: 'พำนักอยู่ในจังหวัดนี้แล้ว' };
  }
  const spent = spendLiquidBankFirst(state.finance, movingCostTHB);
  if (!spent.ok) {
    return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS', messageTH: `ยอดเงินไม่เพียงพอสำหรับค่าย้ายถิ่นฐาน (ต้องการ ฿${movingCostTHB.toLocaleString()})` };
  }

  // Non-remote employment contracts terminate when moving provinces
  const updatedContracts = { ...state.career.contracts };
  let primaryContractId = prot.primaryContractId;
  for (const [cid, contract] of Object.entries(updatedContracts)) {
    if (contract.status === 'active' && !contract.isRemote) {
      updatedContracts[cid] = {
        ...contract,
        status: 'resigned',
        endDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
      };
      if (primaryContractId === cid) {
        primaryContractId = null;
      }
    }
  }

  const updatedHousehold =
    prot.householdId && state.households[prot.householdId]
      ? {
          ...state.households,
          [prot.householdId]: {
            ...state.households[prot.householdId]!,
            locationId: targetProvinceId,
          },
        }
      : state.households;

  const updatedPerson: Person = {
    ...prot,
    residencyLocationId: targetProvinceId,
    // birthLocationId & citizenshipLocationIds remain untouched!
    primaryContractId,
    employmentStatus: primaryContractId ? prot.employmentStatus : 'job_seeking',
  };

  let nextState: GameState = {
    ...state,
    people: {
      ...state.people,
      [prot.id]: updatedPerson,
    },
    households: updatedHousehold,
    career: {
      ...state.career,
      contracts: updatedContracts,
    },
    finance: {
      ...state.finance,
      cashTHB: spent.cashTHB,
      bankBalanceTHB: spent.bankBalanceTHB,
    },
    world: {
      ...state.world,
      currentLocationId: targetProvinceId,
      ruleSetId: dest.defaultRuleSetId,
    },
  };

  const usedBank = spent.bankBalanceTHB < state.finance.bankBalanceTHB;
  nextState = appendLedger(nextState, {
    yearCE: nextState.meta.calendarYearCE,
    subMonth: nextState.meta.subMonth,
    accountScope: usedBank ? 'bank_deposit' : 'personal_cash',
    direction: 'outflow',
    category: 'relocation',
    amountTHB: movingCostTHB,
    balanceAfterTHB: usedBank ? spent.bankBalanceTHB : spent.cashTHB,
    descriptionTH: `ย้ายภูมิลำเนาไปยังจังหวัด${dest.provinceOrStateNameTH}`,
    transactionId: `reloc_${nextState.meta.calendarYearCE}_${nextState.meta.subMonth}_${nextState.finance.ledger.length + 1}`,
  });
  nextState = appendLog(nextState, 'relocation', `ย้ายที่อยู่ไปยังจังหวัด${dest.provinceOrStateNameTH}`);

  return { ok: true, state: nextState, messageTH: `ย้ายไปยังจังหวัด${dest.provinceOrStateNameTH} สำเร็จ` };
}

export type VisaType = 'tourist' | 'student' | 'work_permit' | 'permanent_resident' | 'dependent';

export function applyForVisa(
  state: GameState,
  targetLocationId: string,
  visaType: VisaType,
): WorldMigrationResult {
  const prot = state.people[state.protagonistId];
  if (!prot || !prot.isAlive) {
    return { ok: false, state, errorCode: 'PROTAGONIST_DECEASED', messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }
  const dest = getLocationById(targetLocationId);
  if (!dest || dest.isThailand) {
    return { ok: false, state, errorCode: 'INVALID_FOREIGN_DESTINATION', messageTH: 'กรุณาเลือกประเทศปลายทางต่างประเทศ' };
  }
  if (state.law.criminalRecordCodes.length > 0 && visaType !== 'tourist') {
    return { ok: false, state, errorCode: 'CRIMINAL_RECORD_REJECTED', messageTH: 'ไม่ผ่านเกณฑ์ประวัติอาชญากรรมสำหรับการขอวีซ่าพำนัก/ทำงาน' };
  }

  const feeTHB = visaType === 'tourist' ? 3000 : visaType === 'permanent_resident' ? 45000 : 12000;
  const minFundsRequired =
    visaType === 'tourist' ? 30000 : visaType === 'student' ? 120000 : visaType === 'permanent_resident' ? 500000 : 80000;

  const totalLiquid = state.finance.cashTHB + state.finance.bankBalanceTHB;
  if (totalLiquid < minFundsRequired || state.finance.cashTHB < feeTHB) {
    return {
      ok: false,
      state,
      errorCode: 'INSUFFICIENT_FUNDS_FOR_VISA',
      messageTH: `ทุนทรัพย์ไม่ผ่านเกณฑ์ขอวีซ่า (ต้องมีสภาพคล่องอย่างน้อย ${minFundsRequired.toLocaleString()} บาท และเงินสดค่าธรรมเนียม ${feeTHB.toLocaleString()} บาท)`,
    };
  }

  const durationYears =
    visaType === 'tourist' ? 1 : visaType === 'student' ? 4 : visaType === 'work_permit' ? 3 : visaType === 'dependent' ? 2 : null;
  const expiresYearCE = durationYears === null ? null : state.meta.calendarYearCE + durationYears;
  const allowsEmployment = visaType === 'work_permit' || visaType === 'permanent_resident';

  const newCash = roundTHB(state.finance.cashTHB - feeTHB);
  let nextState: GameState = {
    ...state,
    people: {
      ...state.people,
      [prot.id]: {
        ...prot,
        activeVisa: {
          countryCode: dest.countryCode,
          visaType,
          expiresYearCE,
          allowsEmployment,
        },
      },
    },
    finance: {
      ...state.finance,
      cashTHB: newCash,
    },
  };

  nextState = appendLedger(nextState, {
    yearCE: nextState.meta.calendarYearCE,
    subMonth: nextState.meta.subMonth,
    accountScope: 'personal_cash',
    direction: 'outflow',
    category: 'visa_fee',
    amountTHB: feeTHB,
    balanceAfterTHB: newCash,
    descriptionTH: `ยื่นขอวีซ่า ${visaType} ประเทศ${dest.countryNameTH}`,
    transactionId: `visa_${nextState.meta.calendarYearCE}_${nextState.meta.subMonth}_${nextState.finance.ledger.length + 1}`,
  });
  nextState = appendLog(nextState, 'migration', `ได้รับอนุมัติวีซ่า (${visaType}) สำหรับประเทศ${dest.countryNameTH}`);

  return { ok: true, state: nextState, messageTH: `อนุมัติวีซ่า ${visaType} ประเทศ${dest.countryNameTH} สำเร็จ` };
}

export function migrateAbroad(
  state: GameState,
  targetLocationId: string,
  movingCostTHB = 45000,
): WorldMigrationResult {
  const prot = state.people[state.protagonistId];
  if (!prot || !prot.isAlive) {
    return { ok: false, state, errorCode: 'PROTAGONIST_DECEASED', messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }
  if (state.law.isIncarcerated) {
    return { ok: false, state, errorCode: 'INCARCERATED', messageTH: 'ผู้ต้องขังไม่สามารถย้ายประเทศได้' };
  }
  if (prot.age < 18) {
    return { ok: false, state, errorCode: 'MINOR_CANNOT_MIGRATE', messageTH: 'ผู้เยาว์ไม่สามารถย้ายประเทศลำพังได้' };
  }

  const dest = getLocationById(targetLocationId);
  if (!dest || dest.isThailand) {
    return { ok: false, state, errorCode: 'INVALID_FOREIGN_DESTINATION', messageTH: 'ปลายทางไม่ใช่ต่างประเทศ' };
  }

  const hasCitizenship = prot.citizenshipLocationIds.some((cid) => {
    if (cid === dest.id || cid === dest.countryCode) return true;
    const loc = getLocationById(cid);
    return loc?.countryCode === dest.countryCode;
  });

  const hasValidVisa =
    prot.activeVisa &&
    prot.activeVisa.countryCode === dest.countryCode &&
    (prot.activeVisa.expiresYearCE === null || prot.activeVisa.expiresYearCE >= state.meta.calendarYearCE);

  if (!hasCitizenship && !hasValidVisa) {
    return { ok: false, state, errorCode: 'VISA_REQUIRED', messageTH: `ต้องมีวีซ่าหรือสัญชาติของประเทศ${dest.countryNameTH} ก่อนย้ายถิ่นฐาน` };
  }
  if (state.finance.cashTHB < movingCostTHB) {
    return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS', messageTH: 'เงินสดไม่เพียงพอสำหรับค่าย้ายถิ่นฐานต่างประเทศ' };
  }

  const newCash = roundTHB(state.finance.cashTHB - movingCostTHB);
  const destRuleSet = getRuleSetForLocation(dest.id);

  // Remote assets & liabilities in Thailand/previous country are RETAINED (never deleted)
  const updatedContracts = { ...state.career.contracts };
  let primaryContractId = prot.primaryContractId;
  for (const [cid, contract] of Object.entries(updatedContracts)) {
    if (contract.status === 'active' && !contract.isRemote) {
      updatedContracts[cid] = {
        ...contract,
        status: 'resigned',
        endDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
      };
      if (primaryContractId === cid) primaryContractId = null;
    }
  }

  const migrationYearsMap =
    typeof state.world.flags.residencyYearsByCountry === 'object' && state.world.flags.residencyYearsByCountry !== null
      ? { ...(state.world.flags.residencyYearsByCountry as Record<string, number>) }
      : {};
  migrationYearsMap[dest.countryCode] = migrationYearsMap[dest.countryCode] ?? 0;

  let nextState: GameState = {
    ...state,
    people: {
      ...state.people,
      [prot.id]: {
        ...prot,
        residencyLocationId: dest.id,
        // birthLocationId & citizenshipLocationIds remain strictly independent!
        primaryContractId,
        employmentStatus: primaryContractId ? prot.employmentStatus : 'job_seeking',
      },
    },
    career: {
      ...state.career,
      contracts: updatedContracts,
    },
    finance: {
      ...state.finance,
      cashTHB: newCash,
    },
    world: {
      ...state.world,
      currentLocationId: dest.id,
      ruleSetId: destRuleSet.id,
      flags: {
        ...state.world.flags,
        residencyYearsByCountry: migrationYearsMap,
      },
    },
  };

  nextState = appendLedger(nextState, {
    yearCE: nextState.meta.calendarYearCE,
    subMonth: nextState.meta.subMonth,
    accountScope: 'personal_cash',
    direction: 'outflow',
    category: 'international_migration',
    amountTHB: movingCostTHB,
    balanceAfterTHB: newCash,
    descriptionTH: `ย้ายถิ่นฐานไปพำนักที่${dest.provinceOrStateNameTH} (${dest.countryNameTH})`,
    transactionId: `mig_${nextState.meta.calendarYearCE}_${nextState.meta.subMonth}_${nextState.finance.ledger.length + 1}`,
  });
  nextState = appendLog(nextState, 'migration', `ย้ายถิ่นฐานไปพำนักที่${dest.countryNameTH} (ทรัพย์สินและหนี้สินเดิมยังถูกเก็บรักษาไว้)`);

  return { ok: true, state: nextState, messageTH: `ย้ายไปพำนักที่${dest.countryNameTH} สำเร็จ` };
}

export function applyForNaturalization(state: GameState, targetLocationId?: string): WorldMigrationResult {
  const prot = state.people[state.protagonistId];
  if (!prot || !prot.isAlive) {
    return { ok: false, state, errorCode: 'PROTAGONIST_DECEASED', messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }

  const locId = targetLocationId ?? prot.residencyLocationId;
  const dest = getLocationById(locId);
  if (!dest || dest.isThailand) {
    return { ok: false, state, errorCode: 'INVALID_NATURALIZATION_TARGET', messageTH: 'ต้องพำนักในประเทศปลายทางเพื่อยื่นขอสัญชาติ' };
  }

  const alreadyCitizen = prot.citizenshipLocationIds.some((cid) => {
    if (cid === dest.id || cid === dest.countryCode) return true;
    return getLocationById(cid)?.countryCode === dest.countryCode;
  });
  if (alreadyCitizen) {
    return { ok: false, state, errorCode: 'ALREADY_CITIZEN', messageTH: `ถือสัญชาติประเทศ${dest.countryNameTH} อยู่แล้ว` };
  }

  if (prot.residencyLocationId !== dest.id) {
    return { ok: false, state, errorCode: 'NOT_RESIDING_IN_COUNTRY', messageTH: `ต้องพำนักอยู่ในประเทศ${dest.countryNameTH} จึงจะขอโอนสัญชาติได้` };
  }

  const yearsMap =
    typeof state.world.flags.residencyYearsByCountry === 'object' && state.world.flags.residencyYearsByCountry !== null
      ? (state.world.flags.residencyYearsByCountry as Record<string, number>)
      : {};
  const yearsResided = yearsMap[dest.countryCode] ?? 0;
  const requiredYears = prot.activeVisa?.visaType === 'permanent_resident' ? 3 : 5;
  if (yearsResided < requiredYears) {
    return {
      ok: false,
      state,
      errorCode: 'INSUFFICIENT_RESIDENCY_YEARS',
      messageTH: `ต้องพำนักต่อเนื่องอย่างน้อย ${requiredYears} ปี (ปัจจุบัน ${yearsResided} ปี)`,
    };
  }

  if (state.law.criminalRecordCodes.length > 0 || prot.secondaryStats.conduct < 40) {
    return { ok: false, state, errorCode: 'CONDUCT_OR_CRIMINAL_CHECK_FAILED', messageTH: 'ไม่ผ่านเกณฑ์ความประพฤติหรือประวัติอาชญากรรม' };
  }

  const feeTHB = 35000;
  if (state.finance.cashTHB < feeTHB) {
    return { ok: false, state, errorCode: 'INSUFFICIENT_FUNDS', messageTH: 'เงินสดไม่พอค่าธรรมเนียมขอโอนสัญชาติ' };
  }

  const newCash = roundTHB(state.finance.cashTHB - feeTHB);
  const nextCitizenships = [...prot.citizenshipLocationIds, dest.id];

  let nextState: GameState = {
    ...state,
    people: {
      ...state.people,
      [prot.id]: {
        ...prot,
        citizenshipLocationIds: nextCitizenships,
        activeVisa: null,
      },
    },
    finance: {
      ...state.finance,
      cashTHB: newCash,
    },
  };

  nextState = appendLedger(nextState, {
    yearCE: nextState.meta.calendarYearCE,
    subMonth: nextState.meta.subMonth,
    accountScope: 'personal_cash',
    direction: 'outflow',
    category: 'naturalization_fee',
    amountTHB: feeTHB,
    balanceAfterTHB: newCash,
    descriptionTH: `ค่าธรรมเนียมยื่นขอสัญชาติประเทศ${dest.countryNameTH}`,
    transactionId: `nat_${nextState.meta.calendarYearCE}_${nextState.meta.subMonth}_${nextState.finance.ledger.length + 1}`,
  });
  nextState = appendLog(nextState, 'naturalization', `ได้รับอนุมัติสัญชาติประเทศ${dest.countryNameTH} (สัญชาติเกิดยังคงเดิม)`);

  return { ok: true, state: nextState, messageTH: `ได้รับสัญชาติประเทศ${dest.countryNameTH} สำเร็จ` };
}

export function processAnnualResidencyAndVisas(state: GameState, yearCE: number): GameState {
  const prot = state.people[state.protagonistId];
  if (!prot || !prot.isAlive) return state;

  const currentLoc = getLocationById(prot.residencyLocationId);
  let nextState = state;

  if (currentLoc && !currentLoc.isThailand) {
    const prevMap =
      typeof nextState.world.flags.residencyYearsByCountry === 'object' &&
      nextState.world.flags.residencyYearsByCountry !== null
        ? { ...(nextState.world.flags.residencyYearsByCountry as Record<string, number>) }
        : {};
    prevMap[currentLoc.countryCode] = (prevMap[currentLoc.countryCode] ?? 0) + 1;
    nextState = {
      ...nextState,
      world: {
        ...nextState.world,
        flags: {
          ...nextState.world.flags,
          residencyYearsByCountry: prevMap,
        },
      },
    };
  }

  const visa = prot.activeVisa;
  if (visa && visa.expiresYearCE !== null && yearCE > visa.expiresYearCE) {
    const isForeignResident = currentLoc && !currentLoc.isThailand && currentLoc.countryCode === visa.countryCode;
    const nextProt: Person = {
      ...prot,
      activeVisa: null,
    };
    nextState = {
      ...nextState,
      people: {
        ...nextState.people,
        [prot.id]: nextProt,
      },
      world: {
        ...nextState.world,
        flags: {
          ...nextState.world.flags,
          visaExpiredWarning: isForeignResident ? `${visa.countryCode}:${yearCE}` : null,
        },
      },
    };
    if (isForeignResident) {
      nextState = appendLog(
        nextState,
        'visa_expired',
        `วีซ่าในประเทศ${currentLoc.countryNameTH} หมดอายุแล้ว กรุณาต่ออายุวีซ่าหรือเดินทางกลับ`,
      );
    }
  }

  return nextState;
}
