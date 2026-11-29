import {
  clampStat,
  Credential,
  EducationLevel,
  type EducationProgram,
  GameState,
  roundTHB,
} from '../../domain/index.ts';
import {
  ALL_EDUCATION_PROGRAMS,
  EDUCATION_PROGRAM_BY_ID,
  THAI_UNIVERSITY_BY_ID,
  universityOffersProgram,
  matchesMedicalProgramUniversity,
  EDUCATION_UI_CATEGORY_LABELS,
  getEducationProgramCategory,
  getThaiEntranceExamLabelByEra,
  SCHOOL_CLUBS_CATALOG,
  SKILL_META_BY_CODE,
  type EducationUiCategoryId,
} from '../../data/education/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';
import { hasMedicalDegree } from './medicalResidency.ts';
import { gainSkillFromEducation, practiceSkill } from './skillsAndActivities.ts';
import { originateLoan, postLedgerTransaction } from '../finance/index.ts';

export interface EducationProgressRecord {
  programId: string;
  enrolledYearCE: number;
  yearsCompleted: number;
  lastChargedTermKey: string | null; // e.g. "2026_T1" — prevents double charging on mid-year transfer
  courseworkScore: number;
  effortScore: number;
  attendanceScore: number;
  scholarshipRatio: number; // 0..1
  useStudentLoan: boolean;
  coOpCompleted: boolean;
  thesisCompleted: boolean;
  onLeave: boolean;
  privatePreschoolLastChargedYearCE?: number;
}

function getEduProgressMap(state: GameState): Record<string, EducationProgressRecord> {
  const raw = state.world.flags.educationProgressByProgramId;
  if (!raw || typeof raw !== 'object') return {};
  return raw as Record<string, EducationProgressRecord>;
}

function setEduProgressMap(
  state: GameState,
  map: Record<string, EducationProgressRecord>,
): GameState {
  return {
    ...state,
    world: {
      ...state.world,
      flags: {
        ...state.world.flags,
        educationProgressByProgramId: map,
      },
    },
  };
}

export function getCompletedEducationLevels(state: GameState): Set<EducationLevel> {
  const levels = new Set<EducationLevel>();
  for (const cred of Object.values(state.education.credentials)) {
    if (cred.status === 'active' && cred.educationLevel) {
      levels.add(cred.educationLevel);
    }
  }
  return levels;
}

export function computeTermPerformanceAndGPA(params: {
  courseworkKnowledge: number;
  effortScore: number;
  attendanceScore: number;
  smarts: number;
  academicsAptitude: number;
  health: number;
  stress: number;
}): { termPerformance: number; termGPA: number } {
  const termPerformance = clampStat(
    0.3 * clampStat(params.courseworkKnowledge) +
      0.25 * clampStat(params.effortScore) +
      0.2 * clampStat(params.attendanceScore) +
      0.15 * (0.5 * clampStat(params.smarts) + 0.5 * clampStat(params.academicsAptitude)) +
      0.1 * (0.5 * clampStat(params.health) + 0.5 * (100 - clampStat(params.stress))),
  );

  // Map 0..100 performance to 0.00..4.00 Thai GPA scale
  let gpa: number;
  if (termPerformance >= 80) gpa = 4.0;
  else if (termPerformance >= 75) gpa = 3.5;
  else if (termPerformance >= 70) gpa = 3.0;
  else if (termPerformance >= 65) gpa = 2.5;
  else if (termPerformance >= 60) gpa = 2.0;
  else if (termPerformance >= 55) gpa = 1.5;
  else if (termPerformance >= 50) gpa = 1.0;
  else gpa = 0.0;

  return {
    termPerformance: Math.round(termPerformance * 100) / 100,
    termGPA: gpa,
  };
}

/** อายุขั้นต่ำที่ปิดการกลับไปเรียนใหม่ (ยกเว้นกำลังเรียน ป.โท/ป.เอก อยู่ หรือเข้าเกณฑ์ขยายเวลา) */
export const EDUCATION_RETURN_AGE_LIMIT = 25;
/** สายการแพทย์/สาธารณสุข เรียนต่อได้ถึงอายุ 30 ปี */
export const EDUCATION_MEDICAL_AGE_LIMIT = 30;

const MEDICAL_MAJORS = new Set<string>([
  'medicine',
  'dentistry',
  'pharmacy',
  'veterinary_medicine',
  'nursing',
  'public_health',
  'allied_health',
]);

/**
 * ตรวจสอบเกณฑ์อายุการกลับไปเรียน:
 * - ปกติปิดรับที่อายุ 25 ปีขึ้นไป
 * - สายการแพทย์/สาธารณสุข ขยายได้ถึงอายุ 30 ปี
 * - กรณีย้ายคณะ/เปลี่ยนสาขา เลื่อนเกณฑ์เพิ่ม +2 ปีต่อครั้ง (สูงสุด +6 ปี)
 * - กรณีเพิ่งเรียนจบไม่เกิน 2 ปี (จบช้า) สามารถสมัครเรียนต่อระดับถัดไปได้
 * - หลักสูตร ป.โท/ป.เอก ไม่ใช้เพดานอายุกลับไปเรียน
 */
export function getEducationReturnBlockTH(
  state: GameState,
  target?: { level: EducationLevel; majorId?: string | null },
): string | null {
  const prot = state.people[state.protagonistId];
  if (!prot) return null;
  if (target?.level === 'master' || target?.level === 'doctorate') return null;

  const inGraduate = state.education.enrolledProgramIds.some((id) => {
    const lvl = EDUCATION_PROGRAM_BY_ID.get(id)?.level;
    return lvl === 'master' || lvl === 'doctorate';
  });
  if (inGraduate) return null;

  const isMedicalTarget = Boolean(target?.majorId && MEDICAL_MAJORS.has(target.majorId));
  const hasMedicalBackground =
    state.education.enrolledProgramIds.some((id) => {
      const m = EDUCATION_PROGRAM_BY_ID.get(id)?.majorId;
      return Boolean(m && MEDICAL_MAJORS.has(m));
    }) ||
    Object.values(state.education.credentials).some(
      (c) => c.status === 'active' && c.majorId && MEDICAL_MAJORS.has(c.majorId),
    );

  const transferCount = typeof state.world.flags.educationTransferCount === 'number'
    ? state.world.flags.educationTransferCount
    : 0;
  const transferExtension = Math.min(6, transferCount * 2);

  const baseLimit = isMedicalTarget || hasMedicalBackground
    ? EDUCATION_MEDICAL_AGE_LIMIT + 1
    : EDUCATION_RETURN_AGE_LIMIT;
  const effectiveLimit = baseLimit + transferExtension;

  if (prot.age < effectiveLimit) return null;

  // กรณีเพิ่งจบการศึกษาระดับก่อนหน้าภายใน 2 ปี (เช่น จบช้า) ให้ต่อระดับถัดไปได้
  if (target?.level === 'bachelor') {
    const recentGrad = Object.values(state.education.credentials).some(
      (c) =>
        c.status === 'active' &&
        c.credentialType === 'academic_degree' &&
        c.startDate.year >= state.meta.calendarYearCE - 2,
    );
    if (recentGrad) return null;
  }

  return `อายุ ${effectiveLimit} ปีขึ้นไปเกินเกณฑ์สำหรับหลักสูตรที่ใช้เพดานอายุในเกม`;
}

export function getEducationAdmissionAgeBlockTH(
  state: GameState,
  program: EducationProgram,
  universityId?: string,
): string | null {
  const age = state.people[state.protagonistId]?.age ?? 0;
  const university = universityId ? THAI_UNIVERSITY_BY_ID.get(universityId) : undefined;
  const lifelongStudy = university?.tier === 'open' &&
    (program.level === 'bachelor' || program.level === 'master' || program.level === 'doctorate') &&
    universityOffersProgram(university, program);
  if (!lifelongStudy) {
    const returnBlock = getEducationReturnBlockTH(state, program);
    if (returnBlock) return returnBlock;
    if (program.maxAge != null && age > program.maxAge) {
      return `อายุเกินเกณฑ์ของหลักสูตร (${program.maxAge} ปี)`;
    }
  }
  return age < program.minAge ? `อายุต้องไม่ต่ำกว่า ${program.minAge} ปี` : null;
}

const PRIVATE_PRESCHOOL_ID = 'edu_preschool_private';
const PUBLIC_PRESCHOOL_ID = 'edu_preschool_public';
const FAMILY_TUITION_CAP: Readonly<Record<string, number>> = {
  destitute: 3500,
  low_income: 5000,
  working_class: 15000,
  middle_class: 35000,
  upper_middle: 85000,
  wealthy: 200000,
  ultra_wealthy: 500000,
};

function getFamilyTuitionCap(state: GameState): number {
  const householdId = state.people[state.protagonistId]?.householdId;
  const tier = householdId ? state.households[householdId]?.wealthTier : undefined;
  return FAMILY_TUITION_CAP[tier ?? 'working_class'] ?? 15000;
}

function payPrivatePreschoolTuition(state: GameState, perTerm: number, terms: number) {
  const child = state.people[state.protagonistId]!;
  const payers = [...new Set([...child.guardianIds, ...child.biologicalParentIds, ...child.adoptiveParentIds])]
    .flatMap((id) => {
      const person = state.people[id];
      const funds = person?.npcAutonomy;
      return person?.isAlive && funds && funds.cashTHB > 0 ? [{ person, funds }] : [];
    });
  const due = perTerm * terms;
  if (perTerm > getFamilyTuitionCap(state) ||
      roundTHB(payers.reduce((sum, { funds }) => sum + funds.cashTHB, 0)) < due) {
    return null;
  }

  const people = { ...state.people };
  let remaining = due;
  for (const { person, funds } of payers) {
    if (remaining <= 0) break;
    const contribution = Math.min(funds.cashTHB, remaining);
    people[person.id] = { ...person, npcAutonomy: { ...funds, cashTHB: roundTHB(funds.cashTHB - contribution) } };
    remaining = roundTHB(remaining - contribution);
  }
  return { ...state, people };
}

export function enrollInProgram(
  state: GameState,
  programId: string,
  options: {
    useStudentLoan?: boolean;
    applyScholarship?: boolean;
    familySupport?: boolean;
    isTransfer?: boolean;
    universityId?: string;
  } = {},
): { ok: boolean; state: GameState; examLabelTH?: string; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครหลักเสียชีวิตแล้ว' };
  }
  if (state.education.medicalResidency) {
    return { ok: false, state, messageTH: 'ต้องจบหรือออกจากการฝึกแพทย์ประจำบ้านก่อนสมัครหลักสูตรใหม่' };
  }
  const program = EDUCATION_PROGRAM_BY_ID.get(programId);
  if (!program) {
    return { ok: false, state, messageTH: 'ไม่พบหลักสูตรการศึกษาที่เลือก' };
  }

  const isUniversityLevel = program.level === 'bachelor' || program.level === 'master' || program.level === 'doctorate';
  const selectedUni = isUniversityLevel && options.universityId ? THAI_UNIVERSITY_BY_ID.get(options.universityId) : undefined;
  if (!matchesMedicalProgramUniversity(program.id, options.universityId) ||
      (isUniversityLevel && options.universityId &&
      (!selectedUni || !universityOffersProgram(selectedUni, program)))) {
    return { ok: false, state, messageTH: 'มหาวิทยาลัยที่เลือกไม่มีสาขานี้ในเกม' };
  }

  if (programId === PRIVATE_PRESCHOOL_ID && state.education.enrolledProgramIds.includes(programId)) {
    return { ok: false, state, messageTH: 'กำลังเรียนอนุบาลเอกชนอยู่แล้ว' };
  }
  if (!options.isTransfer && program.level === 'preschool' &&
      state.education.enrolledProgramIds.some((id) => EDUCATION_PROGRAM_BY_ID.get(id)?.level === 'preschool')) {
    return { ok: false, state, messageTH: 'กำลังเรียนอนุบาลอยู่แล้ว' };
  }
  const ageBlock = getEducationAdmissionAgeBlockTH(state, program, options.universityId);
  if (ageBlock) {
    return { ok: false, state, messageTH: ageBlock };
  }

  if (program.id.startsWith('edu_service_') &&
      (state.law.isIncarcerated || protagonist.secondaryStats.fitness < 50)) {
    return { ok: false, state, messageTH: 'ต้องไม่อยู่ระหว่างจำคุกและมีสมรรถภาพร่างกายอย่างน้อย 50 เพื่อเข้าโรงเรียนนายสิบหรือนายร้อย' };
  }

  const completedLevels = getCompletedEducationLevels(state);
  if (program.prerequisiteLevels.length > 0) {
    const hasPrereq = program.prerequisiteLevels.some((lvl) => completedLevels.has(lvl));
    if (!hasPrereq) {
      return {
        ok: false,
        state,
        messageTH: `ต้องสำเร็จการศึกษาระดับก่อนหน้า (${program.prerequisiteLevels.join(', ')}) ก่อน`,
      };
    }
  }

  const isCompulsoryPublicM1 =
    program.id === 'edu_lower_sec_public' ||
    (program.level === 'lower_secondary' && program.institutionType === 'public_school');

  const currentGPA = state.education.currentGPA ?? 2.5;
  if (!isCompulsoryPublicM1 && program.minPriorGPA > 0 && currentGPA < program.minPriorGPA) {
    return {
      ok: false,
      state,
      messageTH: `เกรดเฉลี่ยสะสม (${currentGPA.toFixed(2)}) ต่ำกว่าเกณฑ์ขั้นต่ำ (${program.minPriorGPA.toFixed(2)})`,
    };
  }

  let nextState = state;
  const yearCE = state.meta.calendarYearCE;
  const examLabelTH = program.id.startsWith('edu_service_')
    ? program.entranceExam.examSystemLabelByEraTH
    : getThaiEntranceExamLabelByEra(yearCE);

  // Entrance exam check (compulsory public ม.1 is guaranteed placement under Thai compulsory education)
  if (program.entranceExam.required && !isCompulsoryPublicM1) {
    const rng = SeededRNGEngine.fromSerialized({
      lifeId: nextState.meta.saveId,
      lifeSeed: nextState.meta.lifeSeed,
      rngVersion: 'tls-rng-v1',
      ruleSetVersion: nextState.world.ruleSetId,
      streamCursors: nextState.events.rngCursors,
      records: nextState.events.rngRecords,
    });
    const baseScore =
      0.4 * protagonist.stats.smarts +
      0.3 * protagonist.aptitudes.academics +
      0.3 * (currentGPA * 25);
    const luck = rng.nextInt('outcome', yearCE, `entrance_${programId}`, -10, 12);
    const examScore = clampStat(baseScore + luck);
    const serialized = rng.serialize(10, yearCE);
    nextState = {
      ...nextState,
      events: {
        ...nextState.events,
        rngRecords: serialized.records,
        rngCursors: serialized.streamCursors,
      },
    };
    if (examScore < program.entranceExam.minScoreCutoff) {
      return {
        ok: false,
        state: nextState,
        examLabelTH,
        messageTH: `ไม่ผ่านเกณฑ์สอบคัดเลือก ${examLabelTH} (ได้ ${examScore.toFixed(1)} / เกณฑ์ ${program.entranceExam.minScoreCutoff})`,
      };
    }
  }

  // Scholarship evaluation
  let scholarshipRatio = 0;
  if (options.applyScholarship && program.scholarshipSupported) {
    const hh = protagonist.householdId ? nextState.households[protagonist.householdId] : undefined;
    const isNeedEligible = hh?.wealthTier === 'destitute' || hh?.wealthTier === 'low_income';
    if (currentGPA >= 3.5) scholarshipRatio = 1.0;
    else if (isNeedEligible || currentGPA >= 3.0) scholarshipRatio = 0.5;
  }

  const useStudentLoan = Boolean(options.useStudentLoan && program.studentLoanSupported);

  // Check if transferring within same term (prevent double-charge!)
  const progressMap = { ...getEduProgressMap(nextState) };
  const currentTermKey = `${yearCE}_T${state.meta.subMonth <= 6 ? 1 : 2}`;
  const alreadyPaidThisTerm = programId === PRIVATE_PRESCHOOL_ID
    ? progressMap[programId]?.lastChargedTermKey === currentTermKey
    : Object.values(progressMap).some((p) => p.lastChargedTermKey === currentTermKey);

  const tuitionDue = alreadyPaidThisTerm
    ? 0
    : roundTHB(
        program.tuitionPerTermTHB *
          ((program.level === 'bachelor' || program.level === 'master' || program.level === 'doctorate') &&
          options.universityId
            ? (THAI_UNIVERSITY_BY_ID.get(options.universityId)?.tuitionMultiplier ?? 1)
            : 1) *
          (1 - scholarshipRatio),
      );

  let fundingNoteTH = '';
  if (tuitionDue > 0 && programId === PRIVATE_PRESCHOOL_ID) {
    const paid = payPrivatePreschoolTuition(nextState, tuitionDue, 1);
    if (!paid) {
      return { ok: false, state, messageTH: `ผู้ปกครองจ่ายค่าเทอม ฿${tuitionDue.toLocaleString('th-TH')} ไม่ไหว สามารถเลือกอนุบาลโรงเรียนรัฐที่เรียนฟรีได้` };
    }
    nextState = paid;
    fundingNoteTH = ' (พ่อแม่หรือผู้ปกครองจ่ายค่าเทอม)';
  } else if (tuitionDue > 0) {
    const isBasicPublicSubsidized =
      (program.level === 'preschool' ||
        program.level === 'primary' ||
        program.level === 'lower_secondary' ||
        program.level === 'upper_secondary' ||
        program.level === 'vocational_cert_pwc' ||
        program.level === 'non_formal_nfe') &&
      tuitionDue <= 5000;

    const livingGuardians = [...new Set([...protagonist.guardianIds, ...protagonist.biologicalParentIds])]
      .map((gid) => nextState.people[gid])
      .filter((g): g is NonNullable<typeof g> => Boolean(g && g.isAlive));

    const familyCap = getFamilyTuitionCap(nextState);
    const shouldTryFamily =
      options.familySupport === true ||
      (options.familySupport !== false &&
        !useStudentLoan &&
        protagonist.age <= 22 &&
        nextState.finance.cashTHB < tuitionDue &&
        nextState.finance.bankBalanceTHB < tuitionDue);

    if (useStudentLoan) {
      const loanRes = originateLoan(nextState, {
        liabilityType: 'student_loan_slf',
        principalTHB: tuitionDue,
        termMonths: 120,
        bypassFormalUnderwriting: true,
      });
      if (loanRes.ok) {
        nextState = {
          ...loanRes.state,
          education: {
            ...loanRes.state.education,
            studentLoanBalanceTHB: roundTHB(
              loanRes.state.education.studentLoanBalanceTHB + tuitionDue,
            ),
          },
        };
        fundingNoteTH = ' (ใช้เงินกู้ กยศ.)';
      }
    } else if (shouldTryFamily && (livingGuardians.length > 0 || isBasicPublicSubsidized)) {
      if (tuitionDue <= familyCap || isBasicPublicSubsidized) {
        const payer = livingGuardians[0];
        if (payer && payer.npcAutonomy) {
          nextState = {
            ...nextState,
            people: {
              ...nextState.people,
              [payer.id]: {
                ...payer,
                npcAutonomy: {
                  ...payer.npcAutonomy,
                  cashTHB: Math.max(0, roundTHB(payer.npcAutonomy.cashTHB - tuitionDue)),
                },
              },
            },
          };
          fundingNoteTH = ` (${payer.birthSex === 'male' ? 'คุณพ่อ' : 'คุณแม่'}${payer.firstNameTH}ช่วยจ่ายค่าเทอม)`;
        } else {
          fundingNoteTH = ' (ได้รับเงินอุดหนุนเรียนฟรี 15 ปี)';
        }
      } else {
        return {
          ok: false,
          state,
          examLabelTH,
          messageTH: `ค่าเทอม ฿${tuitionDue.toLocaleString('th-TH')} เกินกำลังครอบครัว (รับไหวสูงสุด ฿${familyCap.toLocaleString('th-TH')}/เทอม) — ลองเลือกโรงเรียนรัฐ หรือใช้ตัวเลือกกู้ กยศ./ขอทุน`,
        };
      }
    } else {
      const scope = nextState.finance.bankBalanceTHB >= tuitionDue ? 'bank_deposit' : 'personal_cash';
      const led = postLedgerTransaction(nextState, {
        transactionId: `tuition_${programId}_${currentTermKey}`,
        yearCE,
        subMonth: state.meta.subMonth,
        accountScope: scope,
        direction: 'outflow',
        category: 'education',
        amountTHB: tuitionDue,
        descriptionTH: `ค่าเล่าเรียน${program.nameTH} (${currentTermKey})`,
      });
      if (!led.ok) {
        return {
          ok: false,
          state,
          examLabelTH,
          messageTH: `เงินไม่เพียงพอสำหรับค่าเล่าเรียน (฿${tuitionDue.toLocaleString('th-TH')}) — สามารถเลือก "ผู้ปกครองช่วยจ่าย" หรือ "กู้ กยศ. + ขอทุน" ได้`,
        };
      }
      nextState = led.state;
    }
  }

  // If transferring, replace previous enrolled programs in the same level or equivalent tier
  const secondaryTier = new Set(['upper_secondary', 'vocational_cert_pwc', 'non_formal_nfe']);
  const undergradTier = new Set(['vocational_diploma_pws', 'bachelor']);
  let nextEnrolled = [...nextState.education.enrolledProgramIds];
  if (options.isTransfer) {
    const prevTransfers = typeof nextState.world.flags.educationTransferCount === 'number'
      ? nextState.world.flags.educationTransferCount
      : 0;
    nextState = {
      ...nextState,
      world: {
        ...nextState.world,
        flags: {
          ...nextState.world.flags,
          educationTransferCount: prevTransfers + 1,
        },
      },
    };
    nextEnrolled = nextEnrolled.filter((id) => {
      const prev = EDUCATION_PROGRAM_BY_ID.get(id);
      if (!prev) return false;
      if (prev.level === program.level) return false;
      if (secondaryTier.has(prev.level) && secondaryTier.has(program.level)) return false;
      if (undergradTier.has(prev.level) && undergradTier.has(program.level)) return false;
      return true;
    });
  }
  if (!nextEnrolled.includes(programId)) {
    nextEnrolled.push(programId);
  }

  progressMap[programId] = {
    programId,
    enrolledYearCE: yearCE,
    yearsCompleted: 0,
    lastChargedTermKey: currentTermKey,
    courseworkScore: 60,
    effortScore: 60,
    attendanceScore: 85,
    scholarshipRatio,
    useStudentLoan,
    coOpCompleted: false,
    thesisCompleted: false,
    onLeave: false,
  };
  nextState = setEduProgressMap(nextState, progressMap);

  if (selectedUni) {
    const prevMap = (nextState.world.flags.enrolledUniversityByProgramId as Record<string, string> | undefined) ?? {};
    nextState = {
      ...nextState,
      world: {
        ...nextState.world,
        flags: {
          ...nextState.world.flags,
          enrolledUniversityByProgramId: { ...prevMap, [program.id]: selectedUni.id },
        },
      },
    };
  }
  const uniSuffix = selectedUni ? ` (${selectedUni.nameTH})` : '';

  return {
    ok: true,
    examLabelTH,
    state: {
      ...nextState,
      people: {
        ...nextState.people,
        [protagonist.id]: {
          ...protagonist,
          employmentStatus: 'student',
        },
      },
      education: {
        ...nextState.education,
        enrolledProgramIds: nextEnrolled,
      },
    },
    messageTH: `สมัครเข้าเรียน ${program.nameTH}${uniSuffix}${fundingNoteTH} สำเร็จ${program.entranceExam.required && !isCompulsoryPublicM1 ? ` (${examLabelTH})` : ''}${alreadyPaidThisTerm ? ' — ไม่คิดค่าเทอมซ้ำในภาคเรียนเดียวกัน' : ''}`,
  };
}

export type SchoolActionType =
  | 'study_hard'
  | 'read_books'
  | 'do_homework'
  | 'tutor_cram'
  | 'take_exam'
  | 'join_club'
  | 'play_sports'
  | 'talk_teachers_classmates'
  | 'complete_coop'
  | 'complete_thesis'
  | 'take_academic_leave'
  | 'drop_out';

export function performSchoolAction(
  state: GameState,
  actionType: SchoolActionType,
  programId?: string,
  clubId?: string,
): { ok: boolean; state: GameState; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครหลักเสียชีวิตแล้ว' };
  }

  const targetProgramId = programId ?? state.education.enrolledProgramIds[0];
  if (!targetProgramId || !state.education.enrolledProgramIds.includes(targetProgramId)) {
    return { ok: false, state, messageTH: 'ยังไม่ได้ลงทะเบียนเรียนในหลักสูตรใด' };
  }

  const progressMap = { ...getEduProgressMap(state) };
  const savedProgress = progressMap[targetProgramId];
  const prog = savedProgress ? { ...savedProgress } : {
    programId: targetProgramId,
    enrolledYearCE: state.meta.calendarYearCE,
    yearsCompleted: 0,
    lastChargedTermKey: null,
    courseworkScore: 60,
    effortScore: 60,
    attendanceScore: 85,
    scholarshipRatio: 0,
    useStudentLoan: false,
    coOpCompleted: false,
    thesisCompleted: false,
    onLeave: false,
  };

  let nextState = state;
  const nextProtagonist = { ...protagonist };
  const nextClubIds = [...state.education.clubIds];
  let nextEnrolled = [...state.education.enrolledProgramIds];

  switch (actionType) {
    case 'study_hard':
      prog.courseworkScore = clampStat(prog.courseworkScore + 10);
      prog.effortScore = clampStat(prog.effortScore + 10);
      nextProtagonist.secondaryStats = {
        ...nextProtagonist.secondaryStats,
        stress: clampStat(nextProtagonist.secondaryStats.stress + 5),
      };
      break;

    case 'read_books':
      prog.courseworkScore = clampStat(prog.courseworkScore + 7);
      nextProtagonist.stats = {
        ...nextProtagonist.stats,
        smarts: clampStat(nextProtagonist.stats.smarts + 2),
      };
      break;

    case 'do_homework':
      prog.effortScore = clampStat(prog.effortScore + 8);
      prog.attendanceScore = clampStat(prog.attendanceScore + 4);
      break;

    case 'tutor_cram': {
      const fee = 1500;
      const led = postLedgerTransaction(nextState, {
        transactionId: `tutor_${targetProgramId}_${state.meta.calendarYearCE}_${state.finance.ledger.length + 1}`,
        yearCE: state.meta.calendarYearCE,
        subMonth: state.meta.subMonth,
        accountScope: 'personal_cash',
        direction: 'outflow',
        category: 'education',
        amountTHB: fee,
        descriptionTH: 'ค่าเรียนพิเศษ/ติวสอบ',
      });
      if (!led.ok) {
        return { ok: false, state, messageTH: 'เงินสดไม่เพียงพอสำหรับค่าเรียนพิเศษ (1,500 บาท)' };
      }
      nextState = led.state;
      prog.courseworkScore = clampStat(prog.courseworkScore + 12);
      prog.effortScore = clampStat(prog.effortScore + 6);
      break;
    }

    case 'take_exam': {
      const { termGPA } = computeTermPerformanceAndGPA({
        courseworkKnowledge: prog.courseworkScore,
        effortScore: prog.effortScore,
        attendanceScore: prog.attendanceScore,
        smarts: nextProtagonist.stats.smarts,
        academicsAptitude: nextProtagonist.aptitudes.academics,
        health: nextProtagonist.stats.health,
        stress: nextProtagonist.secondaryStats.stress,
      });
      nextState = {
        ...nextState,
        education: {
          ...nextState.education,
          currentGPA: termGPA,
        },
      };
      break;
    }

    case 'join_club': {
      const cid = clubId ?? SCHOOL_CLUBS_CATALOG[0]!.id;
      if (!nextClubIds.includes(cid)) {
        nextClubIds.push(cid);
      }
      nextProtagonist.stats = {
        ...nextProtagonist.stats,
        happiness: clampStat(nextProtagonist.stats.happiness + 5),
      };
      break;
    }

    case 'play_sports':
      nextProtagonist.secondaryStats = {
        ...nextProtagonist.secondaryStats,
        fitness: clampStat(nextProtagonist.secondaryStats.fitness + 5),
        stress: clampStat(nextProtagonist.secondaryStats.stress - 5),
      };
      break;

    case 'talk_teachers_classmates':
      prog.attendanceScore = clampStat(prog.attendanceScore + 3);
      nextProtagonist.stats = {
        ...nextProtagonist.stats,
        happiness: clampStat(nextProtagonist.stats.happiness + 3),
      };
      break;

    case 'complete_coop':
      prog.coOpCompleted = true;
      prog.courseworkScore = clampStat(prog.courseworkScore + 8);
      break;

    case 'complete_thesis':
      prog.thesisCompleted = true;
      prog.courseworkScore = clampStat(prog.courseworkScore + 10);
      break;

    case 'take_academic_leave':
      prog.onLeave = true;
      break;

    case 'drop_out':
      nextEnrolled = nextEnrolled.filter((id) => id !== targetProgramId);
      delete progressMap[targetProgramId];
      break;
  }

  if (actionType !== 'drop_out') {
    progressMap[targetProgramId] = prog;
  }
  nextState = setEduProgressMap(nextState, progressMap);

  nextState = {
    ...nextState,
    people: { ...nextState.people, [protagonist.id]: nextProtagonist },
    education: {
      ...nextState.education,
      enrolledProgramIds: nextEnrolled,
      clubIds: nextClubIds,
    },
  };
  const primarySkill = EDUCATION_PROGRAM_BY_ID.get(targetProgramId)?.primarySkillGains[0];
  if (actionType === 'study_hard' && !prog.onLeave && primarySkill) {
    const practice = practiceSkill(nextState, primarySkill.skillCode, primarySkill.annualBaseGain / 4);
    if (practice.ok) {
      return { ok: true, state: practice.state, messageTH: practice.messageTH };
    }
  }

  return {
    ok: true,
    state: nextState,
    messageTH: `ดำเนินการกิจกรรมทางการศึกษา (${actionType}) เรียบร้อยแล้ว`,
  };
}

export function autoEnrollCompulsoryEducation(state: GameState): GameState {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) return state;
  if (state.education.enrolledProgramIds.length > 0) return state;
  const completed = getCompletedEducationLevels(state);
  let targetId: string | null = null;
  if (protagonist.age >= 3 && protagonist.age <= 5 && !completed.has('preschool')) {
    targetId = 'edu_preschool_public';
  } else if (protagonist.age >= 6 && protagonist.age <= 11 && !completed.has('primary')) {
    targetId = 'edu_primary_public';
  } else if (protagonist.age >= 12 && protagonist.age <= 14 && !completed.has('lower_secondary')) {
    targetId = 'edu_lower_sec_public';
  }
  if (!targetId) return state;
  const program = EDUCATION_PROGRAM_BY_ID.get(targetId);
  if (!program) return state;
  const progressMap = { ...getEduProgressMap(state) };
  progressMap[targetId] = {
    programId: targetId,
    enrolledYearCE: state.meta.calendarYearCE,
    yearsCompleted: 0,
    lastChargedTermKey: null,
    courseworkScore: 65,
    effortScore: 65,
    attendanceScore: 90,
    scholarshipRatio: 1,
    useStudentLoan: false,
    coOpCompleted: false,
    thesisCompleted: false,
    onLeave: false,
  };
  let nextState = setEduProgressMap(state, progressMap);
  nextState = {
    ...nextState,
    education: {
      ...nextState.education,
      enrolledProgramIds: [targetId],
      currentGPA: nextState.education.currentGPA ?? 3.0,
    },
    dynasty: {
      ...nextState.dynasty,
      lifeLog: [
        ...nextState.dynasty.lifeLog,
        {
          id: `log_auto_edu_${targetId}_${state.meta.calendarYearCE}`,
          yearCE: state.meta.calendarYearCE,
          subMonth: state.meta.subMonth,
          age: protagonist.age,
          category: 'education',
          textTH: `เข้าศึกษาต่อใน${program.nameTH}`,
        },
      ],
    },
  };
  return nextState;
}

export function processAnnualEducationProgression(state: GameState, yearCE: number): GameState {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) return state;
  if (state.education.enrolledProgramIds.length === 0) return state;

  let nextState = state;
  const progressMap = { ...getEduProgressMap(nextState) };
  const remainingEnrolled: string[] = [];
  const nextCredentials = { ...nextState.education.credentials };
  const nextCredIds = [...nextState.education.credentialIds];
  let latestGPA = nextState.education.currentGPA;

  for (const enrolledId of nextState.education.enrolledProgramIds) {
    let programId = enrolledId;
    let program = EDUCATION_PROGRAM_BY_ID.get(programId);
    let prog = progressMap[programId];
    if (!program || !prog) continue;

    if (prog.onLeave) {
      remainingEnrolled.push(programId);
      continue;
    }

    if (programId === PRIVATE_PRESCHOOL_ID && prog.privatePreschoolLastChargedYearCE !== yearCE) {
      const firstTermCredit = prog.privatePreschoolLastChargedYearCE === undefined ? 1 : 0;
      const paid = payPrivatePreschoolTuition(nextState, program.tuitionPerTermTHB, program.termsPerYear - firstTermCredit);
      if (paid) {
        nextState = paid;
        prog = { ...prog, privatePreschoolLastChargedYearCE: yearCE };
        progressMap[programId] = prog;
      } else {
        delete progressMap[programId];
        programId = PUBLIC_PRESCHOOL_ID;
        program = EDUCATION_PROGRAM_BY_ID.get(programId)!;
        prog = { ...prog, programId };
        progressMap[programId] = prog;
        nextState = {
          ...nextState,
          dynasty: {
            ...nextState.dynasty,
            lifeLog: [...nextState.dynasty.lifeLog, {
              id: `log_preschool_transfer_${yearCE}`,
              yearCE,
              subMonth: state.meta.subMonth,
              age: protagonist.age,
              category: 'education',
              textTH: 'ครอบครัวจ่ายค่าเทอมอนุบาลเอกชนไม่ไหว จึงย้ายไปเรียนอนุบาลโรงเรียนรัฐและเรียนต่อจากปีเดิม',
            }],
          },
        };
      }
    }

    const { termPerformance, termGPA } = computeTermPerformanceAndGPA({
      courseworkKnowledge: prog.courseworkScore,
      effortScore: prog.effortScore,
      attendanceScore: prog.attendanceScore,
      smarts: protagonist.stats.smarts,
      academicsAptitude: protagonist.aptitudes.academics,
      health: protagonist.stats.health,
      stress: protagonist.secondaryStats.stress,
    });

    latestGPA = latestGPA !== null ? Math.round(((latestGPA + termGPA) / 2) * 100) / 100 : termGPA;

    // Fail / repeat grade if TermPerformance < 50
    if (termPerformance < 50) {
      progressMap[programId] = {
        ...prog,
        courseworkScore: 55,
        effortScore: 55,
      };
      remainingEnrolled.push(programId);
      continue;
    }

    // Passing the year earns curriculum skills independently of voluntary practice.
    const learningMultiplier = 0.75 + termPerformance / 200;
    for (const { skillCode, annualBaseGain } of program.primarySkillGains) {
      nextState = gainSkillFromEducation(nextState, skillCode, annualBaseGain * learningMultiplier, yearCE);
    }

    const nextYears = prog.yearsCompleted + 1;
    if (nextYears >= program.durationYears) {
      // Graduate! Grants Credential (with Thai University name & First/Second Class Honors for Bachelor's)
      const credId = `cred_${program.id}_${yearCE}`;
      const uniMap = (nextState.world.flags.enrolledUniversityByProgramId as Record<string, string> | undefined) ?? {};
      const uniDef = uniMap[program.id] ? THAI_UNIVERSITY_BY_ID.get(uniMap[program.id]!) : undefined;
      const gpaVal = latestGPA ?? 3.0;
      let honorsBadgeTH = '';
      let honorsFame = 0;
      let honorsHappy = 0;
      let honorsSmarts = 0;
      if (program.level === 'bachelor') {
        if (gpaVal >= 3.8) {
          honorsBadgeTH = ' · 🏅 เกียรตินิยมอันดับ 1 (เหรียญทอง)';
          honorsFame = 10;
          honorsHappy = 12;
          honorsSmarts = 5;
        } else if (gpaVal >= 3.6) {
          honorsBadgeTH = ' · 🏅 เกียรตินิยมอันดับ 1';
          honorsFame = 8;
          honorsHappy = 10;
          honorsSmarts = 4;
        } else if (gpaVal >= 3.25) {
          honorsBadgeTH = ' · 🥈 เกียรตินิยมอันดับ 2';
          honorsFame = 4;
          honorsHappy = 6;
          honorsSmarts = 2;
        }
      }
      const instNameTH = uniDef?.nameTH ?? (program.id.startsWith('edu_service_')
        ? program.nameTH : `สถาบันการศึกษา (${program.institutionType})`);
      const cred: Credential = {
        id: credId,
        version: 1,
        status: 'active',
        startDate: { year: yearCE, subMonth: 12 },
        endDate: null,
        ownerId: protagonist.id,
        holderPersonId: protagonist.id,
        credentialType: 'academic_degree',
        code: program.grantedCredentialCode,
        nameTH: `${program.nameTH}${honorsBadgeTH}`,
        issuingInstitutionTH: instNameTH,
        programId: program.id,
        educationLevel: program.level,
        majorId: program.majorId,
        finalGPA: latestGPA,
        loggedPracticeOrFlightHours: 0,
      };
      nextCredentials[credId] = cred;
      nextCredIds.push(credId);
      delete progressMap[programId];

      const curP = nextState.people[protagonist.id]!;
      nextState = {
        ...nextState,
        people: {
          ...nextState.people,
          [protagonist.id]: {
            ...curP,
            stats: {
              ...curP.stats,
              happiness: clampStat(curP.stats.happiness + honorsHappy),
              smarts: clampStat(curP.stats.smarts + honorsSmarts),
            },
            secondaryStats: {
              ...curP.secondaryStats,
              fame: clampStat(curP.secondaryStats.fame + honorsFame),
            },
          },
        },
        dynasty: {
          ...nextState.dynasty,
          lifeLog: [
            ...nextState.dynasty.lifeLog,
            {
              id: `log_grad_${program.id}_${yearCE}`,
              yearCE,
              subMonth: 12,
              age: curP.age,
              category: 'education',
              textTH: `🎓 สำเร็จการศึกษา ${program.nameTH}${uniDef ? ` จาก${uniDef.nameTH}` : ''} (GPA ${gpaVal.toFixed(2)})${honorsBadgeTH}`,
            },
          ],
        },
      };
    } else {
      progressMap[programId] = {
        ...prog,
        yearsCompleted: nextYears,
      };
      remainingEnrolled.push(programId);
    }
  }

  nextState = setEduProgressMap(nextState, progressMap);

  return {
    ...nextState,
    people: {
      ...nextState.people,
      [protagonist.id]: {
        ...nextState.people[protagonist.id]!,
        credentialIds: nextCredIds,
      },
    },
    education: {
      ...nextState.education,
      enrolledProgramIds: remainingEnrolled,
      credentialIds: nextCredIds,
      credentials: nextCredentials,
      currentGPA: latestGPA,
    },
  };
}

export interface EducationMilestoneOption {
  programId: string;
  labelTH: string;
  descriptionTH: string;
  tuitionTHB: number;
  supportsLoan: boolean;
  durationYears?: number;
  categoryId?: EducationUiCategoryId;
  categoryLabelTH?: string;
}

export interface EducationMilestonePrompt {
  milestoneId: 'preschool' | 'primary' | 'lower_secondary' | 'upper_secondary' | 'higher_education' | 'graduate_master';
  titleTH: string;
  subtitleTH: string;
  allowSkip: boolean;
  skipLabelTH: string;
  options: EducationMilestoneOption[];
}

function buildMilestoneOptionFromProgram(programId: string): EducationMilestoneOption | null {
  const prog = EDUCATION_PROGRAM_BY_ID.get(programId);
  if (!prog) return null;
  const catId = getEducationProgramCategory(prog);
  const skillNames = prog.primarySkillGains
    .map((s) => SKILL_META_BY_CODE.get(s.skillCode)?.nameTH ?? s.skillCode)
    .join(', ');
  return {
    programId: prog.id,
    labelTH: prog.nameTH,
    descriptionTH: `ระยะเวลา ${prog.durationYears} ปี${skillNames ? ` · ทักษะหลัก: ${skillNames}` : ''}`,
    tuitionTHB: prog.tuitionPerTermTHB,
    supportsLoan: prog.studentLoanSupported,
    durationYears: prog.durationYears,
    categoryId: catId,
    categoryLabelTH: EDUCATION_UI_CATEGORY_LABELS[catId],
  };
}

export function getPendingEducationMilestone(
  state: GameState,
  dismissedIds: ReadonlySet<string>,
): EducationMilestonePrompt | null {
  const prot = state.people[state.protagonistId];
  if (!prot || !prot.isAlive) return null;
  if (state.education.enrolledProgramIds.length > 0 || state.education.medicalResidency) return null;

  const completed = getCompletedEducationLevels(state);
  const age = prot.age;

  if (age >= 3 && age <= 5 && !completed.has('preschool') && !dismissedIds.has('preschool')) {
    return {
      milestoneId: 'preschool',
      titleTH: '🎒 ถึงวัยเข้าเรียนอนุบาลแล้ว!',
      subtitleTH: `ตอนนี้อายุ ${age} ปี เลือกโรงเรียนรัฐที่เรียนฟรี หรือโรงเรียนเอกชนที่ผู้ปกครองจ่ายค่าเทอมเมื่อมีกำลังพอ`,
      allowSkip: true,
      skipLabelTH: 'อยู่บ้านให้ครอบครัวดูแลไปก่อน',
      options: [PUBLIC_PRESCHOOL_ID, PRIVATE_PRESCHOOL_ID]
        .map(buildMilestoneOptionFromProgram)
        .filter((option): option is EducationMilestoneOption => option !== null),
    };
  }

  if (age >= 6 && age <= 11 && !completed.has('primary') && !dismissedIds.has('primary')) {
    return {
      milestoneId: 'primary',
      titleTH: '🏫 ถึงวัยเข้าเรียนประถมศึกษา (ป.1–ป.6)',
      subtitleTH: `ตอนนี้อายุ ${age} ปี เลือกโรงเรียนประถมที่ต้องการ`,
      allowSkip: false,
      skipLabelTH: '',
      options: [
        {
          programId: 'edu_primary_public',
          labelTH: 'ประถมศึกษา โรงเรียนรัฐบาล',
          descriptionTH: 'เรียนฟรีตามสิทธิการศึกษาขั้นพื้นฐานของไทย',
          tuitionTHB: 0,
          supportsLoan: false,
          durationYears: 6,
          categoryId: 'basic',
          categoryLabelTH: EDUCATION_UI_CATEGORY_LABELS.basic,
        },
        {
          programId: 'edu_primary_private',
          labelTH: 'ประถมศึกษา โรงเรียนเอกชน',
          descriptionTH: 'เน้นภาษาและวิชาการ (ผู้ปกครองช่วยจ่ายตามฐานะครอบครัว)',
          tuitionTHB: 18000,
          supportsLoan: false,
          durationYears: 6,
          categoryId: 'basic',
          categoryLabelTH: EDUCATION_UI_CATEGORY_LABELS.basic,
        },
      ],
    };
  }

  if (age >= 12 && age <= 14 && completed.has('primary') && !completed.has('lower_secondary') && !dismissedIds.has('lower_secondary')) {
    return {
      milestoneId: 'lower_secondary',
      titleTH: '📚 ขึ้นชั้นมัธยมศึกษาตอนต้น (ม.1–ม.3)',
      subtitleTH: `จบชั้นประถมแล้ว! ตอนนี้อายุ ${age} ปี เลือกโรงเรียน ม.ต้น`,
      allowSkip: false,
      skipLabelTH: '',
      options: [
        {
          programId: 'edu_lower_sec_public',
          labelTH: 'มัธยมต้น โรงเรียนรัฐบาล',
          descriptionTH: 'เรียนฟรี เน้นพื้นฐานวิทย์-คณิต-ภาษา และกิจกรรมชมรม',
          tuitionTHB: 0,
          supportsLoan: false,
          durationYears: 3,
          categoryId: 'basic',
          categoryLabelTH: EDUCATION_UI_CATEGORY_LABELS.basic,
        },
        {
          programId: 'edu_lower_sec_intl',
          labelTH: 'มัธยมต้น โรงเรียนนานาชาติ',
          descriptionTH: 'หลักสูตรภาษาอังกฤษเข้มข้น (เหมาะกับครอบครัวฐานะดี)',
          tuitionTHB: 140000,
          supportsLoan: false,
          durationYears: 3,
          categoryId: 'basic',
          categoryLabelTH: EDUCATION_UI_CATEGORY_LABELS.basic,
        },
      ],
    };
  }

  if (
    age >= 15 &&
    age <= 17 &&
    completed.has('lower_secondary') &&
    !completed.has('upper_secondary') &&
    !completed.has('vocational_cert_pwc') &&
    !dismissedIds.has('upper_secondary')
  ) {
    const secondaryOptions = ALL_EDUCATION_PROGRAMS.filter(
      (p) =>
        p.level === 'upper_secondary' ||
        p.level === 'vocational_cert_pwc' ||
        p.level === 'non_formal_nfe',
    )
      .map((p) => buildMilestoneOptionFromProgram(p.id))
      .filter((o): o is EducationMilestoneOption => Boolean(o));

    return {
      milestoneId: 'upper_secondary',
      titleTH: '🎓 จบ ม.3 แล้ว! เลือกสายการเรียน ม.ปลาย / อาชีวะได้อย่างอิสระ',
      subtitleTH: 'เลือกแผนการเรียนสายสามัญ (ม.4–ม.6), สายอาชีวะ (ปวช.), หรือ กศน./GED และสามารถย้ายสายได้ภายหลังในแท็บ เรียน/อาชีพ',
      allowSkip: true,
      skipLabelTH: 'ยังไม่เรียนต่อ (ออกมาทำงานพาร์ตไทม์ก่อน)',
      options: secondaryOptions,
    };
  }

  if (
    age >= 18 &&
    age <= 20 &&
    (completed.has('upper_secondary') || completed.has('vocational_cert_pwc') || completed.has('non_formal_nfe')) &&
    !completed.has('bachelor') &&
    !completed.has('vocational_diploma_pws') &&
    !dismissedIds.has('higher_education')
  ) {
    const higherOptions = ALL_EDUCATION_PROGRAMS.filter(
      (p) => p.level === 'bachelor' || p.level === 'vocational_diploma_pws',
    )
      .map((p) => buildMilestoneOptionFromProgram(p.id))
      .filter((o): o is EducationMilestoneOption => Boolean(o));

    return {
      milestoneId: 'higher_education',
      titleTH: '🏛️ เลือกคณะ/สาขามหาวิทยาลัย หรือ ปวส. ได้อย่างอิสระ',
      subtitleTH: 'เลือกหลักสูตรมหาวิทยาลัยหรือ ปวส. รองรับผู้ปกครองช่วยจ่ายหรือขอทุน + กู้ กยศ. และย้ายคณะได้ภายหลัง',
      allowSkip: true,
      skipLabelTH: 'ไม่เรียนต่อ — ออกหางานประจำทำเลย',
      options: higherOptions,
    };
  }

  if (
    completed.has('bachelor') &&
    !hasMedicalDegree(state) &&
    !completed.has('master') &&
    !dismissedIds.has('graduate_master') &&
    (age < EDUCATION_RETURN_AGE_LIMIT || Object.values(state.education.credentials).some((credential) =>
      credential.status === 'active' &&
      credential.credentialType === 'academic_degree' &&
      credential.educationLevel === 'bachelor' &&
      credential.startDate.year >= state.meta.calendarYearCE - 2 &&
      credential.startDate.year <= state.meta.calendarYearCE
    ))
  ) {
    const masterOptions = ALL_EDUCATION_PROGRAMS.filter((p) => p.level === 'master')
      .map((p) => buildMilestoneOptionFromProgram(p.id))
      .filter((o): o is EducationMilestoneOption => Boolean(o));

    return {
      milestoneId: 'graduate_master',
      titleTH: '🎓 เรียนจบ ป.ตรี แล้ว! ต้องการเรียนต่อ ป.โท หรือไม่?',
      subtitleTH: 'เลือกเรียนปริญญาโทตอนนี้ หรือข้ามไปทำงานก่อนแล้วค่อยสมัครจากเมนูเรียน/อาชีพ',
      allowSkip: true,
      skipLabelTH: 'ยังไม่เรียนต่อ (ทำงานก่อน)',
      options: masterOptions,
    };
  }

  return null;
}
