import { clampStat } from '../../domain/index.ts';
import type { Person } from '../../domain/index.ts';
import type { SeededRNGEngine } from '../../rng/index.ts';

export type SocioeconomicTier =
  | 'destitute'
  | 'poor'
  | 'working_class'
  | 'middle_class'
  | 'upper_middle'
  | 'wealthy'
  | 'billionaire_heir';

const SKILL_PRACTICE_MULTIPLIERS = [1, 0.85, 0.7, 0.55, 0.4, 0.3, 0.2, 0.1];
export const MAX_SKILL_PRACTICES_PER_YEAR = SKILL_PRACTICE_MULTIPLIERS.length;

export function getRepeatDiminishingMultiplier(priorCountThisYear: number): number {
  return SKILL_PRACTICE_MULTIPLIERS[Math.max(0, priorCountThisYear)] ?? 0;
}

export function computeSkillGain(params: {
  baseGain: number;
  aptitudeScore: number;
  health: number;
  energy: number;
  stress: number;
  priorCountThisYear: number;
}): number {
  const aptitudeMod = 0.75 + 0.5 * (clampStat(params.aptitudeScore) / 100);
  const readinessMod = Math.max(
    0.4,
    Math.min(1.2, (clampStat(params.health) * 0.4 + clampStat(params.energy) * 0.4 + (100 - clampStat(params.stress)) * 0.2) / 100),
  );
  const repeatMod = getRepeatDiminishingMultiplier(params.priorCountThisYear);
  return Math.round(params.baseGain * aptitudeMod * readinessMod * repeatMod * 100) / 100;
}

export function applyStatDelta(current: number, delta: number): number {
  return clampStat(current + delta);
}

export function applyPersonalityExperienceDrift(
  innate: number,
  currentEffective: number,
  delta: number,
): number {
  const drifted = clampStat(currentEffective + delta);
  // Allow +/- 35 max drift from innate baseline so personality evolves without losing core disposition
  const minAllowed = clampStat(innate - 35);
  const maxAllowed = clampStat(innate + 35);
  return Math.max(minAllowed, Math.min(maxAllowed, drifted));
}

function triangular(rng: SeededRNGEngine, year: number, contextId: string, minNeg: number, maxPos: number): number {
  const u1 = rng.nextFloat('character', year, contextId);
  const u2 = rng.nextFloat('character', year, contextId);
  return u1 * maxPos - u2 * Math.abs(minNeg);
}

function uniform(rng: SeededRNGEngine, year: number, contextId: string, min: number, max: number): number {
  const u = rng.nextFloat('character', year, contextId);
  return min + u * (max - min);
}

export function rollBirthAttributes(
  rng: SeededRNGEngine,
  birthYearCE: number,
  socioTier: SocioeconomicTier,
): {
  stats: Person['stats'];
  secondaryStats: Person['secondaryStats'];
  hiddenTraits: Person['hiddenTraits'];
  innatePersonality: Person['innatePersonality'];
  aptitudes: Person['aptitudes'];
} {
  const socioHealthMod = socioTier === 'destitute' ? -8 : socioTier === 'poor' ? -3 : socioTier === 'wealthy' || socioTier === 'billionaire_heir' ? 5 : 0;
  const happiness = clampStat(Math.round(70 + triangular(rng, birthYearCE, 'birth_stats', -25, 25) + (socioTier === 'destitute' ? -5 : 0)));
  const health = clampStat(Math.round(75 + triangular(rng, birthYearCE, 'birth_stats', -30, 25) + socioHealthMod));
  const smarts = clampStat(Math.round(50 + triangular(rng, birthYearCE, 'birth_stats', -35, 45)));
  const looks = clampStat(Math.round(50 + triangular(rng, birthYearCE, 'birth_stats', -35, 45)));

  const stress = socioTier === 'destitute' ? 5 : 0;
  const energy = clampStat(Math.round(80 + uniform(rng, birthYearCE, 'birth_stats', -10, 20)));
  const fitness = clampStat(Math.round(50 + 0.3 * (health - 50) + uniform(rng, birthYearCE, 'birth_stats', -15, 15)));
  const lifeSatisfaction = clampStat(Math.round(0.5 * happiness + 0.3 * health + 0.2 * (100 - stress)));

  const riskPropensity = clampStat(Math.round(uniform(rng, birthYearCE, 'birth_hidden', 15, 85)));
  const endurance = clampStat(Math.round(uniform(rng, birthYearCE, 'birth_hidden', 20, 85)));
  const specificAptitude = clampStat(Math.round(uniform(rng, birthYearCE, 'birth_hidden', 25, 95)));
  const emotionalResilience = clampStat(Math.round(uniform(rng, birthYearCE, 'birth_hidden', 20, 85)));
  const personalPreferenceIndex = clampStat(Math.round(uniform(rng, birthYearCE, 'birth_hidden', 15, 85)));

  const innatePersonality: Person['innatePersonality'] = {
    sociability: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_personality', 20, 80))),
    caution: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_personality', 20, 80))),
    discipline: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_personality', 20, 80))),
    impulsiveness: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_personality', 15, 75))),
    riskTaking: clampStat(Math.round(0.6 * riskPropensity + uniform(rng, birthYearCE, 'birth_personality', -15, 25))),
    compassion: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_personality', 25, 85))),
    ambition: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_personality', 20, 85))),
  };

  const aptitudes: Person['aptitudes'] = {
    sports: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_aptitudes', 15, 90))),
    music: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_aptitudes', 15, 90))),
    art: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_aptitudes', 15, 90))),
    academics: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_aptitudes', 15, 90))),
    business: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_aptitudes', 15, 90))),
    acting: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_aptitudes', 15, 90))),
    technology: clampStat(Math.round(uniform(rng, birthYearCE, 'birth_aptitudes', 15, 90))),
  };

  return {
    stats: { happiness, health, smarts, looks },
    secondaryStats: {
      stress,
      energy,
      fitness,
      conduct: 75,
      fame: 0,
      skillsSummary: 0,
      lifeSatisfaction,
    },
    hiddenTraits: {
      riskPropensity,
      endurance,
      specificAptitude,
      emotionalResilience,
      personalPreferenceIndex,
    },
    innatePersonality,
    aptitudes,
  };
}
