import {
  type EventChain,
  EventChainSchema,
  type GameState,
} from '../domain/index.ts';

export const MAX_CONCURRENT_VOLUNTARY_CHAINS = 5;
export const MAX_CHAIN_STEPS = 6;

export class EventChainEngine {
  public static getActiveVoluntaryChains(state: GameState): EventChain[] {
    return Object.values(state.events.chains).filter(
      (c) => c.status === 'active' && c.contextFlags.isMandatory !== true,
    );
  }

  public static openChain(
    state: GameState,
    params: {
      chainKey: string;
      maxSteps?: number;
      nextDueYearCE: number;
      boundNpcId?: string;
      requiredLocationId?: string;
      isMandatory?: boolean;
      contextFlags?: Record<string, unknown>;
    },
  ): { ok: boolean; state: GameState; chain?: EventChain; reason?: string } {
    const isMandatory = Boolean(params.isMandatory);
    if (!isMandatory) {
      const activeVoluntary = this.getActiveVoluntaryChains(state);
      if (activeVoluntary.length >= MAX_CONCURRENT_VOLUNTARY_CHAINS) {
        return {
          ok: false,
          state,
          reason: `VOLUNTARY_CHAIN_CAP_REACHED (${MAX_CONCURRENT_VOLUNTARY_CHAINS})`,
        };
      }
    }

    const maxSteps = Math.min(MAX_CHAIN_STEPS, Math.max(1, params.maxSteps ?? 3));
    const id = `chain_${params.chainKey}_${state.meta.calendarYearCE}_${Object.keys(state.events.chains).length + 1}`;
    const chain = EventChainSchema.parse({
      id,
      version: 1,
      status: 'active',
      startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
      endDate: null,
      ownerId: state.protagonistId,
      chainKey: params.chainKey,
      currentStepIndex: 0,
      maxSteps,
      nextDueYearCE: params.nextDueYearCE,
      invalidationReason: null,
      contextFlags: {
        ...(params.contextFlags ?? {}),
        isMandatory,
        boundNpcId: params.boundNpcId ?? null,
        requiredLocationId: params.requiredLocationId ?? null,
      },
    });

    return {
      ok: true,
      chain,
      state: {
        ...state,
        events: {
          ...state.events,
          chains: {
            ...state.events.chains,
            [chain.id]: chain,
          },
        },
      },
    };
  }

  public static validateAndAdvanceChains(state: GameState, yearCE: number): {
    state: GameState;
    dueChains: EventChain[];
  } {
    const updatedChains: Record<string, EventChain> = { ...state.events.chains };
    const dueChains: EventChain[] = [];
    const newMemories = [...state.events.memories];

    for (const [cid, chain] of Object.entries(state.events.chains)) {
      if (chain.status !== 'active') continue;

      // 1. Check bound NPC alive & not estranged/blocked
      const boundNpcId = typeof chain.contextFlags.boundNpcId === 'string' ? chain.contextFlags.boundNpcId : null;
      if (boundNpcId) {
        const npc = state.people[boundNpcId];
        if (!npc || !npc.isAlive) {
          updatedChains[cid] = {
            ...chain,
            status: 'invalidated',
            endDate: { year: yearCE, subMonth: state.meta.subMonth },
            invalidationReason: 'bound_npc_deceased',
          };
          continue;
        }
        const rel = Object.values(state.relationships).find(
          (r) =>
            (r.personAId === state.protagonistId && r.personBId === boundNpcId) ||
            (r.personBId === state.protagonistId && r.personAId === boundNpcId),
        );
        if (rel && (rel.status === 'blocked' || rel.status === 'estranged')) {
          updatedChains[cid] = {
            ...chain,
            status: 'invalidated',
            endDate: { year: yearCE, subMonth: state.meta.subMonth },
            invalidationReason: 'relationship_ended',
          };
          continue;
        }
      }

      // 2. Check required location
      const reqLoc =
        typeof chain.contextFlags.requiredLocationId === 'string' ? chain.contextFlags.requiredLocationId : null;
      if (reqLoc && state.world.currentLocationId !== reqLoc) {
        updatedChains[cid] = {
          ...chain,
          status: 'invalidated',
          endDate: { year: yearCE, subMonth: state.meta.subMonth },
          invalidationReason: 'protagonist_relocated',
        };
        continue;
      }

      // 3. Check due year
      if (yearCE >= chain.nextDueYearCE) {
        dueChains.push(chain);
      }
    }

    return {
      state: {
        ...state,
        events: {
          ...state.events,
          chains: updatedChains,
          memories: newMemories,
        },
      },
      dueChains,
    };
  }

  public static advanceChainStep(
    state: GameState,
    chainId: string,
    nextDelayYears = 1,
  ): GameState {
    const chain = state.events.chains[chainId];
    if (!chain || chain.status !== 'active') return state;

    const nextStep = chain.currentStepIndex + 1;
    const isCompleted = nextStep >= chain.maxSteps;
    const yearCE = state.meta.calendarYearCE;

    const updatedChain: EventChain = {
      ...chain,
      currentStepIndex: Math.min(MAX_CHAIN_STEPS, nextStep),
      status: isCompleted ? 'completed' : 'active',
      endDate: isCompleted ? { year: yearCE, subMonth: state.meta.subMonth } : null,
      nextDueYearCE: isCompleted ? chain.nextDueYearCE : yearCE + nextDelayYears,
    };

    const memories = isCompleted
      ? [
          ...state.events.memories,
          {
            id: `mem_chain_${chain.id}_${yearCE}`,
            version: 1,
            status: 'active' as const,
            startDate: { year: yearCE, subMonth: state.meta.subMonth },
            endDate: null,
            ownerId: state.protagonistId,
            yearCE,
            horizon: 'long_term' as const,
            category: 'event_chain',
            summaryTH: `เรื่องราวต่อเนื่อง "${chain.chainKey}" ได้ข้อสรุปเรียบร้อยแล้ว`,
            emotionalImpact: 20,
            involvedPersonIds: [],
            isPrivateToOwner: false,
          },
        ]
      : state.events.memories;

    return {
      ...state,
      events: {
        ...state.events,
        chains: {
          ...state.events.chains,
          [chainId]: updatedChain,
        },
        memories,
      },
    };
  }
}
