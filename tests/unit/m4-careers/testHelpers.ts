import type { Credential, GameState, Skill } from '../../../src/domain/index.ts';
import { createNewLife } from '../../../src/engine/core/index.ts';

export function createAdultTestState(overrides?: {
  age?: number;
  birthSex?: 'male' | 'female';
  smarts?: number;
  health?: number;
  fitness?: number;
  cashTHB?: number;
  bankBalanceTHB?: number;
  skills?: Record<string, number>;
  educationLevel?: 'upper_secondary' | 'bachelor' | 'master' | 'doctorate';
  majorId?: 'medicine' | 'law' | 'engineering' | 'education_teaching' | 'accounting' | 'computer_science';
  licenseCodes?: string[];
}): GameState {
  const age = overrides?.age ?? 25;
  const base = createNewLife({
    lifeSeed: 'm4-test-seed-2568',
    birthProvinceId: 'TH-10',
    birthSex: overrides?.birthSex ?? 'male',
    birthYearCE: 2025 - age,
  });

  const yearCE = 2025;
  const protagonist = base.people[base.protagonistId]!;

  const skills: GameState['skills'] = {};
  for (const [code, level] of Object.entries(overrides?.skills ?? { service: 60, communication: 60, calculation: 60, computing: 60 })) {
    skills[code] = {
      id: code,
      version: 1,
      status: 'active',
      startDate: { year: yearCE, subMonth: 1 },
      endDate: null,
      ownerId: protagonist.id,
      skillCode: code as Skill['skillCode'],
      nameTH: code,
      nameEN: code,
      category: 'professional',
      level,
      linkedAptitudeKey: null,
      practiceCountCurrentYear: 0,
      lastPracticedYearCE: yearCE,
      annualIdleDecayPoints: 1,
    };
  }

  const credentials: Record<string, Credential> = {};
  const credentialIds: string[] = [];

  if (overrides?.educationLevel) {
    const degId = `CRED-DEG-${overrides.educationLevel}`;
    credentials[degId] = {
      id: degId,
      version: 1,
      status: 'active',
      startDate: { year: yearCE - 2, subMonth: 5 },
      endDate: null,
      ownerId: protagonist.id,
      holderPersonId: protagonist.id,
      credentialType: 'academic_degree',
      code: `DEG_${overrides.educationLevel.toUpperCase()}`,
      nameTH: overrides.educationLevel,
      issuingInstitutionTH: 'มหาวิทยาลัยจำลอง',
      programId: null,
      educationLevel: overrides.educationLevel,
      majorId: overrides.majorId ?? 'general',
      finalGPA: 3.4,
      loggedPracticeOrFlightHours: 0,
      examScore: null,
    };
    credentialIds.push(degId);
  }

  for (const code of overrides?.licenseCodes ?? []) {
    const licId = `CRED-${code}`;
    credentials[licId] = {
      id: licId,
      version: 1,
      status: 'active',
      startDate: { year: yearCE - 1, subMonth: 1 },
      endDate: { year: yearCE + 4, subMonth: 12 },
      ownerId: protagonist.id,
      holderPersonId: protagonist.id,
      credentialType: 'professional_license',
      code,
      nameTH: code,
      issuingInstitutionTH: 'สภาวิชาชีพจำลอง',
      programId: null,
      educationLevel: null,
      majorId: null,
      finalGPA: null,
      loggedPracticeOrFlightHours: 200,
      examScore: 80,
    };
    credentialIds.push(licId);
  }

  return {
    ...base,
    meta: {
      ...base.meta,
      calendarYearCE: 2025,
    },
    people: {
      ...base.people,
      [protagonist.id]: {
        ...protagonist,
        age,
        lifeStage: age >= 60 ? 'senior' : 'adult',
        credentialIds,
        stats: {
          ...protagonist.stats,
          smarts: overrides?.smarts ?? 70,
          health: overrides?.health ?? 80,
        },
        secondaryStats: {
          ...protagonist.secondaryStats,
          fitness: overrides?.fitness ?? 75,
          skillsSummary: 65,
        },
      },
    },
    skills,
    education: {
      ...base.education,
      credentialIds,
      credentials,
    },
    finance: {
      ...base.finance,
      cashTHB: overrides?.cashTHB ?? 100_000,
      bankBalanceTHB: overrides?.bankBalanceTHB ?? 500_000,
    },
  };
}
