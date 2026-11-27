import {
  clampStat,
  Credential,
  EducationLevel,
  GameState,
  roundTHB,
} from '../../domain/index.ts';
import {
  EDUCATION_PROGRAM_BY_ID,
  getThaiEntranceExamLabelByEra,
  SCHOOL_CLUBS_CATALOG,
} from '../../data/education/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';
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

export function enrollInProgram(
  state: GameState,
  programId: string,
  options: {
    useStudentLoan?: boolean;
    applyScholarship?: boolean;
    familySupport?: boolean;
    isTransfer?: boolean;
  } = {},
): { ok: boolean; state: GameState; examLabelTH?: string; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครหลักเสียชีวิตแล้ว' };
  }
  const program = EDUCATION_PROGRAM_BY_ID.get(programId);
  if (!program) {
    return { ok: false, state, messageTH: 'ไม่พบหลักสูตรการศึกษาที่เลือก' };
  }

  if (protagonist.age < program.minAge) {
    return { ok: false, state, messageTH: `อายุต้องไม่ต่ำกว่า ${program.minAge} ปี` };
  }
  if (program.maxAge !== null && program.maxAge !== undefined && protagonist.age > program.maxAge) {
    return { ok: false, state, messageTH: `อายุเกินเกณฑ์ของหลักสูตร (${program.maxAge} ปี)` };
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
  const examLabelTH = getThaiEntranceExamLabelByEra(yearCE);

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
  const alreadyPaidThisTerm = Object.values(progressMap).some(
    (p) => p.lastChargedTermKey === currentTermKey,
  );

  const tuitionDue = alreadyPaidThisTerm
    ? 0
    : roundTHB(program.tuitionPerTermTHB * (1 - scholarshipRatio));

  let fundingNoteTH = '';
  if (tuitionDue > 0) {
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

    const hh = protagonist.householdId ? nextState.households[protagonist.householdId] : undefined;
    const wealthCapMap: Record<string, number> = {
      destitute: 3500,
      low_income: 5000,
      working_class: 15000,
      middle_class: 35000,
      upper_middle: 85000,
      wealthy: 200000,
      ultra_wealthy: 500000,
    };
    const familyCap = wealthCapMap[hh?.wealthTier ?? 'working_class'] ?? 15000;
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
      const scope = nextState.finance.cashTHB >= tuitionDue ? 'personal_cash' : 'bank_deposit';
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

  // If transferring, replace previous enrolled programs of same level
  let nextEnrolled = [...nextState.education.enrolledProgramIds];
  if (options.isTransfer) {
    nextEnrolled = nextEnrolled.filter((id) => {
      const prev = EDUCATION_PROGRAM_BY_ID.get(id);
      return prev?.level !== program.level;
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
    messageTH: `สมัครเข้าเรียน ${program.nameTH}${fundingNoteTH} สำเร็จ${program.entranceExam.required && !isCompulsoryPublicM1 ? ` (${examLabelTH})` : ''}${alreadyPaidThisTerm ? ' — ไม่คิดค่าเทอมซ้ำในภาคเรียนเดียวกัน' : ''}`,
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
  if (!targetProgramId) {
    return { ok: false, state, messageTH: 'ยังไม่ได้ลงทะเบียนเรียนในหลักสูตรใด' };
  }

  const progressMap = { ...getEduProgressMap(state) };
  const prog = progressMap[targetProgramId] ?? {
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

  return {
    ok: true,
    state: {
      ...nextState,
      people: {
        ...nextState.people,
        [protagonist.id]: nextProtagonist,
      },
      education: {
        ...nextState.education,
        enrolledProgramIds: nextEnrolled,
        clubIds: nextClubIds,
      },
    },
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

  for (const programId of nextState.education.enrolledProgramIds) {
    const program = EDUCATION_PROGRAM_BY_ID.get(programId);
    const prog = progressMap[programId];
    if (!program || !prog) continue;

    if (prog.onLeave) {
      remainingEnrolled.push(programId);
      continue;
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

    const nextYears = prog.yearsCompleted + 1;
    if (nextYears >= program.durationYears) {
      // Graduate! Grants Credential (does NOT auto-grant a job per Sec 120)
      const credId = `cred_${program.id}_${yearCE}`;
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
        nameTH: program.nameTH,
        issuingInstitutionTH: `สถาบันการศึกษา (${program.institutionType})`,
        programId: program.id,
        educationLevel: program.level,
        majorId: program.majorId,
        finalGPA: latestGPA,
        loggedPracticeOrFlightHours: 0,
      };
      nextCredentials[credId] = cred;
      nextCredIds.push(credId);
      delete progressMap[programId];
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
}

export interface EducationMilestonePrompt {
  milestoneId: 'preschool' | 'primary' | 'lower_secondary' | 'upper_secondary' | 'higher_education';
  titleTH: string;
  subtitleTH: string;
  allowSkip: boolean;
  skipLabelTH: string;
  options: EducationMilestoneOption[];
}

export function getPendingEducationMilestone(
  state: GameState,
  dismissedIds: ReadonlySet<string>,
): EducationMilestonePrompt | null {
  const prot = state.people[state.protagonistId];
  if (!prot || !prot.isAlive) return null;
  if (state.education.enrolledProgramIds.length > 0) return null;

  const completed = getCompletedEducationLevels(state);
  const age = prot.age;

  if (age >= 3 && age <= 5 && !completed.has('preschool') && !dismissedIds.has('preschool')) {
    return {
      milestoneId: 'preschool',
      titleTH: '🎒 ถึงวัยเข้าเรียนอนุบาลแล้ว!',
      subtitleTH: `ตอนนี้อายุ ${age} ปี เลือกเส้นทางปฐมวัยของคุณ`,
      allowSkip: true,
      skipLabelTH: 'อยู่บ้านให้ครอบครัวดูแลไปก่อน',
      options: [
        {
          programId: 'edu_preschool_public',
          labelTH: 'เข้าเรียนอนุบาล (โรงเรียนรัฐ)',
          descriptionTH: 'เรียนฟรี ฝึกทักษะพื้นฐานและเจอเพื่อนวัยเดียวกัน',
          tuitionTHB: 0,
          supportsLoan: false,
        },
      ],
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
        },
        {
          programId: 'edu_primary_private',
          labelTH: 'ประถมศึกษา โรงเรียนเอกชน',
          descriptionTH: 'เน้นภาษาและวิชาการ (ผู้ปกครองช่วยจ่ายตามฐานะครอบครัว)',
          tuitionTHB: 18000,
          supportsLoan: false,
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
        },
        {
          programId: 'edu_lower_sec_intl',
          labelTH: 'มัธยมต้น โรงเรียนนานาชาติ',
          descriptionTH: 'หลักสูตรภาษาอังกฤษเข้มข้น (เหมาะกับครอบครัวฐานะดี)',
          tuitionTHB: 140000,
          supportsLoan: false,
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
    return {
      milestoneId: 'upper_secondary',
      titleTH: '🎓 จบ ม.3 แล้ว! เลือกสายการเรียนต่อ',
      subtitleTH: 'เลือกสายสามัญ (ม.ปลาย) เพื่อต่อมหาวิทยาลัย หรือสายอาชีพ (ปวช.) เพื่อทักษะวิชาชีพ',
      allowSkip: true,
      skipLabelTH: 'ยังไม่เรียนต่อ (ออกมาทำงานพาร์ตไทม์ก่อน)',
      options: [
        {
          programId: 'edu_upper_sec_sci_math',
          labelTH: 'ม.ปลาย สายวิทย์-คณิต (ม.4–ม.6)',
          descriptionTH: 'เปิดทางสู่วิศวะ แพทย์ ไอที และวิทยาศาสตร์ (ผู้ปกครอง/รัฐสนับสนุน)',
          tuitionTHB: 1500,
          supportsLoan: true,
        },
        {
          programId: 'edu_upper_sec_arts_lang',
          labelTH: 'ม.ปลาย สายศิลป์-ภาษา (ม.4–ม.6)',
          descriptionTH: 'เน้นภาษา นิเทศ นิติศาสตร์ บริหาร และศิลปะ (ผู้ปกครอง/รัฐสนับสนุน)',
          tuitionTHB: 1500,
          supportsLoan: true,
        },
        {
          programId: 'edu_pwc_industrial',
          labelTH: 'ปวช. ช่างอุตสาหกรรม (สายอาชีพ)',
          descriptionTH: 'ฝึกปฏิบัติจริงด้านช่างและอุตสาหกรรม',
          tuitionTHB: 3500,
          supportsLoan: true,
        },
        {
          programId: 'edu_pwc_business',
          labelTH: 'ปวช. พาณิชยการและบัญชี (สายอาชีพ)',
          descriptionTH: 'ฝึกทักษะบัญชี การค้า และงานสำนักงาน',
          tuitionTHB: 3500,
          supportsLoan: true,
        },
        {
          programId: 'edu_nfe_equivalency',
          labelTH: 'กศน. / GED เทียบวุฒิ ม.ปลาย',
          descriptionTH: 'เรียนยืดหยุ่น ทำงานควบคู่ได้',
          tuitionTHB: 1200,
          supportsLoan: false,
        },
      ],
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
    return {
      milestoneId: 'higher_education',
      titleTH: '🏛️ เลือกเส้นทางอุดมศึกษาหรือทำงาน',
      subtitleTH: 'คุณสามารถให้ผู้ปกครองช่วยจ่ายค่าเทอม หรือขอทุน + กู้ กยศ. ได้โดยไม่ต้องมีเงินสดก่อน',
      allowSkip: true,
      skipLabelTH: 'ไม่เรียนต่อ — ออกหางานประจำทำเลย',
      options: [
        {
          programId: 'edu_bachelor_computer_science',
          labelTH: 'ปริญญาตรี วิทยาการคอมพิวเตอร์',
          descriptionTH: 'สายเทคโนโลยีและซอฟต์แวร์ (4 ปี · GPA ≥ 2.5)',
          tuitionTHB: 22000,
          supportsLoan: true,
        },
        {
          programId: 'edu_bachelor_engineering',
          labelTH: 'ปริญญาตรี วิศวกรรมศาสตร์',
          descriptionTH: 'สายวิศวกรและออกแบบ (4 ปี · GPA ≥ 2.75)',
          tuitionTHB: 26000,
          supportsLoan: true,
        },
        {
          programId: 'edu_bachelor_business_admin',
          labelTH: 'ปริญญาตรี บริหารธุรกิจ',
          descriptionTH: 'สายบริหาร ธุรกิจ และการตลาด (4 ปี · GPA ≥ 2.0)',
          tuitionTHB: 18000,
          supportsLoan: true,
        },
        {
          programId: 'edu_bachelor_accounting',
          labelTH: 'ปริญญาตรี การบัญชี',
          descriptionTH: 'สายบัญชีและการเงิน (4 ปี · GPA ≥ 2.25)',
          tuitionTHB: 18000,
          supportsLoan: true,
        },
        {
          programId: 'edu_bachelor_law',
          labelTH: 'ปริญญาตรี นิติศาสตร์',
          descriptionTH: 'สายกฎหมาย ทนาย อัยการ ผู้พิพากษา (4 ปี · GPA ≥ 2.0)',
          tuitionTHB: 14000,
          supportsLoan: true,
        },
        {
          programId: 'edu_bachelor_political_science',
          labelTH: 'ปริญญาตรี รัฐศาสตร์ (ม.เปิด)',
          descriptionTH: 'ค่าเทอมประหยัด เหมาะกับสายราชการและปกครอง (4 ปี)',
          tuitionTHB: 12000,
          supportsLoan: true,
        },
        {
          programId: 'edu_pws_industrial',
          labelTH: 'ปวส. เทคนิคอุตสาหกรรม (2 ปี)',
          descriptionTH: 'สายอาชีวะขั้นสูง จบไวเข้าสู่ตลาดแรงงานได้เร็ว',
          tuitionTHB: 6500,
          supportsLoan: true,
        },
      ],
    };
  }

  return null;
}
