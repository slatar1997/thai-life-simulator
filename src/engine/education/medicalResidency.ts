import { clampStat, type Credential, type GameState } from '../../domain/index.ts';
import { MEDICAL_LICENSE_CODE, MEDICAL_SPECIALTIES, MEDICAL_TRAINING_INSTITUTIONS } from '../../data/education/medicalTraining.ts';
import { getOrInitSkill } from './skillsAndActivities.ts';

export function hasMedicalDegree(state: GameState): boolean {
  return Object.values(state.education.credentials).some((credential) =>
    credential.holderPersonId === state.protagonistId &&
    credential.status === 'active' &&
    credential.credentialType === 'academic_degree' &&
    credential.educationLevel === 'bachelor' &&
    credential.majorId === 'medicine',
  );
}

export function hasActiveMedicalLicense(state: GameState): boolean {
  return Object.values(state.education.credentials).some((credential) =>
    credential.holderPersonId === state.protagonistId &&
    credential.code === MEDICAL_LICENSE_CODE &&
    credential.status === 'active' &&
    (!credential.endDate || credential.endDate.year >= state.meta.calendarYearCE),
  );
}

export function startMedicalResidency(
  state: GameState,
  specialtyId: string,
  institutionId: string,
): { ok: boolean; state: GameState; messageTH: string } {
  const specialty = MEDICAL_SPECIALTIES.find((entry) => entry.id === specialtyId);
  const institution = MEDICAL_TRAINING_INSTITUTIONS.find((entry) => entry.id === institutionId);
  if (!specialty || !institution?.specialtyIds.includes(specialtyId)) {
    return { ok: false, state, messageTH: 'สถาบันที่เลือกไม่ได้เปิดฝึกอบรมสาขานี้ในเกม' };
  }
  if (!state.people[state.protagonistId]?.isAlive || !hasMedicalDegree(state) || !hasActiveMedicalLicense(state)) {
    return { ok: false, state, messageTH: 'ต้องจบ พ.บ. และมีใบประกอบวิชาชีพเวชกรรมที่ยังใช้งานได้' };
  }
  if (state.education.medicalResidency || state.education.enrolledProgramIds.length > 0) {
    return { ok: false, state, messageTH: 'ต้องจบหรือออกจากหลักสูตรปัจจุบันก่อนสมัครฝึกอบรม' };
  }
  if (Object.values(state.education.credentials).some((credential) => credential.code === specialty.trainingCode)) {
    return { ok: false, state, messageTH: 'ผ่านการฝึกอบรมสาขานี้แล้ว สามารถสมัครสอบวุฒิบัตรได้' };
  }

  return {
    ok: true,
    state: {
      ...state,
      education: {
        ...state.education,
        medicalResidency: { specialtyId, institutionId, yearsCompleted: 0, lastTrainingYearCE: state.meta.calendarYearCE },
      },
    },
    messageTH: `เริ่มฝึกแพทย์ประจำบ้าน สาขา${specialty.nameTH} ที่${institution.nameTH}`,
  };
}

export function advanceMedicalResidency(state: GameState, yearCE: number): GameState {
  const progress = state.education.medicalResidency;
  const person = state.people[state.protagonistId];
  if (!progress || !person?.isAlive || !hasActiveMedicalLicense(state) || yearCE <= progress.lastTrainingYearCE) return state;
  const specialty = MEDICAL_SPECIALTIES.find((entry) => entry.id === progress.specialtyId);
  const institution = MEDICAL_TRAINING_INSTITUTIONS.find((entry) => entry.id === progress.institutionId);
  if (!specialty || !institution?.specialtyIds.includes(specialty.id)) return state;

  const medicalSkill = getOrInitSkill(state, 'medical_care');
  const trained = {
    ...state,
    skills: {
      ...state.skills,
      [medicalSkill.id]: { ...medicalSkill, level: clampStat(medicalSkill.level + 12), lastPracticedYearCE: yearCE },
    },
  };
  const yearsCompleted = progress.yearsCompleted + 1;
  if (yearsCompleted < specialty.years) {
    return {
      ...trained,
      education: {
        ...trained.education,
        medicalResidency: { ...progress, yearsCompleted, lastTrainingYearCE: yearCE },
      },
    };
  }

  const credential: Credential = {
    id: `cred_${specialty.trainingCode}_${person.id}`,
    version: 1,
    status: 'active',
    startDate: { year: yearCE, subMonth: 12 },
    endDate: null,
    ownerId: person.id,
    holderPersonId: person.id,
    credentialType: 'medical_residency',
    code: specialty.trainingCode,
    nameTH: `ผ่านการฝึกอบรมแพทย์ประจำบ้าน สาขา${specialty.nameTH}`,
    issuingInstitutionTH: institution.nameTH,
    loggedPracticeOrFlightHours: 0,
  };
  return {
    ...trained,
    education: {
      ...trained.education,
      medicalResidency: null,
      credentialIds: [...trained.education.credentialIds, credential.id],
      credentials: { ...trained.education.credentials, [credential.id]: credential },
    },
    people: {
      ...trained.people,
      [person.id]: { ...person, credentialIds: [...person.credentialIds, credential.id] },
    },
    dynasty: {
      ...trained.dynasty,
      lifeLog: [...trained.dynasty.lifeLog, {
        id: `log_${credential.id}`,
        yearCE,
        subMonth: 12,
        age: person.age,
        category: 'education',
        textTH: `${credential.nameTH} ที่${institution.nameTH} ตอนนี้สามารถสมัครสอบวุฒิบัตรได้`,
      }],
    },
  };
}
