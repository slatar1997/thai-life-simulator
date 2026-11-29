import {
  clampStat,
  type Credential,
  type GameState,
} from '../../domain/index.ts';
import { LICENSES_BY_CODE, getRankById } from '../../data/careers/index.ts';
import {
  appendLifeLog,
  createCareerRng,
  EDUCATION_LEVEL_ORDER,
  getActiveCredentialCodes,
  getHighestEducationRank,
  getProtagonist,
  getSkillLevel,
  persistCareerRng,
  postFinanceLedger,
  updateProtagonist,
} from './careerHelpers.ts';

export function issueOrRenewLicense(
  state: GameState,
  licenseCode: string,
  examScoreInput?: number,
): { ok: boolean; state: GameState; credential?: Credential; messageTH: string } {
  const def = LICENSES_BY_CODE[licenseCode];
  if (!def) {
    return { ok: false, state, messageTH: `ไม่พบข้อมูลใบอนุญาต ${licenseCode}` };
  }

  const person = getProtagonist(state);
  const yearCE = state.meta.calendarYearCE;
  const subMonth = state.meta.subMonth;

  if (person.age < def.minAge) {
    return { ok: false, state, messageTH: `ต้องมีอายุอย่างน้อย ${def.minAge} ปี` };
  }

  const edu = getHighestEducationRank(state);
  if (def.requiredEducationLevels.length > 0) {
    const minOrder = Math.min(...def.requiredEducationLevels.map((l) => EDUCATION_LEVEL_ORDER[l] ?? 99));
    if (edu.highestRank < minOrder) {
      return { ok: false, state, messageTH: def.retrainingPathHintTH };
    }
  }
  if (def.acceptedMajorIds.length > 0 && !def.acceptedMajorIds.some((m) => edu.majors.has(m))) {
    return { ok: false, state, messageTH: def.retrainingPathHintTH };
  }

  const activeCodes = getActiveCredentialCodes(state, yearCE);
  for (const pre of def.prerequisiteLicenseCodes) {
    if (!activeCodes.has(pre)) {
      return { ok: false, state, messageTH: pre.startsWith('TRAIN_MEDICAL_') ? def.retrainingPathHintTH : `ต้องมีใบอนุญาตพื้นฐาน ${pre} ก่อน` };
    }
  }

  if (def.requiresMedicalCheck && person.stats.health < 55) {
    return { ok: false, state, messageTH: 'ไม่ผ่านเกณฑ์ตรวจสุขภาพสำหรับใบอนุญาตนี้' };
  }
  if (def.requiresCleanCriminalRecord && state.law.criminalRecordCodes.length > 0) {
    return { ok: false, state, messageTH: 'มีประวัติคดีอาญาที่ไม่เข้าเกณฑ์ออกใบอนุญาต' };
  }

  const existing = Object.values(state.education.credentials).find((c) => c.code === licenseCode);
  if (licenseCode === 'LIC_MEDICAL_SPEC' && !existing) {
    return { ok: false, state, messageTH: 'กรุณาเลือกสอบวุฒิบัตรตามสาขาที่ฝึกอบรม' };
  }
  if (licenseCode.startsWith('LIC_MEDICAL_SPEC_') && existing?.status === 'active' && !existing.endDate) {
    return { ok: true, state, credential: existing, messageTH: `มี ${def.nameTH} อยู่แล้ว` };
  }
  let nextState = state;

  if (existing) {
    // Renewal
    if (existing.status === 'revoked') {
      return { ok: false, state, messageTH: 'ใบอนุญาตถูกเพิกถอนถาวร ต้องดำเนินการฟื้นฟูสิทธิใหม่' };
    }
    if (def.renewalFeeTHB > 0) {
      if (nextState.finance.cashTHB + nextState.finance.bankBalanceTHB < def.renewalFeeTHB) {
        return { ok: false, state, messageTH: `ยอดเงินไม่พอค่าธรรมเนียมต่ออายุ (${def.renewalFeeTHB} บาท)` };
      }
      nextState = postFinanceLedger(nextState, {
        accountScope: nextState.finance.bankBalanceTHB >= def.renewalFeeTHB ? 'bank_deposit' : 'personal_cash',
        direction: 'outflow',
        category: 'license_renewal_fee',
        amountTHB: def.renewalFeeTHB,
        descriptionTH: `ค่าต่ออายุ ${def.nameTH}`,
        transactionId: `TX-LIC-RENEW-${yearCE}-${subMonth}-${licenseCode}`,
      });
    }

    const renewed: Credential = {
      ...existing,
      status: 'active',
      endDate: def.validityYears ? { year: yearCE + def.validityYears, subMonth } : null,
    };
    nextState = {
      ...nextState,
      education: {
        ...nextState.education,
        credentials: { ...nextState.education.credentials, [existing.id]: renewed },
      },
    };
    return { ok: true, state: nextState, credential: renewed, messageTH: `ต่ออายุ ${def.nameTH} สำเร็จ` };
  }

  // New license exam
  const rng = createCareerRng(state);
  const rngRoll = rng.nextInt('outcome', yearCE, `lic-exam-${licenseCode}`, 45, 92);
  nextState = persistCareerRng(nextState, rng, yearCE);
  const score = examScoreInput ?? clampStat(rngRoll + (person.stats.smarts - 50) * 0.25);
  if (score < def.examPassScore) {
    return {
      ok: false,
      state: nextState,
      messageTH: `สอบไม่ผ่าน ${def.nameTH} (${score}/${def.examPassScore}) — ${def.retrainingPathHintTH}`,
    };
  }

  const credId = `CRED-${licenseCode}-${yearCE}-${subMonth}`;
  const cred: Credential = {
    id: credId,
    version: 1,
    status: 'active',
    startDate: { year: yearCE, subMonth },
    endDate: def.validityYears ? { year: yearCE + def.validityYears, subMonth } : null,
    ownerId: person.id,
    holderPersonId: person.id,
    credentialType: def.credentialType,
    code: licenseCode,
    nameTH: def.nameTH,
    issuingInstitutionTH: def.issuingInstitutionTH,
    programId: null,
    educationLevel: null,
    majorId: null,
    finalGPA: null,
    loggedPracticeOrFlightHours: def.minPracticeOrFlightHours,
    examScore: score,
    retrainingPathHintTH: def.retrainingPathHintTH,
  };

  nextState = {
    ...nextState,
    education: {
      ...nextState.education,
      credentialIds: [...nextState.education.credentialIds, credId],
      credentials: { ...nextState.education.credentials, [credId]: cred },
    },
    career: {
      ...nextState.career,
      licenseCredentialIds: [...nextState.career.licenseCredentialIds, credId],
    },
  };
  nextState = updateProtagonist(nextState, (p) => ({
    ...p,
    credentialIds: [...p.credentialIds, credId],
  }));
  nextState = appendLifeLog(nextState, 'license', `ได้รับใบอนุญาต: ${def.nameTH}`);

  return { ok: true, state: nextState, credential: cred, messageTH: `ได้รับ ${def.nameTH} เรียบร้อยแล้ว` };
}

export function expireOutdatedLicenses(state: GameState): GameState {
  const yearCE = state.meta.calendarYearCE;
  let changed = false;
  const nextCreds: Record<string, Credential> = {};

  for (const [cid, cred] of Object.entries(state.education.credentials)) {
    if (cred.status === 'active' && cred.endDate && cred.endDate.year < yearCE) {
      nextCreds[cid] = { ...cred, status: 'expired' };
      changed = true;
    } else {
      nextCreds[cid] = cred;
    }
  }

  if (!changed) return state;
  return {
    ...state,
    education: { ...state.education, credentials: nextCreds },
  };
}

export function handleLegalRoleAction(params: {
  state: GameState;
  contractId: string;
  action: 'represent_client' | 'prosecute_case' | 'issue_ruling';
  hasConflictOfInterest: boolean;
}): { ok: boolean; state: GameState; messageTH: string } {
  const { state, contractId, action, hasConflictOfInterest } = params;
  if (hasConflictOfInterest) {
    return {
      ok: false,
      state,
      messageTH: 'ไม่สามารถรับทำคดีหรือพิจารณาคดีที่มีผลประโยชน์ทับซ้อนได้ (Conflict of Interest)',
    };
  }

  const contract = state.career.contracts[contractId];
  if (!contract) {
    return { ok: false, state, messageTH: 'ไม่พบสัญญาปฏิบัติหน้าที่กฎหมาย' };
  }

  const rank = contract.rankId ? getRankById(contract.rankId) : undefined;
  const perms = rank?.authorityPermissions ?? [];

  if (action === 'prosecute_case' && !perms.includes('prosecute_case')) {
    return { ok: false, state, messageTH: 'เฉพาะอัยการที่มีอำนาจสั่งฟ้องเท่านั้น (แยกบทบาทจากทนายและผู้พิพากษา)' };
  }
  if (action === 'issue_ruling' && !perms.includes('judicial_ruling')) {
    return { ok: false, state, messageTH: 'เฉพาะผู้พิพากษาที่มีอำนาจพิพากษาคดีเท่านั้น' };
  }
  if (action === 'represent_client' && (perms.includes('prosecute_case') || perms.includes('judicial_ruling'))) {
    return { ok: false, state, messageTH: 'อัยการและผู้พิพากษาไม่สามารถรับว่าความให้เอกชนได้' };
  }

  const nextState: GameState = {
    ...state,
    career: {
      ...state.career,
      contracts: {
        ...state.career.contracts,
        [contractId]: {
          ...contract,
          currentPerformance: clampStat(contract.currentPerformance + 4),
        },
      },
    },
  };
  return { ok: true, state: nextState, messageTH: 'ปฏิบัติหน้าที่ตามจริยธรรมวิชาชีพกฎหมายเรียบร้อย' };
}

export function logFlightHoursAndCheck(
  state: GameState,
  hoursToAdd: number,
  simulatorPassed = true,
): { ok: boolean; state: GameState; totalHours: number; messageTH: string } {
  const pilotCred = Object.values(state.education.credentials).find(
    (c) => c.code === 'LIC_PILOT_CPL' && c.status === 'active',
  );
  if (!pilotCred) {
    return { ok: false, state, totalHours: 0, messageTH: 'ไม่มีใบอนุญาตนักบินพาณิชย์ที่ยังใช้งานได้' };
  }

  const person = getProtagonist(state);
  if (person.stats.health < 65 || !simulatorPassed) {
    const suspended: Credential = { ...pilotCred, status: 'suspended' };
    return {
      ok: false,
      state: {
        ...state,
        education: {
          ...state.education,
          credentials: { ...state.education.credentials, [pilotCred.id]: suspended },
        },
      },
      totalHours: pilotCred.loggedPracticeOrFlightHours,
      messageTH: 'ไม่ผ่านการตรวจเวชศาสตร์การบินหรือเครื่องจำลอง ใบอนุญาตถูกระงับชั่วคราว',
    };
  }

  const totalHours = pilotCred.loggedPracticeOrFlightHours + Math.max(0, hoursToAdd);
  const updated: Credential = {
    ...pilotCred,
    loggedPracticeOrFlightHours: totalHours,
  };
  return {
    ok: true,
    state: {
      ...state,
      education: {
        ...state.education,
        credentials: { ...state.education.credentials, [pilotCred.id]: updated },
      },
    },
    totalHours,
    messageTH: `บันทึกชั่วโมงบินสะสม ${totalHours} ชั่วโมงเรียบร้อย`,
  };
}

export function evaluateTeachingOutcomes(params: {
  state: GameState;
  lessonPrepHours: number;
  classCooperationScore: number;
}): number {
  const { state, lessonPrepHours, classCooperationScore } = params;
  const teachingSkill = getSkillLevel(state, 'teaching_academics');
  const communication = getSkillLevel(state, 'communication');
  const prepScore = clampStat(lessonPrepHours * 2);

  // Student outcomes depend on pedagogy, preparation, and class dynamics — NEVER raw teacher Smarts
  const outcome =
    0.4 * teachingSkill +
    0.25 * communication +
    0.2 * prepScore +
    0.15 * clampStat(classCooperationScore);
  return clampStat(outcome);
}
