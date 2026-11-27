import {
  ActionExecutionResult,
  GameState,
  HospitalTier,
  PlayerActionRequest,
  SimulationModule,
  TurnContext,
  ValidationIssue,
} from '../../domain/index.ts';
import { spendTimePoints } from '../core/index.ts';
import {
  attendMentalHealthTherapy,
  grantDisabilityAccommodation,
  performMedicalCheckup,
  processAnnualHealthProgression,
  startOrRunTreatment,
} from './healthSystem.ts';
import { evaluateAnnualMortality } from './mortality.ts';

export class HealthModule implements SimulationModule {
  public readonly id = 'health';

  public onYearEnd(state: GameState, ctx: TurnContext): GameState {
    const protagonist = state.people[state.protagonistId];
    if (!protagonist || !protagonist.isAlive) return state;

    let nextState = processAnnualHealthProgression(state, ctx.yearCE);
    nextState = evaluateAnnualMortality(nextState, ctx.yearCE, state.meta.subMonth);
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
      case 'medical_checkup': {
        const res = performMedicalCheckup(
          workingState,
          payload.hospitalTier as HospitalTier | undefined,
        );
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          messageTH: res.messageTH,
        };
      }

      case 'start_treatment': {
        const res = startOrRunTreatment(
          workingState,
          String(payload.conditionId ?? ''),
          payload.hospitalTier as HospitalTier | undefined,
        );
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          messageTH: res.messageTH,
        };
      }

      case 'mental_health_therapy': {
        const res = attendMentalHealthTherapy(workingState);
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          messageTH: res.messageTH,
        };
      }

      case 'grant_disability_accommodation': {
        const res = grantDisabilityAccommodation(workingState, String(payload.disabilityCode ?? ''));
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          messageTH: res.messageTH,
        };
      }

      default:
        return { ok: false, state, errorCode: 'UNKNOWN_ACTION', messageTH: `ไม่รู้จักคำสั่งสุขภาพ: ${action.actionId}` };
    }
  }

  public validateInvariants(state: GameState): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    if (state.health.mentalHealthScore < 0 || state.health.mentalHealthScore > 100) {
      issues.push({
        code: 'HEALTH_MENTAL_OUT_OF_RANGE',
        severity: 'error',
        messageTH: 'ค่าสุขภาพจิตอยู่นอกช่วง [0, 100]',
        path: 'health.mentalHealthScore',
      });
    }
    for (const cond of Object.values(state.health.conditions)) {
      if (cond.status === 'latent_undiagnosed' && cond.isDiagnosedByDoctor) {
        issues.push({
          code: 'HEALTH_LATENT_DIAGNOSED_CONFLICT',
          severity: 'error',
          messageTH: `ภาวะสุขภาพ ${cond.id} เป็น latent_undiagnosed แต่ถูกระบุว่าวินิจฉัยแล้ว`,
          path: `health.conditions.${cond.id}`,
        });
      }
    }
    return issues;
  }
}
