import { useMemo, useRef, useState } from 'react';
import type { EventInstance, GameState, MinigameType } from '../domain/index.ts';
import { getLocationById } from '../data/locations/index.ts';
import { getThaiProvinceOrDefault, type CreateNewLifeOptions } from '../engine/core/index.ts';
import { getPendingEducationMilestone } from '../engine/education/index.ts';
import { GameController, type StepResult } from '../game/GameController.ts';
import {
  computeCanonicalChecksum,
  DEFAULT_VERSION_BUNDLE,
  parseAndValidateImportedJson,
  SaveManager,
  serializeEnvelopeForExport,
  type SaveEnvelope,
} from '../persistence/index.ts';
import { ActionPanels, type TabId } from './ActionPanels.tsx';
import { EducationChoiceModal, type TuitionFundingMode } from './EducationChoiceModal.tsx';
import { EventModal } from './EventModal.tsx';
import { MinigameModal } from './MinigameModal.tsx';
import { NewLifeModal } from './NewLifeModal.tsx';

const STAGE_TH: Record<string, string> = {
  infant: 'วัยทารก',
  child: 'วัยเด็ก',
  teen: 'วัยรุ่น',
  adult: 'วัยผู้ใหญ่',
  senior: 'วัยผู้สูงอายุ',
};

const TABS: readonly { id: TabId; label: string; icon: string }[] = [
  { id: 'life', label: 'ชีวิต', icon: '📖' },
  { id: 'family', label: 'ครอบครัว', icon: '👪' },
  { id: 'career', label: 'เรียน/อาชีพ', icon: '💼' },
  { id: 'finance', label: 'การเงิน', icon: '💰' },
  { id: 'health', label: 'กิจกรรม/สุขภาพ', icon: '🎯' },
  { id: 'ventures', label: 'ธุรกิจ/มินิเกม', icon: '🎮' },
];

export function ThaiLifeApp() {
  const controller = useMemo(() => new GameController(), []);
  const saveManager = useMemo(() => new SaveManager(), []);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [state, setState] = useState<GameState>(() => controller.newGame({ birthYearCE: 2000 }));
  const [activeEvent, setActiveEvent] = useState<EventInstance | null>(null);
  const [activeMinigame, setActiveMinigame] = useState<{ id: MinigameType; nameTH: string } | null>(null);
  const [slotId, setSlotId] = useState<'slot1' | 'slot2' | 'slot3'>('slot1');
  const [tab, setTab] = useState<TabId>('life');
  const [dark, setDark] = useState(false);
  const [showNewLife, setShowNewLife] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [dismissedEduIds, setDismissedEduIds] = useState<Set<string>>(() => new Set());
  const [eduModalError, setEduModalError] = useState<string | null>(null);

  const prot = state.people[state.protagonistId];
  const currentLoc = getLocationById(state.world.currentLocationId);
  const locationNameTH = currentLoc
    ? currentLoc.isThailand
      ? currentLoc.provinceOrStateNameTH
      : `${currentLoc.provinceOrStateNameTH}, ${currentLoc.countryNameTH}`
    : getThaiProvinceOrDefault(state.world.currentLocationId).nameTH;
  const age = prot?.age ?? 0;
  const isAlive = prot?.isAlive ?? false;
  const heirs = !isAlive ? controller.getEligibleHeirs(state) : [];
  const pendingEdu = !activeEvent && !activeMinigame && isAlive ? getPendingEducationMilestone(state, dismissedEduIds) : null;

  const applyLoadedState = (loaded: GameState) => {
    setDismissedEduIds(new Set());
    setEduModalError(null);
    setActiveMinigame(null);

    let nextState = loaded;
    let pending = Object.values(loaded.events.instances).find((e) => e.status === 'awaiting_choice') ?? null;

    if (
      loaded.meta.turnLock &&
      'resumeTurn' in controller &&
      typeof (controller as { resumeTurn?: (s: GameState) => StepResult }).resumeTurn === 'function'
    ) {
      const resumed = (controller as unknown as { resumeTurn: (s: GameState) => StepResult }).resumeTurn(loaded);
      if (resumed.ok) {
        nextState = resumed.state;
        pending = resumed.status === 'awaiting_event_choice' ? resumed.activeEvent : null;
      }
    }

    setState(nextState);
    setActiveEvent(pending);
  };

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
    const prevLogLen = state.dynasty.lifeLog.length;
    const res = controller.choose(state, activeEvent.id, choiceId);
    if (res.ok) {
      setState(res.state);
      setActiveEvent(res.status === 'awaiting_event_choice' ? res.activeEvent : null);
      const explicitNarrative = (res as { outcomeNarrativeTH?: string }).outcomeNarrativeTH;
      const newLogEntry =
        res.state.dynasty.lifeLog.length > prevLogLen
          ? res.state.dynasty.lifeLog[res.state.dynasty.lifeLog.length - 1]?.textTH
          : undefined;
      const resolvedNarrative = explicitNarrative || newLogEntry;
      if (resolvedNarrative) {
        setNotice(resolvedNarrative);
      }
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
    setActiveMinigame(null);
    setDismissedEduIds(new Set());
    setEduModalError(null);
    setShowNewLife(false);
    setTab('life');
    setNotice('เริ่มต้นชีวิตใหม่เรียบร้อยแล้ว');
  };

  const handleSave = async () => {
    const res = await saveManager.saveCheckpoint(slotId, state, { confirmOverwrite: true });
    if (res.ok) {
      setNotice(`บันทึกเกมลง Slot ${slotId.slice(-1)} เรียบร้อยแล้ว`);
    } else {
      setNotice(`ไม่สามารถบันทึกเกมได้ (${res.errorCode})`);
    }
  };

  const handleLoad = async () => {
    const res = await saveManager.loadAndRecoverSlot(slotId);
    if (res.status === 'ok' || res.status === 'migrated' || res.status === 'recovered_from_backup') {
      applyLoadedState(res.state);
      setNotice(`โหลดเกมจาก Slot ${slotId.slice(-1)} เรียบร้อยแล้ว`);
    } else {
      setNotice(`ไม่พบข้อมูลเซฟใน Slot ${slotId.slice(-1)}`);
    }
  };

  const handleExportJson = () => {
    const clonedState = structuredClone(state);
    const envelope: SaveEnvelope = {
      envelopeVersion: 1,
      slotId,
      lifeId: clonedState.meta.saveId,
      savedAtISO: new Date().toISOString(),
      checkpointReason: 'manual',
      versions: {
        ...DEFAULT_VERSION_BUNDLE,
        schemaVersion: clonedState.meta.schemaVersion,
      },
      checksum: computeCanonicalChecksum(clonedState),
      state: clonedState,
    };
    const json = serializeEnvelopeForExport(envelope);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thai-life-${slotId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('ส่งออกไฟล์เซฟ JSON เรียบร้อยแล้ว');
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseAndValidateImportedJson(text);
      if (!parsed.ok) {
        setNotice(`นำเข้าไฟล์เซฟไม่สำเร็จ (${parsed.errorCode})`);
        return;
      }
      try {
        await saveManager.saveCheckpoint(slotId, parsed.envelope.state, {
          reason: 'imported',
          confirmOverwrite: true,
        });
      } catch {
        // Non-fatal if browser storage is unavailable
      }
      applyLoadedState(parsed.envelope.state);
      setNotice(`นำเข้าไฟล์เซฟลง Slot ${slotId.slice(-1)} เรียบร้อยแล้ว`);
    } catch {
      setNotice('ไม่สามารถอ่านไฟล์เซฟ JSON ได้');
    }
  };

  const avatarEmoji = !isAlive ? '🕊️' : age <= 2 ? '👶' : age <= 11 ? '🧒' : age <= 17 ? '🧑' : age <= 59 ? '🧑‍💼' : '🧓';
  const stats = [
    { icon: '❤️', label: 'สุขภาพ', val: prot?.stats.health ?? 0, bar: 'bg-emerald-500' },
    { icon: '😊', label: 'ความสุข', val: prot?.stats.happiness ?? 0, bar: 'bg-amber-400' },
    { icon: '🧠', label: 'สติปัญญา', val: prot?.stats.smarts ?? 0, bar: 'bg-sky-500' },
    { icon: '✨', label: 'เสน่ห์', val: prot?.stats.looks ?? 0, bar: 'bg-pink-500' },
  ];

  const sheetTab = TABS.find((t) => t.id === tab);
  const [menuOpen, setMenuOpen] = useState(false);
  const pill = 'rounded-full bg-black/25 px-2.5 py-0.5 hover:bg-black/40';

  return (
    <div className={dark ? 'dark' : ''}>
      <div className="flex h-[100dvh] w-full items-center justify-center bg-slate-200 text-slate-900 transition-colors dark:bg-black dark:text-slate-100">
        <div className="relative flex h-full w-full max-w-md flex-col overflow-hidden bg-slate-50 shadow-2xl dark:bg-slate-950 md:h-[95dvh] md:rounded-3xl md:border md:border-slate-300 dark:md:border-slate-800">
          <header className="z-10 shrink-0 bg-gradient-to-r from-red-600 via-rose-600 to-red-700 px-3.5 pb-2.5 pt-3 text-white shadow-md dark:from-rose-950 dark:via-red-950 dark:to-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-white/40 bg-white/20 text-2xl shadow-inner">
                  {avatarEmoji}
                </div>
                <div className="min-w-0">
                  <h1 className="truncate text-sm font-bold">
                    {prot?.firstNameTH} {prot?.lastNameTH} 🇹🇭
                  </h1>
                  <p className="truncate text-[11px] text-white/90">
                    พ.ศ. {state.meta.calendarYearCE + 543} · อายุ {age} ปี ({STAGE_TH[prot?.lifeStage ?? 'infant']}) · {locationNameTH}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <div className="flex gap-1">
                  <button type="button" aria-label="สลับโหมดมืด/สว่าง" onClick={() => setDark((d) => !d)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-xs hover:bg-white/25">
                    {dark ? '☀️' : '🌙'}
                  </button>
                  <button type="button" aria-label="เมนู" onClick={() => setMenuOpen(true)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-xs hover:bg-white/25">
                    ☰
                  </button>
                </div>
                <div className="rounded-full bg-black/25 px-2.5 py-0.5 text-xs font-bold text-emerald-300">฿{state.finance.cashTHB.toLocaleString()}</div>
              </div>
            </div>
          </header>

          <main className="flex-1 space-y-3 overflow-y-auto scroll-smooth px-3.5 py-3">
            {notice && (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                <span>{notice}</span>
                <button type="button" onClick={() => setNotice(null)} className="font-bold">
                  ×
                </button>
              </div>
            )}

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
                        setActiveEvent(null);
                        setActiveMinigame(null);
                        setDismissedEduIds(new Set());
                        setEduModalError(null);
                        setNotice(res.messageTH);
                      }}
                      className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      สืบทอดตระกูลเป็น {h.firstNameTH} ({h.age} ปี)
                    </button>
                  ))}
                  <button type="button" onClick={() => setShowNewLife(true)} className="rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700">
                    เริ่มต้นชีวิตใหม่
                  </button>
                </div>
              </section>
            )}

            <ActionPanels tab="life" state={state} onAction={handleAction} onOpenMinigame={() => undefined} />
          </main>

          <section className="z-10 shrink-0 border-t border-slate-200 bg-white px-4 py-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-1.5">
              {stats.map((s) => (
                <div key={s.label} className="flex items-center gap-2 text-xs">
                  <span className="w-24 shrink-0 font-medium text-slate-600 dark:text-slate-300">
                    {s.icon} {s.label}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div className={`h-full rounded-full transition-all duration-300 ${s.bar}`} style={{ width: `${s.val}%` }} />
                  </div>
                  <span className="w-9 text-right text-[11px] font-semibold tabular-nums">{s.val}%</span>
                </div>
              ))}
            </div>
            <div className="mt-1.5 flex flex-wrap justify-between gap-1 text-[10px] text-slate-500 dark:text-slate-400">
              <span>เครียด {prot?.secondaryStats.stress ?? 0}%</span>
              <span>พลัง {prot?.secondaryStats.energy ?? 0}%</span>
              <span>ฟิต {prot?.secondaryStats.fitness ?? 0}%</span>
              <span>ชื่อเสียง {prot?.secondaryStats.fame ?? 0}%</span>
              <span>พอใจ {prot?.secondaryStats.lifeSatisfaction ?? 0}%</span>
            </div>
          </section>

          <nav className="relative z-20 grid shrink-0 grid-cols-6 items-end border-t border-slate-200 bg-slate-100 px-1 pb-2 pt-1.5 dark:border-slate-800 dark:bg-slate-900">
            {[TABS[2], TABS[3], null, TABS[1], TABS[4], TABS[5]].map((t, i) =>
              t ? (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className="flex flex-col items-center py-1 text-[10px] font-medium text-slate-600 transition hover:text-rose-600 dark:text-slate-300"
                >
                  <span aria-hidden="true" className="mb-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-base shadow-sm dark:bg-slate-800">
                    {t.icon}
                  </span>
                  <span className="max-w-full truncate">{t.label}</span>
                </button>
              ) : (
                <div key={`age-${i}`} className="-mt-6 flex flex-col items-center">
                  <button
                    type="button"
                    disabled={!isAlive || Boolean(activeEvent) || Boolean(pendingEdu)}
                    onClick={handleNextYear}
                    aria-label="+1 ปี (อายุถัดไป)"
                    className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-4 border-slate-100 bg-gradient-to-b from-emerald-400 to-emerald-600 font-bold text-white shadow-[0_6px_22px_rgba(16,185,129,0.5)] transition active:scale-90 disabled:cursor-not-allowed disabled:from-slate-400 disabled:to-slate-500 disabled:shadow-none dark:border-slate-900"
                  >
                    <span className="text-xl font-extrabold leading-none">+1</span>
                    <span className="mt-0.5 text-[11px] leading-tight">ปี</span>
                  </button>
                  <span className="mt-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">+1 ปี (อายุถัดไป)</span>
                </div>
              ),
            )}
          </nav>

          {tab !== 'life' && sheetTab && (
            <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/50" onClick={() => setTab('life')}>
              <div role="dialog" aria-label={sheetTab.label} onClick={(e) => e.stopPropagation()} className="flex max-h-[88%] flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
                  <h2 className="text-sm font-bold">
                    {sheetTab.icon} {sheetTab.label}
                  </h2>
                  <button type="button" aria-label="ปิด" onClick={() => setTab('life')} className="rounded-full bg-slate-200 px-3 py-0.5 text-sm font-bold dark:bg-slate-700">
                    ✕
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-3.5">
                  <ActionPanels tab={tab} state={state} onAction={handleAction} onOpenMinigame={(id, nameTH) => setActiveMinigame({ id, nameTH })} />
                </div>
              </div>
            </div>
          )}

          {menuOpen && (
            <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/50" onClick={() => setMenuOpen(false)}>
              <div role="dialog" aria-label="เมนู" onClick={(e) => e.stopPropagation()} className="rounded-t-3xl bg-white p-4 shadow-2xl dark:bg-slate-900">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold">☰ เมนู / บันทึกเกม</h2>
                  <button type="button" aria-label="ปิดเมนู" onClick={() => setMenuOpen(false)} className="rounded-full bg-slate-200 px-3 py-0.5 text-sm font-bold dark:bg-slate-700">
                    ✕
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-white">
                  <select
                    aria-label="เลือกสล็อตเซฟ"
                    value={slotId}
                    onChange={(e) => setSlotId(e.target.value as 'slot1' | 'slot2' | 'slot3')}
                    className="rounded-full bg-slate-700 px-2 py-1 text-xs text-white"
                  >
                    <option value="slot1">Slot 1</option>
                    <option value="slot2">Slot 2</option>
                    <option value="slot3">Slot 3</option>
                  </select>
                  <button type="button" onClick={handleSave} className={`${pill} bg-slate-700 px-3 py-1`}>
                    บันทึก
                  </button>
                  <button type="button" onClick={handleLoad} className={`${pill} bg-slate-700 px-3 py-1`}>
                    โหลด
                  </button>
                  <button type="button" onClick={handleExportJson} className={`${pill} bg-slate-700 px-3 py-1`}>
                    ส่งออก JSON
                  </button>
                  <button type="button" onClick={() => importInputRef.current?.click()} className={`${pill} bg-slate-700 px-3 py-1`}>
                    นำเข้า JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowNewLife(true);
                    }}
                    className="rounded-full bg-amber-400 px-3 py-1 font-semibold text-slate-900 hover:bg-amber-300"
                  >
                    ชีวิตใหม่
                  </button>
                </div>
              </div>
            </div>
          )}
          <input ref={importInputRef} type="file" accept=".json,application/json" aria-label="นำเข้าไฟล์เซฟ JSON" onChange={handleImportJsonFile} className="hidden" />
        </div>

        {activeEvent && (
          <EventModal
            event={activeEvent}
            cashTHB={state.finance.cashTHB}
            onChoose={handleChoose}
          />
        )}
        {activeMinigame && (
          <MinigameModal
            minigameId={activeMinigame.id}
            nameTH={activeMinigame.nameTH}
            onCancel={() => setActiveMinigame(null)}
            onFinish={(score, autoResolve) => {
              const id = activeMinigame.id;
              setActiveMinigame(null);
              handleAction('meta', 'play_minigame', 1, { minigameId: id, score, autoResolve });
            }}
          />
        )}
        {pendingEdu && (
          <EducationChoiceModal
            prompt={pendingEdu}
            cashTHB={state.finance.cashTHB}
            errorTH={eduModalError}
            onSelectProgram={(programId: string, funding: TuitionFundingMode) => {
              const res = controller.dispatchAction(state, 'education', 'enroll_program', 0, {
                programId,
                familySupport: funding === 'family',
                applyScholarship: funding === 'loan_scholarship',
                useStudentLoan: funding === 'loan_scholarship',
              });
              if (res.ok) {
                setState(res.state);
                setEduModalError(null);
                setNotice(res.messageTH ?? 'ลงทะเบียนเรียนเรียบร้อยแล้ว');
              } else {
                setEduModalError(res.messageTH ?? 'ไม่สามารถลงทะเบียนหลักสูตรนี้ได้');
              }
            }}
            onSkip={() => {
              setDismissedEduIds((prev) => new Set([...prev, pendingEdu.milestoneId]));
              setEduModalError(null);
            }}
          />
        )}
        {showNewLife && <NewLifeModal onStart={handleStartNewLife} onClose={() => setShowNewLife(false)} />}
      </div>
    </div>
  );
}
