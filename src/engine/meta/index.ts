import { GameState } from '../../domain/index.ts';

export interface MinigameResult {
  success: boolean;
  score: number;
  rewardTHB: number;
}

export function playMinigame(_minigameId: string, autoResolve: boolean = false): MinigameResult {
  return {
    success: true,
    score: autoResolve ? 75 : 90,
    rewardTHB: autoResolve ? 500 : 1500,
  };
}

export function evaluateAchievements(_state: GameState): string[] {
  return ['achievement_starter'];
}
