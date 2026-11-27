import {
  type ActionExecutionResult,
  type GameState,
  type PlayerActionRequest,
  type SimulationModule,
  type TurnContext,
  type ValidationIssue,
} from '../domain/index.ts';
import { SeededRNGEngine } from '../rng/index.ts';
import { ConsequenceEngine } from './ConsequenceEngine.ts';
import { EventChainEngine, MAX_CONCURRENT_VOLUNTARY_CHAINS } from './EventChainEngine.ts';
import { EventValidator } from './EventValidator.ts';
import { LifeMemory } from './LifeMemory.ts';

export class EventsModule implements SimulationModule {
  public readonly id = 'events';
  private consequenceEngine: ConsequenceEngine;
  private validator: EventValidator;

  constructor(consequenceEngine?: ConsequenceEngine, validator?: EventValidator) {
    this.consequenceEngine = consequenceEngine ?? new ConsequenceEngine();
    this.validator = validator ?? new EventValidator();
  }

  public onSubMonthTick(state: GameState, ctx: TurnContext, month: number): GameState {
    return this.consequenceEngine.processDueDelayedConsequences(state, ctx.yearCE, month);
  }

  public onYearEnd(state: GameState, ctx: TurnContext): GameState {
    let nextState = this.consequenceEngine.processDueDelayedConsequences(state, ctx.yearCE);
    nextState = this.consequenceEngine.applyAnnualIndirectConsequences(nextState, ctx.yearCE);
    nextState = EventChainEngine.validateAndAdvanceChains(nextState, ctx.yearCE).state;
    nextState = LifeMemory.archiveStaleShortTermMemories(nextState, ctx.yearCE);
    return nextState;
  }

  public executePlayerAction(
    state: GameState,
    action: PlayerActionRequest,
    _ctx: TurnContext,
  ): ActionExecutionResult {
    if (action.actionId !== 'events:resolve_choice') {
      return {
        ok: false,
        state,
        errorCode: 'UNSUPPORTED_EVENT_ACTION',
        messageTH: `ไม่รองรับคำสั่ง ${action.actionId}`,
      };
    }

    const eventInstanceId = typeof action.payload?.eventInstanceId === 'string' ? action.payload.eventInstanceId : '';
    const choiceId = typeof action.payload?.choiceId === 'string' ? action.payload.choiceId : '';
    const ev = state.events.instances[eventInstanceId];
    if (!ev) {
      return { ok: false, state, errorCode: 'EVENT_NOT_FOUND', messageTH: 'ไม่พบเหตุการณ์ที่ระบุ' };
    }

    const preApplyCheck = this.validator.validate(state, ev, 'pre_apply', { selectedChoiceId: choiceId });
    if (!preApplyCheck.valid) {
      return {
        ok: false,
        state,
        errorCode: preApplyCheck.errors[0]?.code ?? 'VALIDATION_FAILED',
        messageTH: preApplyCheck.errors[0]?.messageTH ?? 'เหตุการณ์ไม่ผ่านการตรวจสอบก่อนใช้งาน',
      };
    }

    const choice = ev.choices.find((c) => c.id === choiceId)!;
    const rng = SeededRNGEngine.fromSerialized({
      lifeId: state.meta.saveId,
      lifeSeed: state.meta.lifeSeed,
      rngVersion: 'tls-rng-v1',
      ruleSetVersion: state.world.ruleSetId,
      streamCursors: state.events.rngCursors,
      records: state.events.rngRecords,
    });

    const outcomeRes = rng.selectWeighted(
      'outcome',
      state.meta.calendarYearCE,
      `${eventInstanceId}:${choiceId}`,
      choice.outcomes.map((o) => ({ item: o, eligible: true, baseWeight: o.weight || 1 })),
    );
    const outcome = outcomeRes.selected ?? choice.outcomes[0]!;

    const bundleRes = this.consequenceEngine.executeAtomicBundle(state, {
      eventInstanceId,
      choiceId,
      effects: outcome.effects,
      fromUntrustedSource: ev.source === 'ai_generated',
    });

    if (!bundleRes.ok) {
      return {
        ok: false,
        state: bundleRes.state,
        errorCode: bundleRes.errorCode,
        messageTH: bundleRes.messageTH,
      };
    }

    const serialized = rng.serialize(10, bundleRes.state.meta.calendarYearCE);
    const nextState: GameState = {
      ...bundleRes.state,
      events: {
        ...bundleRes.state.events,
        instances: {
          ...bundleRes.state.events.instances,
          [eventInstanceId]: {
            ...ev,
            status: 'completed',
            selectedChoiceId: choiceId,
            resolvedOutcomeId: outcome.id,
            rngRecordIds: [...ev.rngRecordIds, outcomeRes.record.id],
          },
        },
        rngRecords: serialized.records,
        rngCursors: serialized.streamCursors,
      },
    };

    return {
      ok: true,
      state: nextState,
      appliedEffects: outcome.effects,
      messageTH: outcome.narrativeTH,
    };
  }

  public validateInvariants(state: GameState): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const activeVoluntary = EventChainEngine.getActiveVoluntaryChains(state);
    if (activeVoluntary.length > MAX_CONCURRENT_VOLUNTARY_CHAINS) {
      issues.push({
        code: 'VOLUNTARY_CHAIN_CAP_EXCEEDED',
        severity: 'error',
        messageTH: `จำนวน EventChain อิสระเกิน ${MAX_CONCURRENT_VOLUNTARY_CHAINS} เรื่อง`,
        path: 'events.chains',
      });
    }

    const awaitingCount = Object.values(state.events.instances).filter(
      (ev) => ev.status === 'displayed' || ev.status === 'awaiting_choice',
    ).length;
    if (awaitingCount > 1) {
      issues.push({
        code: 'MULTIPLE_ACTIVE_MODALS',
        severity: 'error',
        messageTH: 'พบเหตุการณ์ที่รอการตัดสินใจพร้อมกันมากกว่า 1 รายการ (ละเมิด Single-Modal Lock)',
        path: 'events.instances',
      });
    }

    return issues;
  }
}
