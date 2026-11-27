import type { GameState, LifeStage, WealthTier } from '../domain/index.ts';
import { LifeMemory } from './LifeMemory.ts';

export interface ContextNpcRef {
  refId: string;
  firstNameTH: string;
  role: string;
  age: number;
  isAlive: boolean;
  closeness: number;
  trust: number;
  conflict: number;
}

export interface ContextSnapshot {
  snapshotVersion: number;
  anonymizedLifeId: string;
  turnId: string;
  stateVersion: number;
  yearCE: number;
  age: number;
  lifeStage: LifeStage;
  provinceId: string;
  wealthTier: WealthTier;
  employmentStatus: string;
  isIncarcerated: boolean;
  fantasyEnabled: boolean;
  outdoorEnabled: boolean;
  stats: {
    happiness: number;
    health: number;
    smarts: number;
    looks: number;
    stress: number;
  };
  relevantNpcs: ContextNpcRef[];
  recentMemoriesTH: string[];
  activeChainKeys: string[];
  mechanicsConstraint: {
    language: 'th';
    rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
    tone: 'positive' | 'neutral_mixed' | 'negative';
    category: string;
    prohibitedOps: string[];
  };
}

function hashAnonymizedId(rawId: string): string {
  let h = 2166136261;
  for (let i = 0; i < rawId.length; i += 1) {
    h ^= rawId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `anon_${(h >>> 0).toString(16)}`;
}

function inferCoarseWealthTier(cash: number, bank: number): WealthTier {
  const total = cash + bank;
  if (total < 0) return 'destitute';
  if (total < 30000) return 'low_income';
  if (total < 250000) return 'working_class';
  if (total < 1500000) return 'middle_class';
  if (total < 10000000) return 'upper_middle';
  if (total < 100000000) return 'wealthy';
  return 'ultra_wealthy';
}

export class ContextEngine {
  /**
   * Builds a read-only anonymized ContextSnapshot (Sec 69):
   * - Zero raw PII (no saveId, email, phone, or full real-world address)
   * - Only relevant living/inner-circle NPCs (max 8)
   * - Authority Hierarchy: GameState > LifeMemory > Free text
   */
  public static buildSnapshot(
    state: GameState,
    mechanics: {
      rarity?: ContextSnapshot['mechanicsConstraint']['rarity'];
      tone?: ContextSnapshot['mechanicsConstraint']['tone'];
      category?: string;
    } = {},
  ): ContextSnapshot {
    const prot = state.people[state.protagonistId];
    const rels = Object.values(state.relationships).filter(
      (r) =>
        (r.personAId === state.protagonistId || r.personBId === state.protagonistId) &&
        r.status !== 'blocked',
    );

    const relevantNpcs: ContextNpcRef[] = [];
    for (const rel of rels.slice(0, 8)) {
      const otherId = rel.personAId === state.protagonistId ? rel.personBId : rel.personAId;
      const npc = state.people[otherId];
      if (!npc) continue;
      relevantNpcs.push({
        refId: npc.id,
        firstNameTH: npc.firstNameTH,
        role: rel.personAId === state.protagonistId ? rel.roleAtoB : rel.roleBtoA,
        age: npc.age,
        isAlive: npc.isAlive,
        closeness: rel.closeness,
        trust: rel.trust,
        conflict: rel.conflict,
      });
    }

    const recentMems = LifeMemory.queryMemories(state, {
      category: mechanics.category,
      limit: 5,
    });

    const activeChainKeys = Object.values(state.events.chains)
      .filter((c) => c.status === 'active')
      .map((c) => c.chainKey);

    return {
      snapshotVersion: 1,
      anonymizedLifeId: hashAnonymizedId(state.meta.saveId),
      turnId: state.meta.turnLock?.turnId ?? `${state.meta.calendarYearCE}:${state.meta.subMonth}`,
      stateVersion: state.events.appliedTransactionIds.length + state.dynasty.lifeLog.length,
      yearCE: state.meta.calendarYearCE,
      age: prot?.age ?? 0,
      lifeStage: prot?.lifeStage ?? 'adult',
      provinceId: state.world.currentLocationId,
      wealthTier: inferCoarseWealthTier(state.finance.cashTHB, state.finance.bankBalanceTHB),
      employmentStatus: prot?.employmentStatus ?? 'unemployed',
      isIncarcerated: state.law.isIncarcerated,
      fantasyEnabled: state.meta.fantasyEnabled,
      outdoorEnabled: state.meta.outdoorEnabled,
      stats: {
        happiness: prot?.stats.happiness ?? 50,
        health: prot?.stats.health ?? 50,
        smarts: prot?.stats.smarts ?? 50,
        looks: prot?.stats.looks ?? 50,
        stress: prot?.secondaryStats.stress ?? 20,
      },
      relevantNpcs,
      recentMemoriesTH: recentMems.map((m) => m.summaryTH),
      activeChainKeys,
      mechanicsConstraint: {
        language: 'th',
        rarity: mechanics.rarity ?? 'common',
        tone: mechanics.tone ?? 'neutral_mixed',
        category: mechanics.category ?? 'daily_life',
        prohibitedOps: [
          'mortality',
          'birth_person',
          'citizenship_change',
          'settle_estate',
          'lottery_jackpot',
          'advance_calendar_year',
        ],
      },
    };
  }

  public static isSnapshotStale(snapshot: ContextSnapshot, currentState: GameState): boolean {
    const currentVersion =
      currentState.events.appliedTransactionIds.length + currentState.dynasty.lifeLog.length;
    return (
      snapshot.yearCE !== currentState.meta.calendarYearCE ||
      snapshot.stateVersion !== currentVersion
    );
  }
}
