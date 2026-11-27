import { useMemo, useState } from 'react';
import type { EventInstance, GameState } from '../domain/index.ts';
import { getThaiProvinceOrDefault, type CreateNewLifeOptions } from '../engine/core/index.ts';
import { GameController } from '../game/GameController.ts';
import { SaveManager } from '../persistence/SaveManager.ts';
import { ActionPanels, type TabId } from './ActionPanels.tsx';
import { EventModal } from './EventModal.tsx';
import { NewLifeModal } from './NewLifeModal.tsx';

const STAGE_TH: Record<string, string> = {
  infant: 'วัยทารก',
  child: 'วัยเด็ก',
  teen: 'วัยรุ่น',
  adult: 'วัยผู้ใหญ่',
  senior: 'วัยผู้สูงอายุ',
};

const TABS: readonly { id: TabId; label: string }[] = [
  { id: 'life', label: 'ชีวิต' },
  { id: 'family', label: 'ครอบครัว' },
  { id: 'career', label: 'เรียน/อาชีพ' },
  { id: 'finance', label: 'การเงิน' },
  { id: 'health', label: 'สุขภาพ/เมือง' },
  { id: 'ventures', label: 'ธุรกิจ/มินิเกม' },
];

export function ThaiLifeApp() {
  const controller = useMemo(() => new GameController(), []);
  const saveManager = useMemo(() => new SaveManager(), []);

  const [state, setState] = useState<GameState>(() => controller.newGame({ birthYearCE: 2000 }));
  const [activeEvent, setActiveEvent] = useState<EventInstance | null>(null);
  const [tab, setTab] = useState<TabId>('life');
  const [dark, setDark] = useState(false);
  const [showNewLife, setShowNewLife] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const prot = state.people[state.protagonistId];
  const province = getThaiProvinceOrDefault(state.world.currentLocationId);
  const age = prot?.age ?? 0;
  const isAlive = prot?.isAlive ?? false;
  const heirs = !isAlive ? controller.getEligibleHeirs(state) : [];

  const handleNextYear = () => {
    if (!isAlive || activeEvent) return;
    const res = controller.nextYear(state);
    setState(res.state);
    if (res.status === 'awaiting_event_choice' && res.activeEvent) {
      setActiveEvent(res.activeEvent);
    } else if (!res.ok) {
      setNotice(`ไม่สามารถดำเนินรอบปีได้ (${res.errorCode ?? 'UNKNOWN'})`);
    }
  };

  const handleChoose = (choiceId: string) => {
    if (!activeEvent) return;
    const res = controller.choose(state, activeEvent.id, choiceId);
    if (res.ok) {
      setState(res.state);
      setActiveEvent(res.status === 'awaiting_event_choice' ? res.activeEvent : null);
    } else {
      setNotice(`ไม่สามารถเลือกตัวเลือกนี้ได้ (${res.errorCode ?? 'ERROR'})`);
    }
  };

  const handleAction = (moduleId: string, actionId: string, cost: number, payload: Record<string, unknown> = {}) => {
    if (!isAlive || activeEvent) return;
    const res = controller.dispatchAction(state, moduleId, actionId, cost, payload);
    setState(res.state);
    setNotice(res.messageTH ?? (res.ok ? 'ดำเนินการสำเร็จ' : 'ไม่สามารถดำเนินการได้'));
  };

  const handleStartNewLife = (opts: CreateNewLifeOptions) => {
    setState(controller.newGame(opts));
    setActiveEvent(null);
    setShowNewLife(false);
    setTab('life');
    setNotice('เริ่มต้นชีวิตใหม่เรียบร้อยแล้ว');
  };

  const handleSave = async () => {
    await saveManager.saveCheckpoint('slot1', state);
    setNotice('บันทึกเกมลง Slot 1 เรียบร้อยแล้ว');
  };

  const handleLoad = async () => {
    const res = await saveManager.loadAndRecoverSlot('slot1');
    if (res.status === 'ok' || res.status === 'migrated' || res.status === 'recovered_from_backup') {
      setState(res.state);
      const pending = Object.values(res.state.events.instances).find((e) => e.status === 'awaiting_choice') ?? null;
      setActiveEvent(pending);
      setNotice('โหลดเกมจาก Slot 1 เรียบร้อยแล้ว');
    } else {
      setNotice('ไม่พบข้อมูลเซฟใน Slot 1');
    }
  };

  const stats = [
    { label: 'สุขภาพ', val: prot?.stats.health ?? 0, bar: 'bg-emerald-500' },
    { label: 'ความสุข', val: prot?.stats.happiness ?? 0, bar: 'bg-amber-500' },
    { label: 'สติปัญญา', val: prot?.stats.smarts ?? 0, bar: 'bg-sky-500' },
    { label: 'เสน่ห์', val: prot?.stats.looks ?? 0, bar: 'bg-purple-500' },
  ];

  return (
    <div className={dark ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-100 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
        <header className="bg-teal-800 text-white shadow-md dark:bg-teal-950">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <h1 className="text-lg font-bold">
                {prot?.firstNameTH} {prot?.lastNameTH}
              </h1>
              <p className="text-xs text-teal-100">
                พ.ศ. {state.meta.calendarYearCE + 543} · อายุ {age} ปี ({STAGE_TH[prot?.lifeStage ?? 'infant']}) · {province.nameTH}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="rounded-lg bg-teal-900/90 px-2.5 py-1 font-semibold">
                ฿{state.finance.cashTHB.toLocaleString()} · {state.meta.remainingTimePoints} AP
              </span>
              <button type="button" onClick={() => setDark((d) => !d)} className="rounded-lg bg-teal-700 px-2.5 py-1 hover:bg-teal-600">
                {dark ? 'สว่าง' : 'มืด'}
              </button>
              <button type="button" onClick={handleSave} className="rounded-lg bg-slate-700 px-2.5 py-1 hover:bg-slate-600">
                บันทึก
              </button>
              <button type="button" onClick={handleLoad} className="rounded-lg bg-slate-700 px-2.5 py-1 hover:bg-slate-600">
                โหลด
              </button>
              <button type="button" onClick={() => setShowNewLife(true)} className="rounded-lg bg-amber-600 px-2.5 py-1 font-medium hover:bg-amber-500">
                ชีวิตใหม่
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-4xl space-y-4 p-4 pb-24">
          {notice && (
            <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice(null)} className="font-bold">
                ×
              </button>
            </div>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label}>
                  <div className="mb-1 flex justify-between text-xs font-medium">
                    <span>{s.label}</span>
                    <span>{s.val}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className={`h-full ${s.bar}`} style={{ width: `${s.val}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
              <span>ความเครียด: {prot?.secondaryStats.stress ?? 0}%</span>
              <span>พลังงาน: {prot?.secondaryStats.energy ?? 0}%</span>
              <span>ฟิตเนส: {prot?.secondaryStats.fitness ?? 0}%</span>
              <span>ชื่อเสียง: {prot?.secondaryStats.fame ?? 0}%</span>
              <span>ความพึงพอใจชีวิต: {prot?.secondaryStats.lifeSatisfaction ?? 0}%</span>
            </div>
          </section>

          {!isAlive && (
            <section className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm dark:border-rose-800 dark:bg-rose-950/40">
              <h2 className="text-base font-bold text-rose-800 dark:text-rose-300">
                {prot?.firstNameTH} ถึงแก่กรรมด้วยวัย {age} ปี
              </h2>
              <p className="mt-1 text-rose-700 dark:text-rose-200">สาเหตุ: {prot?.deathCauseTH ?? 'ชราภาพตามธรรมชาติ'}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {heirs.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      const res = controller.continueAsHeir(state, h.id);
                      setState(res.state);
                      setNotice(res.messageTH);
                    }}
                    className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    สืบทอดตระกูลเป็น {h.firstNameTH} ({h.age} ปี)
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowNewLife(true)}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  เริ่มต้นชีวิตใหม่
                </button>
              </div>
            </section>
          )}

          <nav className="flex gap-1.5 overflow-x-auto pb-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'bg-teal-600 text-white shadow'
                    : 'bg-white text-slate-700 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <ActionPanels tab={tab} state={state} onAction={handleAction} />
          </section>
        </main>

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-400">
              {activeEvent ? 'มีเหตุการณ์รอการตัดสินใจ' : isAlive ? `เหลือเวลาปีนี้ ${state.meta.remainingTimePoints} AP` : 'ชีวิตสิ้นสุดแล้ว'}
            </div>
            <button
              type="button"
              disabled={!isAlive || Boolean(activeEvent)}
              onClick={handleNextYear}
              className="rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white shadow transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              +1 ปี (อายุถัดไป)
            </button>
          </div>
        </div>

        {activeEvent && (
          <EventModal
            event={activeEvent}
            cashTHB={state.finance.cashTHB}
            timePointsRemaining={state.meta.remainingTimePoints}
            onChoose={handleChoose}
          />
        )}
        {showNewLife && <NewLifeModal onStart={handleStartNewLife} onClose={() => setShowNewLife(false)} />}
      </div>
    </div>
  );
}
