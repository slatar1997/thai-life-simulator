import {
  ActionExecutionResult,
  GameState,
  PlayerActionRequest,
  SimulationModule,
  TurnContext,
  ValidationIssue,
} from '../../domain/index.ts';
import { spendTimePoints } from '../core/index.ts';
import {
  pruneDistantHistoricalNPCs,
  takeoverAsLivingHeir,
  validateFamilyDAG,
} from './dynastyAndHeir.ts';
import {
  createOrUpdateWill,
  settleDeceasedEstate,
} from './estateAndWills.ts';

export class LegacyModule implements SimulationModule {
  public readonly id = 'legacy';

  public onYearEnd(state: GameState, ctx: TurnContext): GameState {
    const protagonist = state.people[state.protagonistId];
    if (!protagonist) return state;

    if (!protagonist.isAlive) {
      return settleDeceasedEstate(state, ctx.yearCE, state.meta.subMonth);
    }

    return pruneDistantHistoricalNPCs(state, 3);
  }

  public executePlayerAction(
    state: GameState,
    action: PlayerActionRequest,
    _ctx: TurnContext,
  ): ActionExecutionResult {
    const payload = action.payload ?? {};

    // Heir takeover is allowed after protagonist death (does not spend living protagonist AP)
    if (action.actionId === 'takeover_heir') {
      const res = takeoverAsLivingHeir(state, String(payload.heirId ?? ''));
      return {
        ok: res.ok,
        state: res.ok ? res.state : state,
        messageTH: res.messageTH,
      };
    }

    const tp = spendTimePoints(state, action.timePointsCost);
    if (!tp.ok) {
      return { ok: false, state, errorCode: tp.errorCode, messageTH: 'แต้มเวลาไม่เพียงพอหรือไม่สามารถทำรายการได้' };
    }
    const workingState = tp.state;

    switch (action.actionId) {
      case 'write_will': {
        const res = createOrUpdateWill(
          workingState,
          (payload.beneficiaryShares as Record<string, number>) ?? {},
          payload.charityShare !== undefined ? Number(payload.charityShare) : 0,
        );
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          messageTH: res.messageTH,
        };
      }

      default:
        return { ok: false, state, errorCode: 'UNKNOWN_ACTION', messageTH: `ไม่รู้จักคำสั่งมรดก/ตระกูล: ${action.actionId}` };
    }
  }

  public validateInvariants(state: GameState): ValidationIssue[] {
    return validateFamilyDAG(state.people);
  }
}
