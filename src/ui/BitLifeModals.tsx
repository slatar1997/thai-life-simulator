import { useState } from 'react';
import type { GameState, Person } from '../domain/index.ts';
import { computeNetWorth } from '../engine/finance/index.ts';
import { evaluateAchievements } from '../engine/meta/index.ts';
import { calculateRibbon, getChallengeList, getGenerationNumber, type HeirloomItem } from './bitLifeHelpers.ts';

export function ProfileModal({
  state,
  locationNameTH,
  avatarEmoji,
  onClose,
}: {
  state: GameState;
  locationNameTH: string;
  avatarEmoji: string;
  onClose: () => void;
}) {
  const prot = state.people[state.protagonistId];
  if (!prot) return null;
  const nw = computeNetWorth(state);
  const degrees = Object.values(state.education.credentials)
    .filter((c) => c.status === 'active' && c.credentialType === 'academic_degree')
    .map((c) => c.nameTH);
  const guardians = prot.guardianIds
    .map((id) => state.people[id])
    .filter((p): p is Person => Boolean(p));

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-3.5 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-label="ข้อมูลตัวละคร"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88%] w-full max-w-sm flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-slate-900"
      >
        <div className="flex items-center gap-2.5 bg-gradient-to-r from-sky-600 to-blue-600 px-4 py-3 text-white">
          <span className="text-2xl">{avatarEmoji}</span>
          <h2 className="text-sm font-bold">ข้อมูลตัวละคร & ค่าสถานะลับ</h2>
        </div>
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4 text-xs text-slate-700 dark:text-slate-200">
          <div className="space-y-1 rounded-2xl bg-slate-100 p-3 dark:bg-slate-800">
            <div><b>ชื่อ:</b> {prot.firstNameTH} {prot.lastNameTH}</div>
            <div><b>อายุ:</b> {prot.age} ปี (พ.ศ. {state.meta.calendarYearCE + 543}) · รุ่น {getGenerationNumber(state)}</div>
            <div><b>ที่อยู่:</b> 🇹🇭 {locationNameTH}</div>
            <div><b>เงินสด:</b> ฿{state.finance.cashTHB.toLocaleString()} · <b>บัญชีธนาคาร:</b> ฿{state.finance.bankBalanceTHB.toLocaleString()}</div>
            <div><b>ทรัพย์สินสุทธิ:</b> ฿{nw.toLocaleString()}</div>
            <div><b>วุฒิการศึกษา:</b> {degrees.length ? degrees.join(', ') : 'ยังไม่มีปริญญา'}</div>
            {guardians.length > 0 && (
              <div>
                <b>ผู้ปกครอง:</b>{' '}
                {guardians.map((g) => `${g.firstNameTH}${g.npcAutonomy?.occupationTH ? ` (${g.npcAutonomy.occupationTH})` : ''}`).join(', ')}
              </div>
            )}
          </div>
          <div className="space-y-1 rounded-2xl border border-purple-200 bg-purple-50 p-3 dark:border-purple-800 dark:bg-purple-950/40">
            <div className="font-bold text-purple-700 dark:text-purple-300">🔮 ค่าสถานะที่ซ่อนอยู่ (Hidden Stats)</div>
            <div className="grid grid-cols-2 gap-1">
              <div>ความประพฤติ (Karma): <b>{prot.secondaryStats.conduct}%</b></div>
              <div>ความเครียด: <b>{prot.secondaryStats.stress}%</b></div>
              <div>พลังงาน: <b>{prot.secondaryStats.energy}%</b></div>
              <div>ความฟิต: <b>{prot.secondaryStats.fitness}%</b></div>
              <div>กล้าเสี่ยง: <b>{prot.hiddenTraits.riskPropensity}%</b></div>
              <div>ความอดทน: <b>{prot.hiddenTraits.endurance}%</b></div>
              <div>ยืดหยุ่นอารมณ์: <b>{prot.hiddenTraits.emotionalResilience}%</b></div>
              <div>พรสวรรค์เฉพาะทาง: <b>{prot.hiddenTraits.specificAptitude}%</b></div>
            </div>
          </div>
        </div>
        <div className="px-4 pb-4">
          <button type="button" onClick={onClose} className="w-full rounded-xl bg-sky-600 py-2.5 text-xs font-bold text-white hover:bg-sky-700">
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
}

export function GodModeModal({
  state,
  onApply,
  onOpenNewLife,
  onClose,
}: {
  state: GameState;
  onApply: (patch: {
    happiness: number;
    health: number;
    smarts: number;
    looks: number;
    fame: number;
    addBankTHB: number;
    logTextTH: string;
  }) => void;
  onOpenNewLife: () => void;
  onClose: () => void;
}) {
  const prot = state.people[state.protagonistId];
  const [happiness, setHappiness] = useState(prot?.stats.happiness ?? 50);
  const [health, setHealth] = useState(prot?.stats.health ?? 50);
  const [smarts, setSmarts] = useState(prot?.stats.smarts ?? 50);
  const [looks, setLooks] = useState(prot?.stats.looks ?? 50);
  const [fame, setFame] = useState(prot?.secondaryStats.fame ?? 0);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-3.5 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-label="God Mode"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88%] w-full max-w-sm flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-slate-900"
      >
        <div className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-3 text-white">
          <span className="text-xl">⚡</span>
          <h2 className="text-sm font-bold">✨ God Mode (ปรับแต่งตัวละคร)</h2>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs text-slate-700 dark:text-slate-200">
          <button
            type="button"
            onClick={() =>
              onApply({
                happiness: 100,
                health: 100,
                smarts: 100,
                looks: 100,
                fame: Math.max(fame, 100),
                addBankTHB: 100_000_000,
                logTextTH: '⚡ ใช้พลัง God Mode! ค่าสถานะเต็ม 100% และได้รับเงินเข้าบัญชี ฿100,000,000!',
              })
            }
            className="w-full rounded-xl bg-amber-500 py-2.5 font-bold text-white shadow hover:bg-amber-600"
          >
            ⚡ ปรับสถานะเต็ม 100% + เสกเงิน ฿100 ล้าน
          </button>

          <div className="space-y-2 rounded-2xl bg-slate-100 p-3 dark:bg-slate-800">
            <div className="font-bold text-slate-600 dark:text-slate-300">ปรับค่าสถานะตัวละครปัจจุบัน</div>
            {[
              { label: '😊 ความสุข', val: happiness, set: setHappiness },
              { label: '❤️ สุขภาพ', val: health, set: setHealth },
              { label: '🧠 สติปัญญา', val: smarts, set: setSmarts },
              { label: '✨ เสน่ห์', val: looks, set: setLooks },
              { label: '⭐ ชื่อเสียง', val: fame, set: setFame },
            ].map((item) => (
              <label key={item.label} className="block">
                <div className="mb-0.5 flex justify-between">
                  <span>{item.label}</span>
                  <span className="font-bold tabular-nums">{item.val}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={item.val}
                  onChange={(e) => item.set(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                onApply({
                  happiness,
                  health,
                  smarts,
                  looks,
                  fame,
                  addBankTHB: 1_000_000,
                  logTextTH: '⚡ God Mode: บันทึกค่าสถานะใหม่และเสกเงิน +฿1,000,000',
                })
              }
              className="rounded-xl bg-emerald-600 py-2 font-bold text-white hover:bg-emerald-700"
            >
              +฿1 ล้าน & บันทึก
            </button>
            <button
              type="button"
              onClick={() =>
                onApply({
                  happiness,
                  health,
                  smarts,
                  looks,
                  fame,
                  addBankTHB: 0,
                  logTextTH: '⚡ God Mode: ปรับแต่งค่าสถานะตัวละครเรียบร้อย',
                })
              }
              className="rounded-xl bg-sky-600 py-2 font-bold text-white hover:bg-sky-700"
            >
              บันทึกค่าสถานะ
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenNewLife();
            }}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            🌱 สร้างชีวิตใหม่แบบกำหนดเอง
          </button>
        </div>
        <div className="px-4 pb-4">
          <button type="button" onClick={onClose} className="w-full rounded-xl bg-slate-200 py-2 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}

export function ChallengesAndAchievementsPanel({ state }: { state: GameState }) {
  const challenges = getChallengeList(state);
  const achievements = evaluateAchievements(state);
  return (
    <div className="space-y-3 text-xs">
      <div>
        <h3 className="mb-2 font-bold text-amber-600 dark:text-amber-400">🏆 ภารกิจท้าทาย (Challenges)</h3>
        <div className="space-y-1.5">
          {challenges.map((c) => (
            <div
              key={c.id}
              className={`flex items-center gap-2.5 rounded-xl border p-2.5 ${
                c.done
                  ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30'
                  : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/60'
              }`}
            >
              <span className="text-xl">{c.icon}</span>
              <div className="flex-1">
                <div className="font-bold">
                  {c.name} {c.done ? '✅' : ''}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h3 className="mb-2 font-bold text-rose-600 dark:text-rose-400">
          🎖️ ความสำเร็จ (Achievements: {achievements.length} รายการ)
        </h3>
        {achievements.length === 0 ? (
          <p className="rounded-xl bg-slate-100 p-3 text-slate-500 dark:bg-slate-800">ยังไม่มีความสำเร็จที่ปลดล็อก ลองใช้ชีวิตและทำเป้าหมายต่างๆ!</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {achievements.map((id) => (
              <span key={id} className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                🏅 {id}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function HeirloomsPanel({
  heirlooms,
  openedThisYear,
  onOpenChest,
  onSellHeirloom,
}: {
  heirlooms: HeirloomItem[];
  openedThisYear: boolean;
  onOpenChest: () => void;
  onSellHeirloom: (id: string) => void;
}) {
  return (
    <div className="space-y-2.5 text-xs">
      <button
        type="button"
        disabled={openedThisYear}
        onClick={onOpenChest}
        className="flex w-full items-center gap-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-50 p-3 text-left shadow-sm transition hover:from-amber-100 disabled:opacity-50 dark:border-amber-700 dark:from-amber-950/50 dark:to-yellow-950/30"
      >
        <span className="text-2xl">🎁</span>
        <div className="flex-1">
          <div className="font-bold text-amber-800 dark:text-amber-300">
            {openedThisYear ? 'เปิดกล่องสุ่มของเก่าปีนี้ไปแล้ว (รอปีหน้า)' : 'เปิดกล่องสุ่มของเก่าประจำปี (ฟรี!)'}
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400">สุ่มรับของสะสมหายากที่ขายได้เงินเข้าบัญชีธนาคาร</div>
        </div>
      </button>

      {heirlooms.length === 0 ? (
        <p className="rounded-xl bg-slate-100 p-3 text-center text-slate-500 dark:bg-slate-800">ยังไม่มีของเก่าสะสม</p>
      ) : (
        <div className="space-y-2">
          {heirlooms.map((h) => (
            <div
              key={h.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{h.icon}</span>
                <div>
                  <div className="font-bold">{h.nameTH}</div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400">มูลค่า ฿{h.valueTHB.toLocaleString()}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSellHeirloom(h.id)}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                ขาย
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TombstoneModal({
  state,
  heirs,
  onContinueHeir,
  onNewLife,
  onClose,
}: {
  state: GameState;
  heirs: Person[];
  onContinueHeir: (heirId: string) => void;
  onNewLife: () => void;
  onClose: () => void;
}) {
  const prot = state.people[state.protagonistId];
  const ribbon = calculateRibbon(state);
  const nw = computeNetWorth(state);
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-3.5 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-label="สรุปชีวิต"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90%] w-full max-w-sm flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-slate-900"
      >
        <div className="flex items-center gap-2 bg-gradient-to-r from-slate-700 to-slate-900 px-4 py-3 text-white">
          <span className="text-xl">🪦</span>
          <h2 className="text-sm font-bold">สรุปชีวิต (Tombstone Summary)</h2>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4 text-center text-xs">
          <div className="text-4xl">🪦</div>
          <div className="text-lg font-extrabold">
            {prot?.firstNameTH} {prot?.lastNameTH}
          </div>
          <div className="text-slate-500">
            อายุขัย {prot?.age ?? 0} ปี • รุ่น {getGenerationNumber(state)} • {prot?.deathCauseTH ?? 'ชราภาพตามธรรมชาติ'}
          </div>
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-700 dark:bg-amber-950/50">
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">ริบบิ้นฉายา (Ribbon)</div>
            <div className="mt-0.5 text-base font-extrabold text-amber-600 dark:text-amber-400">
              {ribbon.icon} {ribbon.name}
            </div>
            <div className="mt-0.5 text-slate-600 dark:text-slate-300">{ribbon.desc}</div>
          </div>
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-3 text-left dark:bg-slate-800">
            <div>ทรัพย์สินสุทธิ: <b>฿{nw.toLocaleString()}</b></div>
            <div>ความประพฤติ: <b>{prot?.secondaryStats.conduct ?? 0}%</b></div>
            <div>ชื่อเสียง: <b>{prot?.secondaryStats.fame ?? 0}%</b></div>
            <div>ทายาท: <b>{heirs.length} คน</b></div>
          </div>
        </div>
        <div className="flex flex-col gap-2 px-4 pb-4">
          {heirs.slice(0, 2).map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => onContinueHeir(h.id)}
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              👑 สืบทอดตระกูลเป็น {h.firstNameTH} ({h.age} ปี)
            </button>
          ))}
          <button
            type="button"
            onClick={onNewLife}
            className="w-full rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-700"
          >
            🌱 เริ่มต้นชีวิตใหม่
          </button>
        </div>
      </div>
    </div>
  );
}
