import { clampStat, type GameState } from '../domain/index.ts';
import { addToBank, getUltimateData, payFromBankFirst, rollChance, withUltimateData } from './ultimateState.ts';

export interface SpecialRoleEventChoice {
  id: string;
  labelTH: string;
  apply: (state: GameState) => { state: GameState; noticeTH: string };
}

export interface SpecialRoleEvent {
  id: string;
  badgeTH: string;
  titleTH: string;
  descriptionTH: string;
  isTurningPoint?: boolean;
  choices: SpecialRoleEventChoice[];
}

function patchProtagonist(
  state: GameState,
  delta: { happiness?: number; health?: number; smarts?: number; fame?: number; conduct?: number; stress?: number },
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

/** สุ่มเหตุการณ์เฉพาะสาย (นายกฯ/การเมือง, มาเฟีย, พระภิกษุ, เรือนจำ) ตอนขึ้นปีใหม่ */
export function rollSpecialRoleEvent(state: GameState): SpecialRoleEvent | null {
  const prot = state.people[state.protagonistId];
  if (!prot || !prot.isAlive) return null;
  const ult = getUltimateData(state);

  // 1. เรือนจำ (โอกาส 55% ต่อปีขณะติดคุก)
  if (state.law.isIncarcerated && rollChance(0.55)) {
    return {
      id: `sre_prison_${state.meta.calendarYearCE}`,
      badgeTH: '⛓️ เหตุการณ์ในเรือนจำ',
      titleTH: 'เพื่อนร่วมห้องขังชวนวางแผนพิเศษ',
      descriptionTH: 'นักโทษรุ่นพี่แอบกระซิบว่าพบจุดบอดของกล้องวงจรปิดลานเรือนจำคืนนี้ หรือจะนำเรื่องนี้ไปแจ้งผู้คุมเพื่อขอลดโทษ?',
      choices: [
        {
          id: 'escape_try',
          labelTH: '🗝️ เสี่ยงแหกคุกคืนนี้เลย!',
          apply: (s) => {
            const u = getUltimateData(s);
            if (rollChance(0.45)) {
              const freed: GameState = { ...s, law: { ...s.law, isIncarcerated: false } };
              const msg = '🗝️ อาศัยจุดบอดกล้องวงจรปิดแหกคุกสำเร็จ! หลบหนีออกมาได้แล้ว';
              return { state: withUltimateData(freed, { ...u, prisonYearsLeft: 0, escapedPrison: true }, msg, 'law'), noticeTH: msg };
            }
            const nextYears = Math.max(1, u.prisonYearsLeft) + 2;
            const msg = `🚨 ผู้คุมจับแผนได้! ถูกขังเดี่ยวและเพิ่มโทษเป็น ${nextYears} ปี`;
            return { state: withUltimateData(patchProtagonist(s, { health: -10, happiness: -12 }), { ...u, prisonYearsLeft: nextYears }, msg, 'law'), noticeTH: msg };
          },
        },
        {
          id: 'snitch_warden',
          labelTH: '👮 แจ้งผู้คุมแลกความดีความชอบ (ลดโทษ 1 ปี)',
          apply: (s) => {
            const u = getUltimateData(s);
            const nextYears = Math.max(1, u.prisonYearsLeft - 1);
            const msg = `👮 ผู้คุมชื่นชมความร่วมมือ ลดโทษให้เหลือ ${nextYears} ปี (ความประพฤติ +8%)`;
            return { state: withUltimateData(patchProtagonist(s, { conduct: 8 }), { ...u, prisonYearsLeft: nextYears }, msg, 'law'), noticeTH: msg };
          },
        },
        {
          id: 'ignore',
          labelTH: '🤐 ทำเป็นไม่รู้ไม่เห็น อยู่เงียบๆ',
          apply: (s) => {
            const u = getUltimateData(s);
            const msg = '🤐 เลือกอยู่เงียบๆ ในเรือนจำเพื่อความปลอดภัย';
            return { state: withUltimateData(patchProtagonist(s, { stress: -5 }), u, msg, 'law'), noticeTH: msg };
          },
        },
      ],
    };
  }

  // 2. การเมือง / นายกรัฐมนตรี (โอกาส 45% ต่อปี)
  if (ult.politics.officeIndex >= 0 && rollChance(0.45)) {
    return {
      id: `sre_politics_${state.meta.calendarYearCE}`,
      badgeTH: '🏛️ เหตุการณ์การเมือง',
      titleTH: 'ฝ่ายค้านยื่นญัตติอภิปรายไม่ไว้วางใจ!',
      descriptionTH: 'สื่อมวลชนและประชาชนจับตาคำชี้แจงของคุณในสภา คะแนนนิยมรัฐบาลกำลังสั่นคลอน คุณจะรับมืออย่างไร?',
      choices: [
        {
          id: 'debate_facts',
          labelTH: '🎤 ชี้แจงด้วยข้อมูลโปร่งใสกลางสภา',
          apply: (s) => {
            const u = getUltimateData(s);
            const nextApp = clampStat(u.politics.approval + 12);
            const msg = `🎤 ชี้แจงกลางสภาอย่างเฉียบขาด! คะแนนนิยมพุ่งเป็น ${nextApp}% (ชื่อเสียง +8%)`;
            return {
              state: withUltimateData(patchProtagonist(s, { fame: 8, conduct: 5 }), { ...u, politics: { ...u.politics, approval: nextApp } }, msg, 'career'),
              noticeTH: msg,
            };
          },
        },
        {
          id: 'pr_campaign',
          labelTH: '📺 ทุ่มงบประชาสัมพันธ์ผลงาน (฿500,000)',
          apply: (s) => {
            const u = getUltimateData(s);
            const paid = payFromBankFirst(s, 500_000, 'งบประชาสัมพันธ์ทางการเมือง');
            if (!paid.ok) {
              const msg = 'เงินไม่พอทุ่มงบประชาสัมพันธ์ คะแนนนิยมลดลงเล็กน้อย';
              return { state: withUltimateData(s, { ...u, politics: { ...u.politics, approval: clampStat(u.politics.approval - 5) } }, msg, 'career'), noticeTH: msg };
            }
            const nextApp = clampStat(u.politics.approval + 15);
            const msg = `📺 แคมเปญประชาสัมพันธ์ได้ผลดีมาก! คะแนนนิยมเพิ่มเป็น ${nextApp}%`;
            return { state: withUltimateData(paid.state, { ...u, politics: { ...u.politics, approval: nextApp } }, msg, 'career'), noticeTH: msg };
          },
        },
        {
          id: 'ignore_debate',
          labelTH: '🙈 ปัดความรับผิดชอบและเลี่ยงตอบสื่อ',
          apply: (s) => {
            const u = getUltimateData(s);
            const nextApp = clampStat(u.politics.approval - 14);
            const msg = `📉 ประชาชนไม่พอใจท่าที คะแนนนิยมลดลงเหลือ ${nextApp}%`;
            return { state: withUltimateData(patchProtagonist(s, { fame: -5 }), { ...u, politics: { ...u.politics, approval: nextApp } }, msg, 'career'), noticeTH: msg };
          },
        },
      ],
    };
  }

  // 3. แก๊งมาเฟีย (โอกาส 45% ต่อปี)
  if (ult.mafia.active && rollChance(0.45)) {
    return {
      id: `sre_mafia_${state.meta.calendarYearCE}`,
      badgeTH: '🎩 เหตุการณ์โลกใต้ดิน',
      titleTH: 'แก๊งคู่อริบุกรุกล้ำเขตอิทธิพล!',
      descriptionTH: 'ลูกน้องรายงานว่าแก๊งคู่แข่งกำลังเข้ามาเก็บส่วยทับพื้นที่ของแก๊งเรา คุณจะสั่งการอย่างไร?',
      choices: [
        {
          id: 'fight_back',
          labelTH: '⚔️ ส่งคนไปทวงคืนพื้นที่ทันที!',
          apply: (s) => {
            const u = getUltimateData(s);
            if (rollChance(0.7)) {
              const gain = 1_200_000;
              const nextNot = Math.min(100, u.mafia.notoriety + 14);
              const msg = `🎩 ทวงคืนพื้นที่สำเร็จ! ยึดเงินได้ ฿${gain.toLocaleString()} (บารมี ${nextNot}%)`;
              return {
                state: withUltimateData(addToBank(s, gain), { ...u, mafia: { ...u.mafia, notoriety: nextNot } }, msg, 'law'),
                noticeTH: msg,
              };
            }
            const jailed: GameState = { ...patchProtagonist(s, { health: -15 }), law: { ...s.law, isIncarcerated: true } };
            const msg = '🚨 เกิดเหตุปะทะใหญ่จนตำรวจบุกจับ! คุณถูกจำคุก 3 ปี';
            return { state: withUltimateData(jailed, { ...u, prisonYearsLeft: 3 }, msg, 'law'), noticeTH: msg };
          },
        },
        {
          id: 'negotiate',
          labelTH: '🤝 เจรจาแบ่งผลประโยชน์แบบสันติ',
          apply: (s) => {
            const u = getUltimateData(s);
            const gain = 400_000;
            const msg = `🤝 เจรจาลงตัว แบ่งเขตและได้ส่วนแบ่ง ฿${gain.toLocaleString()} โดยไม่เสียเลือดเนื้อ`;
            return { state: withUltimateData(addToBank(s, gain), u, msg, 'finance'), noticeTH: msg };
          },
        },
      ],
    };
  }

  // 4. เส้นทางธรรม / พระภิกษุ (โอกาส 45% ต่อปี)
  if (ult.monastic.isOrdained && rollChance(0.45)) {
    return {
      id: `sre_monastic_${state.meta.calendarYearCE}`,
      badgeTH: '🙏 เหตุการณ์เส้นทางธรรม',
      titleTH: 'ญาติโยมนิมนต์แสดงธรรมเทศนางานใหญ่ประจำจังหวัด',
      descriptionTH: 'คณะศรัทธาจากหลายอำเภอนิมนต์ให้ขึ้นแสดงธรรมโปรดสาธุชนนับพันคน',
      choices: [
        {
          id: 'preach',
          labelTH: '🎙️ รับนิมนต์แสดงธรรมอย่างเต็มกำลัง',
          apply: (s) => {
            const u = getUltimateData(s);
            const msg = '🙏 การแสดงธรรมลึกซึ้งจับใจ ญาติโยมศรัทธาเลื่อมใสมาก (ความประพฤติ +10%, ชื่อเสียง +10%)';
            return { state: withUltimateData(patchProtagonist(s, { conduct: 10, fame: 10, happiness: 8 }), u, msg, 'meta'), noticeTH: msg };
          },
        },
        {
          id: 'retreat',
          labelTH: '🧘 ขอปลีกวิเวกธุดงค์ปฏิบัติภาวนาในป่า',
          apply: (s) => {
            const u = getUltimateData(s);
            const msg = '🧘 ธุดงค์ปฏิบัติภาวนาอย่างสงบ จิตใจผ่องใส สุขภาพกายและใจแข็งแรงขึ้นมาก';
            return { state: withUltimateData(patchProtagonist(s, { conduct: 12, health: 8, stress: -20 }), u, msg, 'health'), noticeTH: msg };
          },
        },
      ],
    };
  }

  return null;
}
