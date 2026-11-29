import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EventInstance, GameState, MinigameType } from '../domain/index.ts';
import { OCCUPATIONS_BY_ID } from '../data/careers/index.ts';
import { EDUCATION_PROGRAM_BY_ID } from '../data/education/index.ts';
import { getLocationById } from '../data/locations/index.ts';
import { getLifeChallengeProgress, getThaiProvinceOrDefault, SCENARIO_LABELS, type CreateNewLifeOptions } from '../engine/core/index.ts';
import { getPendingEducationMilestone } from '../engine/education/index.ts';
import { GameController } from '../game/GameController.ts';
import {
  computeCanonicalChecksum,
  DEFAULT_VERSION_BUNDLE,
  parseAndValidateImportedJson,
  SaveManager,
  serializeEnvelopeForExport,
  type CheckpointReason,
  type SaveEnvelope,
  type SaveSlotSummary,
} from '../persistence/index.ts';
import { ActionPanels, type TabId } from './ActionPanels.tsx';
import {
  getGenerationNumber,
  HEIRLOOM_POOL,
  type HeirloomItem,
} from './bitLifeHelpers.ts';
import {
  ChallengesAndAchievementsPanel,
  GodModeModal,
  HeirloomsPanel,
  ProfileModal,
  TombstoneModal,
} from './BitLifeModals.tsx';
import { EducationChoiceModal, type TuitionFundingMode } from './EducationChoiceModal.tsx';
import { EventModal } from './EventModal.tsx';
import { MinigameModal } from './MinigameModal.tsx';
import { NewLifeModal } from './NewLifeModal.tsx';
import { rollSpecialRoleEvent, type SpecialRoleEvent } from './specialRoleEvents.ts';
import { rollTurningPointEvent } from './turningPointEvents.ts';
import { MafiaPanel, MonasticPanel, PoliticsPanel, PrisonPanel } from './GddExtraPanels.tsx';
import { EmpirePanel, MarketPanel, TaxAndLaunderPanel, UltimateActivitiesPanel } from './UltimatePanels.tsx';
import { addToBank, getUltimateData, MAFIA_RANKS, MONASTIC_RANKS, POLITICS_OFFICES, processUltimateAnnualTick, withUltimateData } from './ultimateState.ts';

const STAGE_TH: Record<string, string> = {
  infant: 'วัยทารก',
  child: 'วัยเด็ก',
  teen: 'วัยรุ่น',
  adult: 'วัยผู้ใหญ่',
  senior: 'วัยผู้สูงอายุ',
};

type SheetView = TabId | 'prison' | 'mafia' | 'politics' | 'monastic' | 'market' | 'tax_launder' | 'empire' | 'heirlooms' | 'ultimate_act' | 'challenges';

function getBarColor(v: number): string {
  if (v >= 65) return 'bg-emerald-500';
  if (v >= 35) return 'bg-amber-400';
  return 'bg-rose-500';
}

function getSheetHeaderStyle(view: SheetView): { title: string; icon: string; gradient: string } {
  switch (view) {
    case 'career':
      return { title: 'เรียน/อาชีพ', icon: '💼', gradient: 'from-sky-600 to-blue-700' };
    case 'prison':
      return { title: 'เรือนจำ (Prison)', icon: '⛓️', gradient: 'from-orange-600 to-red-700' };
    case 'mafia':
      return { title: 'โลกใต้ดิน & แก๊งมาเฟีย', icon: '🎩', gradient: 'from-slate-800 to-rose-900' };
    case 'politics':
      return { title: 'การเมืองและบริหารประเทศ', icon: '🏛️', gradient: 'from-sky-700 to-indigo-800' };
    case 'monastic':
      return { title: 'เส้นทางธรรม & บวชเรียน', icon: '🙏', gradient: 'from-amber-600 to-orange-600' };
    case 'finance':
      return { title: 'การเงินและทรัพย์สิน', icon: '💰', gradient: 'from-emerald-600 to-teal-700' };
    case 'market':
      return { title: 'ตลาดหุ้น / คริปโต / พันธบัตร', icon: '📈', gradient: 'from-emerald-600 to-cyan-700' };
    case 'tax_launder':
      return { title: 'ลดหย่อนภาษี & ฟอกเงิน', icon: '🧾', gradient: 'from-teal-600 to-rose-700' };
    case 'empire':
      return { title: 'ตลาดมืด / ลัทธิ / สายลับ / สวนสัตว์ / บ่อน', icon: '🏛️', gradient: 'from-slate-800 to-amber-700' };
    case 'family':
      return { title: 'ครอบครัวและความสัมพันธ์', icon: '❤️', gradient: 'from-rose-600 to-pink-700' };
    case 'ultimate_act':
      return { title: 'พัฒนาตัว / โซเชียล / พนัน / อาชญากรรม', icon: '🧘', gradient: 'from-purple-600 to-rose-600' };
    case 'health':
      return { title: 'กิจกรรม/สุขภาพ', icon: '🎯', gradient: 'from-purple-600 to-indigo-700' };
    case 'ventures':
      return { title: 'ธุรกิจ/มินิเกม', icon: '🎮', gradient: 'from-violet-600 to-purple-700' };
    case 'heirlooms':
      return { title: 'กล่องสุ่มของเก่า (Heirlooms)', icon: '🏺', gradient: 'from-amber-500 to-orange-600' };
    case 'challenges':
      return { title: 'ความท้าทาย & ความสำเร็จ', icon: '🏆', gradient: 'from-amber-500 to-rose-600' };
    default:
      return { title: 'ชีวิต', icon: '📖', gradient: 'from-rose-600 to-red-700' };
  }
}

const SAVE_SLOT_IDS = ['slot1', 'slot2', 'slot3'] as const;
type SaveSlotId = (typeof SAVE_SLOT_IDS)[number];

export function ThaiLifeApp() {
  const controller = useMemo(() => new GameController(), []);
  const saveManager = useMemo(() => new SaveManager(), []);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [state, setState] = useState<GameState>(() => controller.newGame({ birthYearCE: 2000 }));
  const [history, setHistory] = useState<GameState[]>([]);
  const [activeEvent, setActiveEvent] = useState<EventInstance | null>(null);
  const [specialRoleEvent, setSpecialRoleEvent] = useState<SpecialRoleEvent | null>(null);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [activeMinigame, setActiveMinigame] = useState<{ id: MinigameType; nameTH: string } | null>(null);
  const [slotId, setSlotId] = useState<SaveSlotId>('slot1');
  const [startupSlots, setStartupSlots] = useState<SaveSlotSummary[] | null>(null);
  const [busyStartupSlot, setBusyStartupSlot] = useState(false);
  const [sheetView, setSheetView] = useState<SheetView>('life');
  const [dark, setDark] = useState(false);
  const [showNewLife, setShowNewLife] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showGodMode, setShowGodMode] = useState(false);
  const [showTombstone, setShowTombstone] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [dismissedEduIds, setDismissedEduIds] = useState<Set<string>>(() => new Set());
  const [eduModalError, setEduModalError] = useState<string | null>(null);
  const ultData = getUltimateData(state);
  const heirlooms: HeirloomItem[] = ultData.heirlooms;
  const heirloomLastYearCE = ultData.heirloomLastYearCE;

  const prot = state.people[state.protagonistId];
  const lifeChallenge = getLifeChallengeProgress(state);
  const scenarioLabel = state.meta.mode === 'scenario'
    ? Object.entries(SCENARIO_LABELS).find(([id]) => id === state.meta.scenarioId)?.[1]
    : undefined;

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

  const totalLiquidTHB = state.finance.cashTHB + state.finance.bankBalanceTHB;
  const activeContracts = Object.values(state.career.contracts).filter((c) => c.status === 'active');
  const primaryJob = activeContracts[0];
  const primaryJobTitleTH = primaryJob
    ? OCCUPATIONS_BY_ID[primaryJob.occupationId]?.nameTH ?? primaryJob.occupationId
    : null;
  const enrolledProgram = state.education.enrolledProgramIds[0]
    ? EDUCATION_PROGRAM_BY_ID.get(state.education.enrolledProgramIds[0])
    : null;
  const activeDiseases = Object.values(state.health.conditions).filter(
    (c) => c.status !== 'cured' && c.status !== 'in_remission',
  );
  const fame = prot?.secondaryStats.fame ?? 0;

  const statusTextTH = !isAlive
    ? 'เสียชีวิตแล้ว'
    : state.law.isIncarcerated
      ? 'ผู้ต้องขัง'
      : primaryJobTitleTH
        ? primaryJobTitleTH
        : enrolledProgram
          ? enrolledProgram.nameTH
          : STAGE_TH[prot?.lifeStage ?? 'infant'];


  const applyLoadedState = useCallback((loaded: GameState) => {
    setDismissedEduIds(new Set());
    setEduModalError(null);
    setActiveMinigame(null);
    setSpecialRoleEvent(null);
    setHistory([]);

    let nextState = loaded;
    let pending = Object.values(loaded.events.instances).find((e) => e.status === 'awaiting_choice') ?? null;

    if (loaded.meta.turnLock) {
      const resumed = controller.resumeTurn(loaded);
      if (resumed.ok) {
        nextState = resumed.state;
        pending = resumed.status === 'awaiting_event_choice' ? resumed.activeEvent : null;
      }
    }

    setState(nextState);
    setActiveEvent(pending);
  }, [controller]);

  useEffect(() => {
    let cancelled = false;
    void saveManager.listSlots().then((slots) => {
      if (cancelled) return;
      setStartupSlots(slots.filter((slot) => SAVE_SLOT_IDS.some((id) => id === slot.slotId)));
    }).catch(() => {
      if (cancelled) return;
      setNotice('ไม่สามารถตรวจสอบเซฟในเบราว์เซอร์ได้');
      setStartupSlots([]);
    });
    return () => {
      cancelled = true;
    };
  }, [saveManager]);

  const autoSave = (nextState: GameState, reason: CheckpointReason) => {
    if (!autoSaveEnabled) return;
    void saveManager.saveCheckpoint(slotId, nextState, { reason }).then((res) => {
      if (res.ok) return;
      setNotice(res.errorCode === 'CONFIRM_OVERWRITE_REQUIRED'
        ? `สล็อต ${slotId.slice(-1)} มีเซฟของอีกชีวิต กรุณาเลือกสล็อตว่างหรือกดบันทึกเพื่อยืนยันการเขียนทับ`
        : `ไม่สามารถบันทึกเกมอัตโนมัติได้ (${res.errorCode})`);
    }).catch(() => setNotice('ไม่สามารถบันทึกเกมอัตโนมัติได้'));
  };

  const handleNextYear = () => {
    if (!isAlive) {
      setShowTombstone(true);
      return;
    }
    if (activeEvent) return;
    const res = controller.nextYear(state);
    if (!res.ok) {
      setNotice(`ไม่สามารถดำเนินรอบปีได้ (${res.errorCode ?? 'UNKNOWN'})`);
      return;
    }
    setHistory((prev) => [...prev.slice(-9), structuredClone(state)]);
    const tickedState = processUltimateAnnualTick(res.state);
    setState(tickedState);
    autoSave(tickedState, res.status === 'awaiting_event_choice' ? 'mid_turn_event' : 'turn_complete');
    if (tickedState.people[tickedState.protagonistId] && !tickedState.people[tickedState.protagonistId]!.isAlive) {
      setShowTombstone(true);
    }
    if (res.status === 'awaiting_event_choice' && res.activeEvent) {
      setActiveEvent(res.activeEvent);
    } else if (!getPendingEducationMilestone(tickedState, dismissedEduIds)) {
      const tpEv = rollTurningPointEvent(tickedState);
      const roleEv = tpEv ?? rollSpecialRoleEvent(tickedState);
      if (roleEv) setSpecialRoleEvent(roleEv);
    }
  };

  const handleTimeMachine = () => {
    if (state.meta.mode === 'challenge') return;
    if (history.length === 0) {
      setNotice('⏪ ยังไม่มีประวัติย้อนหลังให้ย้อนเวลา (ลองกด +1 ปีก่อน)');
      return;
    }
    const prev = history[history.length - 1]!;
    setHistory((h) => h.slice(0, -1));
    setState(prev);
    setActiveEvent(null);
    setShowTombstone(false);
    setNotice(`⏪ Time Machine: ย้อนเวลากลับไปอายุ ${prev.people[prev.protagonistId]?.age ?? 0} ปีเรียบร้อย!`);
  };

  const handleApplyGodMode = (patch: {
    happiness: number;
    health: number;
    smarts: number;
    looks: number;
    fame: number;
    addBankTHB: number;
    logTextTH: string;
  }) => {
    if (!prot || state.meta.mode === 'challenge') return;
    setState((prev) => {
      const p = prev.people[prev.protagonistId];
      if (!p) return prev;
      return {
        ...prev,
        people: {
          ...prev.people,
          [p.id]: {
            ...p,
            stats: {
              happiness: patch.happiness,
              health: patch.health,
              smarts: patch.smarts,
              looks: patch.looks,
            },
            secondaryStats: {
              ...p.secondaryStats,
              fame: patch.fame,
              stress: 0,
              energy: 100,
            },
          },
        },
        finance: {
          ...prev.finance,
          bankBalanceTHB: prev.finance.bankBalanceTHB + patch.addBankTHB,
        },
        dynasty: {
          ...prev.dynasty,
          lifeLog: [
            ...prev.dynasty.lifeLog,
            {
              id: `god_${Date.now()}`,
              yearCE: prev.meta.calendarYearCE,
              subMonth: prev.meta.subMonth,
              age: p.age,
              category: 'meta',
              textTH: patch.logTextTH,
            },
          ],
        },
      };
    });
    setShowGodMode(false);
    setNotice(patch.logTextTH);
  };

  const handleOpenHeirloomChest = () => {
    if (heirloomLastYearCE === state.meta.calendarYearCE) {
      setNotice('ปีนี้คุณเปิดกล่องสุ่มของเก่าไปแล้ว รอปีหน้านะ!');
      return;
    }
    const picked = HEIRLOOM_POOL[(state.meta.calendarYearCE + state.dynasty.lifeLog.length) % HEIRLOOM_POOL.length]!;
    const item: HeirloomItem = {
      id: `hl_${Date.now()}`,
      ...picked,
      foundYearCE: state.meta.calendarYearCE,
    };
    const msg = `🎁 เปิดกล่องสุ่มของเก่าได้ ${item.icon} ${item.nameTH} (มูลค่า ฿${item.valueTHB.toLocaleString()})!`;
    setState(withUltimateData(state, { ...ultData, heirlooms: [item, ...ultData.heirlooms], heirloomLastYearCE: state.meta.calendarYearCE }, msg, 'meta'));
    setNotice(msg);
  };

  const handleSellHeirloom = (id: string) => {
    const target = heirlooms.find((h) => h.id === id);
    if (!target) return;
    const msg = `💰 ขายของเก่า ${target.nameTH} ได้เงินเข้าบัญชี ฿${target.valueTHB.toLocaleString()}`;
    const nextHeirlooms = ultData.heirlooms.filter((h) => h.id !== id);
    setState(withUltimateData(addToBank(state, target.valueTHB), { ...ultData, heirlooms: nextHeirlooms }, msg, 'finance'));
    setNotice(msg);
  };

  const handleSurrender = () => {
    if (!prot || !isAlive) return;
    setMenuOpen(false);
    setState((prev) => {
      const p = prev.people[prev.protagonistId];
      if (!p) return prev;
      return {
        ...prev,
        people: {
          ...prev.people,
          [p.id]: {
            ...p,
            isAlive: false,
            status: 'deceased',
            deathCauseTH: 'ยอมแพ้ต่อโชคชะตา (จบชีวิตด้วยตนเอง)',
          },
        },
        dynasty: {
          ...prev.dynasty,
          lifeLog: [
            ...prev.dynasty.lifeLog,
            {
              id: `surrender_${Date.now()}`,
              yearCE: prev.meta.calendarYearCE,
              subMonth: prev.meta.subMonth,
              age: p.age,
              category: 'death',
              textTH: '🏳️ ยอมแพ้จบชีวิตนี้เพื่อดูสรุปสุสานและริบบิ้นฉายา',
            },
          ],
        },
      };
    });
    setShowTombstone(true);
  };

  const handleChoose = (choiceId: string) => {
    if (!activeEvent) return;
    const prevLogLen = state.dynasty.lifeLog.length;
    const res = controller.choose(state, activeEvent.id, choiceId);
    if (res.ok) {
      setState(res.state);
      setActiveEvent(res.status === 'awaiting_event_choice' ? res.activeEvent : null);
      autoSave(res.state, 'post_choice');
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
    if (res.ok) autoSave(res.state, 'player_action');
    setNotice(res.ok && moduleId === 'career' && actionId === 'work_assignment'
      ? null : res.messageTH ?? (res.ok ? 'ดำเนินการสำเร็จ' : 'ไม่สามารถดำเนินการได้'));
  };

  const completeLifeChallenge = () => {
    if (!lifeChallenge?.canComplete || activeEvent || specialRoleEvent) return;
    const next = { ...state, meta: { ...state.meta, challengeCompleted: true } };
    setState(next);
    autoSave(next, 'player_action');
  };

  const handleStartNewLife = (opts: CreateNewLifeOptions) => {
    setState(controller.newGame(opts));
    setHistory([]);
    setActiveEvent(null);
    setActiveMinigame(null);
    setDismissedEduIds(new Set());
    setEduModalError(null);
    setShowNewLife(false);
    setShowTombstone(false);
    setSheetView('life');
    setNotice('เริ่มต้นชีวิตใหม่เรียบร้อยแล้ว');
  };

  const handleContinueHeir = (heirId: string) => {
    const res = controller.continueAsHeir(state, heirId);
    setState(res.state);
    setHistory([]);
    setActiveEvent(null);
    setActiveMinigame(null);
    setDismissedEduIds(new Set());
    setEduModalError(null);
    setShowTombstone(false);
    setSheetView('life');
    setNotice(res.messageTH);
  };

  const saveWithConfirmation = async (nextState: GameState, reason: 'manual' | 'imported') => {
    try {
      let res = await saveManager.saveCheckpoint(slotId, nextState, { reason });
      if (!res.ok && res.errorCode === 'CONFIRM_OVERWRITE_REQUIRED') {
        if (!window.confirm(`Slot ${slotId.slice(-1)} มีเซฟของอีกชีวิต ต้องการเขียนทับหรือไม่?`)) return false;
        res = await saveManager.saveCheckpoint(slotId, nextState, { reason, confirmOverwrite: true });
      }
      if (res.ok) return true;
      setNotice(`ไม่สามารถบันทึกเกมได้ (${res.errorCode})`);
    } catch {
      setNotice('ไม่สามารถบันทึกเกมได้');
    }
    return false;
  };

  const handleSave = async () => {
    if (!await saveWithConfirmation(state, 'manual')) return;
    setMenuOpen(false);
    setNotice(`บันทึกเกมลง Slot ${slotId.slice(-1)} เรียบร้อยแล้ว`);
  };

  const loadSavedLife = async (targetSlotId: SaveSlotId) => {
    try {
      const res = await saveManager.loadAndRecoverSlot(targetSlotId);
      if (res.status === 'ok' || res.status === 'migrated' || res.status === 'recovered_from_backup') {
        applyLoadedState(res.state);
        setSlotId(targetSlotId);
        setMenuOpen(false);
        setNotice(res.status === 'recovered_from_backup'
          ? res.warningThai
          : `โหลดเกมจาก Slot ${targetSlotId.slice(-1)} เรียบร้อยแล้ว`);
        return true;
      }
      setNotice('errorThai' in res ? res.errorThai : `ไม่พบข้อมูลเซฟใน Slot ${targetSlotId.slice(-1)}`);
    } catch {
      setNotice(`ไม่สามารถโหลดเกมจาก Slot ${targetSlotId.slice(-1)} ได้`);
    }
    return false;
  };

  const deleteStartupSave = async (slot: SaveSlotSummary) => {
    const label = `Slot ${slot.slotId.slice(-1)} · ${slot.protagonistFullNameTH}`;
    if (!window.confirm(`ลบเซฟ ${label} หรือไม่? เมื่อลบแล้วจะกู้คืนไม่ได้`)) return;

    setBusyStartupSlot(true);
    setNotice(null);
    try {
      const result = await saveManager.deleteSlot(slot.slotId, { confirmed: true });
      if (!result.ok) {
        setNotice(`ไม่สามารถลบเซฟ ${label} ได้`);
        return;
      }
      setStartupSlots((slots) => slots?.filter((saved) => saved.slotId !== slot.slotId) ?? []);
    } catch {
      setNotice(`ไม่สามารถลบเซฟ ${label} ได้`);
    } finally {
      setBusyStartupSlot(false);
    }
  };

  const handleLoad = () => void loadSavedLife(slotId);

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
      if (!await saveWithConfirmation(parsed.envelope.state, 'imported')) return;
      applyLoadedState(parsed.envelope.state);
      setNotice(`นำเข้าไฟล์เซฟลง Slot ${slotId.slice(-1)} เรียบร้อยแล้ว`);
    } catch {
      setNotice('ไม่สามารถอ่านไฟล์เซฟ JSON ได้');
    }
  };

  const avatarEmoji = !isAlive ? '🕊️' : age <= 2 ? '👶' : age <= 11 ? '🧒' : age <= 17 ? '🧑' : age <= 59 ? '🧑‍💼' : '🧓';
  const stats = [
    { icon: '😊', label: 'ความสุข', val: prot?.stats.happiness ?? 0 },
    { icon: '❤️', label: 'สุขภาพ', val: prot?.stats.health ?? 0 },
    { icon: '🧠', label: 'สติปัญญา', val: prot?.stats.smarts ?? 0 },
    { icon: '✨', label: 'เสน่ห์', val: prot?.stats.looks ?? 0 },
  ];

  const sheetMeta = getSheetHeaderStyle(sheetView);
  const isCareerGroup = sheetView === 'career' || sheetView === 'politics' || sheetView === 'mafia' || sheetView === 'monastic' || sheetView === 'prison';
  const isFinanceGroup = sheetView === 'finance' || sheetView === 'market' || sheetView === 'tax_launder' || sheetView === 'empire' || sheetView === 'heirlooms';
  const isActivityGroup = sheetView === 'ultimate_act' || sheetView === 'health' || sheetView === 'ventures' || sheetView === 'challenges';

  const handleUltimateUpdate = (next: GameState, msg?: string) => {
    setState(next);
    if (msg) setNotice(msg);
  };

  if (startupSlots === null || startupSlots.length > 0) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-slate-200 p-4 text-slate-900">
        {startupSlots === null ? (
          <p role="status">กำลังตรวจสอบเซฟ…</p>
        ) : (
          <section role="dialog" aria-modal="true" aria-labelledby="resume-title" className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-xl">
            <h1 id="resume-title" className="text-lg font-bold">เล่นต่อจากเซฟเดิมไหม?</h1>
            <ul className="space-y-2">
              {startupSlots.map((slot) => (
                <li key={slot.slotId} className="flex items-stretch gap-2">
                  <button
                    type="button"
                    disabled={busyStartupSlot}
                    onClick={async () => {
                      const target = SAVE_SLOT_IDS.find((id) => id === slot.slotId);
                      if (!target) return;
                      setBusyStartupSlot(true);
                      if (await loadSavedLife(target)) setStartupSlots([]);
                      setBusyStartupSlot(false);
                    }}
                    className="min-w-0 flex-1 rounded-lg bg-emerald-700 p-3 text-left text-white disabled:opacity-50"
                  >
                    <span className="block font-semibold">เล่นต่อ Slot {slot.slotId.slice(-1)} · {slot.protagonistFullNameTH}</span>
                    <span className="text-xs">อายุ {slot.age} ปี · พ.ศ. {slot.yearBE}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyStartupSlot}
                    aria-label={`ลบเซฟ Slot ${slot.slotId.slice(-1)} · ${slot.protagonistFullNameTH}`}
                    onClick={() => void deleteStartupSave(slot)}
                    className="shrink-0 rounded-lg border border-rose-200 px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    ลบเซฟ
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={busyStartupSlot}
              onClick={() => {
                const emptySlot = SAVE_SLOT_IDS.find((id) => !startupSlots.some((slot) => slot.slotId === id));
                if (emptySlot) setSlotId(emptySlot);
                setNotice(null);
                setStartupSlots([]);
                setShowNewLife(true);
              }}
              className="w-full rounded-lg border border-slate-300 p-3 font-semibold disabled:opacity-50"
            >
              เริ่มชีวิตใหม่
            </button>
            {notice && <p role="status" className="text-sm text-rose-700">{notice}</p>}
          </section>
        )}
      </main>
    );
  }

  return (
    <div className={dark ? 'dark' : ''}>
      <div className="flex h-[100dvh] w-full items-center justify-center bg-slate-200 text-slate-900 transition-colors dark:bg-black dark:text-slate-100">
        <div className="relative flex h-full w-full max-w-md flex-col overflow-hidden bg-slate-50 shadow-2xl dark:bg-[#0f1115] md:h-[95dvh] md:rounded-3xl md:border md:border-slate-300 dark:md:border-slate-800">
          {/* TOP HEADER (BitLife Style) */}
          <header className="z-10 shrink-0 bg-gradient-to-r from-red-600 via-rose-600 to-red-700 px-3.5 pb-2.5 pt-3 text-white shadow-md dark:from-rose-950 dark:via-red-950 dark:to-slate-900">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowProfile(true)}
                className="flex min-w-0 items-center gap-2.5 text-left"
                title="กดดูข้อมูลตัวละครและค่าสถานะลับ"
              >
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-white/40 bg-white/20 text-2xl shadow-inner backdrop-blur-sm">
                  <span>{avatarEmoji}</span>
                  {fame >= 20 && (
                    <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[10px] font-bold text-slate-900 shadow">
                      ⭐
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <h1 className="truncate text-sm font-bold sm:text-base">
                      {prot?.firstNameTH} {prot?.lastNameTH}
                    </h1>
                    <span className="shrink-0 text-sm">🇹🇭</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate text-[11px] text-white/90">
                    <span className="truncate">{statusTextTH}</span>
                    <span className="shrink-0 rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-semibold">
                      รุ่น {getGenerationNumber(state)}
                    </span>
                  </div>
                  <div className="truncate text-[10px] text-white/75">
                    พ.ศ. {state.meta.calendarYearCE + 543} · {locationNameTH}
                  </div>
                </div>
              </button>

              <div className="flex shrink-0 flex-col items-end">
                <div className="mb-1 flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!!lifeChallenge}
                    onClick={handleTimeMachine}
                    title={`Time Machine (ย้อนเวลา 1 ปี · เหลือ ${history.length} ปี)`}
                    aria-label="Time Machine"
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-xs transition hover:bg-white/25 disabled:opacity-40"
                  >
                    ⏪
                  </button>
                  <button
                    type="button"
                    disabled={!!lifeChallenge}
                    onClick={() => setShowGodMode(true)}
                    title="God Mode (ปรับแต่งตัวละคร/สร้างใหม่)"
                    aria-label="God Mode"
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-xs transition hover:bg-white/25 disabled:opacity-40"
                  >
                    ✨
                  </button>
                  <button
                    type="button"
                    aria-label="สลับโหมดมืด/สว่าง"
                    title="สลับโหมดมืด/สว่าง"
                    onClick={() => setDark((d) => !d)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-xs transition hover:bg-white/25"
                  >
                    {dark ? '☀️' : '🌙'}
                  </button>
                  <button
                    type="button"
                    aria-label="เมนู"
                    title="เมนู / Save / Achievements / Challenges"
                    onClick={() => setMenuOpen(true)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-xs transition hover:bg-white/25"
                  >
                    ☰
                  </button>
                </div>
                <div
                  className="rounded-full bg-black/25 px-2.5 py-0.5 text-xs font-bold tracking-tight text-emerald-200 sm:text-sm"
                  title={`เงินสด ฿${state.finance.cashTHB.toLocaleString()} · ธนาคาร ฿${state.finance.bankBalanceTHB.toLocaleString()}`}
                >
                  ฿{totalLiquidTHB.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Dynamic Status Badges */}
            <div className="mt-2 flex flex-wrap gap-1 empty:hidden">
              {state.law.isIncarcerated && (
                <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                  ⛓️ คุก {ultData.prisonYearsLeft > 0 ? `${ultData.prisonYearsLeft} ปี` : ''}
                </span>
              )}
              {ultData.escapedPrison && (
                <span className="rounded-full bg-red-900 px-2 py-0.5 text-[10px] font-semibold text-white">🚨 หนีคุก</span>
              )}
              {ultData.politics.officeIndex >= 0 && (
                <span className="rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                  🏛️ {POLITICS_OFFICES[ultData.politics.officeIndex]?.titleTH}
                </span>
              )}
              {ultData.mafia.active && (
                <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  🎩 {MAFIA_RANKS[ultData.mafia.rankIndex]}
                </span>
              )}
              {ultData.monastic.isOrdained && (
                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-900">
                  🙏 {MONASTIC_RANKS[ultData.monastic.rankIndex]} ({ultData.monastic.vassa} พรรษา)
                </span>
              )}
              {activeDiseases.length > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                  🤒 ป่วย ({activeDiseases.length})
                </span>
              )}
              {fame >= 20 && (
                <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-[10px] font-bold text-slate-900">⭐ คนดัง</span>
              )}
              {prot?.spouseId && (
                <span className="rounded-full bg-pink-500/80 px-2 py-0.5 text-[10px] font-semibold text-white">💍 แต่งงานแล้ว</span>
              )}
              {enrolledProgram && (
                <span className="rounded-full bg-sky-500/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                  🎓 กำลังเรียน
                </span>
              )}
            </div>
          </header>

          {/* LIFE LOG TIMELINE */}
          <main className="flex-1 space-y-3 overflow-y-auto scroll-smooth px-3.5 py-3">
            {lifeChallenge ? (
              <section aria-label="โจทย์ท้าทายของชีวิตนี้"
                className="space-y-1 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100">
                <h2 className="font-bold">ท้าทาย · {lifeChallenge.titleTH}</h2>
                <p>{lifeChallenge.goalTH}</p>
                {lifeChallenge.completed ? <p role="status">ทำโจทย์สำเร็จแล้ว</p> :
                  lifeChallenge.expired ? <p role="status">หมดเวลาทำโจทย์</p> :
                    <p>{lifeChallenge.detailTH}</p>}
                {lifeChallenge.canComplete && (
                  <button type="button" onClick={completeLifeChallenge} disabled={!!activeEvent || !!specialRoleEvent}
                    className="rounded-lg bg-amber-800 px-3 py-2 font-semibold text-white disabled:opacity-50">
                    ยืนยันว่าทำโจทย์สำเร็จ
                  </button>
                )}
              </section>
            ) : (scenarioLabel || state.meta.mode === 'sandbox') && (
              <p className="rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-600">
                {scenarioLabel ? `สถานการณ์ · ${scenarioLabel}` : 'แซนด์บ็อกซ์ · เซฟนี้ไม่นับความสำเร็จมาตรฐาน'}
              </p>
            )}

            {notice && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                <span>{notice}</span>
                <button type="button" onClick={() => setNotice(null)} className="shrink-0 font-bold">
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
                  <button
                    type="button"
                    onClick={() => setShowTombstone(true)}
                    className="rounded-full bg-amber-500 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-600"
                  >
                    🪦 ดูริบบิ้นฉายา & สรุปสุสาน
                  </button>
                  {heirs.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => handleContinueHeir(h.id)}
                      className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      สืบทอดตระกูลเป็น {h.firstNameTH} ({h.age} ปี)
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowNewLife(true)}
                    className="rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    เริ่มต้นชีวิตใหม่
                  </button>
                </div>
              </section>
            )}

            <ActionPanels tab="life" state={state} onAction={handleAction} onOpenMinigame={() => undefined} />
          </main>

          {/* STATS PANEL (BitLife Style with Dynamic Colors + Fame Row) */}
          <section className="z-10 shrink-0 border-t border-slate-200 bg-white px-4 py-2 dark:border-slate-800 dark:bg-[#1a1e26]">
            <div className="space-y-1.5">
              {stats.map((s) => (
                <div key={s.label} className="flex items-center gap-2 text-xs">
                  <span className="w-24 shrink-0 font-medium text-slate-600 dark:text-slate-300">
                    {s.icon} {s.label}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${getBarColor(s.val)}`}
                      style={{ width: `${s.val}%` }}
                    />
                  </div>
                  <span className="w-9 text-right text-[11px] font-semibold tabular-nums">{s.val}%</span>
                </div>
              ))}
              {fame > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-24 shrink-0 font-semibold text-amber-600 dark:text-amber-400">⭐ ชื่อเสียง</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 transition-all duration-300"
                      style={{ width: `${fame}%` }}
                    />
                  </div>
                  <span className="w-9 text-right text-[11px] font-semibold tabular-nums text-amber-500">{fame}%</span>
                </div>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap justify-between gap-1 text-[10px] text-slate-500 dark:text-slate-400">
              <span>เครียด {prot?.secondaryStats.stress ?? 0}%</span>
              <span>พลัง {prot?.secondaryStats.energy ?? 0}%</span>
              <span>ฟิต {prot?.secondaryStats.fitness ?? 0}%</span>
              <span>ประพฤติ {prot?.secondaryStats.conduct ?? 0}%</span>
              <span>พอใจ {prot?.secondaryStats.lifeSatisfaction ?? 0}%</span>
            </div>
          </section>

          {/* BOTTOM NAVIGATION BAR (5 Columns BitLife Style) */}
          <nav className="relative z-20 grid shrink-0 grid-cols-5 items-end border-t border-slate-200 bg-slate-100 px-2 pb-2 pt-1.5 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setSheetView(state.law.isIncarcerated ? 'prison' : 'career')}
              className="flex flex-col items-center justify-center py-1 text-slate-600 transition hover:text-sky-600 dark:text-slate-300"
            >
              <span aria-hidden="true" className="mb-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-base shadow-sm dark:bg-[#1a1e26]">
                {state.law.isIncarcerated ? '⛓️' : age < 18 ? '🎓' : '💼'}
              </span>
              <span className="max-w-full truncate text-[10px] font-medium">{state.law.isIncarcerated ? 'เรือนจำ' : 'เรียน/อาชีพ'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSheetView('finance')}
              className="flex flex-col items-center justify-center py-1 text-slate-600 transition hover:text-emerald-600 dark:text-slate-300"
            >
              <span aria-hidden="true" className="mb-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-base shadow-sm dark:bg-[#1a1e26]">
                💰
              </span>
              <span className="max-w-full truncate text-[10px] font-medium">การเงิน</span>
            </button>

            {/* CENTER +AGE BUTTON */}
            <div className="-mt-6 flex flex-col items-center justify-center">
              <button
                type="button"
                disabled={Boolean(activeEvent) || Boolean(pendingEdu)}
                onClick={handleNextYear}
                aria-label="+1 ปี (อายุถัดไป)"
                className={`flex h-16 w-16 flex-col items-center justify-center rounded-full border-4 border-slate-100 font-bold text-white transition active:scale-90 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-900 ${
                  !isAlive
                    ? 'bg-slate-600 shadow-lg'
                    : 'bg-gradient-to-b from-emerald-400 to-emerald-600 shadow-[0_6px_22px_rgba(16,185,129,0.5)]'
                }`}
              >
                {!isAlive ? (
                  <>
                    <span className="text-lg leading-none">🪦</span>
                    <span className="mt-0.5 text-[10px]">สรุป</span>
                  </>
                ) : (
                  <>
                    <span className="text-xl font-extrabold leading-none">+</span>
                    <span className="mt-0.5 text-[11px] leading-tight">อายุ</span>
                  </>
                )}
              </button>
              <span className="mt-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">{age} ปี</span>
              <span className="sr-only">+1 ปี (อายุถัดไป)</span>
            </div>

            <button
              type="button"
              onClick={() => setSheetView('family')}
              className="flex flex-col items-center justify-center py-1 text-slate-600 transition hover:text-rose-500 dark:text-slate-300"
            >
              <span aria-hidden="true" className="mb-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-base shadow-sm dark:bg-[#1a1e26]">
                ❤️
              </span>
              <span className="max-w-full truncate text-[10px] font-medium">ครอบครัว</span>
            </button>

            <button
              type="button"
              onClick={() => setSheetView('health')}
              className="flex flex-col items-center justify-center py-1 text-slate-600 transition hover:text-purple-500 dark:text-slate-300"
            >
              <span aria-hidden="true" className="mb-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-base shadow-sm dark:bg-[#1a1e26]">
                🎯
              </span>
              <span className="max-w-full truncate text-[10px] font-medium">กิจกรรม</span>
              <span className="sr-only">ธุรกิจ/มินิเกม</span>
            </button>
          </nav>

          {/* SLIDE-UP SHEET MODAL */}
          {sheetView !== 'life' && (
            <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/55 backdrop-blur-[1px]" onClick={() => setSheetView('life')}>
              <div
                role="dialog"
                aria-label={sheetMeta.title}
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[90%] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#1a1e26]"
              >
                <div className={`flex items-center justify-between bg-gradient-to-r ${sheetMeta.gradient} px-4 py-3 text-white`}>
                  <h2 className="text-sm font-bold">
                    {sheetMeta.icon} {sheetMeta.title}
                  </h2>
                  <button
                    type="button"
                    aria-label="ปิด"
                    onClick={() => setSheetView('life')}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-sm font-bold hover:bg-white/30"
                  >
                    ✕
                  </button>
                </div>

                {isCareerGroup && (
                  <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                    {(
                      [
                        ...(state.law.isIncarcerated ? ([['prison', '⛓️ เรือนจำ']] as const) : []),
                        ['career', '💼 เรียน/อาชีพ'],
                        ['politics', '🏛️ การเมือง/นายกฯ'],
                        ['mafia', '🎩 มาเฟีย/ใต้ดิน'],
                        ['monastic', '🙏 บวช/เส้นทางธรรม'],
                        ...(!state.law.isIncarcerated ? ([['prison', '⛓️ ประวัติคุก']] as const) : []),
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSheetView(id)}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          sheetView === id
                            ? 'bg-sky-600 text-white shadow-sm'
                            : 'bg-white text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {isFinanceGroup && (
                  <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                    {(
                      [
                        ['finance', '🏦 ธนาคาร/บ้าน/รถ'],
                        ['market', '📈 หุ้น/คริปโต'],
                        ['tax_launder', '🧾 ภาษี/ฟอกเงิน'],
                        ['empire', '🏛️ ตลาดมืด/ลัทธิ/บ่อน'],
                        ['heirlooms', '🏺 ของเก่า'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSheetView(id)}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          sheetView === id
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-white text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {isActivityGroup && (
                  <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                    {(
                      [
                        ['ultimate_act', '🧘 พัฒนาตัว/โซเชียล/พนัน/อาชญากรรม'],
                        ['health', '🎯 กิจกรรม/สุขภาพ'],
                        ['ventures', '🎮 ธุรกิจ/มินิเกม'],
                        ['challenges', '🏆 ความท้าทาย'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSheetView(id)}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          sheetView === id
                            ? 'bg-purple-600 text-white shadow-sm'
                            : 'bg-white text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto p-3.5">
                  {sheetView === 'prison' ? (
                    <PrisonPanel state={state} onUpdateState={handleUltimateUpdate} />
                  ) : sheetView === 'mafia' ? (
                    <MafiaPanel state={state} onUpdateState={handleUltimateUpdate} />
                  ) : sheetView === 'politics' ? (
                    <PoliticsPanel state={state} onUpdateState={(next, message) => {
                      handleUltimateUpdate(next, message);
                      if (next !== state) autoSave(next, 'player_action');
                    }} />
                  ) : sheetView === 'monastic' ? (
                    <MonasticPanel state={state} onUpdateState={handleUltimateUpdate} />
                  ) : sheetView === 'market' ? (
                    <MarketPanel state={state} onUpdateState={handleUltimateUpdate} />
                  ) : sheetView === 'tax_launder' ? (
                    <TaxAndLaunderPanel state={state} onUpdateState={handleUltimateUpdate} />
                  ) : sheetView === 'empire' ? (
                    <EmpirePanel state={state} onUpdateState={handleUltimateUpdate} />
                  ) : sheetView === 'ultimate_act' ? (
                    <UltimateActivitiesPanel state={state} onUpdateState={handleUltimateUpdate} />
                  ) : sheetView === 'heirlooms' ? (
                    <HeirloomsPanel
                      heirlooms={heirlooms}
                      openedThisYear={heirloomLastYearCE === state.meta.calendarYearCE}
                      onOpenChest={handleOpenHeirloomChest}
                      onSellHeirloom={handleSellHeirloom}
                    />
                  ) : sheetView === 'challenges' ? (
                    <ChallengesAndAchievementsPanel state={state} />
                  ) : (
                    <ActionPanels
                      tab={sheetView}
                      state={state}
                      onAction={handleAction}
                      onOpenPolitics={() => setSheetView('politics')}
                      onOpenMinigame={(id, nameTH) => setActiveMinigame({ id, nameTH })}
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* MENU MODAL */}
          {menuOpen && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-3.5 backdrop-blur-[2px]" onClick={() => setMenuOpen(false)}>
              <div
                role="dialog"
                aria-label="เมนู"
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-slate-900"
              >
                <div className="flex items-center justify-between bg-gradient-to-r from-slate-700 to-slate-900 px-4 py-3 text-white">
                  <h2 className="text-sm font-bold">⚙️ เมนูหลัก & บันทึกเกม</h2>
                  <button
                    type="button"
                    aria-label="ปิดเมนู"
                    onClick={() => setMenuOpen(false)}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-sm font-bold"
                  >
                    ✕
                  </button>
                </div>
                <div className="space-y-2.5 p-4 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-slate-100 p-2.5 dark:bg-slate-800">
                    <select
                      aria-label="เลือกสล็อตเซฟ"
                      value={slotId}
                      onChange={(e) => setSlotId(e.target.value as SaveSlotId)}
                      className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:bg-slate-700 dark:text-white"
                    >
                      <option value="slot1">Slot 1</option>
                      <option value="slot2">Slot 2</option>
                      <option value="slot3">Slot 3</option>
                    </select>
                    <button type="button" onClick={handleSave} className="rounded-lg bg-sky-600 px-3 py-1.5 font-semibold text-white hover:bg-sky-700">
                      💾 บันทึก
                    </button>
                    <button type="button" onClick={handleLoad} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700">
                      📂 โหลด
                    </button>
                    <button type="button" onClick={handleExportJson} className="rounded-lg bg-slate-700 px-2.5 py-1.5 font-semibold text-white hover:bg-slate-600">
                      ส่งออก JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="rounded-lg bg-slate-700 px-2.5 py-1.5 font-semibold text-white hover:bg-slate-600"
                    >
                      นำเข้า JSON
                    </button>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl bg-slate-100 px-3 py-2 font-semibold dark:bg-slate-800">
                    <span>💾 Auto-Save (Slot {slotId.slice(-1)})</span>
                    <input
                      type="checkbox"
                      checked={autoSaveEnabled}
                      onChange={(e) => setAutoSaveEnabled(e.target.checked)}
                      className="h-4 w-4 accent-emerald-600"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setSheetView('challenges');
                    }}
                    className="w-full rounded-xl bg-amber-500 py-2.5 font-bold text-white hover:bg-amber-600"
                  >
                    🏆 ดู Challenges & Achievements
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setSheetView('heirlooms');
                    }}
                    className="w-full rounded-xl bg-orange-500 py-2.5 font-bold text-white hover:bg-orange-600"
                  >
                    🏺 กล่องสุ่มของเก่าประจำปี (Heirlooms)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setSheetView('ventures');
                    }}
                    className="w-full rounded-xl bg-purple-600 py-2.5 font-bold text-white hover:bg-purple-700"
                  >
                    🎮 ธุรกิจ & มินิเกม
                  </button>
                  {isAlive && (
                    <button
                      type="button"
                      onClick={handleSurrender}
                      className="w-full rounded-xl bg-rose-100 py-2 font-bold text-rose-700 hover:bg-rose-200 dark:bg-rose-950/60 dark:text-rose-300"
                    >
                      🏳️ ยอมแพ้จบชีวิตนี้ (ดูสรุปสุสาน & ริบบิ้น)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowNewLife(true);
                    }}
                    className="w-full rounded-xl bg-amber-400 py-2.5 font-bold text-slate-900 hover:bg-amber-300"
                  >
                    🌱 เริ่มต้นชีวิตใหม่
                  </button>
                </div>
              </div>
            </div>
          )}

          <input ref={importInputRef} type="file" accept=".json,application/json" aria-label="นำเข้าไฟล์เซฟ JSON" onChange={handleImportJsonFile} className="hidden" />

          {showProfile && (
            <ProfileModal
              state={state}
              locationNameTH={locationNameTH}
              avatarEmoji={avatarEmoji}
              onClose={() => setShowProfile(false)}
            />
          )}
          {showGodMode && !lifeChallenge && (
            <GodModeModal
              state={state}
              onApply={handleApplyGodMode}
              onOpenNewLife={() => setShowNewLife(true)}
              onClose={() => setShowGodMode(false)}
            />
          )}
          {showTombstone && (
            <TombstoneModal
              state={state}
              heirs={heirs}
              onContinueHeir={handleContinueHeir}
              onNewLife={() => {
                setShowTombstone(false);
                setShowNewLife(true);
              }}
              onClose={() => setShowTombstone(false)}
            />
          )}
        </div>

        {specialRoleEvent && !activeEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]">
            <div
              role="dialog"
              aria-label={specialRoleEvent.titleTH}
              className={`w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-slate-900 ${
                specialRoleEvent.isTurningPoint ? 'ring-2 ring-amber-400/90' : ''
              }`}
            >
              <div
                className={`px-4 py-3 text-white ${
                  specialRoleEvent.isTurningPoint
                    ? 'bg-gradient-to-r from-amber-500 via-rose-600 to-purple-700'
                    : 'bg-gradient-to-r from-indigo-600 to-rose-600'
                }`}
              >
                <div className="text-[11px] font-bold tracking-wide text-white/95">{specialRoleEvent.badgeTH}</div>
                <h2 className="text-sm font-extrabold">{specialRoleEvent.titleTH}</h2>
              </div>
              <div className="space-y-3 p-4 text-xs text-slate-700 dark:text-slate-200">
                <p className="leading-relaxed">{specialRoleEvent.descriptionTH}</p>
                <div className="flex flex-col gap-2">
                  {specialRoleEvent.choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        const out = ch.apply(state);
                        setState(out.state);
                        autoSave(out.state, 'post_choice');
                        setSpecialRoleEvent(null);
                        setNotice(out.noticeTH);
                      }}
                      className="w-full rounded-xl bg-slate-100 px-3 py-2.5 text-left font-bold text-slate-800 transition hover:bg-indigo-600 hover:text-white dark:bg-slate-800 dark:text-slate-100"
                    >
                      {ch.labelTH}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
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
            onSelectProgram={(programId: string, funding: TuitionFundingMode, universityId?: string) => {
              const res = controller.dispatchAction(state, 'education', 'enroll_program', 0, {
                programId,
                familySupport: funding === 'family',
                applyScholarship: funding === 'loan_scholarship',
                useStudentLoan: funding === 'loan_scholarship',
                universityId,
              });
              if (res.ok) {
                setState(res.state);
                autoSave(res.state, 'player_action');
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
