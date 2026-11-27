import type { GameState } from '../domain/index.ts';
import { ALL_MINIGAME_TYPES, evaluateAchievements } from '../engine/meta/index.ts';
import { THAI_PROVINCES_77 } from '../engine/core/index.ts';

export type TabId = 'life' | 'family' | 'career' | 'finance' | 'health' | 'ventures';

interface ActionPanelsProps {
  tab: TabId;
  state: GameState;
  onAction: (moduleId: string, actionId: string, cost: number, payload?: Record<string, unknown>) => void;
}

const RELATION_TH: Record<string, string> = {
  family: 'ครอบครัว',
  romantic: 'คนรัก',
  social: 'เพื่อน/สังคม',
  school: 'โรงเรียน',
  workplace: 'ที่ทำงาน',
};

export function ActionPanels({ tab, state, onAction }: ActionPanelsProps) {
  const prot = state.people[state.protagonistId];
  const age = prot?.age ?? 0;
  const ap = state.meta.remainingTimePoints;

  if (tab === 'life') {
    const entries = [...state.dynasty.lifeLog].reverse().slice(0, 60);
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-teal-800 dark:text-teal-300">บันทึกชีวิต (Life Log)</h3>
          <span className="text-xs text-slate-500">ทั้งหมด {state.dynasty.lifeLog.length} เหตุการณ์</span>
        </div>
        <div className="max-h-80 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
          {entries.length === 0 ? (
            <p className="text-slate-500">ยังไม่มีบันทึกเหตุการณ์ กด "+1 ปี" เพื่อเริ่มใช้ชีวิต</p>
          ) : (
            entries.map((e) => (
              <div key={e.id} className="border-b border-slate-200/70 pb-1.5 last:border-0 dark:border-slate-800">
                <span className="mr-2 font-mono text-xs text-teal-700 dark:text-teal-400">
                  [พ.ศ. {e.yearCE + 543} · อายุ {e.age}]
                </span>
                <span className="text-slate-800 dark:text-slate-200">{e.textTH}</span>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (tab === 'family') {
    const rels = Object.values(state.relationships).filter(
      (r) => r.personAId === state.protagonistId || r.personBId === state.protagonistId,
    );
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-teal-800 dark:text-teal-300">ครอบครัวและความสัมพันธ์ ({rels.length})</h3>
          <div className="flex flex-wrap gap-1.5">
            {age >= 18 && (
              <button
                type="button"
                disabled={ap < 1}
                onClick={() => onAction('family', 'meet_romantic_partner', 1, {})}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-40"
              >
                หาคนรัก (1 AP)
              </button>
            )}
            {age >= 10 && (
              <button
                type="button"
                disabled={ap < 1}
                onClick={() => onAction('family', 'adopt_pet', 1, { species: 'cat', nameTH: 'ส้ม' })}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-40"
              >
                รับเลี้ยงสัตว์ (1 AP)
              </button>
            )}
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {rels.map((rel) => {
            const otherId = rel.personAId === state.protagonistId ? rel.personBId : rel.personAId;
            const other = state.people[otherId];
            if (!other) return null;
            return (
              <div
                key={rel.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {other.firstNameTH} {other.lastNameTH} {!other.isAlive ? '(ล่วงลับ)' : `(${other.age} ปี)`}
                  </span>
                  <span className="rounded bg-slate-200 px-2 py-0.5 text-xs dark:bg-slate-800">
                    {RELATION_TH[rel.relationCategory] ?? rel.relationCategory}
                  </span>
                </div>
                <div className="mt-1.5 flex gap-3 text-xs text-slate-600 dark:text-slate-400">
                  <span>สนิท {rel.closeness}%</span>
                  <span>ไว้ใจ {rel.trust}%</span>
                  <span>นับถือ {rel.respect}%</span>
                </div>
                {other.isAlive && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={ap < 1}
                      onClick={() => onAction('family', 'interpersonal', 1, { relationshipId: rel.id, subAction: 'talk_chat' })}
                      className="rounded bg-teal-600 px-2.5 py-1 text-xs text-white hover:bg-teal-700 disabled:opacity-40"
                    >
                      พูดคุย (1 AP)
                    </button>
                    <button
                      type="button"
                      disabled={ap < 1}
                      onClick={() => onAction('family', 'interpersonal', 1, { relationshipId: rel.id, subAction: 'spend_time' })}
                      className="rounded bg-sky-600 px-2.5 py-1 text-xs text-white hover:bg-sky-700 disabled:opacity-40"
                    >
                      ใช้เวลาร่วมกัน (1 AP)
                    </button>
                    {rel.relationCategory === 'romantic' && age >= 18 && (
                      <button
                        type="button"
                        disabled={ap < 2}
                        onClick={() => onAction('family', 'marry_partner', 2, { relationshipId: rel.id })}
                        className="rounded bg-rose-600 px-2.5 py-1 text-xs text-white hover:bg-rose-700 disabled:opacity-40"
                      >
                        แต่งงาน (2 AP)
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (tab === 'career') {
    const activeContracts = Object.values(state.career.contracts).filter((c) => c.status === 'active');
    const vacancies = Object.values(state.career.vacancies).slice(0, 6);
    const skills = Object.values(state.skills);
    return (
      <div className="space-y-4">
        <div>
          <h3 className="mb-2 font-bold text-teal-800 dark:text-teal-300">การศึกษา</h3>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
            <div>
              <div>เกรดเฉลี่ย (GPA): {state.education.currentGPA !== null ? state.education.currentGPA.toFixed(2) : 'ไม่ได้เรียนอยู่'}</div>
              <div className="text-xs text-slate-500">วุฒิการศึกษา: {state.education.credentialIds.length} รายการ</div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={ap < 1}
                onClick={() => onAction('education', 'school_action', 1, { actionType: 'study_hard' })}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-40"
              >
                ตั้งใจเรียน (1 AP)
              </button>
              <button
                type="button"
                disabled={ap < 1}
                onClick={() => onAction('education', 'practice_skill', 1, { skillCode: 'communication' })}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
              >
                ฝึกทักษะสื่อสาร (1 AP)
              </button>
            </div>
          </div>
          {skills.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <span key={s.id} className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs dark:bg-slate-800">
                  {s.nameTH}: Lv.{s.level}
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="mb-2 font-bold text-teal-800 dark:text-teal-300">อาชีพและการทำงาน</h3>
          {activeContracts.length > 0 ? (
            <div className="space-y-2">
              {activeContracts.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950"
                >
                  <div>
                    <div className="font-semibold">{c.occupationId}</div>
                    <div className="text-xs text-slate-500">
                      เงินเดือน ฿{c.payRateTHB.toLocaleString()}/เดือน · ผลงาน {c.lastYearPerformance}%
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={ap < 2}
                    onClick={() => onAction('career', 'work_normal', 2, { contractId: c.id, actionType: 'work_hard' })}
                    className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-40"
                  >
                    ตั้งใจทำงาน (2 AP)
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
              <div className="mb-2 text-slate-600 dark:text-slate-400">
                {age < 15 ? 'ยังอยู่ในวัยเรียน (เริ่มทำงานพาร์ตไทม์ได้ตั้งแต่อายุ 15 ปี)' : 'ยังไม่มีงานประจำ'}
              </div>
              {age >= 15 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={ap < 2}
                    onClick={() => onAction('career', 'start_part_time', 2, { partTimeType: 'cafe_barista' })}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
                  >
                    สมัครงานพาร์ตไทม์ร้านกาแฟ (2 AP)
                  </button>
                  {vacancies.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      disabled={ap < 1}
                      onClick={() => onAction('career', 'apply_vacancy', 1, { vacancyId: v.id })}
                      className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-40"
                    >
                      สมัคร {v.occupationId} (฿{v.offeredMonthlySalaryRangeTHB.min.toLocaleString()})
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (tab === 'finance') {
    const assets = Object.values(state.finance.assets);
    const recentLedger = [...state.finance.ledger].reverse().slice(0, 12);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">เงินสด</div>
            <div className="font-bold text-emerald-600">฿{state.finance.cashTHB.toLocaleString()}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">เงินฝากธนาคาร</div>
            <div className="font-bold text-sky-600">฿{state.finance.bankBalanceTHB.toLocaleString()}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">คะแนนเครดิต</div>
            <div className="font-bold text-amber-600">{state.finance.creditScore}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-xs text-slate-500">ทรัพย์สิน</div>
            <div className="font-bold text-purple-600">{assets.length} รายการ</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={state.finance.cashTHB < 1000}
            onClick={() => onAction('finance', 'transfer_to_bank', 0, { amountTHB: 1000 })}
            className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-40"
          >
            ฝากธนาคาร ฿1,000
          </button>
          <button
            type="button"
            disabled={state.finance.bankBalanceTHB < 1000}
            onClick={() => onAction('finance', 'withdraw_from_bank', 0, { amountTHB: 1000 })}
            className="rounded-lg bg-slate-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-40"
          >
            ถอนเงิน ฿1,000
          </button>
        </div>
        <div>
          <h4 className="mb-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">บัญชีรายรับ-รายจ่ายล่าสุด</h4>
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
            {recentLedger.length === 0 ? (
              <div className="text-slate-500">ยังไม่มีรายการเดินบัญชี</div>
            ) : (
              recentLedger.map((l) => (
                <div key={l.id} className="flex justify-between gap-2">
                  <span className="truncate">{l.descriptionTH}</span>
                  <span className={l.direction === 'inflow' ? 'font-mono text-emerald-600' : 'font-mono text-rose-600'}>
                    {l.direction === 'inflow' ? '+' : '-'}฿{l.amountTHB.toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'ventures') {
    const businesses = Object.values(state.ventures.businesses);
    const cases = Object.values(state.law.cases);
    const achievements = evaluateAchievements(state);
    return (
      <div className="space-y-4">
        <div>
          <h3 className="mb-2 font-bold text-teal-800 dark:text-teal-300">ธุรกิจและการเกษตร</h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={state.finance.cashTHB < 30000}
              onClick={() => onAction('ventures', 'found_business', 2, { nameTH: 'ร้านอาหารไทย' })}
              className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-40"
            >
              เปิดกิจการ (฿30,000)
            </button>
            <button
              type="button"
              disabled={state.finance.cashTHB < 25000}
              onClick={() => onAction('ventures', 'buy_farm_plot', 2, {})}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
            >
              ซื้อแปลงเกษตร (฿25,000)
            </button>
          </div>
          <div className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            ธุรกิจ: {businesses.length} แห่ง · แปลงเกษตร: {state.ventures.farmPlots.length} แปลง
          </div>
        </div>

        <div>
          <h3 className="mb-2 font-bold text-teal-800 dark:text-teal-300">กฎหมายและศาล ({cases.length} คดี)</h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={state.finance.cashTHB < 500}
              onClick={() => onAction('law', 'sue', 1, {})}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-40"
            >
              ยื่นฟ้องคดีแพ่ง (฿500)
            </button>
            <button
              type="button"
              disabled={state.finance.cashTHB < 2000}
              onClick={() => onAction('law', 'defend', 1, {})}
              className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-600 disabled:opacity-40"
            >
              ต่อสู้คดี (฿2,000)
            </button>
          </div>
        </div>

        <div>
          <h3 className="mb-2 font-bold text-teal-800 dark:text-teal-300">มินิเกม (9 ประเภท)</h3>
          <div className="grid gap-1.5 sm:grid-cols-3">
            {ALL_MINIGAME_TYPES.map((mg) => (
              <button
                key={mg.id}
                type="button"
                disabled={ap < 1}
                onClick={() => onAction('meta', 'play_minigame', 1, { minigameId: mg.id, autoResolve: false })}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left text-xs hover:bg-teal-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-950 dark:hover:bg-teal-950"
              >
                <div className="font-semibold">{mg.nameTH}</div>
                <div className="text-[11px] text-slate-500">สถิติ: {(state.world.flags.minigameBestScores as Record<string, number> | undefined)?.[mg.id] ?? 0}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-1 font-bold text-teal-800 dark:text-teal-300">ความสำเร็จ ({achievements.length})</h3>
          <div className="flex flex-wrap gap-1.5">
            {achievements.map((a) => (
              <span key={a} className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                {a}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const conditions = Object.values(state.health.conditions).filter((c) => c.status !== 'cured');
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
        <div>
          <div>สุขภาพจิต: {state.health.mentalHealthScore}%</div>
          <div className="text-xs text-slate-500">โรค/อาการปัจจุบัน: {conditions.length === 0 ? 'แข็งแรงดี' : conditions.map((c) => c.nameTH).join(', ')}</div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={ap < 1}
            onClick={() => onAction('health', 'medical_checkup', 1, { hospitalTier: 'public' })}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
          >
            ตรวจสุขภาพ (1 AP)
          </button>
          <button
            type="button"
            disabled={ap < 1}
            onClick={() => onAction('education', 'perform_activity', 1, { activityId: 'act_exercise_park' })}
            className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:opacity-40"
          >
            ออกกำลังกาย (1 AP)
          </button>
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="mb-2 font-semibold">ย้ายจังหวัดที่อยู่อาศัย (1 AP)</div>
        <select
          aria-label="ย้ายจังหวัด"
          value={state.world.currentLocationId}
          onChange={(e) => onAction('world', 'world:relocate_province', 1, { locationId: e.target.value })}
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          {THAI_PROVINCES_77.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nameTH} ({p.region})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
