import { clampStat, type EmploymentContract, type GameState } from '../domain/index.ts';
import { getRankById } from '../data/careers/index.ts';
import {
  addToBank,
  getUltimateData,
  MAFIA_RANKS,
  MONASTIC_RANKS,
  payFromBankFirst,
  POLITICS_OFFICES,
  randInt,
  rollChance,
  uniqueId,
  withUltimateData,
} from './ultimateState.ts';

interface PanelProps {
  state: GameState;
  onUpdateState: (next: GameState, noticeTH?: string) => void;
}

function patchStats(
  state: GameState,
  delta: { happiness?: number; health?: number; smarts?: number; looks?: number; fame?: number; conduct?: number; stress?: number },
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

/** 1. เรือนจำ (Prison — GDD บทที่ 30) */
export function PrisonPanel({ state, onUpdateState }: PanelProps) {
  const data = getUltimateData(state);
  const yearsLeft = data.prisonYearsLeft > 0 ? data.prisonYearsLeft : 3;

  if (!state.law.isIncarcerated) {
    return (
      <div className="space-y-2 rounded-2xl bg-slate-100 p-4 text-center text-xs dark:bg-slate-800">
        <div className="text-2xl">🔓</div>
        <div className="font-bold">คุณไม่ได้ถูกคุมขังอยู่ในขณะนี้</div>
        <div className="text-slate-500">
          {data.escapedPrison ? '🚨 คุณกำลังหลบหนีหมายจับอยู่! ระวังตำรวจตรวจจับ' : 'ประวัติอาชญากรรมสะสม: ' + state.law.criminalRecordCodes.length + ' คดี'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 text-xs">
      <div className="rounded-2xl bg-orange-600 p-3.5 text-white shadow">
        <div className="text-sm font-extrabold">⛓️ เรือนจำกลาง</div>
        <div className="mt-0.5 text-orange-100">โทษจำคุกคงเหลือ: <b>{yearsLeft} ปี</b> · คดีสะสม {state.law.criminalRecordCodes.length} คดี</div>
      </div>

      <button
        type="button"
        onClick={() => {
          const next = patchStats(state, { health: 6, stress: -5 });
          const msg = '🏋️ ออกกำลังกายในลานเรือนจำ ร่างกายแข็งแรงขึ้น';
          onUpdateState(withUltimateData(next, data, msg, 'health'), msg);
        }}
        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="font-bold">🏋️ ออกกำลังกายลานเรือนจำ</div>
        <div className="text-[11px] text-slate-500">สุขภาพ +6%, ลดความเครียด</div>
      </button>

      <button
        type="button"
        onClick={() => {
          const next = patchStats(state, { smarts: 5, conduct: 3 });
          const msg = '📚 อ่านหนังสือกฎหมายในห้องสมุดเรือนจำ สติปัญญาเพิ่มขึ้น';
          onUpdateState(withUltimateData(next, data, msg, 'activity'), msg);
        }}
        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="font-bold">📚 อ่านหนังสือห้องสมุดเรือนจำ</div>
        <div className="text-[11px] text-slate-500">สติปัญญา +5%, ความประพฤติ +3%</div>
      </button>

      <button
        type="button"
        onClick={() => {
          const nextYears = Math.max(1, yearsLeft - 1);
          const next = patchStats(addToBank(state, 12_000), { conduct: 6 });
          const msg = `💼 ทำงานบำเพ็ญประโยชน์ในเรือนจำ ได้ค่าแรง ฿12,000 และลดโทษเหลือ ${nextYears} ปี!`;
          onUpdateState(withUltimateData(next, { ...data, prisonYearsLeft: nextYears }, msg, 'law'), msg);
        }}
        className="w-full rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-left hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/30"
      >
        <div className="font-bold text-emerald-800 dark:text-emerald-200">💼 ทำงานในเรือนจำ / ทำตัวดีขอลดโทษ</div>
        <div className="text-[11px] text-slate-500">ได้ค่าแรง ฿12,000 + ความประพฤติ +6% + ลดโทษ 1 ปี</div>
      </button>

      <button
        type="button"
        onClick={() => {
          const paid = payFromBankFirst(state, 250_000, 'จ้างทนายยื่นอุทธรณ์ขอประกันตัว');
          if (!paid.ok) {
            onUpdateState(state, 'ต้องใช้เงิน ฿250,000 สำหรับค่าทนายและหลักทรัพย์ประกันตัว');
            return;
          }
          if (rollChance(0.45)) {
            const released: GameState = { ...paid.state, law: { ...paid.state.law, isIncarcerated: false } };
            const msg = '⚖️ ศาลอนุญาตให้ประกันตัว/อุทธรณ์ผ่าน! คุณได้รับการปล่อยตัวเป็นอิสระแล้ว!';
            onUpdateState(withUltimateData(released, { ...data, prisonYearsLeft: 0 }, msg, 'law'), msg);
          } else {
            const msg = '⚖️ ศาลยกคำร้องขอประกันตัว ต้องรับโทษต่อไป';
            onUpdateState(withUltimateData(paid.state, data, msg, 'law'), msg);
          }
        }}
        className="w-full rounded-xl border border-sky-200 bg-sky-50 p-3 text-left hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/30"
      >
        <div className="font-bold text-sky-800 dark:text-sky-200">⚖️ จ้างทนายยื่นอุทธรณ์ / ขอประกันตัว (฿250,000)</div>
        <div className="text-[11px] text-slate-500">โอกาสปล่อยตัวทันที 45%</div>
      </button>

      <button
        type="button"
        onClick={() => {
          if (rollChance(0.4)) {
            const next = patchStats(state, { happiness: 10, fame: 8 });
            const msg = '✊ ก่อจลาจลในเรือนจำสำเร็จ! นักโทษยอมรับในอำนาจของคุณ';
            onUpdateState(withUltimateData(next, data, msg, 'law'), msg);
          } else {
            const next = patchStats(state, { health: -15, conduct: -10 });
            const msg = `🚨 ผู้คุมปราบจลาจล! บาดเจ็บและถูกเพิ่มโทษจำคุก +1 ปี (รวม ${yearsLeft + 1} ปี)`;
            onUpdateState(withUltimateData(next, { ...data, prisonYearsLeft: yearsLeft + 1 }, msg, 'law'), msg);
          }
        }}
        className="w-full rounded-xl border border-amber-300 bg-amber-50 p-3 text-left hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/30"
      >
        <div className="font-bold text-amber-800 dark:text-amber-200">✊ ก่อจลาจลในเรือนจำ (Prison Riot)</div>
        <div className="text-[11px] text-slate-500">ลุ้นสร้างบารมีหรือโดนปราบเพิ่มโทษ +1 ปี</div>
      </button>

      <button
        type="button"
        onClick={() => {
          const smarts = state.people[state.protagonistId]?.stats.smarts ?? 50;
          const chance = Math.min(0.65, 0.25 + smarts / 250);
          if (rollChance(chance)) {
            const freed: GameState = { ...state, law: { ...state.law, isIncarcerated: false } };
            const msg = '🗝️ แหกคุกสำเร็จ!! คุณหลบหนีออกจากเรือนจำได้แล้ว (ติดสถานะหลบหนีหมายจับ)';
            onUpdateState(withUltimateData(freed, { ...data, prisonYearsLeft: 0, escapedPrison: true }, msg, 'law'), msg);
          } else {
            const next = patchStats(state, { health: -10, happiness: -12 });
            const msg = `🚨 แหกคุกพลาด! ถูกผู้คุมจับได้ เพิ่มโทษจำคุก +2 ปี (รวม ${yearsLeft + 2} ปี)`;
            onUpdateState(withUltimateData(next, { ...data, prisonYearsLeft: yearsLeft + 2 }, msg, 'law'), msg);
          }
        }}
        className="w-full rounded-xl bg-rose-600 p-3 text-left font-bold text-white hover:bg-rose-700"
      >
        🗝️ แหกคุก! (Prison Escape)
        <div className="text-[11px] font-normal text-rose-100">ใช้ความฉลาดวางแผนหลบหนี (พลาดโดนเพิ่มโทษ +2 ปี)</div>
      </button>
    </div>
  );
}

/** 2. แก๊งมาเฟีย / โลกใต้ดิน (Mafia Syndicate — GDD บทที่ 31) */
export function MafiaPanel({ state, onUpdateState }: PanelProps) {
  const data = getUltimateData(state);
  const age = state.people[state.protagonistId]?.age ?? 0;

  if (age < 18) {
    return <p className="rounded-xl bg-slate-100 p-3 text-xs text-slate-500 dark:bg-slate-800">ต้องอายุ 18 ปีขึ้นไปจึงจะเข้าสู่โลกใต้ดิน/แก๊งมาเฟียได้</p>;
  }

  if (!data.mafia.active) {
    const gangs = [
      { nameTH: 'แก๊งมังกรทอง (เยาวราช)', desc: 'คุมบ่อนและธุรกิจสีเทาย่านการค้า' },
      { nameTH: 'กลุ่มอิทธิพลบูรพา', desc: 'คุมท่าเรือและขนส่งสินค้าเถื่อน' },
      { nameTH: 'เครือข่ายเงาใต้ดิน', desc: 'เชี่ยวชาญไซเบอร์และฟอกเงินข้ามชาติ' },
    ];
    return (
      <div className="space-y-2 text-xs">
        <div className="rounded-2xl bg-slate-900 p-3.5 text-white">
          <div className="font-bold">🎩 โลกใต้ดิน & แก๊งมาเฟีย</div>
          <div className="mt-0.5 text-[11px] text-slate-300">เข้าร่วมแก๊งเพื่อไต่เต้าจนเป็นเจ้าพ่อมาเฟีย (มีความเสี่ยงติดคุกสูง!)</div>
        </div>
        {gangs.map((g) => (
          <button
            key={g.nameTH}
            type="button"
            onClick={() => {
              const msg = `🎩 เข้าร่วม ${g.nameTH} ในตำแหน่ง ${MAFIA_RANKS[0]}!`;
              onUpdateState(
                withUltimateData(state, { ...data, mafia: { active: true, gangNameTH: g.nameTH, rankIndex: 0, notoriety: 10 } }, msg, 'law'),
                msg,
              );
            }}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="font-bold">🎩 สมัครเข้า {g.nameTH}</div>
            <div className="text-[11px] text-slate-500">{g.desc}</div>
          </button>
        ))}
      </div>
    );
  }

  const runMafiaJob = (name: string, successProb: number, minPay: number, maxPay: number, notorietyGain: number, jailYears: number) => {
    if (rollChance(successProb)) {
      const pay = randInt(minPay, maxPay);
      const nextNotoriety = Math.min(100, data.mafia.notoriety + notorietyGain);
      const nextRank =
        nextNotoriety >= 90 ? 4 : nextNotoriety >= 65 ? 3 : nextNotoriety >= 40 ? 2 : nextNotoriety >= 20 ? 1 : data.mafia.rankIndex;
      const promoted = nextRank > data.mafia.rankIndex;
      const next = patchStats(addToBank(state, pay), { conduct: -10, fame: 3 });
      const msg = promoted
        ? `🎩 ${name}สำเร็จ! รับส่วนแบ่ง ฿${pay.toLocaleString()} และเลื่อนขั้นเป็น ${MAFIA_RANKS[nextRank]}!`
        : `🎩 ${name}สำเร็จ! รับส่วนแบ่งเข้าบัญชี ฿${pay.toLocaleString()} (บารมี ${nextNotoriety}%)`;
      onUpdateState(
        withUltimateData(next, { ...data, mafia: { ...data.mafia, rankIndex: nextRank, notoriety: nextNotoriety } }, msg, 'law'),
        msg,
      );
    } else {
      const jailed: GameState = {
        ...patchStats(state, { conduct: -20, happiness: -18, stress: 25 }),
        law: {
          ...state.law,
          isIncarcerated: true,
          criminalRecordCodes: [...state.law.criminalRecordCodes, uniqueId('MAFIA')],
        },
      };
      const msg = `🚨 ตำรวจบุกทลายงาน${name}! คุณถูกจับจำคุก ${jailYears} ปี!`;
      onUpdateState(withUltimateData(jailed, { ...data, prisonYearsLeft: jailYears }, msg, 'law'), msg);
    }
  };

  return (
    <div className="space-y-2.5 text-xs">
      <div className="rounded-2xl bg-slate-900 p-3.5 text-white">
        <div className="text-sm font-extrabold">🎩 {data.mafia.gangNameTH}</div>
        <div className="mt-1 text-[11px] text-amber-300">
          ตำแหน่ง: <b>{MAFIA_RANKS[data.mafia.rankIndex]}</b> · บารมี: <b>{data.mafia.notoriety}%</b>
        </div>
        <div className="text-[11px] text-slate-300">
          ส่วนแบ่งประจำปีอัตโนมัติ: ฿{((data.mafia.rankIndex + 1) * 450_000).toLocaleString()}/ปี
        </div>
      </div>

      <button
        type="button"
        onClick={() => runMafiaJob('เก็บค่าคุ้มครอง', 0.78, 80_000, 280_000, 10, 2)}
        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="font-bold">💼 เก็บค่าคุ้มครองในเขตอิทธิพล</div>
        <div className="text-[11px] text-slate-500">โอกาสสำเร็จ 78% · ได้ ฿80K–฿280K · บารมี +10%</div>
      </button>

      <button
        type="button"
        onClick={() => runMafiaJob('ลักลอบขนสินค้าเถื่อน', 0.65, 350_000, 1_200_000, 15, 4)}
        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="font-bold">🚢 ลักลอบขนสินค้าเถื่อนข้ามแดน</div>
        <div className="text-[11px] text-slate-500">โอกาสสำเร็จ 65% · ได้ ฿350K–฿1.2M · บารมี +15%</div>
      </button>

      <button
        type="button"
        onClick={() => runMafiaJob('ปล้นรถขนเงิน', 0.48, 2_000_000, 7_500_000, 22, 7)}
        className="w-full rounded-xl border border-rose-300 bg-rose-50 p-3 text-left hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/30"
      >
        <div className="font-bold text-rose-700 dark:text-rose-300">🚐 ปล้นรถขนเงิน (ความเสี่ยงสูง!)</div>
        <div className="text-[11px] text-slate-500">โอกาสสำเร็จ 48% · ได้ ฿2M–฿7.5M · บารมี +22% (พลาดติดคุก 7 ปี)</div>
      </button>

      <button
        type="button"
        onClick={() => {
          const msg = `🚪 ถอนตัวออกจาก ${data.mafia.gangNameTH} แล้ว`;
          onUpdateState(
            withUltimateData(state, { ...data, mafia: { active: false, gangNameTH: '', rankIndex: 0, notoriety: 0 } }, msg, 'meta'),
            msg,
          );
        }}
        className="w-full rounded-xl bg-slate-200 py-2 font-bold text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200"
      >
        🚪 ถอนตัวออกจากแก๊ง
      </button>
    </div>
  );
}

/** 3. การเมืองและบริหารประเทศ (Politics & Prime Minister — GDD บทที่ 32) */
export function PoliticsPanel({ state, onUpdateState }: PanelProps) {
  const data = getUltimateData(state);
  const prot = state.people[state.protagonistId];
  const age = prot?.age ?? 0;
  const currentOffice = data.politics.officeIndex >= 0 ? POLITICS_OFFICES[data.politics.officeIndex] : null;

  const { campaign, lastElectionYearCE } = data.politics;
  const target = campaign ? POLITICS_OFFICES[campaign.officeIndex] : undefined;
  const year = state.meta.calendarYearCE;
  const canParticipate = !!prot?.isAlive && !state.law.isIncarcerated;
  const hasVotedThisYear = lastElectionYearCE === year;
  const interimGovernment = data.politics.interimGovernmentUntilYearCE !== null &&
    year < data.politics.interimGovernmentUntilYearCE;
  const hasSeniorCommand = Object.values(state.career.contracts).some((contract) => {
    if (contract.employeePersonId !== state.protagonistId || contract.status !== 'active' || !contract.rankId) return false;
    const rank = getRankById(contract.rankId);
    return (rank?.ladderFamily === 'police_rank' && rank.tierIndex === 6) ||
      (rank?.ladderFamily === 'military_rank' && rank.tierIndex === 7);
  });
  const canAttemptCoup = canParticipate && hasSeniorCommand &&
    !interimGovernment && data.politics.lastCoupYearCE !== year;

  const confidenceCrisis = data.politics.officeIndex >= 2 && data.politics.approval <= 30;
  const updatePolitics = (next: GameState, changes: Partial<typeof data.politics>, msg: string) => {
    onUpdateState(withUltimateData(next, { ...data, politics: { ...data.politics, ...changes } }, msg, 'career'), msg);
  };

  const registrationBlock = (officeIndex: number) => {
    const office = POLITICS_OFFICES[officeIndex];
    if (!office || !canParticipate || hasVotedThisYear || interimGovernment) return 'ลงสมัคร';
    if (officeIndex === data.politics.officeIndex) return 'ดำรงตำแหน่ง';
    if (age < office.minAge) return `ต้องอายุ ${office.minAge} ปี`;
    if (officeIndex === 3 && data.politics.primeMinisterYears >= 8) return 'ครบเพดาน 8 ปี';
    if (officeIndex >= 2 && !data.politics.electedToParliament && data.politics.officeIndex < 1) {
      return 'ต้องเคยได้รับเลือกเป็น ส.ส.';
    }
    return null;
  };

  const register = (officeIndex: number) => {
    const office = POLITICS_OFFICES[officeIndex];
    if (!office || campaign || registrationBlock(officeIndex)) return;
    updatePolitics(state, { campaign: { officeIndex, metVoters: false, heldForum: false } },
      `ลงสมัคร ${office.titleTH} แล้ว เริ่มหาเสียงได้`);
  };

  const campaignForOffice = (activity: 'metVoters' | 'heldForum') => {
    if (!target || !campaign || !canParticipate || campaign[activity]) return;
    const isForum = activity === 'heldForum';
    const paid = isForum
      ? payFromBankFirst(state, target.campaignCostTHB, `จัดเวทีหาเสียง ${target.titleTH}`)
      : { ok: true, state };
    if (!paid.ok) {
      onUpdateState(state, 'เงินไม่พอสำหรับจัดเวทีหาเสียง');
      return;
    }
    updatePolitics(paid.state, { campaign: { ...campaign, [activity]: true } },
      isForum ? 'จัดเวทีแถลงนโยบายแล้ว' : 'ลงพื้นที่พบประชาชนและรับฟังปัญหาแล้ว');
  };

  const holdElection = () => {
    if (!target || !campaign || !prot || registrationBlock(campaign.officeIndex) ||
        (!campaign.metVoters && !campaign.heldForum)) return;
    const smarts = prot.stats.smarts;
    const fame = prot.secondaryStats.fame;
    const conduct = prot.secondaryStats.conduct;
    const support = 34 + smarts / 10 + fame / 10 + conduct / 12 +
      (campaign.metVoters ? 7 : 0) + (campaign.heldForum ? 8 : 0) - campaign.officeIndex * 4;
    const voteShare = Math.max(10, Math.min(90, Math.round(support + randInt(-25, 25))));
    const won = voteShare > 50;
    const message = won
      ? `🏛️ ได้รับเลือกเป็น ${target.titleTH} ด้วยคะแนน ${voteShare}%`
      : `🗳️ ไม่ได้รับเลือกเป็น ${target.titleTH} ได้คะแนน ${voteShare}%`;
    const result = { campaign: null, lastElectionYearCE: year, lastElectionResultTH: message };
    if (won) {
      updatePolitics(patchStats(state, { fame: 15, happiness: 12 }), {
        ...result,
        officeIndex: campaign.officeIndex,
        electedToParliament: campaign.officeIndex === 1 || data.politics.electedToParliament,
        termEndsYearCE: year + (campaign.officeIndex === 3 ? Math.min(4, 8 - data.politics.primeMinisterYears) : 4),
        approval: Math.min(95, 55 + Math.round(fame / 4)),
        termsServed: data.politics.termsServed + 1,
      }, message);
    } else {
      updatePolitics(patchStats(state, { happiness: -8, fame: 4 }), result, message);
    }
  };

  const attemptCoup = () => {
    if (!canAttemptCoup || !prot ||
        !window.confirm('ยืนยันเหตุการณ์รัฐประหารในเกม? หากล้มเหลวจะถูกจำคุก 30 ปีและยึดทรัพย์')) return;

    const politics = {
      ...data.politics, campaign: null, officeIndex: -1,
      termEndsYearCE: null, lastCoupYearCE: year,
    };
    if (rollChance(0.15)) {
      const message = 'รัฐประหารสำเร็จในเหตุการณ์จำลอง มีรัฐบาลชั่วคราวจนถึงปีถัดไป';
      updatePolitics(state, { ...politics, interimGovernmentUntilYearCE: year + 1, lastElectionResultTH: message }, message);
      return;
    }

    const endDate = { year, subMonth: state.meta.subMonth };
    const contracts = Object.fromEntries(Object.entries(state.career.contracts).map(([id, contract]) => {
      const ended: EmploymentContract = contract.employeePersonId === prot.id &&
        (contract.status === 'active' || contract.status === 'probation' || contract.status === 'on_leave')
        ? { ...contract, status: 'terminated', exitReason: 'incarcerated', endDate }
        : contract;
      return [id, ended];
    }));
    const assets = Object.fromEntries(Object.entries(state.finance.assets).map(([id, asset]) => [
      id,
      asset.ownerId === prot.id && (asset.status === 'owned' || asset.status === 'mortgaged' || asset.status === 'listed_for_sale')
        ? { ...asset, status: 'repossessed' as const, endDate, isRentedOut: false, monthlyRentalIncomeTHB: 0 }
        : asset,
    ]));
    const message = 'รัฐประหารล้มเหลว ถูกจับ จำคุก 30 ปี และถูกยึดเงินและทรัพย์สินส่วนตัว';
    const seized = payFromBankFirst(state,
      Math.max(0, state.finance.cashTHB) + Math.max(0, state.finance.bankBalanceTHB),
      'ศาลสั่งริบเงินในคดีรัฐประหาร');
    const next: GameState = {
      ...state,
      people: { ...state.people, [prot.id]: { ...prot, primaryContractId: null, employmentStatus: 'terminated' } },
      career: { ...state.career, contracts },
      finance: { ...seized.state.finance, assets },
      law: {
        ...state.law, isIncarcerated: true, paroleActive: false,
        criminalRecordCodes: [...state.law.criminalRecordCodes, 'COUP_ATTEMPT'],
      },
    };
    onUpdateState(withUltimateData(next, {
      ...data, prisonYearsLeft: 30, portfolio: {},
      politics: { ...politics, lastElectionResultTH: message },
    }, message, 'law'), message);
  };

  const enactPolicy = (nameTH: string, approvalDelta: number, conductDelta: number) => {
    const nextApproval = clampStat(data.politics.approval + approvalDelta);
    const next = patchStats(state, { conduct: conductDelta, fame: approvalDelta > 0 ? 4 : -2 });
    const msg = `📜 ออกนโยบาย "${nameTH}" สำเร็จ! คะแนนนิยมประชาชนอยู่ที่ ${nextApproval}%`;
    onUpdateState(withUltimateData(next, { ...data, politics: { ...data.politics, approval: nextApproval } }, msg, 'career'), msg);
  };

  return (
    <div className="space-y-3 text-xs">
      {currentOffice ? (
        <div className="space-y-2">
          <div className="rounded-2xl bg-gradient-to-r from-sky-700 to-indigo-800 p-3.5 text-white shadow">
            <div className="text-sm font-extrabold">🏛️ {currentOffice.titleTH}</div>
            <div className="mt-1 text-[11px] text-sky-100">
              คะแนนนิยมประชาชน: <b>{data.politics.approval}%</b> · เงินเดือน ฿{currentOffice.salaryTHB.toLocaleString()}/ปี
            </div>
          </div>

          {data.politics.termEndsYearCE !== null && (
            <p>ครบวาระ พ.ศ. {data.politics.termEndsYearCE + 543}</p>
          )}
          {confidenceCrisis && (
            <div className="space-y-2 rounded-lg border border-amber-500 p-3">
              <p>เกิดการชุมนุมเรียกร้องทั่วประเทศและสภาขอลงมติไม่ไว้วางใจ</p>
              <button type="button" className="rounded-lg bg-amber-700 px-3 py-2 text-white"
                onClick={() => updatePolitics(state, {
                  officeIndex: -1, termEndsYearCE: null, lastElectionYearCE: year,
                  lastElectionResultTH: 'สภาลงมติไม่ไว้วางใจ รัฐบาลพ้นจากตำแหน่ง',
                }, 'สภาลงมติไม่ไว้วางใจ รัฐบาลพ้นจากตำแหน่ง')}>
                รับผลการลงมติไม่ไว้วางใจ
              </button>
            </div>
          )}
          <div className="font-bold text-slate-600 dark:text-slate-300">ออกนโยบายบริหารประเทศ</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => enactPolicy('กระตุ้นเศรษฐกิจและลดค่าครองชีพ', 8, 4)}
              className="rounded-xl bg-emerald-600 p-2.5 text-left font-bold text-white hover:bg-emerald-700"
            >
              📈 กระตุ้นเศรษฐกิจ
              <div className="text-[10px] font-normal text-emerald-100">คะแนนนิยม +8%</div>
            </button>
            <button
              type="button"
              onClick={() => enactPolicy('เพิ่มเบี้ยสวัสดิการและบัตรทอง', 10, 6)}
              className="rounded-xl bg-sky-600 p-2.5 text-left font-bold text-white hover:bg-sky-700"
            >
              🏥 สวัสดิการประชาชน
              <div className="text-[10px] font-normal text-sky-100">คะแนนนิยม +10%</div>
            </button>
            <button
              type="button"
              onClick={() => enactPolicy('ลงทุนรถไฟความเร็วสูง & พลังงานสะอาด', 6, 5)}
              className="rounded-xl bg-indigo-600 p-2.5 text-left font-bold text-white hover:bg-indigo-700"
            >
              🚄 โครงสร้างพื้นฐาน
              <div className="text-[10px] font-normal text-indigo-100">คะแนนนิยม +6%</div>
            </button>
            <button
              type="button"
              onClick={() => {
                if (rollChance(0.65)) {
                  const bribe = randInt(10_000_000, 45_000_000);
                  const next = patchStats(addToBank(state, bribe), { conduct: -20 });
                  const msg = `💼 แอบรับเงินใต้โต๊ะโครงการรัฐ +฿${bribe.toLocaleString()} (ความประพฤติลดลง!)`;
                  onUpdateState(
                    withUltimateData(next, { ...data, politics: { ...data.politics, approval: clampStat(data.politics.approval - 10) } }, msg, 'law'),
                    msg,
                  );
                } else {
                  const jailed: GameState = {
                    ...patchStats(state, { conduct: -35, fame: -25, happiness: -25 }),
                    law: {
                      ...state.law,
                      isIncarcerated: true,
                      criminalRecordCodes: [...state.law.criminalRecordCodes, uniqueId('CORRUPTION')],
                    },
                  };
                  const msg = '🚨 ป.ป.ช. ชี้มูลความผิดคดีทุจริตคอร์รัปชัน! ถูกปลดจากตำแหน่งและจำคุก 5 ปี!';
                  onUpdateState(
                    withUltimateData(jailed, { ...data, prisonYearsLeft: 5, politics: { ...data.politics, officeIndex: -1 } }, msg, 'law'),
                    msg,
                  );
                }
              }}
              className="rounded-xl bg-rose-600 p-2.5 text-left font-bold text-white hover:bg-rose-700"
            >
              🤫 รับสินบนโครงการ
              <div className="text-[10px] font-normal text-rose-100">ลุ้น ฿10M–฿45M (เสี่ยงคุก!)</div>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-sky-50 p-3 dark:bg-sky-950/40">
          <div className="font-bold text-sky-800 dark:text-sky-200">🏛️ เส้นทางการเมืองและการบริหารประเทศ</div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400">เลือกตำแหน่งที่จะลงสมัคร แล้วหาเสียงก่อนเปิดลงคะแนน</div>
        </div>
      )}

      {interimGovernment && <p>รัฐบาลชั่วคราวจะสิ้นสุดในปีถัดไป</p>}
      {canAttemptCoup && (
        <button type="button" onClick={attemptCoup}
          className="w-full rounded-lg border border-rose-500 p-3 text-left font-bold text-rose-700 dark:text-rose-300">
          รัฐประหาร (เหตุการณ์จำลอง · ความเสี่ยงสูง)
        </button>
      )}
      {!canParticipate && <p>ต้องพ้นโทษและยังมีชีวิตอยู่จึงจะเข้าร่วมการเลือกตั้งได้</p>}
      {data.politics.lastElectionResultTH && <p role="status">{data.politics.lastElectionResultTH}</p>}
      {hasVotedThisYear && <p>ลงคะแนนรอบปีนี้แล้ว สมัครอีกครั้งได้ในปีถัดไป</p>}
      {campaign && target ? (
        <section className="space-y-2 rounded-xl border border-sky-300 p-3" aria-label="การหาเสียง">
          <h3 className="font-bold">หาเสียงสำหรับตำแหน่ง {target.titleTH}</h3>
          <p>ทำกิจกรรมหาเสียงอย่างน้อยหนึ่งอย่างก่อนเปิดลงคะแนน แต่ละกิจกรรมทำได้หนึ่งครั้งต่อการสมัคร</p>
          <div className="grid gap-2">
            <button type="button" disabled={!canParticipate || campaign.metVoters}
              onClick={() => campaignForOffice('metVoters')}
              className="rounded-lg border border-sky-400 p-2 text-left font-semibold disabled:opacity-50">
              {campaign.metVoters ? 'พบประชาชนแล้ว' : 'ลงพื้นที่พบประชาชน (ฟรี)'}
            </button>
            <button type="button" disabled={!canParticipate || campaign.heldForum}
              onClick={() => campaignForOffice('heldForum')}
              className="rounded-lg border border-sky-400 p-2 text-left font-semibold disabled:opacity-50">
              {campaign.heldForum ? 'จัดเวทีแล้ว' : `จัดเวทีแถลงนโยบาย ฿${target.campaignCostTHB.toLocaleString()}`}
            </button>
            <button type="button" disabled={registrationBlock(campaign.officeIndex) !== null || (!campaign.metVoters && !campaign.heldForum)}
              onClick={holdElection}
              className="rounded-lg bg-sky-700 p-2 font-bold text-white disabled:opacity-50">
              {campaign.officeIndex >= 2 ? 'เปิดลงมติในสภา (จำลอง)' : 'เปิดลงคะแนนเลือกตั้ง'}
            </button>
            <button type="button" onClick={() => updatePolitics(state, { campaign: null }, 'ถอนตัวจากการสมัครแล้ว')}
              className="rounded-lg border border-slate-400 p-2">
              ถอนตัวจากการสมัคร
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-1.5">
          <div className="font-bold text-slate-600 dark:text-slate-300">ลงสมัครรับตำแหน่ง</div>
          {POLITICS_OFFICES.map((off, idx) => (
            <div key={off.titleTH} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-800">
              <div>
                <div className="font-bold">🏛️ {off.titleTH}</div>
                <div className="text-[11px] text-slate-500">
                  ค่าเวทีหาเสียง ฿{off.campaignCostTHB.toLocaleString()} · เงินเดือน ฿{off.salaryTHB.toLocaleString()}/ปี (อายุ {off.minAge}+)
                </div>
              </div>
              <button
                type="button"
                disabled={registrationBlock(idx) !== null}
                onClick={() => register(idx)}
                className="shrink-0 rounded-lg bg-sky-600 px-3 py-1.5 font-bold text-white hover:bg-sky-700 disabled:opacity-40"
              >
                {registrationBlock(idx) ?? 'ลงสมัคร'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** 4. เส้นทางธรรม / บวชพระภิกษุ (Monastic Life — GDD บทที่ 34) */
export function MonasticPanel({ state, onUpdateState }: PanelProps) {
  const data = getUltimateData(state);
  const age = state.people[state.protagonistId]?.age ?? 0;

  if (!data.monastic.isOrdained) {
    return (
      <div className="space-y-3 text-xs">
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 dark:border-amber-800 dark:bg-amber-950/40">
          <div className="font-bold text-amber-800 dark:text-amber-300">🙏 อุปสมบท / บวชเรียน (เส้นทางธรรม)</div>
          <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
            บวชเป็นสามเณร (อายุ 12+) หรืออุปสมบทเป็นพระภิกษุ (อายุ 20+) เพื่อศึกษาธรรม ปฏิบัติวิปัสสนา สอบเปรียญธรรม และไต่สมณศักดิ์ (ลาสิกขาได้ทุกเมื่อ)
          </div>
        </div>
        <button
          type="button"
          disabled={age < 12}
          onClick={() => {
            const next = patchStats(state, { conduct: 15, happiness: 10, stress: -20 });
            const title = age >= 20 ? 'อุปสมบทเป็นพระภิกษุ' : 'บรรพชาเป็นสามเณร';
            const msg = `🙏 เข้าพิธี${title}เรียบร้อยแล้ว จิตใจสงบและเปี่ยมด้วยบุญกุศล`;
            onUpdateState(
              withUltimateData(next, { ...data, monastic: { isOrdained: true, vassa: 0, rankIndex: 0 } }, msg, 'meta'),
              msg,
            );
          }}
          className="w-full rounded-xl bg-amber-600 py-3 font-bold text-white hover:bg-amber-700 disabled:opacity-40"
        >
          🙏 {age >= 20 ? 'เข้าพิธีอุปสมบท (บวชพระ)' : 'บรรพชาเป็นสามเณร (อายุ 12+)'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 text-xs">
      <div className="rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 p-3.5 text-white shadow">
        <div className="text-sm font-extrabold">🙏 {MONASTIC_RANKS[data.monastic.rankIndex]}</div>
        <div className="mt-0.5 text-amber-100">จำพรรษาแล้ว <b>{data.monastic.vassa} พรรษา</b></div>
      </div>

      <button
        type="button"
        onClick={() => {
          const next = patchStats(state, { conduct: 8, happiness: 8, stress: -15 });
          const msg = '🧘 บิณฑบาตและเจริญวิปัสสนากรรมฐาน จิตใจผ่องใส ความประพฤติพุ่งสูง';
          onUpdateState(withUltimateData(next, data, msg, 'health'), msg);
        }}
        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="font-bold">🧘 บิณฑบาต & เจริญวิปัสสนากรรมฐาน</div>
        <div className="text-[11px] text-slate-500">ความประพฤติ +8%, ความสุข +8%, ลดความเครียด -15%</div>
      </button>

      <button
        type="button"
        onClick={() => {
          const nextRank = Math.min(MONASTIC_RANKS.length - 1, data.monastic.rankIndex + (rollChance(0.55) ? 1 : 0));
          const promoted = nextRank > data.monastic.rankIndex;
          const next = patchStats(state, { smarts: 6, conduct: 5, fame: promoted ? 8 : 2 });
          const msg = promoted
            ? `📜 สอบผ่านเปรียญธรรมและได้รับแต่งตั้งสมณศักดิ์เป็น ${MONASTIC_RANKS[nextRank]}!`
            : '📖 ศึกษาพระไตรปิฎกและสอบนักธรรม สติปัญญาเพิ่มขึ้น';
          onUpdateState(withUltimateData(next, { ...data, monastic: { ...data.monastic, rankIndex: nextRank } }, msg, 'education'), msg);
        }}
        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="font-bold">📜 ศึกษาพระธรรม / สอบเปรียญธรรม (เลื่อนสมณศักดิ์)</div>
        <div className="text-[11px] text-slate-500">เพิ่มสติปัญญาและลุ้นเลื่อนสมณศักดิ์ถึงสมเด็จพระราชาคณะ</div>
      </button>

      <button
        type="button"
        onClick={() => {
          const next = patchStats(state, { fame: 6, conduct: 6, happiness: 5 });
          const msg = '🎙️ แสดงธรรมเทศนาโปรดญาติโยม มีผู้ศรัทธาเลื่อมใสจำนวนมาก';
          onUpdateState(withUltimateData(next, data, msg, 'meta'), msg);
        }}
        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="font-bold">🎙️ แสดงธรรมเทศนาโปรดญาติโยม</div>
        <div className="text-[11px] text-slate-500">ชื่อเสียงด้านดี +6%, ความประพฤติ +6%</div>
      </button>

      <button
        type="button"
        onClick={() => {
          const msg = `🙏 ลาสิกขา (สึก) กลับมาใช้ชีวิตฆราวาสอย่างสงบ (จำพรรษารวม ${data.monastic.vassa} พรรษา)`;
          onUpdateState(
            withUltimateData(state, { ...data, monastic: { isOrdained: false, vassa: 0, rankIndex: 0 } }, msg, 'meta'),
            msg,
          );
        }}
        className="w-full rounded-xl bg-slate-200 py-2 font-bold text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200"
      >
        🙏 ลาสิกขา (สึกกลับสู่ทางโลก)
      </button>
    </div>
  );
}
