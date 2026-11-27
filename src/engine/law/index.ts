import {
  clampStat,
  roundTHB,
  type ActionExecutionResult,
  type GameState,
  type LegalCase,
  type PlayerActionRequest,
  type SimulationModule,
  type TurnContext,
} from '../../domain/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';

export interface LawModuleResult {
  success: boolean;
  messageTH: string;
  updatedState: GameState;
}

export function processLegalPipeline(
  state: GameState,
  actionType: 'sue' | 'defend' | 'plea_bargain' | 'appeal',
): LawModuleResult {
  const prot = state.people[state.protagonistId];
  if (!prot) return { success: false, messageTH: 'ไม่พบตัวละครหลัก', updatedState: state };

  const rng = new SeededRNGEngine({ lifeId: state.meta.saveId, lifeSeed: state.meta.lifeSeed });
  const activeCases = Object.values(state.law.cases).filter(
    (c) => c.status !== 'closed' && c.status !== 'acquitted',
  );

  if (actionType === 'sue') {
    const id = `case_${state.meta.calendarYearCE}_${Object.keys(state.law.cases).length + 1}`;
    const newCase: LegalCase = {
      id,
      version: 1,
      status: 'charged_or_filed',
      startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
      endDate: null,
      ownerId: prot.id,
      caseCategory: 'civil_contract',
      titleTH: 'คดีแพ่งที่ยื่นฟ้อง',
      fineOrDamagesTHB: 0,
      sentenceMonths: 0,
      monthsServed: 0,
    };
    return {
      success: true,
      messageTH: 'ยื่นฟ้องคดีแพ่งเข้าสู่กระบวนการศาลเรียบร้อย',
      updatedState: { ...state, law: { ...state.law, cases: { ...state.law.cases, [id]: newCase } } },
    };
  }

  const target = activeCases[0];
  if (!target) {
    return { success: true, messageTH: `ไม่มีคดีค้างพิจารณา (${actionType})`, updatedState: state };
  }

  const winProb = actionType === 'defend' ? 0.55 : actionType === 'plea_bargain' ? 0.75 : 0.35;
  const { success: won } = rng.rollProbability('world', state.meta.calendarYearCE, `law_${actionType}_${target.id}`, winProb);
  const nextStatus = won ? 'acquitted' : actionType === 'plea_bargain' ? 'paroled' : 'convicted_or_liable';
  const nextCase: LegalCase = {
    ...target,
    status: nextStatus,
    endDate: won ? { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth } : target.endDate,
  };
  return {
    success: true,
    messageTH: won ? `ชนะคดี "${target.titleTH}"` : `ผลคดี "${target.titleTH}": ${nextStatus}`,
    updatedState: {
      ...state,
      law: {
        ...state.law,
        cases: { ...state.law.cases, [target.id]: nextCase },
        paroleActive: nextStatus === 'paroled' ? true : state.law.paroleActive,
      },
    },
  };
}

export function processPrisonTurn(state: GameState): LawModuleResult {
  if (!state.law.isIncarcerated) {
    return { success: true, messageTH: 'ใช้ชีวิตในเรือนจำตามตารางเวลา', updatedState: state };
  }
  const cases = { ...state.law.cases };
  let stillIncarcerated = false;
  for (const [id, c] of Object.entries(cases)) {
    if (c.status === 'serving_sentence') {
      const remaining = Math.max(0, c.sentenceMonths - 12);
      if (remaining === 0) {
        cases[id] = { ...c, sentenceMonths: 0, status: 'closed', endDate: { year: state.meta.calendarYearCE, subMonth: 12 } };
      } else {
        cases[id] = { ...c, sentenceMonths: remaining };
        stillIncarcerated = true;
      }
    }
  }
  const prot = state.people[state.protagonistId];
  const nextPeople = prot
    ? {
        ...state.people,
        [prot.id]: {
          ...prot,
          stats: { ...prot.stats, happiness: clampStat(prot.stats.happiness - (stillIncarcerated ? 4 : 0)) },
        },
      }
    : state.people;

  return {
    success: true,
    messageTH: stillIncarcerated ? 'รับโทษจำคุกต่ออีก 1 ปี' : 'พ้นโทษและกลับสู่สังคมแล้ว',
    updatedState: {
      ...state,
      people: nextPeople,
      law: { ...state.law, cases, isIncarcerated: stillIncarcerated },
    },
  };
}

export class LawModule implements SimulationModule {
  public readonly id = 'law';

  public onYearEnd(state: GameState, _ctx: TurnContext): GameState {
    return processPrisonTurn(state).updatedState;
  }

  public executePlayerAction(state: GameState, action: PlayerActionRequest, _ctx: TurnContext): ActionExecutionResult {
    if (action.actionId === 'sue' || action.actionId === 'defend' || action.actionId === 'plea_bargain' || action.actionId === 'appeal') {
      const fee = action.actionId === 'defend' || action.actionId === 'appeal' ? 2000 : 500;
      if (state.finance.cashTHB < fee) {
        return { ok: false, state, errorCode: 'INSUFFICIENT_CASH', messageTH: `ต้องใช้ค่าทนาย/ค่าธรรมเนียม ฿${fee}` };
      }
      const paid: GameState = { ...state, finance: { ...state.finance, cashTHB: roundTHB(state.finance.cashTHB - fee) } };
      const res = processLegalPipeline(paid, action.actionId);
      return { ok: res.success, state: res.updatedState, messageTH: res.messageTH };
    }
    return { ok: false, state, errorCode: 'UNSUPPORTED_LAW_ACTION', messageTH: `ไม่รองรับคำสั่ง ${action.actionId}` };
  }
}
