import { describe, expect, it } from 'vitest';
import {
  ALL_EDUCATION_PROGRAMS,
  CORE_DECAYABLE_SKILLS,
  getThaiEntranceExamLabelByEra,
} from '../../../src/data/education/index.ts';
import { ACTIVITIES_CATALOG } from '../../../src/data/activities/index.ts';
import { createNewLife } from '../../../src/engine/core/index.ts';
import {
  applyAnnualSkillDecay,
  computeTermPerformanceAndGPA,
  EducationModule,
  enrollInProgram,
  executeActivity,
  performSchoolAction,
  practiceSkill,
  processAnnualEducationProgression,
} from '../../../src/engine/education/index.ts';

describe('F15: Thai Education System, Decayable Skills & Age-Bracket Activities', () => {
  it('provides approved Thai education dataset covering all 10 levels, 4 tracks, 7 institution types, and >=16 majors', () => {
    expect(ALL_EDUCATION_PROGRAMS.every((p) => p.status === 'approved')).toBe(true);
    const levels = new Set(ALL_EDUCATION_PROGRAMS.map((p) => p.level));
    expect(levels.size).toBe(10);
    const institutions = new Set(ALL_EDUCATION_PROGRAMS.map((p) => p.institutionType));
    expect(institutions.size).toBe(7);
    const bachelorMajors = new Set(
      ALL_EDUCATION_PROGRAMS.filter((p) => p.level === 'bachelor' && p.majorId).map((p) => p.majorId),
    );
    expect(bachelorMajors.size).toBeGreaterThanOrEqual(16);
    expect(CORE_DECAYABLE_SKILLS.length).toBeGreaterThanOrEqual(8);
  });

  it('uses era-adaptive entrance exams, GPA != Smarts, prevents same-term double tuition on transfer, and supports กยศ. loans', () => {
    expect(getThaiEntranceExamLabelByEra(1998)).toContain('เอนทรานซ์');
    expect(getThaiEntranceExamLabelByEra(2012)).toContain('GAT-PAT');
    expect(getThaiEntranceExamLabelByEra(2024)).toContain('TCAS');

    // GPA != Smarts even with high smarts if effort/attendance are low
    const lowEffort = computeTermPerformanceAndGPA({
      courseworkKnowledge: 30,
      effortScore: 20,
      attendanceScore: 40,
      smarts: 95,
      academicsAptitude: 90,
      health: 80,
      stress: 20,
    });
    expect(lowEffort.termGPA).toBeLessThan(2.0);

    let state = createNewLife({ lifeSeed: 'f15-edu', birthYearCE: 2004 });
    state = {
      ...state,
      meta: { ...state.meta, calendarYearCE: 2022 },
      people: {
        ...state.people,
        [state.protagonistId]: {
          ...state.people[state.protagonistId]!,
          age: 18,
          lifeStage: 'adult',
          stats: { happiness: 80, health: 85, smarts: 85, looks: 70 },
        },
      },
      education: {
        ...state.education,
        currentGPA: 3.4,
        credentials: {
          ...state.education.credentials,
          cred_m6: {
            id: 'cred_m6',
            version: 1,
            status: 'active',
            startDate: { year: 2022, subMonth: 1 },
            endDate: null,
            ownerId: state.protagonistId,
            holderPersonId: state.protagonistId,
            credentialType: 'academic_degree',
            code: 'CRED_M6_SCI',
            nameTH: 'ม.6',
            issuingInstitutionTH: 'โรงเรียนรัฐ',
            educationLevel: 'upper_secondary',
            loggedPracticeOrFlightHours: 0,
          },
        },
      },
      finance: {
        ...state.finance,
        cashTHB: 100000,
      },
    };

    // Enroll with กยศ. student loan
    const enrolled = enrollInProgram(state, 'edu_bachelor_computer_science', { useStudentLoan: true });
    expect(enrolled.ok).toBe(true);
    expect(enrolled.state.education.studentLoanBalanceTHB).toBe(22000);
    const cashAfterEnroll = enrolled.state.finance.cashTHB;

    // Mid-term transfer to another major MUST NOT double-charge same term tuition
    const transferred = enrollInProgram(enrolled.state, 'edu_bachelor_information_technology', { isTransfer: true });
    expect(transferred.ok).toBe(true);
    expect(transferred.state.finance.cashTHB).toBe(cashAfterEnroll);

    const studied = performSchoolAction(transferred.state, 'study_hard');
    expect(studied.ok).toBe(true);
    const afterYear = processAnnualEducationProgression(studied.state, 2022);
    expect(afterYear.education.currentGPA).not.toBeNull();
  });

  it('applies diminishing returns on skill practice and 2-year idle decay', () => {
    const state = createNewLife({ lifeSeed: 'f15-skill', birthYearCE: 2000 });
    const first = practiceSkill(state, 'computing', 6);
    const second = practiceSkill(first.state, 'computing', 6);
    expect(second.gain).toBeLessThan(first.gain);

    // 1 year idle -> no decay; 2 years idle -> decays by annualIdleDecayPoints
    const noDecay = applyAnnualSkillDecay(second.state, state.meta.calendarYearCE + 1);
    const skillKey = Object.keys(noDecay.skills)[0]!;
    expect(noDecay.skills[skillKey]!.level).toBe(second.state.skills[skillKey]!.level);

    const decayed = applyAnnualSkillDecay(noDecay, state.meta.calendarYearCE + 2);
    expect(decayed.skills[skillKey]!.level).toBeLessThan(noDecay.skills[skillKey]!.level);
    expect(decayed.skills[skillKey]!.status).toBe('dormant');
  });

  it('enforces age-bracket activity gates, Outdoor mode, elective surgery consent, and cooldowns', () => {
    expect(ACTIVITIES_CATALOG.every((a) => a.status === 'approved')).toBe(true);
    const state = createNewLife({ lifeSeed: 'f15-act', birthYearCE: 2000, outdoorEnabled: false });

    // Infant activity works at age 1 with guardian
    const infantAct = executeActivity(state, 'act_infant_play_toys');
    expect(infantAct.ok).toBe(true);

    // Adult hiking requires outdoorEnabled and age >= 13
    const adultState = {
      ...state,
      meta: { ...state.meta, calendarYearCE: 2025 },
      people: {
        ...state.people,
        [state.protagonistId]: {
          ...state.people[state.protagonistId]!,
          age: 25,
          lifeStage: 'adult' as const,
          stats: { happiness: 70, health: 80, smarts: 70, looks: 70 },
        },
      },
      finance: { ...state.finance, cashTHB: 100000 },
    };

    const blockedHike = executeActivity(adultState, 'act_hobby_hiking_nature');
    expect(blockedHike.ok).toBe(false);
    expect(blockedHike.errorCode).toBe('OUTDOOR_MODE_OFF');

    // Elective surgery blocked without explicit playerConsented
    const blockedSurg = executeActivity(adultState, 'act_elective_surgery', { playerConsented: false });
    expect(blockedSurg.ok).toBe(false);
    expect(blockedSurg.errorCode).toBe('CONSENT_REQUIRED');

    const okSurg = executeActivity(adultState, 'act_elective_surgery', { playerConsented: true });
    expect(okSurg.ok).toBe(true);

    // EducationModule validateInvariants
    const mod = new EducationModule();
    expect(mod.validateInvariants(okSurg.state)).toHaveLength(0);
  });
});
