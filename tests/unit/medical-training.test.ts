import { describe, expect, it } from 'vitest';
import { OCCUPATIONS_BY_ID } from '../../src/data/careers/index.ts';
import {
  EDUCATION_PROGRAM_BY_ID,
  MEDICAL_SPECIALTIES,
  MEDICAL_TRAINING_INSTITUTIONS,
  THAI_UNIVERSITY_BY_ID,
  universityOffersProgram,
} from '../../src/data/education/index.ts';
import { GameStateSchema, type Credential } from '../../src/domain/index.ts';
import { evaluateHardRequirements, getSkillLevel, issueOrRenewLicense } from '../../src/engine/career/index.ts';
import { createNewLife } from '../../src/engine/core/index.ts';
import { enrollInProgram, performSchoolAction, processAnnualEducationProgression } from '../../src/engine/education/index.ts';
import { EducationModule } from '../../src/engine/education/EducationModule.ts';
import { createAdultTestState } from './m4-careers/testHelpers.ts';

function medicalGraduate() {
  const state = createNewLife({ lifeSeed: 'medical-residency', birthYearCE: 2000 });
  const id = state.protagonistId;
  state.meta.calendarYearCE = 2025;
  const person = state.people[id]!;
  person.age = 25;
  person.lifeStage = 'adult';
  person.stats.health = 100;
  const degree: Credential = {
    id: 'medical-degree',
    version: 1,
    status: 'active',
    startDate: { year: 2024, subMonth: 12 },
    endDate: null,
    ownerId: id,
    holderPersonId: id,
    credentialType: 'academic_degree',
    code: 'DEG_BACHELOR_MEDICINE',
    nameTH: 'แพทยศาสตรบัณฑิต',
    issuingInstitutionTH: 'ศิริราชพยาบาล',
    educationLevel: 'bachelor',
    majorId: 'medicine',
    loggedPracticeOrFlightHours: 0,
  };
  state.education.credentials[degree.id] = degree;
  state.education.credentialIds.push(degree.id);
  person.credentialIds.push(degree.id);
  return state;
}

describe('Thai medical training and specialist careers', () => {
  it.each([
    { programId: 'edu_bachelor_medicine', universityId: 'uni_mu_siriraj', age: 18, educationLevel: 'upper_secondary', majorId: 'computer_science' },
    { programId: 'edu_medicine_cumedi', universityId: 'uni_cu', age: 23, educationLevel: 'bachelor', majorId: 'computer_science' },
  ] as const)('builds employable medical skills through $programId curriculum', (scenario) => {
    const state = createAdultTestState({ ...scenario, cashTHB: 500000, health: 100, smarts: 85, skills: {} });
    const program = EDUCATION_PROGRAM_BY_ID.get(scenario.programId)!;
    const enrolled = enrollInProgram(state, program.id, { universityId: scenario.universityId, familySupport: false });
    expect(enrolled.ok).toBe(true);
    expect(getSkillLevel(enrolled.state, 'medical_care')).toBe(0);
    const practice = performSchoolAction(enrolled.state, 'study_hard');
    expect(getSkillLevel(practice.state, 'medical_care')).toBeGreaterThan(0);
    expect(getSkillLevel(enrolled.state, 'medical_care')).toBe(0);

    // Complete the curriculum without grinding voluntary training.
    let current = enrolled.state;
    for (let n = 0; n < program.durationYears; n++) {
      const yearCE = current.meta.calendarYearCE + 1;
      current = {
        ...current,
        meta: { ...current.meta, calendarYearCE: yearCE },
        people: {
          ...current.people,
          [current.protagonistId]: { ...current.people[current.protagonistId]!, age: scenario.age + n + 1 },
        },
      };
      current = processAnnualEducationProgression(current, yearCE);
      expect(getSkillLevel(current, 'medical_care')).toBeGreaterThan(0);
    }
    expect(current.education.enrolledProgramIds).toEqual([]);
    expect(getSkillLevel(current, 'medical_care')).toBeGreaterThanOrEqual(65);
    const licensed = issueOrRenewLicense(current, 'LIC_MEDICAL_MD', 100);
    expect(licensed.ok).toBe(true);
    expect(evaluateHardRequirements(licensed.state, OCCUPATIONS_BY_ID['C10-01']!).passed).toBe(true);
  });

  it('links named MD tracks to their institution and enforces graduate entry', () => {
    const standard = EDUCATION_PROGRAM_BY_ID.get('edu_bachelor_medicine')!;
    const cumedi = EDUCATION_PROGRAM_BY_ID.get('edu_medicine_cumedi')!;
    const cra = EDUCATION_PROGRAM_BY_ID.get('edu_medicine_cra')!;
    expect(standard.durationYears).toBe(6);
    expect(cumedi.durationYears).toBe(4);
    expect(cra.durationYears).toBe(7);
    expect(universityOffersProgram(THAI_UNIVERSITY_BY_ID.get('uni_cu')!, cumedi)).toBe(true);
    expect(universityOffersProgram(THAI_UNIVERSITY_BY_ID.get('uni_tu')!, cumedi)).toBe(false);
    expect(universityOffersProgram(THAI_UNIVERSITY_BY_ID.get('uni_cra')!, standard)).toBe(false);
    expect(enrollInProgram(medicalGraduate(), cumedi.id, { universityId: 'uni_ru' }).ok).toBe(false);
    const withoutBachelor = medicalGraduate();
    withoutBachelor.education.credentials = {};
    expect(enrollInProgram(withoutBachelor, cumedi.id, { universityId: 'uni_cu' }).ok).toBe(false);
  });

  it('requires an active medical license, trains at an available institution and unlocks only the matching specialist job', () => {
    const module = new EducationModule();
    const graduate = medicalGraduate();
    const ctx = { yearCE: 2025, ruleSetId: graduate.world.ruleSetId, turnId: 'test' };
    const enroll = (state: typeof graduate, specialtyId: string, institutionId: string) =>
      module.executePlayerAction(state, {
        domain: 'education',
        actionId: 'start_medical_residency',
        timePointsCost: 0,
        payload: { specialtyId, institutionId },
      }, ctx);
    expect(enroll(graduate, 'internal', 'uni_mu_siriraj').ok).toBe(false);
    const licensed = issueOrRenewLicense(graduate, 'LIC_MEDICAL_MD', 100);
    expect(licensed.ok).toBe(true);
    expect(enroll(licensed.state, 'radiology', 'uni_buu').ok).toBe(false);
    expect(issueOrRenewLicense(licensed.state, 'LIC_MEDICAL_SPEC_RADIOLOGY', 100).ok).toBe(false);

    const enrollment = enroll(licensed.state, 'radiology', 'uni_mu_siriraj');
    expect(enrollment.ok).toBe(true);
    expect(enroll(enrollment.state, 'internal', 'uni_buu').ok).toBe(false);
    let state = GameStateSchema.parse(enrollment.state);
    for (const yearCE of [2026, 2027, 2028]) {
      state = module.onYearEnd(
        { ...state, meta: { ...state.meta, calendarYearCE: yearCE } },
        { ...ctx, yearCE },
      );
    }
    expect(state.education.medicalResidency).toBeNull();
    const completion = Object.values(state.education.credentials).find((c) => c.code === 'TRAIN_MEDICAL_RADIOLOGY');
    expect(completion?.issuingInstitutionTH).toContain('ศิริราช');
    expect(issueOrRenewLicense(state, 'LIC_MEDICAL_SPEC_INTERNAL', 100).ok).toBe(false);
    const board = issueOrRenewLicense(state, 'LIC_MEDICAL_SPEC_RADIOLOGY', 100);
    expect(board.ok).toBe(true);

    const radiologist = OCCUPATIONS_BY_ID['EXT-MED-RADIOLOGY']!;
    expect(evaluateHardRequirements(state, radiologist).missingReasonsTH.join(' ')).toContain('LIC_MEDICAL_SPEC_RADIOLOGY');
    expect(evaluateHardRequirements(board.state, radiologist).missingReasonsTH.join(' ')).not.toContain('LIC_MEDICAL_SPEC_RADIOLOGY');
    expect(evaluateHardRequirements(board.state, OCCUPATIONS_BY_ID['C10-02']!).missingReasonsTH.join(' ')).toContain('LIC_MEDICAL_SPEC_INTERNAL');
  });

  it('pairs each listed specialty with a distinct board and occupation', () => {
    expect(MEDICAL_TRAINING_INSTITUTIONS).toHaveLength(20);
    for (const specialty of MEDICAL_SPECIALTIES) {
      expect(OCCUPATIONS_BY_ID[specialty.occupationId]?.hardRequirements.requiredCredentialCodes)
        .toEqual(['LIC_MEDICAL_MD', specialty.boardCode]);
      expect(MEDICAL_TRAINING_INSTITUTIONS.some((institution) => institution.specialtyIds.includes(specialty.id))).toBe(true);
    }
  });
});
