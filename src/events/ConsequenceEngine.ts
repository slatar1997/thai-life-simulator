import { z } from 'zod';
import {
  clampStat,
  type EffectDescriptor,
  EffectDescriptorSchema,
  type GameState,
} from '../domain/index.ts';
import { ActionEffectRegistry } from './ActionEffectRegistry.ts';

export const DelayedConsequenceSchema = z.object({
  id: z.string().min(1),
  dueYearCE: z.number().int(),
  dueSubMonth: z.number().int().min(1).max(12).optional(),
  sourceTransactionId: z.string().min(1),
  effect: EffectDescriptorSchema,
  status: z.enum(['pending', 'applied', 'cancelled']),
});
export type DelayedConsequence = z.infer<typeof DelayedConsequenceSchema>;

export interface BundleExecutionResult {
  ok: boolean;
  state: GameState;
  transactionId: string;
  alreadyApplied: boolean;
  appliedImmediateCount: number;
  scheduledDelayedCount: number;
  rolledBack: boolean;
  errorCode?: string;
  messageTH?: string;
}

export function buildTransactionId(
  lifeId: string,
  yearCE: number,
  eventInstanceId: string,
  choiceId: string,
): string {
  return `${lifeId}:${yearCE}:${eventInstanceId}:${choiceId}`;
}

export function getDelayedConsequences(state: GameState): DelayedConsequence[] {
  const raw = state.world.flags.delayedConsequences;
  if (!Array.isArray(raw)) return [];
  const parsed: DelayedConsequence[] = [];
  for (const item of raw) {
    const res = DelayedConsequenceSchema.safeParse(item);
    if (res.success) parsed.push(res.data);
  }
  return parsed;
}

function setDelayedConsequences(state: GameState, list: DelayedConsequence[]): GameState {
  return {
    ...state,
    world: {
      ...state.world,
      flags: {
        ...state.world.flags,
        delayedConsequences: list,
      },
    },
  };
}

export class ConsequenceEngine {
  private registry: ActionEffectRegistry;

  constructor(registry?: ActionEffectRegistry) {
    this.registry = registry ?? new ActionEffectRegistry();
  }

  public executeAtomicBundle(
    state: GameState,
    params: {
      eventInstanceId: string;
      choiceId: string;
      effects: readonly EffectDescriptor[];
      fromUntrustedSource?: boolean;
    },
  ): BundleExecutionResult {
    const transactionId = buildTransactionId(
      state.meta.saveId,
      state.meta.calendarYearCE,
      params.eventInstanceId,
      params.choiceId,
    );

    // 1. Idempotency guard: never double-apply choice effects
    if (state.events.appliedTransactionIds.includes(transactionId)) {
      return {
        ok: true,
        state,
        transactionId,
        alreadyApplied: true,
        appliedImmediateCount: 0,
        scheduledDelayedCount: 0,
        rolledBack: false,
      };
    }

    // 2. Stage against pre-choice state so any failure rolls back atomically
    let stagedState = state;
    let appliedImmediateCount = 0;
    const newlyScheduled: DelayedConsequence[] = [];

    for (let i = 0; i < params.effects.length; i += 1) {
      const eff = params.effects[i]!;
      const delayYears = eff.delayYears ?? 0;
      const delayMonths = eff.delayMonths ?? 0;

      if (delayYears > 0 || delayMonths > 0) {
        const check = this.registry.validateEffectDescriptor(eff);
        if (!check.ok || !check.normalized) {
          return {
            ok: false,
            state, // Atomic rollback to original state
            transactionId,
            alreadyApplied: false,
            appliedImmediateCount: 0,
            scheduledDelayedCount: 0,
            rolledBack: true,
            errorCode: check.errorCode,
            messageTH: check.messageTH,
          };
        }
        const totalMonths = state.meta.subMonth + delayMonths;
        const extraYears = Math.floor((totalMonths - 1) / 12);
        const dueSubMonth = ((totalMonths - 1) % 12) + 1;
        const dueYearCE = state.meta.calendarYearCE + delayYears + extraYears;

        newlyScheduled.push({
          id: `del_${transactionId}_${i}`,
          dueYearCE,
          dueSubMonth: delayMonths > 0 ? dueSubMonth : undefined,
          sourceTransactionId: transactionId,
          effect: { ...check.normalized, delayYears: 0, delayMonths: 0 },
          status: 'pending',
        });
        continue;
      }

      const res = this.registry.applyImmediateEffect(stagedState, eff, {
        transactionId,
        yearCE: state.meta.calendarYearCE,
        subMonth: state.meta.subMonth,
        fromUntrustedSource: params.fromUntrustedSource,
      });

      if (!res.ok) {
        // Atomic rollback to pre-bundle state!
        return {
          ok: false,
          state,
          transactionId,
          alreadyApplied: false,
          appliedImmediateCount: 0,
          scheduledDelayedCount: 0,
          rolledBack: true,
          errorCode: res.errorCode,
          messageTH: res.messageTH,
        };
      }

      stagedState = res.state;
      appliedImmediateCount += 1;
    }

    if (newlyScheduled.length > 0) {
      const existing = getDelayedConsequences(stagedState);
      stagedState = setDelayedConsequences(stagedState, [...existing, ...newlyScheduled]);
    }

    stagedState = {
      ...stagedState,
      events: {
        ...stagedState.events,
        appliedTransactionIds: [...stagedState.events.appliedTransactionIds, transactionId],
      },
    };

    return {
      ok: true,
      state: stagedState,
      transactionId,
      alreadyApplied: false,
      appliedImmediateCount,
      scheduledDelayedCount: newlyScheduled.length,
      rolledBack: false,
    };
  }

  public processDueDelayedConsequences(
    state: GameState,
    yearCE: number,
    subMonth?: number,
  ): GameState {
    const delayed = getDelayedConsequences(state);
    if (delayed.length === 0) return state;

    let nextState = state;
    const updatedList: DelayedConsequence[] = [];

    for (const item of delayed) {
      if (item.status !== 'pending') {
        updatedList.push(item);
        continue;
      }

      const isDueByYear = item.dueYearCE < yearCE || (item.dueYearCE === yearCE && (!item.dueSubMonth || (subMonth ?? 12) >= item.dueSubMonth));
      if (!isDueByYear) {
        updatedList.push(item);
        continue;
      }

      const res = this.registry.applyImmediateEffect(nextState, item.effect, {
        transactionId: item.sourceTransactionId,
        yearCE,
        subMonth: subMonth ?? nextState.meta.subMonth,
      });

      if (res.ok) {
        nextState = res.state;
        updatedList.push({ ...item, status: 'applied' });
      } else {
        updatedList.push({ ...item, status: 'cancelled' });
      }
    }

    return setDelayedConsequences(nextState, updatedList);
  }

  /**
   * Indirect cross-system consequence on annual tick (Sec 75 L681):
   * High chronic stress reduces health/mental health once per year (anti-double-penalty guarded by year key).
   */
  public applyAnnualIndirectConsequences(state: GameState, yearCE: number): GameState {
    const prot = state.people[state.protagonistId];
    if (!prot || !prot.isAlive) return state;

    const lastIndirectYear = state.world.flags.lastIndirectConsequenceYearCE;
    if (lastIndirectYear === yearCE) {
      return state; // Anti-double-penalty guard
    }

    let nextState = state;
    if (prot.secondaryStats.stress >= 80) {
      nextState = {
        ...nextState,
        people: {
          ...nextState.people,
          [prot.id]: {
            ...prot,
            stats: {
              ...prot.stats,
              health: clampStat(prot.stats.health - 3),
            },
          },
        },
        health: {
          ...nextState.health,
          mentalHealthScore: clampStat(nextState.health.mentalHealthScore - 4),
        },
      };
    }

    return {
      ...nextState,
      world: {
        ...nextState.world,
        flags: {
          ...nextState.world.flags,
          lastIndirectConsequenceYearCE: yearCE,
        },
      },
    };
  }
}
