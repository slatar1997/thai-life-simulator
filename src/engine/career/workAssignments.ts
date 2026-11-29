import { getWorkAssignment } from '../../data/careers/workAssignments.ts';
import { clampStat, type ActionExecutionResult, type GameState, type PlayerActionRequest } from '../../domain/index.ts';
import { practiceSkill } from '../education/skillsAndActivities.ts';
import {
  appendLifeLog, applyStressDelta, createCareerRng, getProtagonist, getSkillLevel,
  persistCareerRng, postFinanceLedger, updateProtagonist,
} from './careerHelpers.ts';

export const WORK_TRACK_REQUIRED_SUCCESSES = 3;

export function executeWorkAssignment(state: GameState, request: PlayerActionRequest): ActionExecutionResult {
  const person = getProtagonist(state);
  const contract = state.career.contracts[String(request.payload?.contractId ?? person.primaryContractId ?? '')];
  const assignment = contract && getWorkAssignment(contract.occupationId);
  if (!assignment || !person.isAlive || state.law.isIncarcerated || contract.employeePersonId !== person.id ||
      (contract.status !== 'active' && contract.status !== 'probation')) {
    return { ok: false, state, messageTH: 'ต้องปฏิบัติงานในสายอาชีพนี้จึงจะทำกิจกรรมได้' };
  }

  const year = state.meta.calendarYearCE;
  const progress = contract.workAssignmentProgress ?? { successes: 0 };
  const choice = request.payload?.choice;
  const save = (next: GameState, performance: number, updated: typeof progress, messageTH: string): ActionExecutionResult => {
    const contracts = {
      ...next.career.contracts,
      [contract.id]: { ...contract, currentPerformance: clampStat(performance), workAssignmentProgress: { ...updated, lastResultTH: messageTH } },
    };
    return { ok: true, state: appendLifeLog({ ...next, career: { ...next.career, contracts } }, 'career', messageTH), messageTH };
  };
  if (choice === 'specialist' || choice === 'lead') {
    if (progress.track || progress.successes < WORK_TRACK_REQUIRED_SUCCESSES) {
      return { ok: false, state, messageTH: 'ยังเลือกเส้นทางนี้ไม่ได้' };
    }
    const title = choice === 'specialist' ? assignment.specialistTH : assignment.leadTH;
    return save(state, contract.currentPerformance, { ...progress, track: choice }, `เลือกเส้นทางเติบโตสาย ${title}`);
  }

  if (choice !== 'routine' && choice !== 'careful' && choice !== 'ambitious') {
    return { ok: false, state, messageTH: 'ไม่พบตัวเลือกกิจกรรมงาน' };
  }
  const routine = choice === 'routine';
  if ((routine ? progress.lastRoutineYearCE : progress.lastScenarioYearCE) === year) {
    return { ok: false, state, messageTH: 'ทำกิจกรรมนี้ครบแล้ว ลองได้อีกในปีหน้า' };
  }

  if (routine) {
    const practiced = practiceSkill(state, assignment.skill, 3);
    const detail = practiced.ok ? ` · ${practiced.messageTH}` : '';
    return save(practiced.state, contract.currentPerformance + 3, { ...progress, lastRoutineYearCE: year },
      `${assignment.routineTH} · ผลงาน +3${detail}`);
  }

  const ambitious = choice === 'ambitious';
  const skill = getSkillLevel(state, assignment.skill);
  const probability = Math.min(0.95, (ambitious ? 0.32 : 0.62) + skill / 420 +
    contract.currentPerformance / 700 + (progress.track === 'specialist' ? 0.08 : 0));
  const rng = createCareerRng(state);
  const { success } = rng.rollProbability('outcome', year, `work-assignment-${contract.id}`, probability);
  let next = persistCareerRng(state, rng, year);
  const stress = Math.max(0, (ambitious ? 10 : 3) - (progress.track === 'lead' ? 3 : 0));
  next = updateProtagonist(next, (p) => applyStressDelta(p, stress));

  const bonus = success && ambitious && contract.payUnit !== 'non_salaried'
    ? Math.round(Math.min(8000, Math.max(300, contract.payRateTHB * 0.15))) : 0;
  if (bonus > 0) {
    next = postFinanceLedger(next, {
      accountScope: 'bank_deposit', direction: 'inflow', category: 'work_assignment_bonus',
      amountTHB: bonus, descriptionTH: 'โบนัสกิจกรรมเฉพาะอาชีพ',
      transactionId: `WORK-ASSIGNMENT-${contract.id}-${year}`,
    });
  }

  const delta = success ? (ambitious ? 12 : 7) : (ambitious ? -8 : -2);
  const option = ambitious ? assignment.ambitiousTH : assignment.carefulTH;
  const result = success ? 'สำเร็จ' : 'ผลต่ำกว่าที่คาด';
  const reward = bonus > 0 ? ` · โบนัส ฿${bonus.toLocaleString()}` : '';
  return save(next, contract.currentPerformance + delta, {
    ...progress, lastScenarioYearCE: year, successes: progress.successes + Number(success),
  }, `${option} · ${result} · ผลงาน ${delta > 0 ? '+' : ''}${delta} · เครียด +${stress}${reward}`);
}
