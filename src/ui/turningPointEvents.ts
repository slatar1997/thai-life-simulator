import { clampStat, type GameState, type Liability } from '../domain/index.ts';
import type { SpecialRoleEvent } from './specialRoleEvents.ts';
import { addToBank, getUltimateData, payFromBankFirst, randInt, rollChance, uniqueId, withUltimateData } from './ultimateState.ts';

function patchProtagonist(
  state: GameState,
  delta: {
    happiness?: number;
    health?: number;
    smarts?: number;
    looks?: number;
    fame?: number;
    conduct?: number;
    stress?: number;
  },
): GameState {
  const p = state.people[state.protagonistId];
  if (!p) return state;
  return {
    ...state,
    people: {
      ...state.people,
      [p.id]: {
        ...p,
        stats: {
          ...p.stats,
          happiness: clampStat(p.stats.happiness + (delta.happiness ?? 0)),
          health: clampStat(p.stats.health + (delta.health ?? 0)),
          smarts: clampStat(p.stats.smarts + (delta.smarts ?? 0)),
          looks: clampStat(p.stats.looks + (delta.looks ?? 0)),
        },
        secondaryStats: {
          ...p.secondaryStats,
          fame: clampStat(p.secondaryStats.fame + (delta.fame ?? 0)),
          conduct: clampStat(p.secondaryStats.conduct + (delta.conduct ?? 0)),
          stress: clampStat(p.secondaryStats.stress + (delta.stress ?? 0)),
        },
      },
    },
  };
}

function getTotalLiquidFunds(state: GameState): number {
  return Math.max(0, state.finance.bankBalanceTHB) + Math.max(0, state.finance.cashTHB);
}

/** ตัดเงินเป็นเปอร์เซ็นต์จากเงินที่มีจริง (หักบัญชีก่อนเงินสด) */
function deductPercentLiquid(state: GameState, ratio: number, descriptionTH: string): { state: GameState; deductedTHB: number } {
  const total = getTotalLiquidFunds(state);
  const target = Math.round(total * Math.max(0, Math.min(1, ratio)));
  if (target <= 0) return { state, deductedTHB: 0 };
  const paid = payFromBankFirst(state, target, descriptionTH);
  return { state: paid.state, deductedTHB: target };
}

function currentYearMonth(state: GameState) {
  return { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth };
}

/** เพิ่มหนี้จริงเข้า finance.liabilities */
function addTurningPointLiability(
  state: GameState,
  params: {
    liabilityType: Liability['liabilityType'];
    lenderNameTH: string;
    principalTHB: number;
    annualInterestRate: number;
    monthlyPaymentTHB: number;
  },
): GameState {
  const id = uniqueId('liab_tp');
  const liability: Liability = {
    id,
    version: 1,
    status: 'active',
    startDate: currentYearMonth(state),
    endDate: null,
    ownerId: state.protagonistId,
    liabilityType: params.liabilityType,
    lenderNameTH: params.lenderNameTH,
    principalTHB: params.principalTHB,
    remainingBalanceTHB: params.principalTHB,
    annualInterestRate: params.annualInterestRate,
    monthlyPaymentTHB: params.monthlyPaymentTHB,
    missedPaymentsCount: 0,
  };
  return {
    ...state,
    finance: {
      ...state.finance,
      liabilities: {
        ...state.finance.liabilities,
        [id]: liability,
      },
    },
  };
}

/** ส่งเข้าเรือนจำจริงพร้อมประวัติอาชญากรรม */
function sendToPrison(state: GameState, years: number, crimeCode: string): GameState {
  const u = getUltimateData(state);
  const nextCodes = state.law.criminalRecordCodes.includes(crimeCode)
    ? state.law.criminalRecordCodes
    : [...state.law.criminalRecordCodes, crimeCode];
  const ym = currentYearMonth(state);
  const terminatedContracts = Object.fromEntries(
    Object.entries(state.career.contracts).map(([id, c]) => [
      id,
      c.status === 'active'
        ? { ...c, status: 'terminated' as const, endDate: ym }
        : c,
    ]),
  );
  const jailedState: GameState = {
    ...state,
    career: {
      ...state.career,
      contracts: terminatedContracts,
    },
    law: {
      ...state.law,
      isIncarcerated: true,
      criminalRecordCodes: nextCodes,
    },
  };
  return withUltimateData(jailedState, { ...u, prisonYearsLeft: Math.max(u.prisonYearsLeft, years) });
}

/** ยุติสัญญาจ้างงานปัจจุบันทั้งหมด */
function terminateActiveJobs(state: GameState): GameState {
  const ym = currentYearMonth(state);
  const terminatedContracts = Object.fromEntries(
    Object.entries(state.career.contracts).map(([id, c]) => [
      id,
      c.status === 'active'
        ? { ...c, status: 'terminated' as const, endDate: ym }
        : c,
    ]),
  );
  return {
    ...state,
    career: {
      ...state.career,
      contracts: terminatedContracts,
    },
  };
}

/** ค้นหาความสัมพันธ์คู่สมรสที่ยัง active และยังมีชีวิต */
function findActiveSpouseEdge(state: GameState) {
  return Object.values(state.relationships).find((r) => {
    if (r.status !== 'active') return false;
    if (r.roleAtoB !== 'spouse' && r.roleBtoA !== 'spouse') return false;
    const otherId = r.personAId === state.protagonistId ? r.personBId : r.personAId;
    return Boolean(state.people[otherId]?.isAlive);
  });
}

function divorceActiveSpouse(state: GameState): GameState {
  const edge = findActiveSpouseEdge(state);
  if (!edge) return state;
  const prot = state.people[state.protagonistId];
  const nextPeople = prot
    ? {
        ...state.people,
        [prot.id]: {
          ...prot,
          spouseId: null,
        },
      }
    : state.people;
  return {
    ...state,
    people: nextPeople,
    relationships: {
      ...state.relationships,
      [edge.id]: {
        ...edge,
        status: 'divorced_ended',
        roleAtoB: 'ex_spouse',
        roleBtoA: 'ex_spouse',
        closeness: 0,
        trust: 0,
        conflict: 100,
        endDate: currentYearMonth(state),
      },
    },
  };
}

function markTurningPointTriggered(state: GameState, tpId: string): GameState {
  const protAge = state.people[state.protagonistId]?.age ?? 0;
  const prevList = Array.isArray(state.world.flags.triggeredTurningPoints)
    ? (state.world.flags.triggeredTurningPoints as string[])
    : [];
  const nextList = prevList.includes(tpId) ? prevList : [...prevList, tpId];
  return {
    ...state,
    world: {
      ...state.world,
      flags: {
        ...state.world.flags,
        triggeredTurningPoints: nextList,
        lastTurningPointAge: protAge,
      },
    },
  };
}

function finalizeTurningPoint(
  state: GameState,
  tpId: string,
  msg: string,
  category: 'career' | 'finance' | 'health' | 'law' | 'activity' | 'meta',
): { state: GameState; noticeTH: string } {
  const marked = markTurningPointTriggered(state, tpId);
  const u = getUltimateData(marked);
  return {
    state: withUltimateData(marked, u, `⚡ [จุดหักเหชีวิต] ${msg}`, category),
    noticeTH: `⚡ ${msg}`,
  };
}

const FLEE_PROVINCES = [
  { id: 'loc_chiang_mai', nameTH: 'เชียงใหม่' },
  { id: 'loc_khon_kaen', nameTH: 'ขอนแก่น' },
  { id: 'loc_songkhla', nameTH: 'สงขลา' },
  { id: 'loc_chonburi', nameTH: 'ชลบุรี' },
  { id: 'loc_phuket', nameTH: 'ภูเก็ต' },
];

/**
 * สุ่มเหตุการณ์ "จุดหักเหชีวิต" (Life-Altering / Plot-Twist Turning Points)
 * เกิดได้ตั้งแต่ช่วงอายุ 16 ปีขึ้นไป มีคูลดาวน์อย่างน้อย 4 ปี และแต่ละเหตุการณ์เกิดได้ครั้งเดียวต่อชีวิต
 */
export function rollTurningPointEvent(state: GameState): SpecialRoleEvent | null {
  const prot = state.people[state.protagonistId];
  if (!prot || !prot.isAlive) return null;
  if (prot.age < 16) return null;

  const triggered = Array.isArray(state.world.flags.triggeredTurningPoints)
    ? (state.world.flags.triggeredTurningPoints as string[])
    : [];
  const lastAge = typeof state.world.flags.lastTurningPointAge === 'number'
    ? state.world.flags.lastTurningPointAge
    : -99;

  // คูลดาวน์อย่างน้อย 4 ปีระหว่างจุดหักเหชีวิต
  if (prot.age - lastAge < 4) return null;

  // โอกาสสุ่ม 16% ต่อปี (เฉลี่ย 2-4 ครั้งตลอดชีวิต)
  if (!rollChance(0.16)) return null;

  const liquid = getTotalLiquidFunds(state);
  const hasSpouse = Boolean(findActiveSpouseEdge(state));
  const hasBusiness = Object.values(state.ventures.businesses).some((b) => b.status === 'active');

  const candidates: Array<{ id: string; build: () => SpecialRoleEvent }> = [];

  // 1. ถูกใส่ร้ายเป็นแพะรับบาป
  if (!triggered.includes('tp_framed_scapegoat') && prot.age >= 20 && !state.law.isIncarcerated) {
    candidates.push({
      id: 'tp_framed_scapegoat',
      build: () => ({
        id: `tp_framed_scapegoat_${state.meta.calendarYearCE}`,
        badgeTH: '⚡ จุดหักเหชีวิต • คดีความพลิกชะตา',
        titleTH: 'ถูกใส่ร้ายเป็นแพะรับบาปคดีฉ้อโกง!',
        descriptionTH: 'เอกสารปลอมที่มีชื่อคุณหลุดออกสื่อ ตำรวจออกหมายเรียกคดีฉ้อโกงมูลค่าหลายสิบล้าน ทั้งที่คุณไม่รู้เรื่องเลย! คุณจะตัดสินใจอย่างไร?',
        isTurningPoint: true,
        choices: [
          {
            id: 'hire_top_lawyer',
            labelTH: '💼 จ้างทีมทนายระดับประเทศสู้คดี (250,000 บาท)',
            apply: (s) => {
              const paid = payFromBankFirst(s, 250_000, 'จ้างทีมทนายสู้คดีแพะรับบาป');
              if (!paid.ok) {
                const debtState = addTurningPointLiability(s, {
                  liabilityType: 'personal_loan',
                  lenderNameTH: 'กู้ยืมค่าทนายสู้คดี',
                  principalTHB: 250_000,
                  annualInterestRate: 0.12,
                  monthlyPaymentTHB: 8500,
                });
                if (rollChance(0.75)) {
                  const won = addToBank(patchProtagonist(debtState, { fame: 18, happiness: 15, conduct: 8 }), 450_000);
                  return finalizeTurningPoint(won, 'tp_framed_scapegoat', 'กู้เงินจ้างทนายสู้จนชนะคดี! ศาลยกฟ้องและได้ค่าชดเชยชื่อเสียง 450,000 บาท', 'law');
                }
                const jailed = sendToPrison(patchProtagonist(debtState, { happiness: -30, stress: 25 }), 2, 'framed_fraud');
                return finalizeTurningPoint(jailed, 'tp_framed_scapegoat', 'พยานหลักฐานถูกจัดฉากจนแพ้คดี! ถูกตัดสินจำคุก 2 ปีพร้อมหนี้ค่าทนาย', 'law');
              }
              if (rollChance(0.82)) {
                const won = addToBank(patchProtagonist(paid.state, { fame: 22, happiness: 18, conduct: 10 }), 500_000);
                return finalizeTurningPoint(won, 'tp_framed_scapegoat', 'ทนายงัดหลักฐานเด็ดชนะคดีขาดลอย! ได้รับเงินชดเชย 500,000 บาทและชื่อเสียงพุ่ง', 'law');
              }
              const jailed = sendToPrison(patchProtagonist(paid.state, { happiness: -28, stress: 22 }), 2, 'framed_fraud');
              return finalizeTurningPoint(jailed, 'tp_framed_scapegoat', 'แม้จ้างทนายดังแต่หลักฐานถูกจัดฉากแน่นหนา! ถูกจำคุก 2 ปี', 'law');
            },
          },
          {
            id: 'plead_guilty',
            labelTH: '🙏 ยอมรับสารภาพขอศาลลดโทษ (ติดคุก 1 ปี)',
            apply: (s) => {
              const jailed = sendToPrison(patchProtagonist(s, { happiness: -25, stress: 15, conduct: -10 }), 1, 'framed_fraud');
              return finalizeTurningPoint(jailed, 'tp_framed_scapegoat', 'ยอมจำนนรับสารภาพทั้งที่ไม่ได้ทำ ถูกจำคุก 1 ปีและเสียงานเดิมทั้งหมด', 'law');
            },
          },
          {
            id: 'flee_province',
            labelTH: '🏃 หอบกระเป๋าหนีไปตั้งตัวจังหวัดอื่น (50,000 บาท)',
            apply: (s) => {
              const paid = payFromBankFirst(s, 50_000, 'ค่าเดินทางหลบหนีคดี');
              const dest = FLEE_PROVINCES[randInt(0, FLEE_PROVINCES.length - 1)]!;
              const moved: GameState = {
                ...terminateActiveJobs(paid.state),
                world: { ...paid.state.world, currentLocationId: dest.id },
              };
              const patched = patchProtagonist(moved, { stress: 22, happiness: -12, conduct: -15 });
              return finalizeTurningPoint(patched, 'tp_framed_scapegoat', `ตัดสินใจทิ้งชีวิตเดิมหลบหนีไปตั้งต้นใหม่ที่จังหวัด${dest.nameTH} รอดคุกหวุดหวิด`, 'law');
            },
          },
        ],
      }),
    });
  }

  // 2. เพื่อนสนิทเบี้ยวหนี้ค้ำประกัน
  if (!triggered.includes('tp_guarantor_betrayal') && prot.age >= 22 && liquid >= 80_000) {
    candidates.push({
      id: 'tp_guarantor_betrayal',
      build: () => ({
        id: `tp_guarantor_betrayal_${state.meta.calendarYearCE}`,
        badgeTH: '⚡ จุดหักเหชีวิต • วิกฤตหนี้สิน',
        titleTH: 'เพื่อนสนิทเบี้ยวหนี้ค้ำประกัน 1.2 ล้านบาท!',
        descriptionTH: 'เพื่อนที่คุณเคยเซ็นค้ำประกันให้หอบเงินหนีไปต่างประเทศ! ธนาคารส่งหมายบังคับคดีให้คุณรับผิดชอบหนี้ 1,200,000 บาทแทนทันที',
        isTurningPoint: true,
        choices: [
          {
            id: 'settle_and_installment',
            labelTH: '💳 ยอมจ่ายเงินสด 40% และผ่อนส่วนที่เหลือ 700,000 บาท',
            apply: (s) => {
              const { state: s1, deductedTHB } = deductPercentLiquid(s, 0.4, 'จ่ายหนี้ค้ำประกันแทนเพื่อน');
              const s2 = addTurningPointLiability(s1, {
                liabilityType: 'personal_loan',
                lenderNameTH: 'หนี้ค้ำประกันแทนเพื่อน',
                principalTHB: 700_000,
                annualInterestRate: 0.09,
                monthlyPaymentTHB: 14_500,
              });
              const patched = patchProtagonist(s2, { happiness: -20, stress: 22 });
              return finalizeTurningPoint(
                patched,
                'tp_guarantor_betrayal',
                `ต้องควักเงินจ่ายทันที ${deductedTHB.toLocaleString()} บาท และแบกหนี้ผ่อนต่ออีก 700,000 บาท`,
                'finance',
              );
            },
          },
          {
            id: 'fight_court_debt',
            labelTH: '⚖️ จ้างทนายสู้ขอไกล่เกลี่ยลดหนี้ (60,000 บาท)',
            apply: (s) => {
              const paid = payFromBankFirst(s, 60_000, 'ค่าทนายไกล่เกลี่ยหนี้ค้ำประกัน');
              if (rollChance(0.55)) {
                const s2 = addTurningPointLiability(paid.state, {
                  liabilityType: 'personal_loan',
                  lenderNameTH: 'หนี้ค้ำประกัน (ประนอมหนี้ศาล)',
                  principalTHB: 350_000,
                  annualInterestRate: 0.06,
                  monthlyPaymentTHB: 7500,
                });
                const patched = patchProtagonist(s2, { happiness: -8, stress: 10, smarts: 4 });
                return finalizeTurningPoint(patched, 'tp_guarantor_betrayal', 'ศาลเมตตาช่วยประนอมหนี้ลดภาระลงเหลือ 350,000 บาท รอดล้มละลาย!', 'finance');
              }
              const s2 = addTurningPointLiability(paid.state, {
                liabilityType: 'court_fine_or_restitution',
                lenderNameTH: 'หนี้ค้ำประกันตามคำพิพากษา',
                principalTHB: 1_200_000,
                annualInterestRate: 0.12,
                monthlyPaymentTHB: 24_000,
              });
              const s3: GameState = {
                ...s2,
                finance: { ...s2.finance, creditScore: Math.max(300, s2.finance.creditScore - 90) },
              };
              const patched = patchProtagonist(s3, { happiness: -25, stress: 28 });
              return finalizeTurningPoint(patched, 'tp_guarantor_betrayal', 'ศาลพิพากษาให้รับผิดชอบหนี้เต็มจำนวน 1,200,000 บาท เครดิตสกอร์ร่วงหนัก!', 'finance');
            },
          },
          {
            id: 'declare_bankruptcy',
            labelTH: '🕳️ ยอมถูกอายัดบัญชี 80% และเสียเครดิตเพื่อจบเรื่อง',
            apply: (s) => {
              const { state: s1, deductedTHB } = deductPercentLiquid(s, 0.8, 'ถูกบังคับคดียึดเงินค้ำประกัน');
              const s2: GameState = {
                ...s1,
                finance: { ...s1.finance, creditScore: 350, isBankrupt: true },
              };
              const patched = patchProtagonist(s2, { happiness: -30, stress: 25 });
              return finalizeTurningPoint(
                patched,
                'tp_guarantor_betrayal',
                `ถูกอายัดเงินไป ${deductedTHB.toLocaleString()} บาท และติดสถานะล้มละลาย แต่ปลดหนี้ค้ำประกันจบลง`,
                'finance',
              );
            },
          },
        ],
      }),
    });
  }

  // 3. ถูกรางวัลที่ 1 สลากกินแบ่งรัฐบาล
  if (!triggered.includes('tp_lottery_jackpot') && prot.age >= 18) {
    candidates.push({
      id: 'tp_lottery_jackpot',
      build: () => ({
        id: `tp_lottery_jackpot_${state.meta.calendarYearCE}`,
        badgeTH: '⚡ จุดหักเหชีวิต • โชคชะตาพลิกฟ้า',
        titleTH: 'ถูกรางวัลที่ 1 มูลค่า 12,000,000 บาท!!',
        descriptionTH: 'คุณหยิบสลาก 2 ใบที่ซื้อเก็บไว้มาตรวจ... เลข 6 หลักตรงเป๊ะทุกรางวัล! เงิน 12 ล้านบาทกำลังจะเปลี่ยนฐานะของคุณในพริบตา',
        isTurningPoint: true,
        choices: [
          {
            id: 'quiet_claim',
            labelTH: '🤫 ขึ้นเงินเงียบๆ ฝากธนาคารไม่บอกใคร (+11.94 ล้านบาท)',
            apply: (s) => {
              const rich = addToBank(patchProtagonist(s, { happiness: 35, stress: -20 }), 11_940_000);
              return finalizeTurningPoint(rich, 'tp_lottery_jackpot', 'ขึ้นเงินรางวัลที่ 1 แบบเงียบเชียบ! รับสุทธิ 11,940,000 บาทเข้าบัญชี ชีวิตพลิกเป็นเศรษฐี', 'finance');
            },
          },
          {
            id: 'celebrate_big',
            labelTH: '📣 จัดงานฉลองใหญ่ แจกญาติพี่น้องและออกข่าว (+9.5 ล้านบาท)',
            apply: (s) => {
              const rich = addToBank(patchProtagonist(s, { happiness: 40, fame: 30, conduct: 10 }), 9_500_000);
              return finalizeTurningPoint(rich, 'tp_lottery_jackpot', 'กลายเป็นเศรษฐีใหม่ดังทั่วประเทศ! แจกญาติและเหลือเก็บ 9,500,000 บาท (ชื่อเสียง +30%)', 'finance');
            },
          },
          {
            id: 'donate_hospital',
            labelTH: '🙏 บริจาค 3 ล้านบาทให้โรงพยาบาล (+8.94 ล้านบาท)',
            apply: (s) => {
              const rich = addToBank(patchProtagonist(s, { happiness: 45, fame: 25, conduct: 25, stress: -25 }), 8_940_000);
              return finalizeTurningPoint(rich, 'tp_lottery_jackpot', 'บริจาคเงินรางวัล 3 ล้านบาทสร้างตึกผู้ป่วย และรับเงินเข้าบัญชี 8,940,000 บาท ผู้คนยกย่องทั่วไทย', 'finance');
            },
          },
        ],
      }),
    });
  }

  // 4. พินัยกรรมลับจากญาติมหาเศรษฐี
  if (!triggered.includes('tp_distant_billionaire_will') && prot.age >= 20) {
    candidates.push({
      id: 'tp_distant_billionaire_will',
      build: () => ({
        id: `tp_distant_billionaire_will_${state.meta.calendarYearCE}`,
        badgeTH: '⚡ จุดหักเหชีวิต • มรดกลับตระกูล',
        titleTH: 'พินัยกรรมลับจากญาติมหาเศรษฐี!',
        descriptionTH: 'ทนายความประจำตระกูลเชิญคุณเปิดพินัยกรรมของญาติผู้ใหญ่ที่ไร้ทายาท ซึ่งระบุยกมรดกก้อนโตให้คุณ ท่ามกลางสายตาไม่พอใจของญาติคนอื่น',
        isTurningPoint: true,
        choices: [
          {
            id: 'keep_all_will',
            labelTH: '💰 รับมรดกทั้งหมดแต่เพียงผู้เดียว (+6,500,000 บาท)',
            apply: (s) => {
              const rich = addToBank(patchProtagonist(s, { happiness: 25, stress: 15 }), 6_500_000);
              return finalizeTurningPoint(rich, 'tp_distant_billionaire_will', 'รับมรดก 6,500,000 บาทเข้าบัญชีแต่เพียงผู้เดียว แม้ญาติบางคนจะไม่พอใจก็ตาม', 'activity');
            },
          },
          {
            id: 'share_with_relatives',
            labelTH: '🤝 แบ่งให้ญาติคนละครึ่งเพื่อความปรองดอง (+3,200,000 บาท)',
            apply: (s) => {
              const rich = addToBank(patchProtagonist(s, { happiness: 30, conduct: 15, stress: -10 }), 3_200_000);
              return finalizeTurningPoint(rich, 'tp_distant_billionaire_will', 'แบ่งมรดกอย่างยุติธรรม รับเงิน 3,200,000 บาทพร้อมความสงบสุขในตระกูล', 'activity');
            },
          },
          {
            id: 'sue_extra_land',
            labelTH: '⚔️ ฟ้องศาลทวงที่ดินผืนใหญ่เพิ่ม (เสี่ยง 50/50!)',
            apply: (s) => {
              if (rollChance(0.5)) {
                const rich = addToBank(patchProtagonist(s, { happiness: 38, fame: 12 }), 15_000_000);
                return finalizeTurningPoint(rich, 'tp_distant_billionaire_will', 'ชนะคดีมรดกครั้งประวัติศาสตร์! รับเงินและที่ดินรวมมูลค่า 15,000,000 บาท!', 'activity');
              }
              const small = addToBank(patchProtagonist(s, { happiness: -12, stress: 20 }), 500_000);
              return finalizeTurningPoint(small, 'tp_distant_billionaire_will', 'คดีมรดกยืดเยื้อและแพ้บางส่วน หักค่าทนายแล้วเหลือเพียง 500,000 บาท', 'activity');
            },
          },
        ],
      }),
    });
  }

  // 5. แชร์ลูกโซ่ / โบรกเกอร์เถื่อนล้มวง
  if (!triggered.includes('tp_ponzi_collapse') && prot.age >= 20 && liquid >= 150_000) {
    candidates.push({
      id: 'tp_ponzi_collapse',
      build: () => ({
        id: `tp_ponzi_collapse_${state.meta.calendarYearCE}`,
        badgeTH: '⚡ จุดหักเหชีวิต • วิกฤตการเงิน',
        titleTH: 'แพลตฟอร์มลงทุนชื่อดังปิดเว็บหนีกลางดึก!',
        descriptionTH: 'กองทุน/แชร์ลูกโซ่ผลตอบแทนสูงที่คุณและคนรู้จักนำเงินเก็บไปลงไว้ ประกาศปิดระบบและหอบเงินหนีออกนอกประเทศ!',
        isTurningPoint: true,
        choices: [
          {
            id: 'report_dsi',
            labelTH: '🚨 รวมตัวผู้เสียหายแจ้งความ DSI (สูญ 45% แต่มีลุ้นได้คืน)',
            apply: (s) => {
              const { state: s1, deductedTHB } = deductPercentLiquid(s, 0.45, 'สูญเสียเงินจากแชร์ลูกโซ่ล้มวง');
              if (rollChance(0.4)) {
                const refund = Math.round(deductedTHB * 0.55);
                const s2 = addToBank(patchProtagonist(s1, { fame: 10, happiness: -5, smarts: 6 }), refund);
                return finalizeTurningPoint(
                  s2,
                  'tp_ponzi_collapse',
                  `DSI อายัดทรัพย์คนร้ายทัน! ได้เงินเฉลี่ยคืน ${refund.toLocaleString()} บาท จากที่สูญไป ${deductedTHB.toLocaleString()} บาท`,
                  'finance',
                );
              }
              const patched = patchProtagonist(s1, { happiness: -22, stress: 22, smarts: 5 });
              return finalizeTurningPoint(
                patched,
                'tp_ponzi_collapse',
                `แจ้งความแล้วแต่คนร้ายหนีไปต่างประเทศ สูญเงินเก็บไป ${deductedTHB.toLocaleString()} บาท`,
                'finance',
              );
            },
          },
          {
            id: 'hire_pi_hunt',
            labelTH: '🕵️ จ้างนักสืบเอกชนตามบีบหัวหน้าวง (100,000 บาท)',
            apply: (s) => {
              const paid = payFromBankFirst(s, 100_000, 'ค่าจ้างนักสืบตามล่าแชร์ลูกโซ่');
              if (rollChance(0.55)) {
                const won = addToBank(patchProtagonist(paid.state, { happiness: 18, smarts: 8, fame: 8 }), 350_000);
                return finalizeTurningPoint(won, 'tp_ponzi_collapse', 'นักสืบตามตัวหัวหน้าวงเจอที่ชายแดน! บีบให้โอนคืนครบพร้อมค่าทำขวัญ +350,000 บาท', 'finance');
              }
              const { state: s2, deductedTHB } = deductPercentLiquid(paid.state, 0.5, 'สูญเงินจากแชร์ลูกโซ่');
              const patched = patchProtagonist(s2, { happiness: -28, stress: 26 });
              return finalizeTurningPoint(
                patched,
                'tp_ponzi_collapse',
                `ตามตัวไม่เจอ เสียทั้งค่านักสืบและเงินเก็บหายไปอีก ${deductedTHB.toLocaleString()} บาท!`,
                'finance',
              );
            },
          },
          {
            id: 'accept_loss',
            labelTH: '💔 ทำใจยอมรับบทเรียนราคาแพง (สูญ 60% ของเงินเก็บ)',
            apply: (s) => {
              const { state: s1, deductedTHB } = deductPercentLiquid(s, 0.6, 'สูญเงินจากแชร์ลูกโซ่');
              const patched = patchProtagonist(s1, { happiness: -25, stress: 20, smarts: 10 });
              return finalizeTurningPoint(
                patched,
                'tp_ponzi_collapse',
                `สูญเงินเก็บ ${deductedTHB.toLocaleString()} บาท แต่ได้บทเรียนการเงินที่ไม่มีวันลืม (ความฉลาด +10%)`,
                'finance',
              );
            },
          },
        ],
      }),
    });
  }

  // 6. ดังชั่วข้ามคืน / แมวมองค่ายใหญ่ดึงตัว
  if (!triggered.includes('tp_overnight_superstar') && prot.age >= 16 && prot.age <= 55) {
    candidates.push({
      id: 'tp_overnight_superstar',
      build: () => ({
        id: `tp_overnight_superstar_${state.meta.calendarYearCE}`,
        badgeTH: '⚡ จุดหักเหชีวิต • ดังชั่วข้ามคืน',
        titleTH: 'คลิปของคุณไวรัล 20 ล้านวิว! ค่ายใหญ่ยื่นสัญญา',
        descriptionTH: 'เรื่องราวและเสน่ห์ของคุณกลายเป็นกระแสอันดับ 1 ทั่วประเทศในคืนเดียว ค่ายบันเทิงยักษ์ใหญ่และแบรนด์ดังแห่เสนอสัญญาหลักล้าน!',
        isTurningPoint: true,
        choices: [
          {
            id: 'sign_mega_agency',
            labelTH: '🎬 เซ็นสัญญาเข้าวงการเต็มตัว! (+1.8 ล้านบาท, ชื่อเสียง +48%)',
            apply: (s) => {
              const star = addToBank(patchProtagonist(s, { fame: 48, happiness: 22, stress: 15, looks: 5 }), 1_800_000);
              return finalizeTurningPoint(star, 'tp_overnight_superstar', 'แจ้งเกิดเป็นซุปตาร์ชั่วข้ามคืน! รับค่าเซ็นสัญญา 1,800,000 บาท (ชื่อเสียง +48%)', 'career');
            },
          },
          {
            id: 'independent_brand_deals',
            labelTH: '📱 รับงานพรีเซนเตอร์อิสระไม่ผูกมัด (+950,000 บาท, ชื่อเสียง +32%)',
            apply: (s) => {
              const star = addToBank(patchProtagonist(s, { fame: 32, happiness: 20, stress: 5 }), 950_000);
              return finalizeTurningPoint(star, 'tp_overnight_superstar', 'รับงานพรีเซนเตอร์อิสระฟันรายได้ 950,000 บาท และยังรักษาอิสระในชีวิตไว้ได้', 'career');
            },
          },
          {
            id: 'stay_private',
            labelTH: '🙈 ปฏิเสธกระแสสังคม กลับไปใช้ชีวิตสงบ',
            apply: (s) => {
              const calm = patchProtagonist(s, { fame: 10, happiness: 12, stress: -15 });
              return finalizeTurningPoint(calm, 'tp_overnight_superstar', 'เลือกความสงบสุขเหนือชื่อเสียง ชาวเน็ตชื่นชมในความถ่อมตัว', 'activity');
            },
          },
        ],
      }),
    });
  }

  // 7. อุบัติเหตุใหญ่เฉียดตาย
  if (!triggered.includes('tp_near_death_accident') && prot.age >= 16) {
    candidates.push({
      id: 'tp_near_death_accident',
      build: () => ({
        id: `tp_near_death_accident_${state.meta.calendarYearCE}`,
        badgeTH: '⚡ จุดหักเหชีวิต • เฉียดความเป็นความตาย',
        titleTH: 'อุบัติเหตุใหญ่บนท้องถนน! ถูกหามส่ง ICU ด่วน',
        descriptionTH: 'รถบรรทุกเสียหลักพุ่งชนระหว่างเดินทาง คุณบาดเจ็บสาหัสและต้องเข้ารับการผ่าตัดฉุกเฉินทันที!',
        isTurningPoint: true,
        choices: [
          {
            id: 'private_icu',
            labelTH: '🏥 ผ่าตัดทีมแพทย์เฉพาะทางเอกชน (350,000 บาท)',
            apply: (s) => {
              const paid = payFromBankFirst(s, 350_000, 'ค่าผ่าตัดฉุกเฉินโรงพยาบาลเอกชน');
              const s1 = paid.ok
                ? paid.state
                : addTurningPointLiability(s, {
                    liabilityType: 'personal_loan',
                    lenderNameTH: 'หนี้ค่ารักษาพยาบาลฉุกเฉิน',
                    principalTHB: 350_000,
                    annualInterestRate: 0.08,
                    monthlyPaymentTHB: 8000,
                  });
              const compensated = addToBank(patchProtagonist(s1, { health: -10, happiness: 12, stress: 10 }), 200_000);
              return finalizeTurningPoint(
                compensated,
                'tp_near_death_accident',
                'ผ่าตัดผ่านพ้นอย่างปลอดภัย! ได้รับเงินชดเชยประกัน 200,000 บาท และเห็นคุณค่าของชีวิตมากขึ้น',
                'health',
              );
            },
          },
          {
            id: 'public_hospital',
            labelTH: '🩺 ผ่าตัดตามสิทธิ์โรงพยาบาลรัฐ (ประหยัดค่าใช้จ่าย)',
            apply: (s) => {
              if (rollChance(0.7)) {
                const survived = patchProtagonist(s, { health: -24, happiness: -8, stress: 15 });
                return finalizeTurningPoint(survived, 'tp_near_death_accident', 'รอดชีวิตหวุดหวิดจากห้องผ่าตัด ร่างกายอ่อนแอลงมากและต้องพักฟื้นยาว', 'health');
              }
              const severe = patchProtagonist(s, { health: -38, happiness: -20, stress: 22 });
              return finalizeTurningPoint(severe, 'tp_near_death_accident', 'เกิดภาวะแทรกซ้อนหลังผ่าตัด! รอดตายปาฏิหาริย์แต่สุขภาพทรุดหนัก (-38%)', 'health');
            },
          },
          {
            id: 'sue_truck_company',
            labelTH: '⚖️ ผ่าตัดและฟ้องเรียกค่าเสียหายบริษัทรถบรรทุก (180,000 บาท)',
            apply: (s) => {
              const paid = payFromBankFirst(s, 180_000, 'ค่ารักษาและค่าทนายฟ้องอุบัติเหตุ');
              if (rollChance(0.65)) {
                const won = addToBank(patchProtagonist(paid.state, { health: -15, happiness: 14, fame: 8 }), 1_200_000);
                return finalizeTurningPoint(won, 'tp_near_death_accident', 'ชนะคดีฟ้องบริษัทรถบรรทุก! ได้รับเงินเยียวยา 1,200,000 บาทและรักษาตัวจนฟื้น', 'health');
              }
              const lost = patchProtagonist(paid.state, { health: -20, happiness: -15, stress: 18 });
              return finalizeTurningPoint(lost, 'tp_near_death_accident', 'บริษัทรถบรรทุกปิดกิจการหนี ไม่ได้ค่าเยียวยาแต่คุณรอดชีวิตมาได้', 'health');
            },
          },
        ],
      }),
    });
  }

  // 8. คู่สมรสหักหลังแอบโอนทรัพย์สินหนี
  if (!triggered.includes('tp_spouse_betrayal') && hasSpouse) {
    candidates.push({
      id: 'tp_spouse_betrayal',
      build: () => ({
        id: `tp_spouse_betrayal_${state.meta.calendarYearCE}`,
        badgeTH: '⚡ จุดหักเหชีวิต • ชีวิตคู่พังทลาย',
        titleTH: 'จับได้คาหนังคาเขา! คู่สมรสแอบโอนทรัพย์สินหนี',
        descriptionTH: 'คุณพบหลักฐานว่าคู่สมรสแอบคบชู้และเตรียมถอนเงินเก็บหนีไปเริ่มต้นชีวิตใหม่กับคนอื่น!',
        isTurningPoint: true,
        choices: [
          {
            id: 'sue_divorce_freeze',
            labelTH: '⚔️ ฟ้องหย่าและอายัดทรัพย์ทันที (ค่าทนาย 80,000 บาท)',
            apply: (s) => {
              const paid = payFromBankFirst(s, 80_000, 'ค่าทนายฟ้องหย่า');
              const divorced = divorceActiveSpouse(paid.state);
              if (rollChance(0.7)) {
                const won = addToBank(patchProtagonist(divorced, { happiness: -10, stress: 12 }), 400_000);
                return finalizeTurningPoint(won, 'tp_spouse_betrayal', 'ฟ้องหย่าชนะขาด! อายัดเงินทันและได้ค่าทดแทนชู้สาว 400,000 บาท', 'activity');
              }
              const { state: lostState, deductedTHB } = deductPercentLiquid(divorced, 0.35, 'คู่สมรสยักยอกทรัพย์สินก่อนหย่า');
              const patched = patchProtagonist(lostState, { happiness: -26, stress: 24 });
              return finalizeTurningPoint(
                patched,
                'tp_spouse_betrayal',
                `หย่าร้างสำเร็จแต่อีกฝ่ายยักยอกเงินหนีไปได้ ${deductedTHB.toLocaleString()} บาท!`,
                'activity',
              );
            },
          },
          {
            id: 'quick_divorce',
            labelTH: '✍️ เซ็นใบหย่าจบกันทันที ไม่อยากยืดเยื้อ',
            apply: (s) => {
              const { state: s1, deductedTHB } = deductPercentLiquid(s, 0.25, 'แบ่งสินสมรสหลังหย่าร้าง');
              const divorced = patchProtagonist(divorceActiveSpouse(s1), { happiness: -22, stress: 10 });
              return finalizeTurningPoint(
                divorced,
                'tp_spouse_betrayal',
                `เซ็นใบหย่าจบชีวิตคู่ เสียสินสมรส ${deductedTHB.toLocaleString()} บาท แต่ได้เริ่มต้นชีวิตใหม่`,
                'activity',
              );
            },
          },
          {
            id: 'try_reconcile',
            labelTH: '😢 ลองเปิดใจเจรจาขอให้กลับตัว',
            apply: (s) => {
              if (rollChance(0.3)) {
                const forgiven = patchProtagonist(s, { happiness: -5, stress: 10 });
                return finalizeTurningPoint(forgiven, 'tp_spouse_betrayal', 'คู่สมรสสำนึกผิดและยอมยุติความสัมพันธ์ลับ กลับมาประคับประคองครอบครัวต่อ', 'activity');
              }
              const { state: s1, deductedTHB } = deductPercentLiquid(s, 0.45, 'ถูกคู่สมรสหักหลังเชิดเงินหนี');
              const divorced = patchProtagonist(divorceActiveSpouse(s1), { happiness: -32, stress: 28 });
              return finalizeTurningPoint(
                divorced,
                'tp_spouse_betrayal',
                `ถูกหักหลังซ้ำ! อีกฝ่ายเชิดเงินหนีไป ${deductedTHB.toLocaleString()} บาทและฟ้องหย่าทันที`,
                'activity',
              );
            },
          },
        ],
      }),
    });
  }

  // 9. ทุนต่างชาติขอซื้อไอเดีย/ธุรกิจหลักสิบล้าน (Exit)
  if (!triggered.includes('tp_startup_acquisition_offer') && prot.age >= 22 && (prot.stats.smarts >= 65 || hasBusiness)) {
    candidates.push({
      id: 'tp_startup_acquisition_offer',
      build: () => ({
        id: `tp_startup_acquisition_offer_${state.meta.calendarYearCE}`,
        badgeTH: '⚡ จุดหักเหชีวิต • ดีลระดับภูมิภาค',
        titleTH: 'กองทุนต่างชาติยื่นข้อเสนอซื้อไอเดีย/ธุรกิจ 8.5 ล้านบาท!',
        descriptionTH: 'Venture Capital จากสิงคโปร์ประทับใจความสามารถและโปรเจกต์ของคุณมาก ยื่นข้อเสนอซื้อสิทธิ์ขาดหรือดึงคุณเป็นพาร์ทเนอร์ทันที',
        isTurningPoint: true,
        choices: [
          {
            id: 'exit_cashout',
            labelTH: '💎 ขายขาดรับเงินก้อน Exit (+8,500,000 บาท)',
            apply: (s) => {
              const rich = addToBank(patchProtagonist(s, { fame: 22, happiness: 30, stress: -15 }), 8_500_000);
              return finalizeTurningPoint(rich, 'tp_startup_acquisition_offer', 'ปิดดีล Exit ขายโปรเจกต์ให้กองทุนต่างชาติรับเงิน 8,500,000 บาท! กลายเป็นดาวรุ่งวงการธุรกิจ', 'career');
            },
          },
          {
            id: 'join_partner',
            labelTH: '🤝 ถือหุ้นร่วมบริหารต่อ (+2,000,000 บาท, ฉลาด +10%, ชื่อเสียง +28%)',
            apply: (s) => {
              const partner = addToBank(patchProtagonist(s, { fame: 28, smarts: 10, happiness: 22, stress: 10 }), 2_000_000);
              return finalizeTurningPoint(partner, 'tp_startup_acquisition_offer', 'ร่วมบริหารกับกองทุนต่างชาติ รับเงินลงทุนตั้งต้น 2,000,000 บาทและชื่อเสียงพุ่งทะยาน', 'career');
            },
          },
          {
            id: 'keep_independent',
            labelTH: '🛑 ปฏิเสธข้อเสนอ เก็บไว้ปั้นเองด้วยมือตัวเอง',
            apply: (s) => {
              const indie = patchProtagonist(s, { smarts: 6, happiness: 10, stress: -5 });
              return finalizeTurningPoint(indie, 'tp_startup_acquisition_offer', 'ปฏิเสธเงินหลายล้านเพื่อยึดมั่นในอุดมการณ์และความเป็นอิสระของตัวเอง', 'career');
            },
          },
        ],
      }),
    });
  }

  // 10. ข้อเสนอด้านมืด
  if (!triggered.includes('tp_dark_underworld_offer') && prot.age >= 20 && !state.law.isIncarcerated) {
    candidates.push({
      id: 'tp_dark_underworld_offer',
      build: () => ({
        id: `tp_dark_underworld_offer_${state.meta.calendarYearCE}`,
        badgeTH: '⚡ จุดหักเหชีวิต • ทางแยกสีเทา',
        titleTH: 'นายทุนลึกลับยื่นข้อเสนอด้านมืด 5,000,000 บาท!',
        descriptionTH: 'บุคคลลึกลับติดต่อคุณกลางดึก เสนอค่าจ้าง 5 ล้านบาทแลกกับการช่วยเปิดบัญชีและขนของผิดกฎหมายข้ามชายแดนแค่ครั้งเดียว...',
        isTurningPoint: true,
        choices: [
          {
            id: 'take_dark_job',
            labelTH: '💰 เสี่ยงรับงานแลกเงิน 5 ล้านบาท (เสี่ยงคุก 45%!)',
            apply: (s) => {
              if (rollChance(0.55)) {
                const rich = addToBank(patchProtagonist(s, { conduct: -30, stress: 18, happiness: 20 }), 5_000_000);
                return finalizeTurningPoint(rich, 'tp_dark_underworld_offer', 'งานสีเทาสำเร็จไร้ร่องรอย! รับเงินมืด 5,000,000 บาทเข้าบัญชี แต่ความประพฤติดิ่งลงหนัก', 'law');
              }
              const paid = payFromBankFirst(s, 300_000, 'ถูกยึดทรัพย์คดียาเสพติด/ฟอกเงิน');
              const jailed = sendToPrison(patchProtagonist(paid.state, { conduct: -35, happiness: -30, stress: 25 }), 4, 'smuggling_conspiracy');
              return finalizeTurningPoint(jailed, 'tp_dark_underworld_offer', 'ตำรวจซ้อนแผนบุกรวบคาหนังคาเขา! ถูกตัดสินจำคุก 4 ปีและยึดทรัพย์ 300,000 บาท', 'law');
            },
          },
          {
            id: 'tip_off_police',
            labelTH: '👮 แอบนำเบาะแสแจ้งตำรวจเป็นสายลับ',
            apply: (s) => {
              if (rollChance(0.75)) {
                const hero = addToBank(patchProtagonist(s, { conduct: 25, fame: 18, happiness: 18 }), 300_000);
                return finalizeTurningPoint(hero, 'tp_dark_underworld_offer', 'เบาะแสของคุณช่วยตำรวจทลายเครือข่ายใหญ่! รับเงินรางวัลนำจับ 300,000 บาทและคำยกย่อง', 'law');
              }
              const hurt = patchProtagonist(s, { health: -15, stress: 22, conduct: 10 });
              return finalizeTurningPoint(hurt, 'tp_dark_underworld_offer', 'แก๊งไหวตัวทันและส่งคนมาข่มขู่ทำร้าย! บาดเจ็บแต่รอดมาได้', 'law');
            },
          },
          {
            id: 'refuse_dark',
            labelTH: '🚪 ปฏิเสธเด็ดขาดและบล็อกทุกช่องทาง',
            apply: (s) => {
              const safe = patchProtagonist(s, { conduct: 6, stress: -5 });
              return finalizeTurningPoint(safe, 'tp_dark_underworld_offer', 'ปฏิเสธเงินสกปรกและรักษาชีวิตใสสะอาดไว้ได้อย่างมั่นคง', 'law');
            },
          },
        ],
      }),
    });
  }

  if (candidates.length === 0) return null;
  const picked = candidates[randInt(0, candidates.length - 1)]!;
  return picked.build();
}
