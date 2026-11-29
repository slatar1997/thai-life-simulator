import type { GameState } from '../domain/index.ts';
import { deductBankFirst } from '../engine/finance/index.ts';

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function rollChance(prob: number): boolean {
  return Math.random() < prob;
}

export function uniqueId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

export interface MarketAssetDef {
  id: string;
  nameTH: string;
  symbol: string;
  icon: string;
  basePrice: number;
  volatility: number;
}

export const MARKET_ASSETS: readonly MarketAssetDef[] = [
  { id: 'ptt', nameTH: 'หุ้น ปตท. (PTT)', symbol: 'PTT', icon: '⛽', basePrice: 35, volatility: 0.14 },
  { id: 'aot', nameTH: 'หุ้น ทอท. (AOT)', symbol: 'AOT', icon: '✈️', basePrice: 65, volatility: 0.16 },
  { id: 'nvda', nameTH: 'หุ้น AI โลก (NVDA)', symbol: 'NVDA', icon: '🤖', basePrice: 4500, volatility: 0.32 },
  { id: 'btc', nameTH: 'บิตคอยน์ (BTC)', symbol: 'BTC', icon: '₿', basePrice: 1800000, volatility: 0.45 },
  { id: 'eth', nameTH: 'อีเธอเรียม (ETH)', symbol: 'ETH', icon: '💎', basePrice: 95000, volatility: 0.4 },
  { id: 'bond', nameTH: 'พันธบัตรรัฐบาลไทย', symbol: 'THB-B', icon: '🏛️', basePrice: 1000, volatility: 0.04 },
];

export const BLACK_MARKET_ITEMS = [
  { nameTH: 'มงกุฎจักรพรรดิโบราณ', valueTHB: 4500000, icon: '👑' },
  { nameTH: 'ภาพวาดโมนาลิซ่าฉบับลับ', valueTHB: 12000000, icon: '🖼️' },
  { nameTH: 'โครงกระดูกทีเร็กซ์ฟอสซิล', valueTHB: 18000000, icon: '🦖' },
  { nameTH: 'ดาบซามูไรมุรามาสะแท้', valueTHB: 6500000, icon: '⚔️' },
  { nameTH: 'เพชรสีน้ำเงินต้องคำสาป', valueTHB: 25000000, icon: '💎' },
] as const;

export const ZOO_ANIMALS = [
  { id: 'panda', nameTH: 'แพนด้ายักษ์', priceTHB: 1200000, annualRevTHB: 350000, icon: '🐼' },
  { id: 'lion', nameTH: 'สิงโตขาวแอฟริกา', priceTHB: 2500000, annualRevTHB: 700000, icon: '🦁' },
  { id: 'penguin', nameTH: 'เพนกวินจักรพรรดิ', priceTHB: 800000, annualRevTHB: 220000, icon: '🐧' },
  { id: 'komodo', nameTH: 'มังกรโคโมโด', priceTHB: 3500000, annualRevTHB: 950000, icon: '🦎' },
] as const;

export const MARTIAL_BELTS = [
  'ยังไม่มีสาย',
  'สายขาว',
  'สายเหลือง',
  'สายส้ม',
  'สายเขียว',
  'สายฟ้า',
  'สายน้ำตาล',
  'สายดำ (Master)',
] as const;

export interface MuseumItem {
  id: string;
  nameTH: string;
  valueTHB: number;
  icon: string;
}

export interface ZooAnimalOwned {
  id: string;
  nameTH: string;
  annualRevTHB: number;
  icon: string;
}

export interface HeirloomRecord {
  id: string;
  nameTH: string;
  icon: string;
  valueTHB: number;
  foundYearCE: number;
}

export interface MafiaState {
  active: boolean;
  gangNameTH: string;
  rankIndex: number; // 0..4
  notoriety: number; // 0..100
}

export interface PoliticsState {
  officeIndex: number; // -1 none, 0 ส.ท./ส.จ., 1 ส.ส., 2 รัฐมนตรี, 3 นายกรัฐมนตรี
  approval: number; // 0..100
  termsServed: number;
  campaign: { officeIndex: number; metVoters: boolean; heldForum: boolean } | null;
  lastElectionYearCE: number | null;
  lastElectionResultTH: string | null;
  termEndsYearCE: number | null;
  primeMinisterYears: number;
  electedToParliament: boolean;
  lastCoupYearCE: number | null;
  interimGovernmentUntilYearCE: number | null;
}

export interface MonasticState {
  isOrdained: boolean;
  vassa: number; // จำนวนพรรษา
  rankIndex: number; // 0..4
}

export interface UltimateData {
  marketPrices: Record<string, number>;
  portfolio: Record<string, number>; // assetId -> units
  museum: { active: boolean; items: MuseumItem[] };
  cult: { active: boolean; nameTH: string; followers: number };
  agency: { active: boolean; nameTH: string; agents: number };
  zoo: { active: boolean; nameTH: string; animals: ZooAnimalOwned[] };
  casino: { active: boolean; nameTH: string; edge: number };
  social: { instagram: number; tiktok: number; youtube: number };
  martialBelt: number;
  heirlooms: HeirloomRecord[];
  heirloomLastYearCE: number | null;
  prisonYearsLeft: number;
  escapedPrison: boolean;
  mafia: MafiaState;
  politics: PoliticsState;
  monastic: MonasticState;
}

export const MAFIA_RANKS = [
  'ลูกน้องหน้าใหม่ (Associate)',
  'คนเดินงาน (Soldier)',
  'หัวหน้าสาย (Capo)',
  'รองหัวหน้าแก๊ง (Underboss)',
  'เจ้าพ่อมาเฟีย (Godfather)',
] as const;

export const POLITICS_OFFICES = [
  { titleTH: 'สมาชิกสภาท้องถิ่น (ส.ท./ส.จ.)', campaignCostTHB: 150_000, salaryTHB: 360_000, minAge: 25 },
  { titleTH: 'สมาชิกสภาผู้แทนราษฎร (ส.ส.)', campaignCostTHB: 1_500_000, salaryTHB: 1_360_000, minAge: 25 },
  { titleTH: 'รัฐมนตรีว่าการกระทรวง', campaignCostTHB: 5_000_000, salaryTHB: 1_800_000, minAge: 35 },
  { titleTH: 'นายกรัฐมนตรี', campaignCostTHB: 15_000_000, salaryTHB: 2_400_000, minAge: 35 },
] as const;

export const MONASTIC_RANKS = [
  'พระนวกะ (พระบวชใหม่)',
  'พระมหาเปรียญ',
  'เจ้าอาวาส',
  'เจ้าคณะจังหวัด',
  'สมเด็จพระราชาคณะ',
] as const;

export function getDefaultUltimateData(): UltimateData {
  const marketPrices: Record<string, number> = {};
  for (const a of MARKET_ASSETS) marketPrices[a.id] = a.basePrice;
  return {
    marketPrices,
    portfolio: {},
    museum: { active: false, items: [] },
    cult: { active: false, nameTH: '', followers: 0 },
    agency: { active: false, nameTH: '', agents: 0 },
    zoo: { active: false, nameTH: '', animals: [] },
    casino: { active: false, nameTH: '', edge: 5 },
    social: { instagram: 0, tiktok: 0, youtube: 0 },
    martialBelt: 0,
    heirlooms: [],
    heirloomLastYearCE: null,
    prisonYearsLeft: 0,
    escapedPrison: false,
    mafia: { active: false, gangNameTH: '', rankIndex: 0, notoriety: 0 },
    politics: { officeIndex: -1, approval: 50, termsServed: 0, campaign: null, lastElectionYearCE: null, lastElectionResultTH: null, termEndsYearCE: null, primeMinisterYears: 0, electedToParliament: false, lastCoupYearCE: null, interimGovernmentUntilYearCE: null },
    monastic: { isOrdained: false, vassa: 0, rankIndex: 0 },
  };
}

export function getUltimateData(state: GameState): UltimateData {
  const raw = state.world.flags.ultimateData as Partial<UltimateData> | undefined;
  const def = getDefaultUltimateData();
  if (!raw || typeof raw !== 'object') return def;
  return {
    marketPrices: { ...def.marketPrices, ...(raw.marketPrices ?? {}) },
    portfolio: { ...(raw.portfolio ?? {}) },
    museum: raw.museum ? { active: Boolean(raw.museum.active), items: [...(raw.museum.items ?? [])] } : def.museum,
    cult: raw.cult ? { ...def.cult, ...raw.cult } : def.cult,
    agency: raw.agency ? { ...def.agency, ...raw.agency } : def.agency,
    zoo: raw.zoo ? { active: Boolean(raw.zoo.active), nameTH: raw.zoo.nameTH ?? '', animals: [...(raw.zoo.animals ?? [])] } : def.zoo,
    casino: raw.casino ? { ...def.casino, ...raw.casino } : def.casino,
    social: raw.social ? { ...def.social, ...raw.social } : def.social,
    martialBelt: typeof raw.martialBelt === 'number' ? raw.martialBelt : 0,
    heirlooms: Array.isArray(raw.heirlooms) ? [...raw.heirlooms] : [],
    heirloomLastYearCE: typeof raw.heirloomLastYearCE === 'number' ? raw.heirloomLastYearCE : null,
    prisonYearsLeft: typeof raw.prisonYearsLeft === 'number' ? raw.prisonYearsLeft : 0,
    escapedPrison: Boolean(raw.escapedPrison),
    mafia: raw.mafia ? { ...def.mafia, ...raw.mafia } : def.mafia,
    politics: raw.politics ? { ...def.politics, ...raw.politics } : def.politics,
    monastic: raw.monastic ? { ...def.monastic, ...raw.monastic } : def.monastic,
  };
}

export function withUltimateData(
  state: GameState,
  data: UltimateData,
  logTextTH?: string,
  category: 'finance' | 'meta' | 'activity' | 'health' | 'law' | 'career' | 'education' = 'meta',
): GameState {
  const prot = state.people[state.protagonistId];
  return {
    ...state,
    world: {
      ...state.world,
      flags: {
        ...state.world.flags,
        ultimateData: data,
      },
    },
    dynasty: logTextTH
      ? {
          ...state.dynasty,
          lifeLog: [
            ...state.dynasty.lifeLog,
            {
              id: `ult_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
              yearCE: state.meta.calendarYearCE,
              subMonth: state.meta.subMonth,
              age: prot?.age ?? 0,
              category,
              textTH: logTextTH,
            },
          ],
        }
      : state.dynasty,
  };
}

export function payFromBankFirst(state: GameState, amountTHB: number, descriptionTH: string): { ok: boolean; state: GameState } {
  const res = deductBankFirst(state, {
    transactionId: `ult_pay_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    yearCE: state.meta.calendarYearCE,
    subMonth: state.meta.subMonth,
    category: 'activity',
    amountTHB,
    descriptionTH,
  });
  return { ok: res.ok, state: res.state };
}

export function addToBank(state: GameState, amountTHB: number): GameState {
  return {
    ...state,
    finance: {
      ...state.finance,
      bankBalanceTHB: Math.round(state.finance.bankBalanceTHB + amountTHB),
    },
  };
}

/**
 * อัปเดตราคาตลาดหุ้น/คริปโต และรับรายได้รายปีจาก พิพิธภัณฑ์, ลัทธิ, สวนสัตว์, คาสิโน, โซเชียล
 */
export function processUltimateAnnualTick(state: GameState): GameState {
  const prot = state.people[state.protagonistId];
  if (!prot || !prot.isAlive) return state;

  const data = getUltimateData(state);
  const nextPrices: Record<string, number> = { ...data.marketPrices };
  for (const a of MARKET_ASSETS) {
    const cur = nextPrices[a.id] ?? a.basePrice;
    const change = (Math.random() * 2 - 0.92) * a.volatility; // slight upward drift
    nextPrices[a.id] = Math.max(1, Math.round(cur * (1 + change)));
  }

  let passiveIncome = 0;
  const notes: string[] = [];

  if (data.museum.active && data.museum.items.length > 0) {
    const rev = data.museum.items.reduce((s, it) => s + Math.round(it.valueTHB * 0.06), 0);
    passiveIncome += rev;
    notes.push(`พิพิธภัณฑ์ +฿${rev.toLocaleString()}`);
  }
  if (data.cult.active && data.cult.followers > 0) {
    const rev = data.cult.followers * 1200;
    passiveIncome += rev;
    notes.push(`เงินบริจาคลัทธิ +฿${rev.toLocaleString()}`);
  }
  if (data.zoo.active && data.zoo.animals.length > 0) {
    const rev = data.zoo.animals.reduce((s, an) => s + an.annualRevTHB, 0);
    passiveIncome += rev;
    notes.push(`ค่าตั๋วสวนสัตว์ +฿${rev.toLocaleString()}`);
  }
  if (data.casino.active) {
    const rev = Math.round(data.casino.edge * 450000);
    passiveIncome += rev;
    notes.push(`กำไรคาสิโน +฿${rev.toLocaleString()}`);
  }
  const totalFollowers = data.social.instagram + data.social.tiktok + data.social.youtube;
  if (totalFollowers >= 1000) {
    const rev = Math.round(totalFollowers * 4.5);
    passiveIncome += rev;
    notes.push(`รายได้โซเชียล +฿${rev.toLocaleString()}`);
  }
  if (data.mafia.active && !state.law.isIncarcerated) {
    const rev = (data.mafia.rankIndex + 1) * 450_000;
    passiveIncome += rev;
    notes.push(`ส่วนแบ่งแก๊งมาเฟีย +฿${rev.toLocaleString()}`);
  }
  let nextPolitics = data.politics;
  if (nextPolitics.interimGovernmentUntilYearCE !== null &&
      state.meta.calendarYearCE >= nextPolitics.interimGovernmentUntilYearCE) {
    const result = 'รัฐบาลชั่วคราวสิ้นสุดลง เปิดทางให้มีการเลือกตั้งตามระบบปกติ';
    notes.push(result);
    nextPolitics = { ...nextPolitics, interimGovernmentUntilYearCE: null, lastElectionResultTH: result };
  }

  const office = POLITICS_OFFICES[nextPolitics.officeIndex];
  if (office && !state.law.isIncarcerated) {
    passiveIncome += office.salaryTHB;
    notes.push(`เงินเดือน${office.titleTH} +฿${office.salaryTHB.toLocaleString()}`);
    if (nextPolitics.officeIndex === 3) {
      nextPolitics = { ...nextPolitics, primeMinisterYears: nextPolitics.primeMinisterYears + 1 };
    }
  }
  if (office && (state.law.isIncarcerated || nextPolitics.termEndsYearCE === null ||
      state.meta.calendarYearCE >= nextPolitics.termEndsYearCE ||
      (nextPolitics.officeIndex === 3 && nextPolitics.primeMinisterYears >= 8))) {
    const reason = state.law.isIncarcerated ? 'พ้นตำแหน่งระหว่างรับโทษ' : 'สิ้นสุดวาระ';
    const result = `${reason} ${office.titleTH}`;
    notes.push(result);
    nextPolitics = { ...nextPolitics, officeIndex: -1, termEndsYearCE: null, lastElectionResultTH: result };
  }

  let nextState = state;
  let nextPrisonYears = data.prisonYearsLeft;
  if (state.law.isIncarcerated) {
    const curYears = nextPrisonYears > 0 ? nextPrisonYears : 3;
    nextPrisonYears = Math.max(0, curYears - 1);
    if (nextPrisonYears === 0) {
      nextState = {
        ...nextState,
        law: { ...nextState.law, isIncarcerated: false },
      };
      notes.push('พ้นโทษออกจากเรือนจำแล้ว!');
    }
  }

  const nextMonastic = data.monastic.isOrdained
    ? { ...data.monastic, vassa: data.monastic.vassa + 1 }
    : data.monastic;
  if (nextMonastic.isOrdained) {
    const p = nextState.people[nextState.protagonistId];
    if (p) {
      nextState = {
        ...nextState,
        people: {
          ...nextState.people,
          [p.id]: {
            ...p,
            secondaryStats: {
              ...p.secondaryStats,
              conduct: Math.min(100, p.secondaryStats.conduct + 4),
              stress: Math.max(0, p.secondaryStats.stress - 8),
            },
          },
        },
      };
    }
  }

  const nextData: UltimateData = {
    ...data,
    marketPrices: nextPrices,
    politics: nextPolitics,
    prisonYearsLeft: nextPrisonYears,
    monastic: nextMonastic,
  };
  if (passiveIncome > 0) {
    nextState = addToBank(nextState, passiveIncome);
  }
  const summary =
    notes.length > 0
      ? `💼 สรุปรายปีพิเศษ: ${passiveIncome > 0 ? `รายได้รวม ฿${passiveIncome.toLocaleString()} · ` : ''}${notes.join(' · ')}`
      : undefined;
  return withUltimateData(nextState, nextData, summary, 'finance');
}
