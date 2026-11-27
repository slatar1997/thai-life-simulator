import type { GameMode, GameState } from '../../domain/index.ts';

export type CreationMethod =
  | 'random'
  | 'custom_identity'
  | 'preset_scenario'
  | 'sandbox_custom'
  | 'challenge_rules';

export function isStandardAchievementEligible(
  meta: Pick<GameState['meta'], 'mode' | 'isSandboxTagged' | 'timeRewindUsed'>,
): boolean {
  if (meta.mode === 'sandbox' || meta.isSandboxTagged) return false;
  if (meta.timeRewindUsed) return false;
  return true;
}

export function resolveCreationMethod(mode: GameMode, customIdentityRequested: boolean): CreationMethod {
  switch (mode) {
    case 'sandbox':
      return 'sandbox_custom';
    case 'scenario':
      return 'preset_scenario';
    case 'challenge':
      return 'challenge_rules';
    case 'normal':
    default:
      return customIdentityRequested ? 'custom_identity' : 'random';
  }
}
