import { GameState } from '../../domain/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';

export function getBaseAgeMortalityHazard(age: number): number {
  if (age <= 0) return 0.004;
  if (age <= 14) return 0.0003;
  if (age <= 29) return 0.0008;
  if (age <= 44) return 0.0015;
  if (age <= 59) return 0.0045;
  if (age <= 69) return 0.014;
  if (age <= 79) return 0.038;
  if (age <= 89) return 0.095;
  if (age <= 99) return 0.22;
  if (age <= 114) return 0.45;
  return 0.75;
}

export function computeAnnualMortalityHazard(state: GameState): number {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) return 0;

  // NOTE: cashTHB === 0 and happiness === 0 NEVER cause instant death or add mortality hazard directly.
  const baseAgeHazard = getBaseAgeMortalityHazard(protagonist.age);

  const healthModifier =
    protagonist.stats.health < 30
      ? Math.pow((30 - protagonist.stats.health) / 30, 2) * 0.12
      : 0;

  let conditionHazard = 0;
  for (const cond of Object.values(state.health.conditions)) {
    if (cond.status === 'cured') continue;
    let delta = cond.annualMortalityHazardDelta;
    if (cond.status === 'in_remission') {
      delta *= 0.3;
    } else if (cond.activeTreatmentId) {
      delta *= 0.5;
    }
    conditionHazard += delta;
  }

  let lifestyleModifier = 0;
  if (protagonist.secondaryStats.stress > 85) {
    lifestyleModifier += 0.008;
  }
  if (state.health.addictions.length > 0) {
    lifestyleModifier += 0.01;
  }

  return Math.max(0, Math.min(0.95, baseAgeHazard + healthModifier + conditionHazard + lifestyleModifier));
}

export function selectNonGraphicDeathCauseTH(state: GameState): string {
  const protagonist = state.people[state.protagonistId];
  const fatalCond = Object.values(state.health.conditions)
    .filter((c) => c.status !== 'cured' && c.annualMortalityHazardDelta > 0)
    .sort((a, b) => b.annualMortalityHazardDelta - a.annualMortalityHazardDelta)[0];

  if (fatalCond) {
    return `ภาวะแทรกซ้อนจาก${fatalCond.nameTH}`;
  }
  if (protagonist && protagonist.age >= 75) {
    return 'ชราภาพตามธรรมชาติ';
  }
  return 'ภาวะหัวใจล้มเหลวเฉียบพลัน';
}

export function evaluateAnnualMortality(
  state: GameState,
  yearCE: number,
  subMonth = 12,
): GameState {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) return state;

  const hazard = computeAnnualMortalityHazard(state);
  const rng = SeededRNGEngine.fromSerialized({
    lifeId: state.meta.saveId,
    lifeSeed: state.meta.lifeSeed,
    rngVersion: 'tls-rng-v1',
    ruleSetVersion: state.world.ruleSetId,
    streamCursors: state.events.rngCursors,
    records: state.events.rngRecords,
  });

  const { success: died } = rng.rollProbability(
    'health',
    yearCE,
    `actuarial_mortality_${protagonist.id}_${protagonist.age}`,
    hazard,
  );
  const serialized = rng.serialize(10, yearCE);

  if (!died) {
    return {
      ...state,
      events: {
        ...state.events,
        rngRecords: serialized.records,
        rngCursors: serialized.streamCursors,
      },
    };
  }

  const deathCauseTH = selectNonGraphicDeathCauseTH(state);
  const deceasedProtagonist = {
    ...protagonist,
    status: 'deceased' as const,
    isAlive: false,
    endDate: { year: yearCE, subMonth },
    deathCauseTH,
  };

  return {
    ...state,
    people: {
      ...state.people,
      [deceasedProtagonist.id]: deceasedProtagonist,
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
          id: `log_death_${yearCE}_${subMonth}`,
          yearCE,
          subMonth,
          age: protagonist.age,
          category: 'death',
          textTH: `${protagonist.firstNameTH} ${protagonist.lastNameTH} ถึงแก่กรรมด้วยวัย ${protagonist.age} ปี (${deathCauseTH})`,
        },
      ],
    },
  };
}
