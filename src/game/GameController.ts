import type { ActionExecutionResult, EventInstance, GameState, PlayerActionRequest } from '../domain/index.ts';
import { careerModule } from '../engine/career/index.ts';
import { createNewLife, SimulationModuleRegistry, spendTimePoints, TurnProcessor, type CreateNewLifeOptions, type TurnOptions, type TurnResult } from '../engine/core/index.ts';
import { EducationModule } from '../engine/education/index.ts';
import { FamilyModule } from '../engine/family/index.ts';
import { FinanceModule } from '../engine/finance/index.ts';
import { HealthModule } from '../engine/health/index.ts';
import { getEligibleLivingHeirs, LegacyModule, takeoverAsLivingHeir } from '../engine/legacy/index.ts';
import { LawModule } from '../engine/law/index.ts';
import { MetaModule } from '../engine/meta/index.ts';
import { specialCareersModule } from '../engine/specialCareers/index.ts';
import { VenturesModule } from '../engine/ventures/index.ts';
import { WorldModule } from '../engine/world/index.ts';
import { AIGateway } from '../ai/index.ts';
import { ConsequenceEngine, EventDirector, EventsModule, LifeMemory } from '../events/index.ts';

export interface StepResult {
  ok: boolean;
  state: GameState;
  status: TurnResult['status'];
  activeEvent: EventInstance | null;
  errorCode?: string;
  outcomeNarrativeTH?: string;
}

/**
 * Single integration layer between the engine modules and the UI/tests.
 * Wires the full event catalog (EventDirector), the effect registry (ConsequenceEngine)
 * and every implemented simulation module into one TurnProcessor.
 */
export class GameController {
  private processor: TurnProcessor;
  private director = new EventDirector();
  private consequences = new ConsequenceEngine();
  private aiGateway = new AIGateway();
  private options: TurnOptions;

  constructor() {
    const registry = new SimulationModuleRegistry();
    registry.register(new WorldModule());
    registry.register(new EducationModule());
    registry.register(careerModule);
    registry.register(new FinanceModule());
    registry.register(new FamilyModule());
    registry.register(new HealthModule());
    registry.register(specialCareersModule);
    registry.register(new VenturesModule());
    registry.register(new LawModule());
    registry.register(new LegacyModule());
    registry.register(new MetaModule());
    registry.register(new EventsModule());
    this.processor = new TurnProcessor(registry);
    this.options = {
      generateAnnualEventsWithState: (state, ctx) => this.director.generateAnnualEvents(state, ctx.yearCE),
      revalidateQueuedEvent: (state, ev) => this.director.revalidateQueuedEvent(state, ev),
      applyOutcomeEffects: (state, p) => {
        const res = this.consequences.executeAtomicBundle(state, {
          eventInstanceId: p.eventInstanceId,
          choiceId: p.choiceId,
          effects: p.effects,
          fromUntrustedSource: p.source === 'ai_generated',
        });
        return { ok: res.ok, state: res.state, messageTH: res.messageTH };
      },
    };
  }

  public newGame(options: CreateNewLifeOptions = {}): GameState {
    return createNewLife(options);
  }

  public getEligibleHeirs(state: GameState) {
    return getEligibleLivingHeirs(state);
  }

  public continueAsHeir(state: GameState, heirId: string): { ok: boolean; state: GameState; messageTH: string } {
    return takeoverAsLivingHeir(state, heirId);
  }

  public nextYear(state: GameState): StepResult {
    return this.wrap(this.processor.startAnnualTurn(state, this.options));
  }

  public resumeTurn(state: GameState): StepResult {
    return this.wrap(this.processor.resumeInterruptedTurn(state, this.options));
  }

  public choose(state: GameState, eventId: string, choiceId: string): StepResult {
    const res = this.processor.resolveEventChoice(state, eventId, choiceId, this.options);
    if (res.ok) {
      const ev = res.state.events.instances[eventId];
      if (ev) {
        const withMemory = LifeMemory.recordMemory(res.state, {
          category: 'event',
          summaryTH: ev.titleTH,
          emotionalImpact: ev.rarity === 'common' ? 3 : 6,
        });
        return this.wrap({ ...res, state: withMemory });
      }
    }
    return this.wrap(res);
  }

  public async tryGenerateAiEvent(state: GameState) {
    return this.aiGateway.generateEventOrFallback(state);
  }

  public dispatchAction(
    state: GameState,
    moduleId: string,
    actionId: string,
    timePointsCost = 0,
    payload: Record<string, unknown> = {},
  ): ActionExecutionResult {
    const mod = this.processor.getRegistry().getOrderedModules().find((m) => m.id === moduleId);
    if (!mod?.executePlayerAction) {
      return { ok: false, state, errorCode: 'MODULE_NOT_FOUND', messageTH: `ไม่พบโมดูล ${moduleId}` };
    }
    if (timePointsCost > 0 && state.meta.remainingTimePoints < timePointsCost) {
      return { ok: false, state, errorCode: 'INSUFFICIENT_TIME_POINTS', messageTH: `แต้มเวลาไม่เพียงพอ (ต้องการ ${timePointsCost} AP)` };
    }
    const res = mod.executePlayerAction(
      state,
      { domain: moduleId as PlayerActionRequest['domain'], actionId, timePointsCost, payload },
      { yearCE: state.meta.calendarYearCE, subMonth: state.meta.subMonth, turnId: `act_${Date.now()}`, ruleSetId: state.world.ruleSetId },
    );
    if (res.ok && timePointsCost > 0 && res.state.meta.remainingTimePoints === state.meta.remainingTimePoints) {
      const tp = spendTimePoints(res.state, timePointsCost);
      if (tp.ok) return { ...res, state: tp.state };
    }
    return res;
  }

  private wrap(r: TurnResult): StepResult {
    return {
      ok: r.ok,
      state: r.state,
      status: r.status,
      activeEvent: r.activeEvent ?? null,
      errorCode: r.errorCode,
      outcomeNarrativeTH: r.outcomeNarrativeTH,
    };
  }
}
