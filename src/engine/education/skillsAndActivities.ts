import {
  Activity,
  clampStat,
  EffectDescriptor,
  GameState,
  Person,
  Skill,
  SkillCode,
} from '../../domain/index.ts';
import { ACTIVITY_BY_ID } from '../../data/activities/index.ts';
import { SKILL_META_BY_CODE } from '../../data/education/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';
import { computeSkillGain, MAX_SKILL_PRACTICES_PER_YEAR } from '../core/index.ts';
import { postLedgerTransaction } from '../finance/index.ts';

export function getOrInitSkill(state: GameState, skillCode: SkillCode): Skill {
  const existing = Object.values(state.skills).find(
    (s) => s.skillCode === skillCode && s.ownerId === state.protagonistId,
  );
  if (existing) return existing;

  const meta = SKILL_META_BY_CODE.get(skillCode);
  return {
    id: `skill_${state.protagonistId}_${skillCode}`,
    version: 1,
    status: 'active',
    startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
    endDate: null,
    ownerId: state.protagonistId,
    skillCode,
    nameTH: meta?.nameTH ?? skillCode,
    nameEN: meta?.nameEN ?? skillCode,
    category: meta?.category ?? 'core',
    level: 0,
    linkedAptitudeKey: meta?.linkedAptitudeKey ?? null,
    practiceCountCurrentYear: 0,
    lastPracticedYearCE: state.meta.calendarYearCE,
    annualIdleDecayPoints: meta?.annualIdleDecayPoints ?? 1.5,
  };
}

export function practiceSkill(
  state: GameState,
  skillCode: SkillCode,
  baseGain = 4,
  costTHB = 0,
): { ok: boolean; state: GameState; gain: number; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, gain: 0, messageTH: 'ตัวละครหลักเสียชีวิตแล้ว' };
  }

  const skill = getOrInitSkill(state, skillCode);
  const priorCount = skill.lastPracticedYearCE === state.meta.calendarYearCE ? skill.practiceCountCurrentYear : 0;
  if (skill.level >= 100) {
    return { ok: false, state, gain: 0, messageTH: 'ทักษะนี้อยู่ที่ระดับสูงสุดแล้ว' };
  }
  if (priorCount >= MAX_SKILL_PRACTICES_PER_YEAR) {
    return { ok: false, state, gain: 0, messageTH: `ฝึกทักษะนี้ครบ ${MAX_SKILL_PRACTICES_PER_YEAR} ครั้งแล้ว ต้องรอปีถัดไป` };
  }
  const aptitudeScore = skill.linkedAptitudeKey ? protagonist.aptitudes[skill.linkedAptitudeKey] : 50;
  const potentialGain = computeSkillGain({
    baseGain,
    aptitudeScore,
    health: protagonist.stats.health,
    energy: protagonist.secondaryStats.energy,
    stress: protagonist.secondaryStats.stress,
    priorCountThisYear: priorCount,
  });
  const gain = Math.round(Math.min(potentialGain, 100 - skill.level) * 100) / 100;
  if (!Number.isFinite(potentialGain) || gain <= 0) {
    return { ok: false, state, gain: 0, messageTH: 'การฝึกรอบนี้ไม่เพิ่มทักษะ' };
  }

  let nextState = state;
  if (costTHB > 0) {
    const scope = nextState.finance.bankBalanceTHB >= costTHB ? 'bank_deposit' : 'personal_cash';
    const led = postLedgerTransaction(nextState, {
      transactionId: `skill_train_${skillCode}_${nextState.meta.calendarYearCE}_${nextState.finance.ledger.length + 1}`,
      yearCE: nextState.meta.calendarYearCE,
      subMonth: nextState.meta.subMonth,
      accountScope: scope,
      direction: 'outflow',
      category: 'education',
      amountTHB: costTHB,
      descriptionTH: `ค่าฝึกอบรมทักษะ (${skillCode})`,
    });
    if (!led.ok) {
      return { ok: false, state, gain: 0, messageTH: 'เงินไม่เพียงพอสำหรับค่าฝึกทักษะ' };
    }
    nextState = led.state;
  }

  const updatedSkill: Skill = {
    ...skill,
    status: 'active',
    level: clampStat(skill.level + gain),
    practiceCountCurrentYear: priorCount + 1,
    lastPracticedYearCE: nextState.meta.calendarYearCE,
  };

  return {
    ok: true,
    gain,
    state: recordSkill(nextState, updatedSkill),
    messageTH: `ฝึกทักษะ ${updatedSkill.nameTH} เพิ่มขึ้น +${gain} (ระดับปัจจุบัน ${updatedSkill.level})`,
  };
}

function recordSkill(state: GameState, skill: Skill): GameState {
  const protagonist = state.people[state.protagonistId]!;
  return {
    ...state,
    people: {
      ...state.people,
      [protagonist.id]: {
        ...protagonist,
        skillIds: protagonist.skillIds.includes(skill.id) ? protagonist.skillIds : [...protagonist.skillIds, skill.id],
      },
    },
    skills: { ...state.skills, [skill.id]: skill },
  };
}

export function gainSkillFromEducation(state: GameState, skillCode: SkillCode, gain: number, yearCE: number): GameState {
  const skill = getOrInitSkill(state, skillCode);
  return recordSkill(state, {
    ...skill,
    status: 'active',
    level: clampStat(skill.level + gain),
    practiceCountCurrentYear: skill.lastPracticedYearCE === yearCE ? skill.practiceCountCurrentYear : 0,
    lastPracticedYearCE: yearCE,
  });
}

export function applyAnnualSkillDecay(state: GameState, currentYearCE: number): GameState {
  const nextSkills: Record<string, Skill> = {};

  for (const [id, skill] of Object.entries(state.skills)) {
    const yearsIdle = currentYearCE - skill.lastPracticedYearCE;
    let nextLevel = skill.level;
    let nextStatus = skill.status;

    if (yearsIdle >= 2 && skill.level > 0) {
      nextLevel = clampStat(skill.level - skill.annualIdleDecayPoints);
      nextStatus = 'dormant';
    }

    nextSkills[id] = {
      ...skill,
      level: nextLevel,
      status: nextStatus,
      practiceCountCurrentYear: 0,
    };
  }

  return {
    ...state,
    skills: nextSkills,
  };
}

export function checkActivityEligibility(
  state: GameState,
  activity: Activity,
  options: { guardianConsented?: boolean; playerConsented?: boolean } = {},
): { eligible: boolean; reasonCode?: string; reasonTH?: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { eligible: false, reasonCode: 'PROTAGONIST_DECEASED', reasonTH: 'ตัวละครหลักเสียชีวิตแล้ว' };
  }

  const g = activity.gates;
  if (protagonist.age < g.minAge) {
    return { eligible: false, reasonCode: 'AGE_TOO_LOW', reasonTH: `ต้องมีอายุอย่างน้อย ${g.minAge} ปี` };
  }
  if (g.maxAge !== null && g.maxAge !== undefined && protagonist.age > g.maxAge) {
    return { eligible: false, reasonCode: 'AGE_TOO_HIGH', reasonTH: `อายุเกินเกณฑ์ (${g.maxAge} ปี)` };
  }
  if (!activity.allowedLifeStages.includes(protagonist.lifeStage)) {
    return { eligible: false, reasonCode: 'WRONG_LIFE_STAGE', reasonTH: 'ไม่ตรงกับช่วงวัยของกิจกรรม' };
  }

  if (g.requiresLivingGuardianConsent) {
    const hasLivingGuardian = protagonist.guardianIds.some((gid) => state.people[gid]?.isAlive);
    if (!hasLivingGuardian && !options.guardianConsented) {
      return { eligible: false, reasonCode: 'NO_GUARDIAN_CONSENT', reasonTH: 'ต้องมีผู้ปกครองที่มีชีวิตยินยอม' };
    }
  }

  if (activity.subCategory === 'elective_medical' && !options.playerConsented) {
    return { eligible: false, reasonCode: 'CONSENT_REQUIRED', reasonTH: 'ต้องยืนยันความยินยอมก่อนทำศัลยกรรม' };
  }

  if (state.finance.cashTHB + state.finance.bankBalanceTHB < g.minCashTHB) {
    return { eligible: false, reasonCode: 'INSUFFICIENT_FUNDS', reasonTH: `เงินไม่เพียงพอ (ต้องมี ${g.minCashTHB.toLocaleString('th-TH')} บาท)` };
  }
  if (protagonist.stats.health < g.minHealth) {
    return { eligible: false, reasonCode: 'HEALTH_TOO_LOW', reasonTH: `สุขภาพต่ำกว่าเกณฑ์ (${g.minHealth})` };
  }
  if (g.requiresOutdoorMode && !state.meta.outdoorEnabled) {
    return { eligible: false, reasonCode: 'OUTDOOR_MODE_OFF', reasonTH: 'ต้องเปิดโหมดกิจกรรมกลางแจ้ง (Outdoor Mode)' };
  }
  if (g.requiresFantasyMode && !state.meta.fantasyEnabled) {
    return { eligible: false, reasonCode: 'FANTASY_MODE_OFF', reasonTH: 'ต้องเปิดโหมดแฟนตาซี' };
  }
  if (state.law.isIncarcerated && !g.allowedWhileIncarcerated) {
    return { eligible: false, reasonCode: 'INCARCERATED', reasonTH: 'ไม่สามารถทำกิจกรรมนี้ขณะถูกคุมขังได้' };
  }
  if (g.requiresPassportOrVisa) {
    const hasPassport = protagonist.citizenshipLocationIds.length > 0;
    if (!hasPassport) {
      return { eligible: false, reasonCode: 'NO_PASSPORT', reasonTH: 'ต้องมีหนังสือเดินทาง/สิทธิ์เดินทาง' };
    }
  }

  const cooldownUntil = state.events.cooldownsByTemplateId[activity.id];
  if (cooldownUntil !== undefined && state.meta.calendarYearCE < cooldownUntil) {
    return { eligible: false, reasonCode: 'ON_COOLDOWN', reasonTH: 'กิจกรรมอยู่ในช่วงคูลดาวน์' };
  }

  return { eligible: true };
}

function applyActivityEffect(
  state: GameState,
  eff: EffectDescriptor,
  scale: number,
): GameState {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist) return state;

  if (eff.domain === 'stat' && eff.targetId && eff.amount !== undefined) {
    const delta = Math.round(eff.amount * scale * 100) / 100;
    const p: Person = {
      ...protagonist,
      stats: { ...protagonist.stats },
      secondaryStats: { ...protagonist.secondaryStats },
    };
    if (eff.targetId === 'happiness') p.stats.happiness = clampStat(p.stats.happiness + delta);
    else if (eff.targetId === 'health') p.stats.health = clampStat(p.stats.health + delta);
    else if (eff.targetId === 'smarts') p.stats.smarts = clampStat(p.stats.smarts + delta);
    else if (eff.targetId === 'looks') p.stats.looks = clampStat(p.stats.looks + delta);
    else if (eff.targetId === 'stress') p.secondaryStats.stress = clampStat(p.secondaryStats.stress + delta);
    else if (eff.targetId === 'energy') p.secondaryStats.energy = clampStat(p.secondaryStats.energy + delta);
    else if (eff.targetId === 'fitness') p.secondaryStats.fitness = clampStat(p.secondaryStats.fitness + delta);
    else if (eff.targetId === 'conduct') p.secondaryStats.conduct = clampStat(p.secondaryStats.conduct + delta);

    return {
      ...state,
      people: {
        ...state.people,
        [p.id]: p,
      },
    };
  }

  if (eff.domain === 'skill' && eff.targetId && eff.amount !== undefined) {
    const res = practiceSkill(state, eff.targetId as SkillCode, eff.amount * scale, 0);
    return res.state;
  }

  return state;
}

export function executeActivity(
  state: GameState,
  activityId: string,
  options: { guardianConsented?: boolean; playerConsented?: boolean } = {},
): { ok: boolean; state: GameState; succeeded: boolean; errorCode?: string; messageTH: string } {
  const activity = ACTIVITY_BY_ID.get(activityId);
  if (!activity) {
    return { ok: false, state, succeeded: false, errorCode: 'ACTIVITY_NOT_FOUND', messageTH: 'ไม่พบกิจกรรมที่เลือก' };
  }

  const check = checkActivityEligibility(state, activity, options);
  if (!check.eligible) {
    return {
      ok: false,
      state,
      succeeded: false,
      errorCode: check.reasonCode,
      messageTH: check.reasonTH ?? 'ไม่ผ่านเงื่อนไขของกิจกรรม',
    };
  }

  let nextState = state;
  if (activity.gates.minCashTHB > 0) {
    const scope = nextState.finance.bankBalanceTHB >= activity.gates.minCashTHB ? 'bank_deposit' : 'personal_cash';
    const led = postLedgerTransaction(nextState, {
      transactionId: `act_${activity.id}_${nextState.meta.calendarYearCE}_${nextState.finance.ledger.length + 1}`,
      yearCE: nextState.meta.calendarYearCE,
      subMonth: nextState.meta.subMonth,
      accountScope: scope,
      direction: 'outflow',
      category: 'activity',
      amountTHB: activity.gates.minCashTHB,
      descriptionTH: `ค่าใช้จ่ายกิจกรรม: ${activity.nameTH}`,
    });
    if (!led.ok) {
      return { ok: false, state, succeeded: false, errorCode: 'INSUFFICIENT_FUNDS', messageTH: 'ยอดเงินไม่เพียงพอ' };
    }
    nextState = led.state;
  }

  const priorCount = nextState.events.annualActivityCounts[activity.id] ?? 0;
  const scale = Math.pow(activity.diminishingReturnDecay, priorCount);

  let failed = false;
  if (activity.riskFailureProbability > 0) {
    const rng = SeededRNGEngine.fromSerialized({
      lifeId: nextState.meta.saveId,
      lifeSeed: nextState.meta.lifeSeed,
      rngVersion: 'tls-rng-v1',
      ruleSetVersion: nextState.world.ruleSetId,
      streamCursors: nextState.events.rngCursors,
      records: nextState.events.rngRecords,
    });
    const roll = rng.rollProbability(
      'outcome',
      nextState.meta.calendarYearCE,
      `activity_${activity.id}`,
      activity.riskFailureProbability,
    );
    failed = roll.success;
    const serialized = rng.serialize(10, nextState.meta.calendarYearCE);
    nextState = {
      ...nextState,
      events: {
        ...nextState.events,
        rngRecords: serialized.records,
        rngCursors: serialized.streamCursors,
      },
    };
  }

  const effects = failed ? activity.effectsOnFailure : activity.effectsOnSuccess;
  for (const eff of effects) {
    nextState = applyActivityEffect(nextState, eff, failed ? 1 : scale);
  }

  // Record elective surgery modification if successful
  if (activity.id === 'act_elective_surgery' && !failed) {
    const p = nextState.people[nextState.protagonistId]!;
    nextState = {
      ...nextState,
      people: {
        ...nextState.people,
        [p.id]: {
          ...p,
          appearance: {
            ...p.appearance,
            cosmeticModifications: [
              ...p.appearance.cosmeticModifications,
              `cosmetic_${nextState.meta.calendarYearCE}`,
            ],
          },
        },
      },
    };
  }

  const nextCooldowns = { ...nextState.events.cooldownsByTemplateId };
  if (activity.cooldownYears > 0) {
    nextCooldowns[activity.id] = nextState.meta.calendarYearCE + activity.cooldownYears;
  }

  return {
    ok: true,
    succeeded: !failed,
    state: {
      ...nextState,
      events: {
        ...nextState.events,
        annualActivityCounts: {
          ...nextState.events.annualActivityCounts,
          [activity.id]: priorCount + 1,
        },
        cooldownsByTemplateId: nextCooldowns,
      },
    },
    messageTH: failed
      ? `ทำกิจกรรม ${activity.nameTH} ไม่สำเร็จตามคาด`
      : `ทำกิจกรรม ${activity.nameTH} สำเร็จ`,
  };
}
