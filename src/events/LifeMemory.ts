import type { GameState, Memory } from '../domain/index.ts';

export type MemoryTier =
  | 'permanent_fact'
  | 'event_history'
  | 'short_term'
  | 'milestone'
  | 'relationship'
  | 'age_stage_summary';

export interface MemoryQuery {
  personId?: string;
  category?: string;
  horizon?: Memory['horizon'];
  minAbsImpact?: number;
  limit?: number;
  includePrivate?: boolean;
}

export class LifeMemory {
  public static recordMemory(
    state: GameState,
    params: {
      category: string;
      summaryTH: string;
      emotionalImpact: number;
      horizon?: Memory['horizon'];
      involvedPersonIds?: string[];
      isPrivateToOwner?: boolean;
      tier?: MemoryTier;
    },
  ): GameState {
    const protId = state.protagonistId;
    const yearCE = state.meta.calendarYearCE;
    const subMonth = state.meta.subMonth;
    const mem: Memory = {
      id: `mem_${yearCE}_${subMonth}_${state.events.memories.length + 1}`,
      version: 1,
      status: 'active',
      startDate: { year: yearCE, subMonth },
      endDate: null,
      ownerId: protId,
      yearCE,
      horizon: params.horizon ?? (Math.abs(params.emotionalImpact) >= 35 ? 'long_term' : 'short_term'),
      category: params.tier ? `${params.tier}:${params.category}` : params.category,
      summaryTH: params.summaryTH,
      emotionalImpact: Math.max(-100, Math.min(100, params.emotionalImpact)),
      involvedPersonIds: params.involvedPersonIds ?? [],
      isPrivateToOwner: params.isPrivateToOwner ?? false,
    };

    return {
      ...state,
      events: {
        ...state.events,
        memories: [...state.events.memories, mem],
      },
    };
  }

  public static queryMemories(state: GameState, query: MemoryQuery = {}): Memory[] {
    const {
      personId,
      category,
      horizon,
      minAbsImpact = 0,
      limit = 12,
      includePrivate = true,
    } = query;

    const filtered = state.events.memories.filter((m) => {
      if (m.status !== 'active') return false;
      if (!includePrivate && m.isPrivateToOwner) return false;
      if (personId && !m.involvedPersonIds.includes(personId)) return false;
      if (category && !m.category.includes(category)) return false;
      if (horizon && m.horizon !== horizon) return false;
      if (Math.abs(m.emotionalImpact) < minAbsImpact) return false;
      return true;
    });

    return filtered
      .slice()
      .sort((a, b) => b.yearCE - a.yearCE || Math.abs(b.emotionalImpact) - Math.abs(a.emotionalImpact))
      .slice(0, limit);
  }

  /**
   * Heir Privacy Boundary (Sec 70 L628):
   * When continuing as a living heir, private secrets (`isPrivateToOwner: true`)
   * are filtered out so the heir only inherits public/known family facts.
   */
  public static filterMemoriesForHeir(memories: readonly Memory[], heirId: string): Memory[] {
    return memories.filter((m) => !m.isPrivateToOwner || m.involvedPersonIds.includes(heirId));
  }

  public static archiveStaleShortTermMemories(state: GameState, currentYearCE: number, maxAgeYears = 8): GameState {
    const updated = state.events.memories.map((m) => {
      if (
        m.horizon === 'short_term' &&
        m.status === 'active' &&
        currentYearCE - m.yearCE > maxAgeYears &&
        Math.abs(m.emotionalImpact) < 40
      ) {
        return { ...m, status: 'archived' as const };
      }
      return m;
    });
    return {
      ...state,
      events: {
        ...state.events,
        memories: updated,
      },
    };
  }
}
