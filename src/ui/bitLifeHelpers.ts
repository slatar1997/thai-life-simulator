import type { GameState } from '../domain/index.ts';
import { computeNetWorth } from '../engine/finance/index.ts';
import { getUltimateData } from './ultimateState.ts';

export interface HeirloomItem {
  id: string;
  nameTH: string;
  icon: string;
  valueTHB: number;
  foundYearCE: number;
}

export const HEIRLOOM_POOL: readonly Omit<HeirloomItem, 'id' | 'foundYearCE'>[] = [
  { nameTH: 'นาฬิกาพกทองคำโบราณ', valueTHB: 450000, icon: '⌚' },
  { nameTH: 'แจกันลายครามราชวงศ์หมิง', valueTHB: 1800000, icon: '🏺' },
  { nameTH: 'จอกศักดิ์สิทธิ์ (Holy Grail)', valueTHB: 45000000, icon: '🏆' },
  { nameTH: 'พระเครื่องกรุหายาก', valueTHB: 2500000, icon: '🙏' },
  { nameTH: 'การ์ดหายากรุ่นแรก', valueTHB: 950000, icon: '🃏' },
  { nameTH: 'เหรียญกษาปณ์รัชกาลเก่า', valueTHB: 320000, icon: '🪙' },
  { nameTH: 'ภาพวาดสีน้ำมันศิลปินแห่งชาติ', valueTHB: 4200000, icon: '🖼️' },
  { nameTH: 'แหวนเพชรโบราณประจำตระกูล', valueTHB: 6500000, icon: '💍' },
];

export interface RibbonInfo {
  name: string;
  icon: string;
  desc: string;
}

export function getGenerationNumber(state: GameState): number {
  return state.dynasty.deceasedAncestorIds.length + 1;
}

export function calculateRibbon(state: GameState): RibbonInfo {
  const prot = state.people[state.protagonistId];
  const age = prot?.age ?? 0;
  const nw = computeNetWorth(state);
  const fame = prot?.secondaryStats.fame ?? 0;
  const conduct = prot?.secondaryStats.conduct ?? 50;
  const degrees = Object.values(state.education.credentials).filter(
    (c) => c.status === 'active' && c.credentialType === 'academic_degree',
  ).length;
  const kidsCount = prot?.childIds.length ?? 0;
  const crimes = state.law.criminalRecordCodes.length;

  const ult = getUltimateData(state);
  if (ult.mafia.active && ult.mafia.rankIndex >= 4) return { name: 'Mafia Boss (เจ้าพ่อมาเฟีย)', icon: '🎩', desc: 'ผู้ยิ่งใหญ่แห่งโลกใต้ดิน' };
  if (ult.politics.officeIndex >= 3) return { name: 'Prime Minister (นายกรัฐมนตรี)', icon: '🏛️', desc: 'ผู้นำสูงสุดผู้บริหารประเทศ' };
  if (ult.escapedPrison) return { name: 'Houdini (จอมแหกคุก)', icon: '🗝️', desc: 'ไม่มีกรงขังใดกักขังคุณไว้ได้' };
  if (ult.monastic.isOrdained && ult.monastic.rankIndex >= 2) return { name: 'Enlightened (ผู้ทรงศีล)', icon: '🙏', desc: 'อุทิศชีวิตบนเส้นทางธรรมอย่างสงบงาม' };
  if (nw >= 1_000_000_000) return { name: 'Billionaire (มหาเศรษฐีพันล้าน)', icon: '🌌', desc: 'ความมั่งคั่งระดับตำนาน' };
  if (nw >= 100_000_000) return { name: 'Loaded (มหาเศรษฐีร้อยล้าน)', icon: '💎', desc: 'ร่ำรวยจนใช้ทั้งชาติก็ไม่หมด' };
  if (nw >= 15_000_000) return { name: 'Rich (คนรวย)', icon: '💰', desc: 'สร้างฐานะได้อย่างมั่งคั่งมั่นคง' };
  if (fame >= 75) return { name: 'Famous (ซูเปอร์สตาร์)', icon: '🌟', desc: 'ชื่อเสียงโด่งดังเป็นที่รู้จักทั่วประเทศ' };
  if (crimes >= 4) return { name: 'Wicked (วายร้าย)', icon: '😈', desc: 'ชีวิตที่เต็มไปด้วยการแหกกฎหมาย' };
  if (kidsCount >= 5) return { name: 'Fertile (ลูกดก)', icon: '👶', desc: 'สร้างครอบครัวขนาดใหญ่อบอุ่น' };
  if (degrees >= 3) return { name: 'Academic (นักปราชญ์)', icon: '🎓', desc: 'อุทิศชีวิตให้กับปัญญาและการเรียนรู้' };
  if (age >= 95) return { name: 'Geriatric (อายุยืนหมื่นปี)', icon: '🎂', desc: 'มีชีวิตยืนยาวเกือบหนึ่งศตวรรษ' };
  if (conduct >= 88) return { name: 'Hero (ผู้ทรงคุณธรรม)', icon: '😇', desc: 'ใช้ชีวิตด้วยความดีงามเสมอมา' };
  if (age < 30) return { name: 'Unlucky (อาภัพ)', icon: '🥀', desc: 'ชีวิตจบลงเร็วเกินไป' };
  return { name: 'Mediocre (ชีวิตเรียบง่าย)', icon: '🎗️', desc: 'ใช้ชีวิตธรรมดาอย่างสงบสุขจนวาระสุดท้าย' };
}

export function getChallengeList(state: GameState) {
  const prot = state.people[state.protagonistId];
  const nw = computeNetWorth(state);
  const creds = Object.values(state.education.credentials).filter((c) => c.status === 'active');
  const hasPhd = creds.some((c) => c.educationLevel === 'doctorate');
  const hasMaster = creds.some((c) => c.educationLevel === 'master');
  const kids = prot?.childIds.length ?? 0;
  const fame = prot?.secondaryStats.fame ?? 0;
  const age = prot?.age ?? 0;

  return [
    { id: 'c_millionaire', icon: '💰', name: 'เศรษฐีเงินล้าน', desc: 'มีทรัพย์สินสุทธิ ฿1,000,000 ขึ้นไป', done: nw >= 1_000_000 },
    { id: 'c_tycoon', icon: '💎', name: 'มหาเศรษฐีร้อยล้าน', desc: 'มีทรัพย์สินสุทธิ ฿100,000,000 ขึ้นไป', done: nw >= 100_000_000 },
    { id: 'c_master', icon: '🎓', name: 'มหาบัณฑิต', desc: 'สำเร็จการศึกษาระดับปริญญาโท', done: hasMaster || hasPhd },
    { id: 'c_phd', icon: '🏛️', name: 'ดุษฎีบัณฑิต (ดร.)', desc: 'สำเร็จการศึกษาระดับปริญญาเอก', done: hasPhd },
    { id: 'c_fame', icon: '⭐', name: 'ซูเปอร์สตาร์เมืองไทย', desc: 'มีชื่อเสียงตั้งแต่ 75% ขึ้นไป', done: fame >= 75 },
    { id: 'c_family', icon: '👨‍👩‍👧‍👦', name: 'ครอบครัวใหญ่', desc: 'มีบุตรตั้งแต่ 3 คนขึ้นไป', done: kids >= 3 },
    { id: 'c_elder', icon: '🎂', name: 'อายุยืนยาว', desc: 'มีชีวิตยืนยาวถึงอายุ 80 ปี', done: age >= 80 },
  ];
}
