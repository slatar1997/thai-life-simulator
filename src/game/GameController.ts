import type { ActionExecutionResult, EventInstance, GameState, PlayerActionRequest } from '../domain/index.ts';
import { careerModule } from '../engine/career/index.ts';
import { createNewLife, SimulationModuleRegistry, TurnProcessor, type CreateNewLifeOptions, type TurnOptions, type TurnResult } from '../engine/core/index.ts';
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


export const ANNUAL_ACTION_CAPS: Record<string, number> = {
  'education:school_action': 4,
  'education:practice_skill': 4,
  'education:perform_activity': 5,
  'career:work_hard': 4,
  'meta:play_minigame': 4,
  'family:make_friend': 4,
  'family:meet_romantic_partner': 4,
  'family:interpersonal': 5,
  'family:flirt_person': 4,
  'family:romantic_intimacy': 4,
};

export function buildActionCapKey(moduleId: string, actionId: string, payload: Record<string, unknown> = {}): string | null {
  const baseKey = `${moduleId}:${actionId}`;
  if (!(baseKey in ANNUAL_ACTION_CAPS)) return null;
  if (
    baseKey === 'family:interpersonal' ||
    baseKey === 'family:flirt_person' ||
    baseKey === 'family:romantic_intimacy'
  ) {
    const tid = typeof payload.targetPersonId === 'string' ? payload.targetPersonId : '';
    return tid ? `${baseKey}:${tid}` : baseKey;
  }
  return baseKey;
}

export function getRemainingAnnualActionCount(
  state: GameState,
  moduleId: string,
  actionId: string,
  payload: Record<string, unknown> = {},
): { limit: number; used: number; remaining: number } | null {
  const baseKey = `${moduleId}:${actionId}`;
  const limit = ANNUAL_ACTION_CAPS[baseKey];
  if (limit === undefined) return null;
  const key = buildActionCapKey(moduleId, actionId, payload)!;
  const used = state.events.annualActivityCounts[key] ?? 0;
  return { limit, used, remaining: Math.max(0, limit - used) };
}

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
    _timePointsCost = 0,
    payload: Record<string, unknown> = {},
  ): ActionExecutionResult {
    const mod = this.processor.getRegistry().getOrderedModules().find((m) => m.id === moduleId);
    if (!mod?.executePlayerAction) {
      return { ok: false, state, errorCode: 'MODULE_NOT_FOUND', messageTH: `ไม่พบโมดูล ${moduleId}` };
    }
    const capInfo = getRemainingAnnualActionCount(state, moduleId, actionId, payload);
    const capKey = buildActionCapKey(moduleId, actionId, payload);
    if (capInfo && capInfo.remaining <= 0) {
      return {
        ok: false,
        state,
        errorCode: 'ANNUAL_CAP_REACHED',
        messageTH: `ทำรายการนี้ครบโควตา ${capInfo.limit} ครั้งในปีนี้แล้ว (กด +1 ปีเพื่อเริ่มปีใหม่)`,
      };
    }
    const freeState: GameState = {
      ...state,
      meta: { ...state.meta, remainingTimePoints: 12 },
    };
    const res = mod.executePlayerAction(
      freeState,
      { domain: moduleId as PlayerActionRequest['domain'], actionId, timePointsCost: 0, payload },
      { yearCE: state.meta.calendarYearCE, subMonth: state.meta.subMonth, turnId: `act_${Date.now()}`, ruleSetId: state.world.ruleSetId },
    );
    const nextCounts =
      res.ok && capKey
        ? {
            ...res.state.events.annualActivityCounts,
            [capKey]: (res.state.events.annualActivityCounts[capKey] ?? 0) + 1,
          }
        : res.state.events.annualActivityCounts;
    return {
      ...res,
      state: {
        ...res.state,
        meta: { ...res.state.meta, remainingTimePoints: 12 },
        events: { ...res.state.events, annualActivityCounts: nextCounts },
      },
    };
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
