import { describe, expect, it } from 'vitest';
import {
  ALL_EDUCATION_PROGRAMS,
  BACHELOR_PROGRAMS,
  GRADUATE_PROGRAMS,
  SERVICE_ACADEMY_PROGRAMS,
  THAI_UNIVERSITIES,
  universityOffersProgram,
} from '../../src/data/education/index.ts';
import { CAREER_GROUPS, OCCUPATIONS } from '../../src/data/careers/index.ts';
import { createNewLife } from '../../src/engine/core/index.ts';
import {
  enrollInProgram,
  getEducationAdmissionAgeBlockTH,
  getPendingEducationMilestone,
  processAnnualEducationProgression,
} from '../../src/engine/education/index.ts';
import { generateAnnualVacancies } from '../../src/engine/career/index.ts';
import { GameController } from '../../src/game/GameController.ts';

function withCredential(
  state: ReturnType<typeof createNewLife>,
  opts: {
    age: number;
    level: 'lower_secondary' | 'upper_secondary' | 'bachelor';
    majorId?: 'science_math' | 'computer_science' | null;
    cashTHB?: number;
  },
) {
  return {
    ...state,
    meta: { ...state.meta, calendarYearCE: 2000 + opts.age },
    people: {
      ...state.people,
      [state.protagonistId]: {
        ...state.people[state.protagonistId]!,
        age: opts.age,
        lifeStage: opts.age >= 18 ? ('adult' as const) : ('teen' as const),
        stats: { happiness: 70, health: 80, smarts: 45, looks: 60 },
      },
    },
    finance: {
      ...state.finance,
      cashTHB: opts.cashTHB ?? 200_000,
    },
    education: {
      ...state.education,
      currentGPA: 2.1,
      enrolledProgramIds: [],
      credentials: {
        ...state.education.credentials,
        [`cred_${opts.level}`]: {
          id: `cred_${opts.level}`,
          version: 1,
          status: 'active' as const,
          startDate: { year: 2000 + opts.age, subMonth: 1 },
          endDate: null,
          ownerId: state.protagonistId,
          holderPersonId: state.protagonistId,
          credentialType: 'academic_degree' as const,
          code: `CRED_${opts.level.toUpperCase()}`,
          nameTH: opts.level,
          issuingInstitutionTH: 'โรงเรียนรัฐ',
          educationLevel: opts.level,
          majorId: opts.majorId ?? null,
          loggedPracticeOrFlightHours: 0,
        },
      },
    },
  };
}

describe('Free High School & University Choice + Categorized Careers', () => {
  it('allows lifelong enrollment only for a supported open university program', () => {
    const state = withCredential(createNewLife({ lifeSeed: 'open-university', birthYearCE: 2000 }), {
      age: 67,
      level: 'upper_secondary',
    });
    state.education.credentials.cred_upper_secondary!.startDate.year = 2018;

    for (const universityId of ['uni_ru', 'uni_stou']) {
      const enrollment = enrollInProgram(state, 'edu_bachelor_law', { universityId, familySupport: false });
      expect(enrollment.ok).toBe(true);
      expect(enrollment.state.education.enrolledProgramIds).toEqual(['edu_bachelor_law']);
      expect(enrollment.state.world.flags.enrolledUniversityByProgramId).toMatchObject({
        edu_bachelor_law: universityId,
      });
    }

    expect(enrollInProgram(state, 'edu_bachelor_law', { universityId: 'uni_cu' }).ok).toBe(false);
    expect(enrollInProgram(state, 'edu_bachelor_medicine', { universityId: 'uni_ru' }).ok).toBe(false);
    const noPrerequisites = { ...state, education: { ...state.education, credentials: {} } };
    expect(enrollInProgram(noPrerequisites, 'edu_bachelor_law', { universityId: 'uni_ru' }).ok).toBe(false);
  });

  it('exposes all high school, PWC, and NFE tracks freely at age 15 and allows track transfer', () => {
    const base = createNewLife({ lifeSeed: 'free-hs', birthYearCE: 2000 });
    const teen = withCredential(base, { age: 15, level: 'lower_secondary' });

    const prompt = getPendingEducationMilestone(teen, new Set());
    expect(prompt?.milestoneId).toBe('upper_secondary');
    expect(prompt?.options.length).toBeGreaterThanOrEqual(13);

    const hasArtsMath = prompt?.options.some((o) => o.programId === 'edu_upper_sec_arts_math');
    const hasSciComp = prompt?.options.some((o) => o.programId === 'edu_upper_sec_sci_comp');
    const hasPwcIt = prompt?.options.some((o) => o.programId === 'edu_pwc_it');
    expect(hasArtsMath).toBe(true);
    expect(hasSciComp).toBe(true);
    expect(hasPwcIt).toBe(true);

    // Free enrollment even with modest GPA/smarts
    const enrolled = enrollInProgram(teen, 'edu_upper_sec_sci_comp', { familySupport: true });
    expect(enrolled.ok).toBe(true);
    expect(enrolled.state.education.enrolledProgramIds).toContain('edu_upper_sec_sci_comp');

    // Transfer from ม.ปลาย to ปวช. seamlessly without double charging
    const cashAfter = enrolled.state.finance.cashTHB;
    const transferred = enrollInProgram(enrolled.state, 'edu_pwc_it', {
      isTransfer: true,
      familySupport: true,
    });
    expect(transferred.ok).toBe(true);
    expect(transferred.state.education.enrolledProgramIds).toEqual(['edu_pwc_it']);
    expect(transferred.state.finance.cashTHB).toBe(cashAfter);
  });

  it('offers four service academies with admission requirements and a graduation credential', () => {
    const base = createNewLife({ lifeSeed: 'service-academy', birthYearCE: 2000 });
    const state = withCredential(base, { age: 18, level: 'upper_secondary' });
    const person = state.people[state.protagonistId]!;
    person.secondaryStats.fitness = 49;
    expect(enrollInProgram(state, 'edu_service_army_nco').messageTH).toContain('สมรรถภาพ');
    person.secondaryStats.fitness = 75;
    person.stats.smarts = 100;
    person.aptitudes.academics = 100;
    state.education.currentGPA = 4;
    expect(SERVICE_ACADEMY_PROGRAMS).toHaveLength(4);
    for (const program of SERVICE_ACADEMY_PROGRAMS) {
      expect(enrollInProgram(state, program.id).ok).toBe(true);
    }
    const training = enrollInProgram(state, 'edu_service_army_nco').state;
    const graduated = processAnnualEducationProgression(training, state.meta.calendarYearCE + 1);
    expect(Object.values(graduated.education.credentials)).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'CRED_SERVICE_ARMY_NCO' }),
    ]));
  });

  it('exposes all 22 bachelor majors, 4 PWS diplomas and 4 service academies at age 18 and 8 graduate programs after bachelor', () => {
    expect(BACHELOR_PROGRAMS.length).toBe(22);
    expect(GRADUATE_PROGRAMS.length).toBe(8);
    expect(ALL_EDUCATION_PROGRAMS.every((p) => p.status === 'approved')).toBe(true);

    const base = createNewLife({ lifeSeed: 'free-uni', birthYearCE: 2000 });
    const gradM6 = withCredential(base, { age: 18, level: 'upper_secondary', majorId: 'science_math' });

    const prompt = getPendingEducationMilestone(gradM6, new Set());
    expect(prompt?.milestoneId).toBe('higher_education');
    expect(prompt?.options.filter((option) => !option.programId.startsWith('edu_medicine_'))).toHaveLength(30);
    expect(prompt?.options.some((option) => option.programId === 'edu_medicine_cra')).toBe(true);

    // Freely enroll in Medicine, Dentistry, Pharmacy, or Veterinary even with modest stats/GPA
    for (const progId of [
      'edu_bachelor_medicine',
      'edu_bachelor_dentistry',
      'edu_bachelor_pharmacy',
      'edu_bachelor_veterinary_medicine',
    ]) {
      const res = enrollInProgram(gradM6, progId, { useStudentLoan: true });
      expect(res.ok, `Expected ${progId} to enroll freely: ${res.messageTH}`).toBe(true);
    }

    // Graduate programs freely enrollable after Bachelor
    const gradBach = withCredential(base, { age: 22, level: 'bachelor', majorId: 'computer_science' });
    const masterRes = enrollInProgram(gradBach, 'edu_master_law', { useStudentLoan: true });
    expect(masterRes.ok).toBe(true);
  });

  it('generates vacancies covering all 29 career groups and supports direct categorized occupation application', () => {
    const gc = new GameController();
    let state = gc.newGame({ lifeSeed: 'careers-29', birthYearCE: 2000 });
    state = withCredential(state, { age: 24, level: 'upper_secondary' });
    state = {
      ...state,
      skills: {
        sk_service: {
          id: 'sk_service',
          version: 1,
          status: 'active',
          startDate: { year: 2024, subMonth: 1 },
          endDate: null,
          ownerId: state.protagonistId,
          skillCode: 'service',
          nameTH: 'บริการ',
          nameEN: 'Service',
          category: 'core',
          level: 60,
          practiceCountCurrentYear: 0,
          lastPracticedYearCE: 2024,
          annualIdleDecayPoints: 1,
        },
        sk_calc: {
          id: 'sk_calc',
          version: 1,
          status: 'active',
          startDate: { year: 2024, subMonth: 1 },
          endDate: null,
          ownerId: state.protagonistId,
          skillCode: 'calculation',
          nameTH: 'การคำนวณ',
          nameEN: 'Calculation',
          category: 'core',
          level: 60,
          practiceCountCurrentYear: 0,
          lastPracticedYearCE: 2024,
          annualIdleDecayPoints: 1.5,
        },
        sk_comm: {
          id: 'sk_comm',
          version: 1,
          status: 'active',
          startDate: { year: 2024, subMonth: 1 },
          endDate: null,
          ownerId: state.protagonistId,
          skillCode: 'communication',
          nameTH: 'การสื่อสาร',
          nameEN: 'Communication',
          category: 'core',
          level: 60,
          practiceCountCurrentYear: 0,
          lastPracticedYearCE: 2024,
          annualIdleDecayPoints: 1.5,
        },
      },
    };

    const withVacancies = generateAnnualVacancies(state);
    const coveredGroups = new Set(
      Object.values(withVacancies.career.vacancies)
        .filter((v) => v.status === 'open')
        .map((v) => OCCUPATIONS.find((o) => o.id === v.occupationId)?.groupId)
        .filter(Boolean),
    );
    expect(coveredGroups.size).toBe(Object.keys(CAREER_GROUPS).length);

    // Direct application to an occupation with no pre-existing open vacancy
    const cleanState = {
      ...state,
      career: { ...state.career, vacancies: {} },
    };
    const applyRetail = gc.dispatchAction(cleanState, 'career', 'apply_occupation', 1, {
      occupationId: 'C01-01',
    });
    expect(applyRetail.ok).toBe(true);
    expect(Object.keys(applyRetail.state.career.applications).length).toBe(1);

    // Hard-gate still enforced on direct application (MD without degree/license)
    const applyDoctor = gc.dispatchAction(cleanState, 'career', 'apply_occupation', 1, {
      occupationId: 'C10-01',
    });
    expect(applyDoctor.ok).toBe(false);
    expect(applyDoctor.errorCode).toBe('HARD_GATE_FAILED');
  });
});

describe('age-25 education cutoff and expanded graduate catalog', () => {
  it('has many master and doctorate programs', async () => {
    const { ALL_EDUCATION_PROGRAMS } = await import('../../src/data/education/index.ts');
    expect(ALL_EDUCATION_PROGRAMS.filter((p) => p.level === 'master').length).toBeGreaterThanOrEqual(40);
    expect(ALL_EDUCATION_PROGRAMS.filter((p) => p.level === 'doctorate').length).toBeGreaterThanOrEqual(25);
    expect(new Set(ALL_EDUCATION_PROGRAMS.map((p) => p.id)).size).toBe(ALL_EDUCATION_PROGRAMS.length);
  });
  it('allows an older graduate to apply for graduate study at regular universities', () => {
    const state = withCredential(createNewLife({ lifeSeed: 'older-graduate', birthYearCE: 2000 }), {
      age: 45,
      level: 'bachelor',
      majorId: 'computer_science',
    });
    state.education.credentials.cred_bachelor!.startDate.year = 2020;

    for (const level of ['master', 'doctorate']) {
      const availableUniversities = THAI_UNIVERSITIES.filter((university) =>
        GRADUATE_PROGRAMS.some((program) =>
          program.level === level &&
          universityOffersProgram(university, program) &&
          !getEducationAdmissionAgeBlockTH(state, program, university.id),
        ),
      );
      expect(availableUniversities.length).toBeGreaterThan(2);
    }

    for (const [programId, universityId] of [
      ['edu_master_mba', 'uni_cu'],
      ['edu_phd_research', 'uni_cmu'],
    ] as const) {
      expect(enrollInProgram(state, programId, { universityId }).ok).toBe(true);
    }
    expect(getEducationAdmissionAgeBlockTH(state, BACHELOR_PROGRAMS.find((p) =>
      p.majorId === 'business_admin',
    )!, 'uni_cu')).not.toBeNull();
    expect(getPendingEducationMilestone(state, new Set())).toBeNull();
  });

  it('blocks enrolling at age 25+ unless in graduate study', async () => {
    const { getEducationReturnBlockTH } = await import('../../src/engine/education/index.ts');
    const { GameController } = await import('../../src/game/GameController.ts');
    const gc = new GameController();
    const s = gc.newGame({ lifeSeed: 'edu25', birthYearCE: 2000 });
    const pid = s.protagonistId;
    const old = { ...s, education: { ...s.education, enrolledProgramIds: [] }, people: { ...s.people, [pid]: { ...s.people[pid]!, age: 26 } } };
    expect(getEducationReturnBlockTH(old)).not.toBeNull();
    const young = { ...old, people: { ...old.people, [pid]: { ...old.people[pid]!, age: 24 } } };
    expect(getEducationReturnBlockTH(young)).toBeNull();
    const inMaster = { ...old, education: { ...old.education, enrolledProgramIds: ['edu_master_mba'] } };
    expect(getEducationReturnBlockTH(inMaster)).toBeNull();
  });
});

describe('family background occupations', () => {
  it('gives guardians occupations and includes prestige roles across seeds', () => {
    const seen = new Set<string>();
    let prestige = 0;
    for (let i = 0; i < 400; i++) {
      const s = createNewLife({ lifeSeed: `fam_${i}`, birthYearCE: 2000 });
      for (const gid of s.people[s.protagonistId]!.guardianIds) {
        const a = s.people[gid]!.npcAutonomy!;
        expect(a.occupationTH).toBeTruthy();
        seen.add(a.occupationTH!);
        if (a.isPrestigeOccupation) prestige += 1;
      }
    }
    expect(seen.size).toBeGreaterThan(30);
    expect(prestige).toBeGreaterThan(0);
  });
  it('can start as a prime-minister family via billionaire scenario seeds', () => {
    const found = Array.from({ length: 300 }, (_, i) =>
      createNewLife({ lifeSeed: `pm_${i}`, birthYearCE: 2000, mode: 'scenario', scenarioId: 'billionaire_heir' }),
    ).some((s) => s.people[s.protagonistId]!.guardianIds.some((g) => s.people[g]!.npcAutonomy?.occupationTH === 'นายกรัฐมนตรี'));
    expect(found).toBe(true);
  });
});

describe('bank-first deduction, medical age 30, transfer extension, and master popup', () => {
  it('deducts from bank account before cash and splits across bank + cash cleanly', async () => {
    const { deductBankFirst } = await import('../../src/engine/finance/index.ts');
    const s = createNewLife({ lifeSeed: 'bank_first_1', birthYearCE: 2000 });
    const funded = { ...s, finance: { ...s.finance, bankBalanceTHB: 1000, cashTHB: 800 } };
    const r1 = deductBankFirst(funded, {
      transactionId: 'tx_bf_1',
      yearCE: 2020,
      subMonth: 1,
      category: 'cost_of_living',
      amountTHB: 600,
      descriptionTH: 'ทดสอบหักบัญชีก่อน',
    });
    expect(r1.ok).toBe(true);
    expect(r1.state.finance.bankBalanceTHB).toBe(400);
    expect(r1.state.finance.cashTHB).toBe(800);

    const r2 = deductBankFirst(r1.state, {
      transactionId: 'tx_bf_2',
      yearCE: 2020,
      subMonth: 2,
      category: 'cost_of_living',
      amountTHB: 700,
      descriptionTH: 'ทดสอบหักบัญชีแล้วต่อเงินสด',
    });
    expect(r2.ok).toBe(true);
    expect(r2.state.finance.bankBalanceTHB).toBe(0);
    expect(r2.state.finance.cashTHB).toBe(500);
  });

  it('allows medical majors up to age 30 and extends cutoff on major transfer', async () => {
    const { getEducationReturnBlockTH, getPendingEducationMilestone } = await import('../../src/engine/education/index.ts');
    const s = createNewLife({ lifeSeed: 'med_30', birthYearCE: 2000 });
    const pid = s.protagonistId;
    const at29 = {
      ...s,
      education: { ...s.education, enrolledProgramIds: [] },
      people: { ...s.people, [pid]: { ...s.people[pid]!, age: 29 } },
    };
    expect(getEducationReturnBlockTH(at29, { level: 'bachelor', majorId: 'medicine' })).toBeNull();
    expect(getEducationReturnBlockTH(at29, { level: 'bachelor', majorId: 'business_admin' })).not.toBeNull();

    const transferredAt26 = {
      ...s,
      world: { ...s.world, flags: { ...s.world.flags, educationTransferCount: 1 } },
      education: { ...s.education, enrolledProgramIds: [] },
      people: { ...s.people, [pid]: { ...s.people[pid]!, age: 26 } },
    };
    expect(getEducationReturnBlockTH(transferredAt26, { level: 'bachelor', majorId: 'business_admin' })).toBeNull();

    const gradBachelor = {
      ...s,
      people: { ...s.people, [pid]: { ...s.people[pid]!, age: 22 } },
      education: {
        ...s.education,
        enrolledProgramIds: [],
        credentials: {
          cred_b: {
            id: 'cred_b',
            version: 1,
            status: 'active' as const,
            startDate: { year: 2022, subMonth: 1 },
            endDate: null,
            ownerId: pid,
            holderPersonId: pid,
            credentialType: 'academic_degree' as const,
            code: 'DEG_BACHELOR_CS',
            nameTH: 'ปริญญาตรี',
            issuingInstitutionTH: 'มหาวิทยาลัย',
            educationLevel: 'bachelor' as const,
            majorId: 'computer_science' as const,
            loggedPracticeOrFlightHours: 0,
          },
        },
      },
    };
    const prompt = getPendingEducationMilestone(gradBachelor, new Set());
    expect(prompt?.milestoneId).toBe('graduate_master');
    expect(prompt?.options.length).toBeGreaterThanOrEqual(40);
  });
});

describe('Thai tax deductions (hospital 2x, charity 1x, RMF/SSF, Easy E-Receipt)', () => {
  it('reduces simulated Thai PIT when donations and RMF deductions are recorded', async () => {
    const { computeSimulatedThaiPIT } = await import('../../src/engine/finance/index.ts');
    const base = createNewLife({ lifeSeed: 'tax_ded_1', birthYearCE: 2000 });
    const withoutDed = computeSimulatedThaiPIT(base, 1_500_000);
    const withDedState = {
      ...base,
      world: {
        ...base.world,
        flags: {
          ...base.world.flags,
          taxDeductionsCurrentYear: {
            hospitalEduDonationTHB: 50_000, // 2x = 100,000
            charityDonationTHB: 30_000,
            rmfSsfThaiEsgTHB: 200_000,
            easyEReceiptTHB: 50_000,
            taxShelterLaunderedTHB: 0,
          },
        },
      },
    };
    const withDed = computeSimulatedThaiPIT(withDedState, 1_500_000);
    expect(withDed.totalDeductionsTHB).toBeGreaterThan(withoutDed.totalDeductionsTHB + 350_000);
    expect(withDed.taxOwedTHB).toBeLessThan(withoutDed.taxOwedTHB);
  });
});
