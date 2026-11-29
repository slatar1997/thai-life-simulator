import {
  ActionExecutionResult,
  GameState,
  PlayerActionRequest,
  SimulationModule,
  SkillCode,
  TurnContext,
  ValidationIssue,
} from '../../domain/index.ts';
import { spendTimePoints } from '../core/index.ts';
import { advanceMedicalResidency, startMedicalResidency } from './medicalResidency.ts';
import {
  enrollInProgram,
  performSchoolAction,
  processAnnualEducationProgression,
  SchoolActionType,
} from './educationSystem.ts';
import {
  applyAnnualSkillDecay,
  executeActivity,
  practiceSkill,
} from './skillsAndActivities.ts';

export class EducationModule implements SimulationModule {
  public readonly id = 'education';

  public onYearEnd(state: GameState, ctx: TurnContext): GameState {
    let nextState = processAnnualEducationProgression(state, ctx.yearCE);
    nextState = advanceMedicalResidency(nextState, ctx.yearCE);
    nextState = applyAnnualSkillDecay(nextState, ctx.yearCE);
    return nextState;
  }

  public executePlayerAction(
    state: GameState,
    action: PlayerActionRequest,
    _ctx: TurnContext,
  ): ActionExecutionResult {
    const tp = spendTimePoints(state, action.timePointsCost);
    if (!tp.ok) {
      return { ok: false, state, errorCode: tp.errorCode, messageTH: 'แต้มเวลาไม่เพียงพอหรือไม่สามารถทำรายการได้' };
    }
    const workingState = tp.state;
    const payload = action.payload ?? {};

    switch (action.actionId) {
      case 'enroll_program': {
        const res = enrollInProgram(workingState, String(payload.programId ?? ''), {
          useStudentLoan: Boolean(payload.useStudentLoan),
          applyScholarship: Boolean(payload.applyScholarship),
          familySupport: payload.familySupport !== false,
          isTransfer: Boolean(payload.isTransfer),
          universityId: typeof payload.universityId === 'string' ? payload.universityId : undefined,
        });
        const failedState: GameState =
          res.state.events.rngCursors !== workingState.events.rngCursors ||
          res.state.events.rngRecords !== workingState.events.rngRecords
            ? {
                ...state,
                events: {
                  ...state.events,
                  rngCursors: res.state.events.rngCursors,
                  rngRecords: res.state.events.rngRecords,
                },
              }
            : state;
        return { ok: res.ok, state: res.ok ? res.state : failedState, messageTH: res.messageTH };
      }

      case 'start_medical_residency': {
        const result = startMedicalResidency(workingState, String(payload.specialtyId ?? ''), String(payload.institutionId ?? ''));
        return { ...result, state: result.ok ? result.state : state };
      }

      case 'leave_medical_residency': {
        if (!workingState.education.medicalResidency) {
          return { ok: false, state, messageTH: 'ไม่มีหลักสูตรแพทย์ประจำบ้านที่กำลังฝึก' };
        }
        return {
          ok: true,
          state: { ...workingState, education: { ...workingState.education, medicalResidency: null } },
          messageTH: 'ออกจากการฝึกแพทย์ประจำบ้านแล้ว',
        };
      }

      case 'school_action': {
        const res = performSchoolAction(
          workingState,
          payload.schoolAction as SchoolActionType,
          payload.programId ? String(payload.programId) : undefined,
          payload.clubId ? String(payload.clubId) : undefined,
        );
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'practice_skill': {
        const res = practiceSkill(
          workingState,
          payload.skillCode as SkillCode,
          payload.baseGain !== undefined ? Number(payload.baseGain) : 4,
          payload.costTHB !== undefined ? Number(payload.costTHB) : 0,
        );
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'perform_activity': {
        const res = executeActivity(workingState, String(payload.activityId ?? ''), {
          guardianConsented: Boolean(payload.guardianConsented),
          playerConsented: Boolean(payload.playerConsented),
        });
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          errorCode: res.errorCode,
          messageTH: res.messageTH,
        };
      }

      default:
        return { ok: false, state, errorCode: 'UNKNOWN_ACTION', messageTH: `ไม่รู้จักคำสั่งการศึกษา/กิจกรรม: ${action.actionId}` };
    }
  }

  public validateInvariants(state: GameState): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    if (
      state.education.currentGPA !== null &&
      (state.education.currentGPA < 0 || state.education.currentGPA > 4)
    ) {
      issues.push({
        code: 'EDU_GPA_OUT_OF_RANGE',
        severity: 'error',
        messageTH: 'เกรดเฉลี่ยสะสม (GPA) อยู่นอกช่วง [0, 4]',
        path: 'education.currentGPA',
      });
    }
    if (state.education.studentLoanBalanceTHB < 0) {
      issues.push({
        code: 'EDU_NEGATIVE_SLF_BALANCE',
        severity: 'error',
        messageTH: 'ยอดหนี้ กยศ. ติดลบ',
        path: 'education.studentLoanBalanceTHB',
      });
    }
    return issues;
  }
}
