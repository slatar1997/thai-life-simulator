import {
  clampStat,
  type ActionExecutionResult,
  type GameState,
  type MinigameType,
  type PlayerActionRequest,
  type SimulationModule,
  type TurnContext,
} from '../../domain/index.ts';
import { isStandardAchievementEligible } from '../core/modes.ts';
import { postLedgerTransaction } from '../finance/index.ts';

export interface MinigameResult {
  success: boolean;
  score: number;
  rewardTHB: number;
}

export const ALL_MINIGAME_TYPES: readonly { id: MinigameType; nameTH: string; stat: 'smarts' | 'happiness' | 'health' | 'looks' }[] = [
  { id: 'exam_memory_quiz', nameTH: 'ทดสอบความจำ/สอบ', stat: 'smarts' },
  { id: 'work_precision_timing', nameTH: 'ความแม่นยำในการทำงาน', stat: 'smarts' },
  { id: 'driving_hazard_reflex', nameTH: 'หลบหลีกสิ่งกีดขวางบนถนน', stat: 'health' },
  { id: 'business_allocation_puzzle', nameTH: 'จัดสรรทรัพยากรธุรกิจ', stat: 'smarts' },
  { id: 'farming_weather_harvest', nameTH: 'เก็บเกี่ยวตามฤดูกาล', stat: 'health' },
  { id: 'sports_rhythm_timing', nameTH: 'จังหวะการแข่งขันกีฬา', stat: 'health' },
  { id: 'music_melody_pattern', nameTH: 'ทำนองดนตรี', stat: 'happiness' },
  { id: 'debate_negotiation_logic', nameTH: 'เจรจาต่อรองเชิงตรรกะ', stat: 'looks' },
  { id: 'escape_stealth_pattern', nameTH: 'เอาตัวรอดและหลบหนี', stat: 'health' },
];

export function playMinigame(_minigameId: string, autoResolve: boolean = false, playerScore?: number): MinigameResult {
  const score = playerScore !== undefined ? Math.max(0, Math.min(100, playerScore)) : autoResolve ? 75 : 90;
  return {
    success: score >= 50,
    score,
    rewardTHB: score >= 50 ? Math.round(score * 15) : 0,
  };
}

export function evaluateAchievements(state: GameState): string[] {
  const unlocked = new Set<string>(['achievement_starter', ...(state.dynasty?.unlockedAchievementIds ?? [])]);
  if (!isStandardAchievementEligible(state.meta)) {
    return [...unlocked];
  }
  const prot = state.people[state.protagonistId];
  if (prot) {
    if (prot.age >= 18) unlocked.add('achievement_coming_of_age');
    if (prot.age >= 60) unlocked.add('achievement_senior_citizen');
    if (prot.stats.smarts >= 85) unlocked.add('achievement_scholar');
    if (prot.secondaryStats.fame >= 50) unlocked.add('achievement_famous');
  }
  if (state.finance.cashTHB + state.finance.bankBalanceTHB >= 1_000_000) unlocked.add('achievement_millionaire');
  if (Object.keys(state.ventures.businesses).length > 0) unlocked.add('achievement_entrepreneur');
  if (state.meta.generationIndex >= 2) unlocked.add('achievement_dynasty_heir');
  return [...unlocked];
}

export class MetaModule implements SimulationModule {
  public readonly id = 'meta';

  public onYearEnd(state: GameState, _ctx: TurnContext): GameState {
    const unlockedAchievementIds = evaluateAchievements(state);
    return {
      ...state,
      dynasty: { ...state.dynasty, unlockedAchievementIds },
    };
  }

  public executePlayerAction(state: GameState, action: PlayerActionRequest, _ctx: TurnContext): ActionExecutionResult {
    if (action.actionId === 'play_minigame') {
      const mgId = String(action.payload?.minigameId ?? 'exam_memory_quiz');
      const autoResolve = Boolean(action.payload?.autoResolve ?? true);
      const scoreInput = typeof action.payload?.score === 'number' ? action.payload.score : undefined;
      const res = playMinigame(mgId, autoResolve, scoreInput);
      const prot = state.people[state.protagonistId];
      if (!prot) return { ok: false, state, errorCode: 'NO_PROTAGONIST', messageTH: 'ไม่พบตัวละครหลัก' };
      const mgMeta = ALL_MINIGAME_TYPES.find((m) => m.id === mgId);
      const statKey = mgMeta?.stat ?? 'happiness';
      const prevScores = (state.world.flags.minigameBestScores as Record<string, number> | undefined) ?? {};
      let nextState: GameState = {
        ...state,
        people: {
          ...state.people,
          [prot.id]: {
            ...prot,
            stats: { ...prot.stats, [statKey]: clampStat(prot.stats[statKey] + (res.success ? 3 : 1)) },
          },
        },
        world: {
          ...state.world,
          flags: {
            ...state.world.flags,
            minigameBestScores: { ...prevScores, [mgId]: Math.max(prevScores[mgId] ?? 0, res.score) },
          },
        },
      };
      if (res.rewardTHB > 0) {
        const led = postLedgerTransaction(nextState, {
          transactionId: `minigame_reward_${mgId}_${state.meta.calendarYearCE}_${state.meta.subMonth}_${state.finance.ledger.length + 1}`,
          yearCE: state.meta.calendarYearCE,
          subMonth: state.meta.subMonth,
          accountScope: 'personal_cash',
          direction: 'inflow',
          category: 'minigame_reward',
          amountTHB: res.rewardTHB,
          descriptionTH: `รางวัลมินิเกม "${mgMeta?.nameTH ?? mgId}" (คะแนน ${res.score})`,
        });
        if (led.ok) {
          nextState = led.state;
        }
      }
      return {
        ok: true,
        state: nextState,
        messageTH: `เล่นมินิเกม "${mgMeta?.nameTH ?? mgId}" ได้คะแนน ${res.score} รับรางวัล ฿${res.rewardTHB.toLocaleString()}`,
      };
    }
    return { ok: false, state, errorCode: 'UNSUPPORTED_META_ACTION', messageTH: `ไม่รองรับคำสั่ง ${action.actionId}` };
  }
}
