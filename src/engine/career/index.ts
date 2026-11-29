import {
  WorkplaceActionTypeSchema,
  type ActionExecutionResult,
  type GameState,
  type PlayerActionRequest,
  type SimulationModule,
  type TurnContext,
  type ValidationIssue,
  type WorkplaceActionType,
} from '../../domain/index.ts';
import { getOccupationById, getRankById } from '../../data/careers/index.ts';
import { expireOutdatedLicenses, issueOrRenewLicense, logFlightHoursAndCheck } from './licensedProfessions.ts';
import {
  acceptJobOffer,
  advanceApplicationStage,
  applyToOccupation,
  applyToVacancy,
  generateAnnualVacancies,
  negotiateJobOffer,
  withdrawOrDeclineOffer,
} from './laborMarket.ts';
import { resolveConscriptionChoice, type LawfulConscriptionChoice } from './militaryPoliceRescue.ts';
import {
  processCivilServiceRosterCall,
  retireCivilServant,
  takeCivilServiceExamAndWaitlist,
} from './civilService.ts';
import {
  executeWorkplaceAction,
  processCareerYearEnd,
  startPartTimeContract,
} from './workplace.ts';

import { executeWorkAssignment } from './workAssignments.ts';

export * from './careerHelpers.ts';
export * from './laborMarket.ts';
export * from './workplace.ts';
export * from './civilService.ts';
export * from './militaryPoliceRescue.ts';
export * from './licensedProfessions.ts';

export const careerModule: SimulationModule = {
  id: 'career',

  onSubMonthTick(state: GameState, ctx: TurnContext, month: number): GameState {
    let nextState = state;
    if (month === 1) {
      nextState = expireOutdatedLicenses(nextState);
      nextState = generateAnnualVacancies(nextState);
    }

    // Decrement probation months on active probation contracts
    let contractsChanged = false;
    const updatedContracts = { ...nextState.career.contracts };
    for (const [cid, c] of Object.entries(updatedContracts)) {
      if (c.status === 'probation' && c.probationMonthsLeft > 0) {
        const left = c.probationMonthsLeft - 1;
        updatedContracts[cid] = {
          ...c,
          probationMonthsLeft: left,
          status: left === 0 ? 'active' : 'probation',
        };
        contractsChanged = true;
      }
    }

    if (contractsChanged) {
      nextState = {
        ...nextState,
        career: {
          ...nextState.career,
          contracts: updatedContracts,
        },
        meta: {
          ...nextState.meta,
          subMonth: month,
        },
      };
    }

    void ctx;
    return nextState;
  },

  onYearEnd(state: GameState, _ctx: TurnContext): GameState {
    return processCareerYearEnd(state);
  },

  executePlayerAction(
    state: GameState,
    action: PlayerActionRequest,
    _ctx: TurnContext,
  ): ActionExecutionResult {
    const payload = action.payload ?? {};

    if (action.actionId === 'apply_vacancy') {
      const vacancyId = String(payload.vacancyId ?? '');
      const res = applyToVacancy(state, vacancyId);
      return {
        ok: res.ok,
        state: res.state,
        errorCode: res.errorCode,
        messageTH: res.messageTH ?? 'ส่งใบสมัครงานเรียบร้อย',
      };
    }

    if (action.actionId === 'apply_occupation') {
      const occupationId = String(payload.occupationId ?? '');
      const res = applyToOccupation(state, occupationId);
      return {
        ok: res.ok,
        state: res.state,
        errorCode: res.errorCode,
        messageTH: res.messageTH ?? 'ส่งใบสมัครงานเรียบร้อย',
      };
    }

    if (action.actionId === 'advance_application') {
      const applicationId = String(payload.applicationId ?? '');
      const expYears = Number(payload.relevantExperienceYears ?? 0);
      const res = advanceApplicationStage(state, applicationId, expYears);
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'negotiate_offer') {
      const applicationId = String(payload.applicationId ?? '');
      const pct = Number(payload.requestedIncreasePct ?? 10);
      const res = negotiateJobOffer(state, applicationId, pct);
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'accept_offer') {
      const applicationId = String(payload.applicationId ?? '');
      const res = acceptJobOffer(state, applicationId);
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'withdraw_application') {
      const applicationId = String(payload.applicationId ?? '');
      return { ok: true, state: withdrawOrDeclineOffer(state, applicationId), messageTH: 'ถอนใบสมัครแล้ว' };
    }

    if (action.actionId === 'start_part_time') {
      const partTimeJobId = String(payload.partTimeJobId ?? '');
      return startPartTimeContract(state, partTimeJobId);
    }

    if (action.actionId === 'work_assignment') return executeWorkAssignment(state, action);

    if (action.actionId === 'work_normal') {
      return executeWorkplaceAction(state, 'work_normal', action);
    }

    const parsedWp = WorkplaceActionTypeSchema.safeParse(action.actionId);
    if (parsedWp.success) {
      return executeWorkplaceAction(state, parsedWp.data as WorkplaceActionType, action);
    }

    if (action.actionId === 'civil_service_exam') {
      const vacancyId = String(payload.vacancyId ?? '');
      const studyHours = Number(payload.studyHoursPrepared ?? 40);
      const res = takeCivilServiceExamAndWaitlist(state, vacancyId, studyHours);
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'civil_service_roster_call') {
      const applicationId = String(payload.applicationId ?? '');
      const openQuotaCount = Number(payload.openQuotaCount ?? 10);
      const res = processCivilServiceRosterCall(state, applicationId, openQuotaCount);
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'civil_service_retire') {
      const contractId = String(payload.contractId ?? '');
      const res = retireCivilServant(state, contractId);
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'resolve_conscription') {
      const choice = String(payload.choice ?? 'lottery_draw') as LawfulConscriptionChoice;
      const hasRotc = Boolean(payload.hasCompletedRotc ?? false);
      const res = resolveConscriptionChoice(state, choice, hasRotc);
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'issue_or_renew_license') {
      const licenseCode = String(payload.licenseCode ?? '');
      const examScore = payload.examScore !== undefined ? Number(payload.examScore) : undefined;
      const res = issueOrRenewLicense(state, licenseCode, examScore);
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    if (action.actionId === 'log_flight_hours') {
      const hours = Number(payload.hours ?? 10);
      const simPassed = payload.simulatorPassed !== false;
      const res = logFlightHoursAndCheck(state, hours, simPassed);
      return { ok: res.ok, state: res.state, messageTH: res.messageTH };
    }

    return {
      ok: false,
      state,
      errorCode: 'UNKNOWN_CAREER_ACTION',
      messageTH: `ไม่รู้จักคำสั่งอาชีพ ${action.actionId}`,
    };
  },

  validateInvariants(state: GameState): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const person = state.people[state.protagonistId];
    if (!person) return issues;

    let activePrimaryCount = 0;
    let totalCommittedTP = 0;

    for (const [cid, contract] of Object.entries(state.career.contracts)) {
      if (contract.status === 'active' || contract.status === 'probation') {
        if (contract.slotType === 'primary') activePrimaryCount += 1;
        totalCommittedTP += contract.annualTimePointsCommitted;

        if (contract.rankId) {
          const rank = getRankById(contract.rankId);
          if (!rank) {
            issues.push({
              code: 'INVALID_CONTRACT_RANK',
              severity: 'error',
              messageTH: `สัญญา ${cid} อ้างอิง Rank ${contract.rankId} ที่ไม่มีอยู่จริง`,
              path: `career.contracts.${cid}.rankId`,
            });
          } else if (rank.occupationId !== contract.occupationId) {
            issues.push({
              code: 'RANK_OCCUPATION_MISMATCH',
              severity: 'error',
              messageTH: `Rank ${contract.rankId} ไม่ตรงกับอาชีพ ${contract.occupationId}`,
              path: `career.contracts.${cid}`,
            });
          }
        }

        if (contract.occupationId.startsWith('C')) {
          const occ = getOccupationById(contract.occupationId);
          if (!occ) {
            issues.push({
              code: 'INVALID_OCCUPATION_ID',
              severity: 'error',
              messageTH: `ไม่พบอาชีพ ${contract.occupationId} ในแค็ตตาล็อก`,
              path: `career.contracts.${cid}.occupationId`,
            });
          }
        }
      }
    }

    if (activePrimaryCount > 1) {
      issues.push({
        code: 'MULTIPLE_PRIMARY_CONTRACTS',
        severity: 'error',
        messageTH: 'มีสัญญาจ้างงานหลัก (primary) ที่กำลังทำงานเกิน 1 สัญญาพร้อมกัน',
        path: 'career.contracts',
      });
    }

    if (totalCommittedTP > 12) {
      issues.push({
        code: 'TIME_POINTS_OVERCOMMITTED',
        severity: 'warning',
        messageTH: `สัดส่วนเวลาทำงานรวม (${totalCommittedTP}) เกินโควตา 12 Time Points/ปี`,
        path: 'career.contracts',
      });
    }

    return issues;
  },
};
