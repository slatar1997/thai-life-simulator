import {
  clampStat,
  EffectDescriptor,
  EventInstance,
  GameState,
  getLifeStageFromAge,
  roundTHB,
  SimulationModule,
  TurnContext,
  TurnLockState,
} from '../../domain/index.ts';
import { EventChainEngine } from '../../events/EventChainEngine.ts';
import { SeededRNGEngine } from '../../rng/index.ts';
import { DEFAULT_ANNUAL_TIME_POINTS, SUB_MONTHS_PER_YEAR } from './calendar.ts';

export const CANONICAL_MODULE_ORDER = [
  'world',
  'education',
  'career',
  'specialCareers',
  'ventures',
  'finance',
  'family',
  'health',
  'law',
  'legacy',
  'meta',
] as const;

export class SimulationModuleRegistry {
  private modules = new Map<string, SimulationModule>();

  public register(mod: SimulationModule): void {
    this.modules.set(mod.id, mod);
  }

  public getOrderedModules(): SimulationModule[] {
    const ordered: SimulationModule[] = [];
    const seen = new Set<string>();
    for (const id of CANONICAL_MODULE_ORDER) {
      const m = this.modules.get(id);
      if (m) {
        ordered.push(m);
        seen.add(id);
      }
    }
    for (const [id, m] of this.modules.entries()) {
      if (!seen.has(id)) ordered.push(m);
    }
    return ordered;
  }
}

export class CoreAgingAndVitalityModule implements SimulationModule {
  public readonly id = 'health';

  public onYearEnd(state: GameState, ctx: TurnContext): GameState {
    const protagonist = state.people[state.protagonistId];
    if (!protagonist || !protagonist.isAlive) return state;

    // Energy recovers at year-end; lifeSatisfaction updates
    const newEnergy = clampStat(protagonist.secondaryStats.energy + 25);
    const newLifeSat = clampStat(
      Math.round(
        0.5 * protagonist.stats.happiness +
          0.3 * protagonist.stats.health +
          0.2 * (100 - protagonist.secondaryStats.stress),
      ),
    );

    let updatedProtagonist = {
      ...protagonist,
      secondaryStats: {
        ...protagonist.secondaryStats,
        energy: newEnergy,
        lifeSatisfaction: newLifeSat,
      },
    };

    // Probabilistic natural mortality check at advanced age (never instant death from 0 health alone)
    if (protagonist.age >= 75) {
      const rng = SeededRNGEngine.fromSerialized({
        lifeId: state.meta.saveId,
        lifeSeed: state.meta.lifeSeed,
        rngVersion: 'tls-rng-v1',
        ruleSetVersion: state.world.ruleSetId,
        streamCursors: state.events.rngCursors,
        records: state.events.rngRecords,
      });

      const ageFactor = Math.max(0, (protagonist.age - 74) * 0.015);
      const lowHealthPenalty = protagonist.stats.health < 20 ? 0.08 : 0;
      const hazard = Math.min(0.85, ageFactor + lowHealthPenalty);
      const { success: died } = rng.rollProbability(
        'health',
        ctx.yearCE,
        `natural_mortality_${protagonist.age}`,
        hazard,
      );

      const serialized = rng.serialize(10, ctx.yearCE);
      if (died) {
        updatedProtagonist = {
          ...updatedProtagonist,
          status: 'deceased',
          isAlive: false,
          endDate: { year: ctx.yearCE, subMonth: state.meta.subMonth },
          deathCauseTH: 'ชราภาพตามธรรมชาติ',
        };
        return {
          ...state,
          people: {
            ...state.people,
            [updatedProtagonist.id]: updatedProtagonist,
          },
          events: {
            ...state.events,
            rngRecords: serialized.records,
            rngCursors: serialized.streamCursors,
          },
          dynasty: {
            ...state.dynasty,
            lifeLog: [
              ...state.dynasty.lifeLog,
              {
                id: `log_death_${ctx.yearCE}`,
                yearCE: ctx.yearCE,
                subMonth: state.meta.subMonth,
                age: updatedProtagonist.age,
                category: 'death',
                textTH: `${updatedProtagonist.firstNameTH} ถึงแก่กรรมด้วยวัย ${updatedProtagonist.age} ปี (ชราภาพตามธรรมชาติ)`,
              },
            ],
          },
        };
      }

      return {
        ...state,
        people: {
          ...state.people,
          [updatedProtagonist.id]: updatedProtagonist,
        },
        events: {
          ...state.events,
          rngRecords: serialized.records,
          rngCursors: serialized.streamCursors,
        },
      };
    }

    return {
      ...state,
      people: {
        ...state.people,
        [updatedProtagonist.id]: updatedProtagonist,
      },
    };
  }
}

export interface TurnResult {
  ok: boolean;
  state: GameState;
  status: 'completed' | 'awaiting_event_choice' | 'awaiting_ai' | 'life_ended' | 'rejected';
  errorCode?:
    | 'TURN_LOCKED'
    | 'PENDING_EVENT'
    | 'PROTAGONIST_DECEASED'
    | 'EVENT_NOT_FOUND'
    | 'EVENT_NOT_AWAITING_CHOICE'
    | 'CHOICE_NOT_FOUND'
    | 'EFFECT_REJECTED';
  activeEvent?: EventInstance | null;
  outcomeNarrativeTH?: string;
}

export interface TurnOptions {
  buildAnnualEvents?: (state: GameState, ctx: TurnContext) => EventInstance[];
  generateAnnualEventsWithState?: (
    state: GameState,
    ctx: TurnContext,
  ) => { state: GameState; queuedEvents: EventInstance[] };
  revalidateQueuedEvent?: (state: GameState, event: EventInstance) => boolean;
  offlineFallbackForAi?: (state: GameState, lock: TurnLockState) => EventInstance;
  /**
   * Applies chosen-outcome effects through the full ActionEffectRegistry/ConsequenceEngine
   * (ledger, skills, health, delayed consequences). Falls back to baseline stat-only effects.
   */
  applyOutcomeEffects?: (
    state: GameState,
    params: { eventInstanceId: string; choiceId: string; effects: readonly EffectDescriptor[]; source: EventInstance['source'] },
  ) => { ok: boolean; state: GameState; messageTH?: string };
}

function applyBaselineEffect(state: GameState, eff: EffectDescriptor): GameState {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist) return state;

  if (eff.domain === 'stat' && eff.targetId && eff.amount !== undefined) {
    const key = eff.targetId;
    if (key === 'happiness' || key === 'health' || key === 'smarts' || key === 'looks') {
      return {
        ...state,
        people: {
          ...state.people,
          [protagonist.id]: {
            ...protagonist,
            stats: {
              ...protagonist.stats,
              [key]: clampStat(protagonist.stats[key] + eff.amount),
            },
          },
        },
      };
    }
    if (
      key === 'stress' ||
      key === 'energy' ||
      key === 'fitness' ||
      key === 'conduct' ||
      key === 'fame' ||
      key === 'lifeSatisfaction'
    ) {
      return {
        ...state,
        people: {
          ...state.people,
          [protagonist.id]: {
            ...protagonist,
            secondaryStats: {
              ...protagonist.secondaryStats,
              [key]: clampStat(protagonist.secondaryStats[key] + eff.amount),
            },
          },
        },
      };
    }
  }

  if (eff.domain === 'finance' && eff.amount !== undefined) {
    if (eff.amount < 0) {
      const cost = Math.abs(eff.amount);
      const fromBank = roundTHB(Math.min(Math.max(0, state.finance.bankBalanceTHB), cost));
      const fromCash = roundTHB(cost - fromBank);
      return {
        ...state,
        finance: {
          ...state.finance,
          bankBalanceTHB: roundTHB(state.finance.bankBalanceTHB - fromBank),
          cashTHB: roundTHB(state.finance.cashTHB - fromCash),
        },
      };
    }
    const newCash = roundTHB(state.finance.cashTHB + eff.amount);
    return {
      ...state,
      finance: {
        ...state.finance,
        cashTHB: newCash,
      },
    };
  }

  return state;
}

function cancelRemainingEventsOnDeath(state: GameState, reason: string): GameState {
  const updatedInstances: Record<string, EventInstance> = {};
  for (const [id, ev] of Object.entries(state.events.instances)) {
    if (ev.status === 'queued' || ev.status === 'displayed' || ev.status === 'awaiting_choice') {
      updatedInstances[id] = {
        ...ev,
        status: 'cancelled',
        cancelReason: reason,
      };
    } else {
      updatedInstances[id] = ev;
    }
  }
  return {
    ...state,
    events: {
      ...state.events,
      instances: updatedInstances,
    },
  };
}

export class TurnProcessor {
  private registry: SimulationModuleRegistry;

  constructor(registry?: SimulationModuleRegistry) {
    this.registry = registry ?? new SimulationModuleRegistry();
    if (!registry) {
      this.registry.register(new CoreAgingAndVitalityModule());
    }
  }

  public getRegistry(): SimulationModuleRegistry {
    return this.registry;
  }

  public startAnnualTurn(state: GameState, options?: TurnOptions): TurnResult {
    const protagonist = state.people[state.protagonistId];
    if (!protagonist || !protagonist.isAlive) {
      return {
        ok: false,
        state,
        status: 'rejected',
        errorCode: 'PROTAGONIST_DECEASED',
      };
    }
    if (state.meta.turnLock !== null) {
      return {
        ok: false,
        state,
        status: 'rejected',
        errorCode: 'TURN_LOCKED',
      };
    }
    const hasPendingEvent = Object.values(state.events.instances).some(
      (ev) => ev.status === 'displayed' || ev.status === 'awaiting_choice' || ev.status === 'processing',
    );
    if (hasPendingEvent) {
      return {
        ok: false,
        state,
        status: 'rejected',
        errorCode: 'PENDING_EVENT',
      };
    }

    const targetYearCE = state.meta.calendarYearCE + 1;
    const turnId = `${state.meta.saveId}:turn:${targetYearCE}:${state.meta.generationIndex}`;

    // Step 1 & 2: Acquire TurnLock, advance year & ages, reset annual activity counts
    const updatedPeople: GameState['people'] = {};
    for (const [pid, person] of Object.entries(state.people)) {
      if (person.isAlive) {
        const nextAge = targetYearCE - person.birthYearCE;
        updatedPeople[pid] = {
          ...person,
          age: nextAge,
          lifeStage: getLifeStageFromAge(nextAge),
        };
      } else {
        updatedPeople[pid] = person;
      }
    }

    const nextState: GameState = {
      ...state,
      meta: {
        ...state.meta,
        calendarYearCE: targetYearCE,
        subMonth: 1,
        remainingTimePoints: DEFAULT_ANNUAL_TIME_POINTS,
        turnLock: {
          turnId,
          targetYearCE,
          phase: 'running_submonths',
          completedSubMonth: 0,
          completedModuleSteps: [],
          activeEventInstanceId: null,
          queuedEventInstanceIds: [],
          startedAtISO: new Date().toISOString(),
        },
      },
      people: updatedPeople,
      events: {
        ...state.events,
        annualActivityCounts: {},
      },
    };

    return this.continueTurnFromSubMonths(nextState, options);
  }

  private continueTurnFromSubMonths(state: GameState, options?: TurnOptions): TurnResult {
    let nextState = state;
    const lock = nextState.meta.turnLock;
    if (!lock) {
      return { ok: true, state: nextState, status: 'completed' };
    }

    const modules = this.registry.getOrderedModules();
    const startMonth = lock.completedSubMonth + 1;

    // Step 3: 12 Sub-Month Loop
    for (let month = startMonth; month <= SUB_MONTHS_PER_YEAR; month += 1) {
      const prot = nextState.people[nextState.protagonistId];
      if (!prot || !prot.isAlive) {
        break;
      }

      nextState = {
        ...nextState,
        meta: {
          ...nextState.meta,
          subMonth: month,
        },
      };

      const ctx: TurnContext = {
        yearCE: lock.targetYearCE,
        subMonth: month,
        turnId: lock.turnId,
        ruleSetId: nextState.world.ruleSetId,
      };

      for (const mod of modules) {
        if (mod.onSubMonthTick) {
          nextState = mod.onSubMonthTick(nextState, ctx, month);
        }
        const postProt = nextState.people[nextState.protagonistId];
        if (!postProt || !postProt.isAlive) {
          break;
        }
      }

      nextState = {
        ...nextState,
        meta: {
          ...nextState.meta,
          turnLock: {
            ...nextState.meta.turnLock!,
            completedSubMonth: month,
          },
        },
      };

      const postMonthProt = nextState.people[nextState.protagonistId];
      if (!postMonthProt || !postMonthProt.isAlive) {
        return this.finalizeTurn(nextState);
      }
    }

    // Step 4: Queue Events
    const ctxYear: TurnContext = {
      yearCE: lock.targetYearCE,
      turnId: lock.turnId,
      ruleSetId: nextState.world.ruleSetId,
    };

    const existingQueued = Object.values(nextState.events.instances)
      .filter((ev) => ev.yearCE === lock.targetYearCE && ev.status === 'queued')
      .map((ev) => ev.id);

    let newEvents: EventInstance[] = [];
    if (options?.generateAnnualEventsWithState) {
      const generated = options.generateAnnualEventsWithState(nextState, ctxYear);
      nextState = generated.state;
      newEvents = generated.queuedEvents;
    } else if (options?.buildAnnualEvents) {
      newEvents = options.buildAnnualEvents(nextState, ctxYear);
    }
    const instances = { ...nextState.events.instances };
    const queuedIds = [...existingQueued];

    for (const ev of newEvents) {
      const queuedEv: EventInstance = { ...ev, status: 'queued' };
      instances[queuedEv.id] = queuedEv;
      if (!queuedIds.includes(queuedEv.id)) {
        queuedIds.push(queuedEv.id);
      }
    }

    nextState = {
      ...nextState,
      events: {
        ...nextState.events,
        instances,
      },
      meta: {
        ...nextState.meta,
        turnLock: {
          ...nextState.meta.turnLock!,
          phase: 'queueing_events',
          queuedEventInstanceIds: queuedIds,
        },
      },
    };

    return this.dequeueNextEventOrFinalize(nextState);
  }

  private dequeueNextEventOrFinalize(state: GameState): TurnResult {
    const lock = state.meta.turnLock;
    if (!lock) return { ok: true, state, status: 'completed' };

    const prot = state.people[state.protagonistId];
    if (!prot || !prot.isAlive) {
      const cleaned = cancelRemainingEventsOnDeath(state, 'protagonist_deceased');
      return this.finalizeTurn(cleaned);
    }

    const remainingIds = [...lock.queuedEventInstanceIds];
    while (remainingIds.length > 0) {
      const nextId = remainingIds.shift()!;
      const ev = state.events.instances[nextId];
      if (!ev || ev.status !== 'queued') continue;

      if (ev.choices.length === 0) {
        state = {
          ...state,
          events: {
            ...state.events,
            instances: {
              ...state.events.instances,
              [ev.id]: { ...ev, status: 'completed' },
            },
          },
          dynasty: {
            ...state.dynasty,
            lifeLog: [
              ...state.dynasty.lifeLog,
              {
                id: `log_ev_${ev.id}`,
                yearCE: ev.yearCE,
                subMonth: ev.subMonth,
                age: prot.age,
                category: 'event',
                textTH: `${ev.titleTH}: ${ev.narrativeTH}`,
              },
            ],
          },
        };
        continue;
      }

      const activeEv: EventInstance = {
        ...ev,
        status: 'awaiting_choice',
      };
      const nextState: GameState = {
        ...state,
        events: {
          ...state.events,
          instances: {
            ...state.events.instances,
            [activeEv.id]: activeEv,
          },
        },
        meta: {
          ...state.meta,
          turnLock: {
            ...lock,
            phase: 'awaiting_event_choice',
            activeEventInstanceId: activeEv.id,
            queuedEventInstanceIds: remainingIds,
          },
        },
      };
      return {
        ok: true,
        state: nextState,
        status: 'awaiting_event_choice',
        activeEvent: activeEv,
      };
    }

    return this.finalizeTurn(state);
  }

  public resolveEventChoice(
    state: GameState,
    eventInstanceId: string,
    choiceId: string,
    options?: TurnOptions,
  ): TurnResult {
    const ev = state.events.instances[eventInstanceId];
    if (!ev) {
      return { ok: false, state, status: 'rejected', errorCode: 'EVENT_NOT_FOUND' };
    }
    const choice = ev.choices.find((c) => c.id === choiceId);
    if (!choice) {
      return { ok: false, state, status: 'rejected', errorCode: 'CHOICE_NOT_FOUND' };
    }

    const transactionId = `${state.meta.saveId}:${state.meta.calendarYearCE}:${eventInstanceId}`;
    const legacyChoiceTransactionId = `${transactionId}:${choiceId}`;
    const alreadyApplied =
      state.events.appliedTransactionIds.includes(transactionId) ||
      state.events.appliedTransactionIds.includes(legacyChoiceTransactionId);

    // Idempotency guard for exact duplicate click on the already-selected choice
    if (ev.status === 'completed' && ev.selectedChoiceId === choiceId && alreadyApplied) {
      const activeId = state.meta.turnLock?.activeEventInstanceId;
      return {
        ok: true,
        state,
        status: state.meta.turnLock ? 'awaiting_event_choice' : 'completed',
        activeEvent: activeId ? state.events.instances[activeId] ?? null : null,
      };
    }

    // Reject if event is not actively awaiting a choice (prevents resolving queued/cancelled/completed events or re-resolving with another choiceId)
    if (ev.status !== 'awaiting_choice') {
      return { ok: false, state, status: 'rejected', errorCode: 'EVENT_NOT_AWAITING_CHOICE' };
    }

    // Safety idempotency guard even if status was not transitioned
    if (alreadyApplied) {
      const activeId = state.meta.turnLock?.activeEventInstanceId;
      return {
        ok: true,
        state,
        status: state.meta.turnLock ? 'awaiting_event_choice' : 'completed',
        activeEvent: activeId ? state.events.instances[activeId] ?? null : null,
      };
    }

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
    const chosenOutcome = outcomeRes.selected ?? choice.outcomes[0]!;

    let nextState = state;
    if (options?.applyOutcomeEffects) {
      const applied = options.applyOutcomeEffects(state, {
        eventInstanceId,
        choiceId,
        effects: chosenOutcome.effects,
        source: ev.source,
      });
      if (!applied.ok) {
        return { ok: false, state, status: 'rejected', errorCode: 'EFFECT_REJECTED' };
      }
      nextState = applied.state;
    } else {
      for (const eff of chosenOutcome.effects) {
        nextState = applyBaselineEffect(nextState, eff);
      }
    }

    const serialized = rng.serialize(10, nextState.meta.calendarYearCE);
    const completedEv: EventInstance = {
      ...ev,
      status: 'completed',
      selectedChoiceId: choiceId,
      resolvedOutcomeId: chosenOutcome.id,
      rngRecordIds: [...ev.rngRecordIds, outcomeRes.record.id],
    };

    nextState = {
      ...nextState,
      events: {
        ...nextState.events,
        instances: {
          ...nextState.events.instances,
          [completedEv.id]: completedEv,
        },
        appliedTransactionIds: nextState.events.appliedTransactionIds.includes(transactionId)
          ? nextState.events.appliedTransactionIds
          : [...nextState.events.appliedTransactionIds, transactionId],
        rngRecords: serialized.records,
        rngCursors: serialized.streamCursors,
      },
      dynasty: {
        ...nextState.dynasty,
        lifeLog: [
          ...nextState.dynasty.lifeLog,
          {
            id: `log_ev_${completedEv.id}`,
            yearCE: nextState.meta.calendarYearCE,
            subMonth: nextState.meta.subMonth,
            age: nextState.people[nextState.protagonistId]?.age ?? 0,
            category: 'event',
            textTH: `${ev.titleTH}: ${chosenOutcome.narrativeTH}`,
          },
        ],
      },
    };

    // Process followUpChainId via EventChainEngine if present
    if (chosenOutcome.followUpChainId) {
      const chainIdOrKey = chosenOutcome.followUpChainId;
      const delayYears = chosenOutcome.nextChainStepDelayYears ?? 1;
      const existingChain = nextState.events.chains[chainIdOrKey];
      if (existingChain) {
        const alreadyAdvancedThisTurn =
          ev.templateId === `chain_${existingChain.chainKey}` &&
          (existingChain.status === 'completed' || existingChain.nextDueYearCE > nextState.meta.calendarYearCE);
        if (existingChain.status === 'active' && !alreadyAdvancedThisTurn) {
          nextState = EventChainEngine.advanceChainStep(nextState, chainIdOrKey, delayYears);
        }
      } else {
        const opened = EventChainEngine.openChain(nextState, {
          chainKey: chainIdOrKey,
          nextDueYearCE: nextState.meta.calendarYearCE + delayYears,
        });
        if (opened.ok) {
          nextState = opened.state;
        }
      }
    }

    // Re-validate queued events after prior choice
    if (nextState.meta.turnLock && options?.revalidateQueuedEvent) {
      const updatedInstances = { ...nextState.events.instances };
      const survivingQueue: string[] = [];
      for (const qid of nextState.meta.turnLock.queuedEventInstanceIds) {
        const qev = updatedInstances[qid];
        if (!qev) continue;
        if (options.revalidateQueuedEvent(nextState, qev)) {
          survivingQueue.push(qid);
        } else {
          updatedInstances[qid] = {
            ...qev,
            status: 'cancelled',
            cancelReason: 'context_invalidated_after_prior_choice',
          };
        }
      }
      nextState = {
        ...nextState,
        events: {
          ...nextState.events,
          instances: updatedInstances,
        },
        meta: {
          ...nextState.meta,
          turnLock: {
            ...nextState.meta.turnLock,
            queuedEventInstanceIds: survivingQueue,
            activeEventInstanceId: null,
          },
        },
      };
    } else if (nextState.meta.turnLock) {
      nextState = {
        ...nextState,
        meta: {
          ...nextState.meta,
          turnLock: {
            ...nextState.meta.turnLock,
            activeEventInstanceId: null,
          },
        },
      };
    }

    const nextRes = this.dequeueNextEventOrFinalize(nextState);
    return {
      ...nextRes,
      outcomeNarrativeTH: chosenOutcome.narrativeTH,
    };
  }

  public resumeInterruptedTurn(state: GameState, options?: TurnOptions): TurnResult {
    const lock = state.meta.turnLock;
    if (!lock) {
      return { ok: true, state, status: 'completed' };
    }

    if (lock.phase === 'awaiting_event_choice' && lock.activeEventInstanceId) {
      const activeEv = state.events.instances[lock.activeEventInstanceId] ?? null;
      if (activeEv && activeEv.choices.length === 0) {
        return this.dequeueNextEventOrFinalize({
          ...state,
          events: {
            ...state.events,
            instances: {
              ...state.events.instances,
              [activeEv.id]: { ...activeEv, status: 'queued' },
            },
          },
          meta: {
            ...state.meta,
            turnLock: {
              ...lock,
              phase: 'queueing_events',
              activeEventInstanceId: null,
              queuedEventInstanceIds: [activeEv.id, ...lock.queuedEventInstanceIds],
            },
          },
        });
      }
      return {
        ok: true,
        state,
        status: 'awaiting_event_choice',
        activeEvent: activeEv,
      };
    }

    if (lock.phase === 'awaiting_ai') {
      const fallbackEv: EventInstance = options?.offlineFallbackForAi
        ? options.offlineFallbackForAi(state, lock)
        : {
            id: `ev_fallback_${lock.targetYearCE}`,
            version: 1,
            status: 'awaiting_choice',
            startDate: { year: lock.targetYearCE, subMonth: state.meta.subMonth },
            endDate: null,
            ownerId: state.protagonistId,
            templateId: 'fallback_annual_reflection',
            source: 'static_fallback',
            yearCE: lock.targetYearCE,
            subMonth: state.meta.subMonth,
            titleTH: 'เหตุการณ์ประจำปี (โหมดออฟไลน์)',
            narrativeTH: 'ระบบกู้คืนเหตุการณ์จากชุดข้อมูลออฟไลน์หลังจากการเชื่อมต่อ AI ขัดข้อง',
            rarity: 'common',
            choices: [
              {
                id: 'ack',
                labelTH: 'รับทราบและดำเนินชีวิตต่อ',
                isDisabled: false,
                timePointsCost: 0,
                outcomes: [
                  {
                    id: 'ack_ok',
                    tier: 'success',
                    weight: 1,
                    narrativeTH: 'ผ่านพ้นเหตุการณ์ไปได้ด้วยดี',
                    effects: [],
                  },
                ],
              },
            ],
            rngRecordIds: [],
          };

      const nextState: GameState = {
        ...state,
        events: {
          ...state.events,
          instances: {
            ...state.events.instances,
            [fallbackEv.id]: { ...fallbackEv, status: 'awaiting_choice' },
          },
        },
        meta: {
          ...state.meta,
          turnLock: {
            ...lock,
            phase: 'awaiting_event_choice',
            activeEventInstanceId: fallbackEv.id,
            recoveredViaOfflineFallback: true,
          },
        },
      };

      return {
        ok: true,
        state: nextState,
        status: 'awaiting_event_choice',
        activeEvent: nextState.events.instances[fallbackEv.id]!,
      };
    }

    return this.continueTurnFromSubMonths(state, options);
  }

  private finalizeTurn(state: GameState): TurnResult {
    const lock = state.meta.turnLock;
    const yearCE = lock?.targetYearCE ?? state.meta.calendarYearCE;
    const turnId = lock?.turnId ?? `${state.meta.saveId}:turn:${yearCE}`;
    const ctx: TurnContext = {
      yearCE,
      turnId,
      ruleSetId: state.world.ruleSetId,
    };

    let nextState = state;
    for (const mod of this.registry.getOrderedModules()) {
      if (mod.onYearEnd) {
        nextState = mod.onYearEnd(nextState, ctx);
      }
    }

    const prot = nextState.people[nextState.protagonistId];
    const isAlive = prot?.isAlive ?? false;
    if (!isAlive) {
      nextState = cancelRemainingEventsOnDeath(nextState, 'protagonist_deceased');
    }

    nextState = {
      ...nextState,
      meta: {
        ...nextState.meta,
        remainingTimePoints: isAlive ? DEFAULT_ANNUAL_TIME_POINTS : 0,
        turnLock: null,
      },
    };

    return {
      ok: true,
      state: nextState,
      status: isAlive ? 'completed' : 'life_ended',
    };
  }
}
