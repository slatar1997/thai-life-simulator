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

export const SCENARIO_LABELS = {
  poverty: 'ครอบครัวยากจน',
  homeless_start: 'ครอบครัวไร้บ้าน',
  billionaire_heir: 'ทายาทมหาเศรษฐี',
} as const;

export const LIFE_CHALLENGES = [
  { id: 'first_savings', titleTH: 'เงินเก็บแสนแรก', goalTH: 'เก็บเงินสดและเงินฝากรวม ฿100,000 ภายในอายุ 30 ปี', maxAge: 30 },
  { id: 'first_degree', titleTH: 'ปริญญาใบแรก', goalTH: 'จบปริญญาตรีภายในอายุ 25 ปี', maxAge: 25 },
] as const;

export function getLifeChallenge(id?: string | null) {
  return LIFE_CHALLENGES.find((challenge) => challenge.id === id) ?? LIFE_CHALLENGES[0];
}

export function getLifeChallengeProgress(state: GameState) {
  if (state.meta.mode !== 'challenge') return null;
  const challenge = getLifeChallenge(state.meta.challengeId);
  const person = state.people[state.protagonistId];
  const savings = state.finance.cashTHB + state.finance.bankBalanceTHB;
  const hasDegree = Object.values(state.education.credentials).some((credential) =>
    credential.holderPersonId === state.protagonistId && credential.status === 'active' &&
    credential.credentialType === 'academic_degree' && credential.educationLevel === 'bachelor',
  );
  const completed = state.meta.challengeCompleted === true;
  const expired = !completed && (!person?.isAlive || person.age > challenge.maxAge || state.meta.generationIndex > 1);
  return {
    ...challenge,
    completed,
    expired,
    canComplete: !completed && !expired && (challenge.id === 'first_savings' ? savings >= 100_000 : hasDegree),
    detailTH: challenge.id === 'first_savings'
      ? `เงินเก็บ ฿${savings.toLocaleString()} / ฿100,000`
      : hasDegree ? 'จบปริญญาตรีแล้ว' : 'ยังไม่จบปริญญาตรี',
  };
}
