import type { EducationMajorId, EducationProgram, SkillCode } from '../../domain/index.ts';

export function getThaiEntranceExamLabelByEra(yearCE: number): string {
  if (yearCE < 2006) return 'เอนทรานซ์ (Entrance)';
  if (yearCE < 2018) return 'O-NET / GAT-PAT / Admissions';
  return 'TCAS (TGAT/TPAT/A-Level)';
}

function makeProgram(
  partial: Omit<
    EducationProgram,
    'version' | 'status' | 'ownerId' | 'sourceVerification' | 'entranceExam'
  > & {
    entranceExam: Omit<EducationProgram['entranceExam'], 'examSystemLabelByEraTH'> & {
      examSystemLabelByEraTH?: string;
    };
  },
): EducationProgram {
  return {
    version: 1,
    status: 'approved',
    ownerId: 'system',
    sourceVerification: { isSimulated: true, sourceName: 'Thai Education Simulation Spec v3.0' },
    ...partial,
    entranceExam: {
      examSystemLabelByEraTH: partial.entranceExam.examSystemLabelByEraTH ?? 'TCAS / ระบบคัดเลือกตามยุคสมัย',
      required: partial.entranceExam.required,
      minScoreCutoff: partial.entranceExam.minScoreCutoff,
      seatCapacity: partial.entranceExam.seatCapacity,
    },
  };
}

export const EDUCATION_PROGRAMS_CATALOG: readonly EducationProgram[] = [
  // 1. Preschool
  makeProgram({
    id: 'edu_preschool_public',
    nameTH: 'ระดับอนุบาล (โรงเรียนรัฐ)',
    nameEN: 'Public Kindergarten / Preschool',
    level: 'preschool',
    track: 'general_academic',
    institutionType: 'public_school',
    majorId: null,
    durationYears: 3,
    termsPerYear: 2,
    tuitionPerTermTHB: 0,
    minAge: 3,
    maxAge: 6,
    prerequisiteLevels: [],
    minPriorGPA: 0,
    entranceExam: { required: false, minScoreCutoff: 0, seatCapacity: 200 },
    scholarshipSupported: false,
    studentLoanSupported: false,
    includesCoOpOrInternship: false,
    includesThesisResearch: false,
    grantedCredentialCode: 'CRED_PRESCHOOL',
    primarySkillGains: [
      { skillCode: 'language', annualBaseGain: 3 },
      { skillCode: 'communication', annualBaseGain: 3 },
    ],
  }),
  // 2. Primary (ป.1 - ป.6)
  makeProgram({
    id: 'edu_primary_public',
    nameTH: 'ประถมศึกษา ป.1-ป.6 (โรงเรียนรัฐ)',
    nameEN: 'Public Primary School (P.1-P.6)',
    level: 'primary',
    track: 'general_academic',
    institutionType: 'public_school',
    majorId: null,
    durationYears: 6,
    termsPerYear: 2,
    tuitionPerTermTHB: 0,
    minAge: 6,
    maxAge: 13,
    prerequisiteLevels: [],
    minPriorGPA: 0,
    entranceExam: { required: false, minScoreCutoff: 0, seatCapacity: 500 },
    scholarshipSupported: true,
    studentLoanSupported: false,
    includesCoOpOrInternship: false,
    includesThesisResearch: false,
    grantedCredentialCode: 'CRED_PRIMARY',
    primarySkillGains: [
      { skillCode: 'language', annualBaseGain: 4 },
      { skillCode: 'calculation', annualBaseGain: 4 },
    ],
  }),
  makeProgram({
    id: 'edu_primary_private',
    nameTH: 'ประถมศึกษา ป.1-ป.6 (โรงเรียนเอกชน)',
    nameEN: 'Private Primary School (P.1-P.6)',
    level: 'primary',
    track: 'general_academic',
    institutionType: 'private_school',
    majorId: null,
    durationYears: 6,
    termsPerYear: 2,
    tuitionPerTermTHB: 18000,
    minAge: 6,
    maxAge: 13,
    prerequisiteLevels: [],
    minPriorGPA: 0,
    entranceExam: { required: false, minScoreCutoff: 0, seatCapacity: 250 },
    scholarshipSupported: true,
    studentLoanSupported: false,
    includesCoOpOrInternship: false,
    includesThesisResearch: false,
    grantedCredentialCode: 'CRED_PRIMARY',
    primarySkillGains: [
      { skillCode: 'language', annualBaseGain: 5 },
      { skillCode: 'calculation', annualBaseGain: 4 },
      { skillCode: 'computing', annualBaseGain: 3 },
    ],
  }),
  // 3. Lower Secondary (ม.1 - ม.3)
  makeProgram({
    id: 'edu_lower_sec_public',
    nameTH: 'มัธยมศึกษาตอนต้น ม.1-ม.3 (โรงเรียนรัฐ)',
    nameEN: 'Public Lower Secondary (M.1-M.3)',
    level: 'lower_secondary',
    track: 'general_academic',
    institutionType: 'public_school',
    majorId: null,
    durationYears: 3,
    termsPerYear: 2,
    tuitionPerTermTHB: 0,
    minAge: 12,
    maxAge: 17,
    prerequisiteLevels: ['primary'],
    minPriorGPA: 1.0,
    entranceExam: { required: true, minScoreCutoff: 35, seatCapacity: 400, examSystemLabelByEraTH: 'สอบคัดเลือกเข้า ม.1' },
    scholarshipSupported: true,
    studentLoanSupported: false,
    includesCoOpOrInternship: false,
    includesThesisResearch: false,
    grantedCredentialCode: 'CRED_M3',
    primarySkillGains: [
      { skillCode: 'language', annualBaseGain: 4 },
      { skillCode: 'calculation', annualBaseGain: 4 },
      { skillCode: 'computing', annualBaseGain: 3 },
    ],
  }),
  makeProgram({
    id: 'edu_lower_sec_intl',
    nameTH: 'มัธยมศึกษาตอนต้น (โรงเรียนนานาชาติ)',
    nameEN: 'International Lower Secondary',
    level: 'lower_secondary',
    track: 'general_academic',
    institutionType: 'international_school',
    majorId: null,
    durationYears: 3,
    termsPerYear: 2,
    tuitionPerTermTHB: 140000,
    minAge: 12,
    maxAge: 17,
    prerequisiteLevels: ['primary'],
    minPriorGPA: 2.0,
    entranceExam: { required: true, minScoreCutoff: 50, seatCapacity: 100, examSystemLabelByEraTH: 'สอบวัดระดับภาษาอังกฤษและคณิตศาสตร์' },
    scholarshipSupported: true,
    studentLoanSupported: false,
    includesCoOpOrInternship: false,
    includesThesisResearch: false,
    grantedCredentialCode: 'CRED_M3',
    primarySkillGains: [
      { skillCode: 'language', annualBaseGain: 7 },
      { skillCode: 'communication', annualBaseGain: 5 },
      { skillCode: 'computing', annualBaseGain: 4 },
    ],
  }),
  // 4. Upper Secondary (ม.4 - ม.6 สายสามัญ)
  makeProgram({
    id: 'edu_upper_sec_sci_math',
    nameTH: 'มัธยมศึกษาตอนปลาย สายวิทย์-คณิต (ม.4-ม.6)',
    nameEN: 'Upper Secondary Science-Math Track',
    level: 'upper_secondary',
    track: 'general_academic',
    institutionType: 'public_school',
    majorId: 'science_math',
    durationYears: 3,
    termsPerYear: 2,
    tuitionPerTermTHB: 1500,
    minAge: 15,
    maxAge: 20,
    prerequisiteLevels: ['lower_secondary'],
    minPriorGPA: 2.0,
    entranceExam: { required: true, minScoreCutoff: 50, seatCapacity: 300, examSystemLabelByEraTH: 'สอบคัดเลือกเข้า ม.4' },
    scholarshipSupported: true,
    studentLoanSupported: true,
    includesCoOpOrInternship: false,
    includesThesisResearch: false,
    grantedCredentialCode: 'CRED_M6_SCI',
    primarySkillGains: [
      { skillCode: 'calculation', annualBaseGain: 6 },
      { skillCode: 'science_research', annualBaseGain: 5 },
      { skillCode: 'computing', annualBaseGain: 4 },
    ],
  }),
  makeProgram({
    id: 'edu_upper_sec_arts_lang',
    nameTH: 'มัธยมศึกษาตอนปลาย สายศิลป์-ภาษา (ม.4-ม.6)',
    nameEN: 'Upper Secondary Arts-Language Track',
    level: 'upper_secondary',
    track: 'general_academic',
    institutionType: 'public_school',
    majorId: 'arts_language',
    durationYears: 3,
    termsPerYear: 2,
    tuitionPerTermTHB: 1500,
    minAge: 15,
    maxAge: 20,
    prerequisiteLevels: ['lower_secondary'],
    minPriorGPA: 1.8,
    entranceExam: { required: true, minScoreCutoff: 40, seatCapacity: 300, examSystemLabelByEraTH: 'สอบคัดเลือกเข้า ม.4' },
    scholarshipSupported: true,
    studentLoanSupported: true,
    includesCoOpOrInternship: false,
    includesThesisResearch: false,
    grantedCredentialCode: 'CRED_M6_ARTS',
    primarySkillGains: [
      { skillCode: 'language', annualBaseGain: 6 },
      { skillCode: 'communication', annualBaseGain: 5 },
    ],
  }),
  // 5. Vocational Cert (ปวช.) & Diploma (ปวส.)
  makeProgram({
    id: 'edu_pwc_industrial',
    nameTH: 'ปวช. ช่างอุตสาหกรรม (อาชีวศึกษา)',
    nameEN: 'Vocational Certificate (PWC) - Industrial Trades',
    level: 'vocational_cert_pwc',
    track: 'vocational_technical',
    institutionType: 'vocational_college',
    majorId: 'industrial_trades',
    durationYears: 3,
    termsPerYear: 2,
    tuitionPerTermTHB: 3500,
    minAge: 15,
    maxAge: 35,
    prerequisiteLevels: ['lower_secondary'],
    minPriorGPA: 1.5,
    entranceExam: { required: false, minScoreCutoff: 0, seatCapacity: 350 },
    scholarshipSupported: true,
    studentLoanSupported: true,
    includesCoOpOrInternship: true,
    includesThesisResearch: false,
    grantedCredentialCode: 'CRED_PWC',
    primarySkillGains: [
      { skillCode: 'craft_trades', annualBaseGain: 6 },
      { skillCode: 'machinery_qc', annualBaseGain: 5 },
    ],
  }),
  makeProgram({
    id: 'edu_pwc_business',
    nameTH: 'ปวช. พาณิชยการและบัญชี',
    nameEN: 'Vocational Certificate (PWC) - Commerce & Accounting',
    level: 'vocational_cert_pwc',
    track: 'vocational_technical',
    institutionType: 'vocational_college',
    majorId: 'accounting',
    durationYears: 3,
    termsPerYear: 2,
    tuitionPerTermTHB: 3500,
    minAge: 15,
    maxAge: 35,
    prerequisiteLevels: ['lower_secondary'],
    minPriorGPA: 1.5,
    entranceExam: { required: false, minScoreCutoff: 0, seatCapacity: 350 },
    scholarshipSupported: true,
    studentLoanSupported: true,
    includesCoOpOrInternship: true,
    includesThesisResearch: false,
    grantedCredentialCode: 'CRED_PWC',
    primarySkillGains: [
      { skillCode: 'accounting_finance', annualBaseGain: 5 },
      { skillCode: 'computing', annualBaseGain: 4 },
    ],
  }),
  makeProgram({
    id: 'edu_pws_industrial',
    nameTH: 'ปวส. เทคนิคอุตสาหกรรมและเมคคาทรอนิกส์',
    nameEN: 'High Vocational Diploma (PWS) - Industrial Tech',
    level: 'vocational_diploma_pws',
    track: 'vocational_technical',
    institutionType: 'vocational_college',
    majorId: 'industrial_trades',
    durationYears: 2,
    termsPerYear: 2,
    tuitionPerTermTHB: 6500,
    minAge: 18,
    maxAge: null,
    prerequisiteLevels: ['vocational_cert_pwc', 'upper_secondary', 'non_formal_nfe'],
    minPriorGPA: 2.0,
    entranceExam: { required: false, minScoreCutoff: 0, seatCapacity: 250 },
    scholarshipSupported: true,
    studentLoanSupported: true,
    includesCoOpOrInternship: true,
    includesThesisResearch: false,
    grantedCredentialCode: 'CRED_PWS',
    primarySkillGains: [
      { skillCode: 'machinery_qc', annualBaseGain: 7 },
      { skillCode: 'engineering_design', annualBaseGain: 5 },
    ],
  }),
  // 6. Non-Formal NFE / กศน. / GED
  makeProgram({
    id: 'edu_nfe_equivalency',
    nameTH: 'กศน. / GED เทียบวุฒิมัธยมปลาย',
    nameEN: 'Non-Formal Education (NFE) / GED Equivalency',
    level: 'non_formal_nfe',
    track: 'adult_non_formal',
    institutionType: 'open_distance_university',
    majorId: 'general',
    durationYears: 2,
    termsPerYear: 2,
    tuitionPerTermTHB: 1200,
    minAge: 15,
    maxAge: null,
    prerequisiteLevels: ['primary'],
    minPriorGPA: 0,
    entranceExam: { required: false, minScoreCutoff: 0, seatCapacity: 1000 },
    scholarshipSupported: false,
    studentLoanSupported: false,
    includesCoOpOrInternship: false,
    includesThesisResearch: false,
    grantedCredentialCode: 'CRED_NFE_M6',
    primarySkillGains: [
      { skillCode: 'language', annualBaseGain: 4 },
      { skillCode: 'calculation', annualBaseGain: 3 },
    ],
  }),
];

const BACHELOR_MAJOR_SPECS: Array<{
  majorId: EducationMajorId;
  nameTH: string;
  nameEN: string;
  durationYears: number;
  tuitionTHB: number;
  minGPA: number;
  cutoff: number;
  instType: EducationProgram['institutionType'];
  track: EducationProgram['track'];
  skill1: SkillCode;
  skill2: SkillCode;
}> = [
  { majorId: 'computer_science', nameTH: 'วิทยาการคอมพิวเตอร์', nameEN: 'Computer Science', durationYears: 4, tuitionTHB: 22000, minGPA: 2.5, cutoff: 60, instType: 'public_university', track: 'higher_education', skill1: 'computing', skill2: 'calculation' },
  { majorId: 'information_technology', nameTH: 'เทคโนโลยีสารสนเทศ (IT)', nameEN: 'Information Technology', durationYears: 4, tuitionTHB: 20000, minGPA: 2.25, cutoff: 55, instType: 'public_university', track: 'higher_education', skill1: 'computing', skill2: 'communication' },
  { majorId: 'engineering', nameTH: 'วิศวกรรมศาสตร์', nameEN: 'Engineering', durationYears: 4, tuitionTHB: 26000, minGPA: 2.75, cutoff: 65, instType: 'public_university', track: 'higher_education', skill1: 'engineering_design', skill2: 'calculation' },
  { majorId: 'business_admin', nameTH: 'บริหารธุรกิจ', nameEN: 'Business Administration', durationYears: 4, tuitionTHB: 18000, minGPA: 2.0, cutoff: 50, instType: 'public_university', track: 'higher_education', skill1: 'management', skill2: 'sales_negotiation' },
  { majorId: 'accounting', nameTH: 'การบัญชี', nameEN: 'Accounting', durationYears: 4, tuitionTHB: 18000, minGPA: 2.25, cutoff: 55, instType: 'public_university', track: 'higher_education', skill1: 'accounting_finance', skill2: 'calculation' },
  { majorId: 'law', nameTH: 'นิติศาสตร์', nameEN: 'Law', durationYears: 4, tuitionTHB: 14000, minGPA: 2.0, cutoff: 52, instType: 'public_university', track: 'higher_education', skill1: 'law_justice', skill2: 'communication' },
  { majorId: 'political_science', nameTH: 'รัฐศาสตร์และรัฐประศาสนศาสตร์', nameEN: 'Political Science', durationYears: 4, tuitionTHB: 12000, minGPA: 2.0, cutoff: 50, instType: 'open_distance_university', track: 'distance_learning', skill1: 'public_admin', skill2: 'communication' },
  { majorId: 'education_teaching', nameTH: 'ครุศาสตร์ / ศึกษาศาสตร์', nameEN: 'Education & Teaching', durationYears: 4, tuitionTHB: 15000, minGPA: 2.5, cutoff: 58, instType: 'public_university', track: 'higher_education', skill1: 'teaching_academics', skill2: 'communication' },
  { majorId: 'medicine', nameTH: 'แพทยศาสตร์', nameEN: 'Medicine (MD)', durationYears: 6, tuitionTHB: 38000, minGPA: 3.5, cutoff: 82, instType: 'public_university', track: 'higher_education', skill1: 'medical_care', skill2: 'science_research' },
  { majorId: 'nursing', nameTH: 'พยาบาลศาสตร์', nameEN: 'Nursing Science', durationYears: 4, tuitionTHB: 20000, minGPA: 2.5, cutoff: 60, instType: 'public_university', track: 'higher_education', skill1: 'medical_care', skill2: 'service' },
  { majorId: 'public_health', nameTH: 'สาธารณสุขศาสตร์', nameEN: 'Public Health', durationYears: 4, tuitionTHB: 16000, minGPA: 2.25, cutoff: 52, instType: 'public_university', track: 'higher_education', skill1: 'medical_care', skill2: 'cultural_community' },
  { majorId: 'communication_media', nameTH: 'นิเทศศาสตร์และสื่อดิจิทัล', nameEN: 'Communication & Media', durationYears: 4, tuitionTHB: 38000, minGPA: 2.0, cutoff: 45, instType: 'private_university', track: 'higher_education', skill1: 'creative_media', skill2: 'digital_creator' },
  { majorId: 'fine_applied_arts', nameTH: 'ศิลปกรรมศาสตร์และการออกแบบ', nameEN: 'Fine & Applied Arts', durationYears: 4, tuitionTHB: 32000, minGPA: 2.0, cutoff: 48, instType: 'private_university', track: 'higher_education', skill1: 'creative_media', skill2: 'craft_trades' },
  { majorId: 'agriculture_fisheries', nameTH: 'เกษตรศาสตร์และประมง', nameEN: 'Agriculture & Fisheries', durationYears: 4, tuitionTHB: 15000, minGPA: 2.0, cutoff: 45, instType: 'public_university', track: 'higher_education', skill1: 'farming_agri', skill2: 'science_research' },
  { majorId: 'natural_sciences', nameTH: 'วิทยาศาสตร์บริสุทธิ์และประยุกต์', nameEN: 'Natural Sciences', durationYears: 4, tuitionTHB: 18000, minGPA: 2.5, cutoff: 58, instType: 'public_university', track: 'higher_education', skill1: 'science_research', skill2: 'calculation' },
  { majorId: 'foreign_languages', nameTH: 'อักษรศาสตร์ / ภาษาต่างประเทศ', nameEN: 'Foreign Languages', durationYears: 4, tuitionTHB: 17000, minGPA: 2.25, cutoff: 54, instType: 'public_university', track: 'higher_education', skill1: 'language', skill2: 'communication' },
  { majorId: 'architecture', nameTH: 'สถาปัตยกรรมศาสตร์', nameEN: 'Architecture', durationYears: 5, tuitionTHB: 28000, minGPA: 2.75, cutoff: 64, instType: 'public_university', track: 'higher_education', skill1: 'engineering_design', skill2: 'creative_media' },
  { majorId: 'hospitality_culinary', nameTH: 'การโรงแรมและศิลปะการประกอบอาหาร', nameEN: 'Hospitality & Culinary Arts', durationYears: 4, tuitionTHB: 36000, minGPA: 2.0, cutoff: 40, instType: 'private_university', track: 'higher_education', skill1: 'hospitality_tourism', skill2: 'cooking' },
];

export const BACHELOR_PROGRAMS: readonly EducationProgram[] = BACHELOR_MAJOR_SPECS.map((m) =>
  makeProgram({
    id: `edu_bachelor_${m.majorId}`,
    nameTH: `ปริญญาตรี สาขา${m.nameTH}`,
    nameEN: `Bachelor of ${m.nameEN}`,
    level: 'bachelor',
    track: m.track,
    institutionType: m.instType,
    majorId: m.majorId,
    durationYears: m.durationYears,
    termsPerYear: 2,
    tuitionPerTermTHB: m.tuitionTHB,
    minAge: 17,
    maxAge: null,
    prerequisiteLevels: ['upper_secondary', 'vocational_cert_pwc', 'vocational_diploma_pws', 'non_formal_nfe'],
    minPriorGPA: m.minGPA,
    entranceExam: {
      required: m.instType !== 'open_distance_university',
      minScoreCutoff: m.cutoff,
      seatCapacity: m.instType === 'open_distance_university' ? 2000 : 180,
    },
    scholarshipSupported: true,
    studentLoanSupported: true,
    includesCoOpOrInternship: true,
    includesThesisResearch: m.majorId === 'engineering' || m.majorId === 'natural_sciences' || m.majorId === 'medicine',
    grantedCredentialCode: `DEG_BACHELOR_${m.majorId.toUpperCase()}`,
    primarySkillGains: [
      { skillCode: m.skill1, annualBaseGain: 7 },
      { skillCode: m.skill2, annualBaseGain: 4 },
    ],
  }),
);

export const GRADUATE_PROGRAMS: readonly EducationProgram[] = [
  makeProgram({
    id: 'edu_master_mba',
    nameTH: 'ปริญญาโท บริหารธุรกิจมหาบัณฑิต (MBA)',
    nameEN: 'Master of Business Administration (MBA)',
    level: 'master',
    track: 'higher_education',
    institutionType: 'public_university',
    majorId: 'business_admin',
    durationYears: 2,
    termsPerYear: 2,
    tuitionPerTermTHB: 45000,
    minAge: 21,
    maxAge: null,
    prerequisiteLevels: ['bachelor'],
    minPriorGPA: 2.5,
    entranceExam: { required: true, minScoreCutoff: 58, seatCapacity: 120, examSystemLabelByEraTH: 'สอบข้อเขียนและสัมภาษณ์บัณฑิตศึกษา' },
    scholarshipSupported: true,
    studentLoanSupported: false,
    includesCoOpOrInternship: false,
    includesThesisResearch: true,
    grantedCredentialCode: 'DEG_MASTER_MBA',
    primarySkillGains: [
      { skillCode: 'management', annualBaseGain: 8 },
      { skillCode: 'accounting_finance', annualBaseGain: 5 },
    ],
  }),
  makeProgram({
    id: 'edu_master_cs',
    nameTH: 'ปริญญาโท วิทยาการคอมพิวเตอร์และ AI',
    nameEN: 'Master of Science in Computer Science',
    level: 'master',
    track: 'higher_education',
    institutionType: 'public_university',
    majorId: 'computer_science',
    durationYears: 2,
    termsPerYear: 2,
    tuitionPerTermTHB: 32000,
    minAge: 21,
    maxAge: null,
    prerequisiteLevels: ['bachelor'],
    minPriorGPA: 2.75,
    entranceExam: { required: true, minScoreCutoff: 62, seatCapacity: 80, examSystemLabelByEraTH: 'สอบคัดเลือกบัณฑิตศึกษา' },
    scholarshipSupported: true,
    studentLoanSupported: false,
    includesCoOpOrInternship: false,
    includesThesisResearch: true,
    grantedCredentialCode: 'DEG_MASTER_CS',
    primarySkillGains: [
      { skillCode: 'computing', annualBaseGain: 9 },
      { skillCode: 'science_research', annualBaseGain: 6 },
    ],
  }),
  makeProgram({
    id: 'edu_phd_research',
    nameTH: 'ปริญญาเอก ดุษฎีบัณฑิต (วิจัยเฉพาะทาง)',
    nameEN: 'Doctor of Philosophy (Ph.D.)',
    level: 'doctorate',
    track: 'higher_education',
    institutionType: 'public_university',
    majorId: 'natural_sciences',
    durationYears: 3,
    termsPerYear: 2,
    tuitionPerTermTHB: 40000,
    minAge: 23,
    maxAge: null,
    prerequisiteLevels: ['master', 'bachelor'],
    minPriorGPA: 3.25,
    entranceExam: { required: true, minScoreCutoff: 72, seatCapacity: 40, examSystemLabelByEraTH: 'สอบสัมภาษณ์และเสนอโครงร่างดุษฎีนิพนธ์' },
    scholarshipSupported: true,
    studentLoanSupported: false,
    includesCoOpOrInternship: false,
    includesThesisResearch: true,
    grantedCredentialCode: 'DEG_PHD',
    primarySkillGains: [
      { skillCode: 'science_research', annualBaseGain: 10 },
      { skillCode: 'teaching_academics', annualBaseGain: 6 },
    ],
  }),
];

export const ALL_EDUCATION_PROGRAMS: readonly EducationProgram[] = [
  ...EDUCATION_PROGRAMS_CATALOG,
  ...BACHELOR_PROGRAMS,
  ...GRADUATE_PROGRAMS,
];

export const EDUCATION_PROGRAM_BY_ID: ReadonlyMap<string, EducationProgram> = new Map(
  ALL_EDUCATION_PROGRAMS.map((p) => [p.id, p]),
);

export interface SchoolClubTemplate {
  id: string;
  nameTH: string;
  skillCode: SkillCode;
  minLevel: EducationProgram['level'][];
}

export const SCHOOL_CLUBS_CATALOG: readonly SchoolClubTemplate[] = [
  { id: 'club_robotics_coding', nameTH: 'ชมรมหุ่นยนต์และเขียนโปรแกรม', skillCode: 'computing', minLevel: ['lower_secondary', 'upper_secondary', 'vocational_cert_pwc', 'vocational_diploma_pws', 'bachelor'] },
  { id: 'club_student_council', nameTH: 'สภานักเรียน / องค์การนิสิตนักศึกษา', skillCode: 'management', minLevel: ['lower_secondary', 'upper_secondary', 'vocational_cert_pwc', 'vocational_diploma_pws', 'bachelor'] },
  { id: 'club_thai_music', nameTH: 'ชมรมดนตรีไทยและนาฏศิลป์', skillCode: 'music', minLevel: ['primary', 'lower_secondary', 'upper_secondary', 'bachelor'] },
  { id: 'club_football_athletics', nameTH: 'ชมรมกีฬาและกรีฑา', skillCode: 'sports', minLevel: ['primary', 'lower_secondary', 'upper_secondary', 'vocational_cert_pwc', 'bachelor'] },
  { id: 'club_volunteer_rural', nameTH: 'ชมรมค่ายอาสาพัฒนาชนบท', skillCode: 'cultural_community', minLevel: ['upper_secondary', 'vocational_cert_pwc', 'vocational_diploma_pws', 'bachelor', 'master'] },
  { id: 'club_debate_language', nameTH: 'ชมรมโต้วาทีและภาษาต่างประเทศ', skillCode: 'communication', minLevel: ['lower_secondary', 'upper_secondary', 'bachelor'] },
];

export interface DecayableSkillMeta {
  skillCode: SkillCode;
  nameTH: string;
  nameEN: string;
  category: 'core' | 'technical' | 'creative' | 'physical' | 'professional' | 'craft';
  linkedAptitudeKey: 'sports' | 'music' | 'art' | 'academics' | 'business' | 'acting' | 'technology' | null;
  annualIdleDecayPoints: number;
}

export const CORE_DECAYABLE_SKILLS: readonly DecayableSkillMeta[] = [
  { skillCode: 'language', nameTH: 'ภาษา', nameEN: 'Language', category: 'core', linkedAptitudeKey: 'academics', annualIdleDecayPoints: 1.5 },
  { skillCode: 'computing', nameTH: 'คอมพิวเตอร์', nameEN: 'Computing', category: 'technical', linkedAptitudeKey: 'technology', annualIdleDecayPoints: 2.0 },
  { skillCode: 'music', nameTH: 'ดนตรี', nameEN: 'Music', category: 'creative', linkedAptitudeKey: 'music', annualIdleDecayPoints: 3.0 },
  { skillCode: 'sports', nameTH: 'กีฬา', nameEN: 'Sports', category: 'physical', linkedAptitudeKey: 'sports', annualIdleDecayPoints: 3.5 },
  { skillCode: 'cooking', nameTH: 'ทำอาหาร', nameEN: 'Cooking', category: 'craft', linkedAptitudeKey: null, annualIdleDecayPoints: 1.0 },
  { skillCode: 'communication', nameTH: 'การสื่อสาร', nameEN: 'Communication', category: 'core', linkedAptitudeKey: 'academics', annualIdleDecayPoints: 1.5 },
  { skillCode: 'driving', nameTH: 'การขับขี่', nameEN: 'Driving', category: 'physical', linkedAptitudeKey: null, annualIdleDecayPoints: 0.8 },
  { skillCode: 'management', nameTH: 'การบริหารจัดการ', nameEN: 'Management', category: 'professional', linkedAptitudeKey: 'business', annualIdleDecayPoints: 2.0 },
  { skillCode: 'calculation', nameTH: 'การคำนวณ', nameEN: 'Calculation', category: 'core', linkedAptitudeKey: 'academics', annualIdleDecayPoints: 1.5 },
  { skillCode: 'accounting_finance', nameTH: 'การบัญชีและการเงิน', nameEN: 'Accounting & Finance', category: 'professional', linkedAptitudeKey: 'business', annualIdleDecayPoints: 2.0 },
  { skillCode: 'engineering_design', nameTH: 'ออกแบบวิศวกรรม', nameEN: 'Engineering Design', category: 'technical', linkedAptitudeKey: 'technology', annualIdleDecayPoints: 2.5 },
  { skillCode: 'craft_trades', nameTH: 'งานช่างฝีมือ', nameEN: 'Craft & Trades', category: 'craft', linkedAptitudeKey: null, annualIdleDecayPoints: 1.5 },
  { skillCode: 'machinery_qc', nameTH: 'เครื่องจักรและควบคุมคุณภาพ', nameEN: 'Machinery & QC', category: 'technical', linkedAptitudeKey: 'technology', annualIdleDecayPoints: 2.0 },
  { skillCode: 'medical_care', nameTH: 'การแพทย์และการดูแลสุขภาพ', nameEN: 'Medical Care', category: 'professional', linkedAptitudeKey: 'academics', annualIdleDecayPoints: 2.5 },
  { skillCode: 'teaching_academics', nameTH: 'การสอนและวิชาการ', nameEN: 'Teaching & Academics', category: 'professional', linkedAptitudeKey: 'academics', annualIdleDecayPoints: 1.5 },
  { skillCode: 'science_research', nameTH: 'วิจัยวิทยาศาสตร์', nameEN: 'Science Research', category: 'technical', linkedAptitudeKey: 'academics', annualIdleDecayPoints: 2.5 },
  { skillCode: 'law_justice', nameTH: 'กฎหมายและความยุติธรรม', nameEN: 'Law & Justice', category: 'professional', linkedAptitudeKey: 'academics', annualIdleDecayPoints: 2.0 },
  { skillCode: 'public_admin', nameTH: 'การบริหารรัฐกิจ', nameEN: 'Public Administration', category: 'professional', linkedAptitudeKey: 'business', annualIdleDecayPoints: 1.5 },
  { skillCode: 'creative_media', nameTH: 'สื่อสร้างสรรค์และศิลปะ', nameEN: 'Creative Media & Art', category: 'creative', linkedAptitudeKey: 'art', annualIdleDecayPoints: 2.0 },
  { skillCode: 'digital_creator', nameTH: 'ครีเอเตอร์ดิจิทัล', nameEN: 'Digital Creator', category: 'creative', linkedAptitudeKey: 'technology', annualIdleDecayPoints: 2.5 },
  { skillCode: 'farming_agri', nameTH: 'เกษตรกรรมและประมง', nameEN: 'Farming & Agriculture', category: 'craft', linkedAptitudeKey: null, annualIdleDecayPoints: 1.0 },
  { skillCode: 'hospitality_tourism', nameTH: 'การโรงแรมและท่องเที่ยว', nameEN: 'Hospitality & Tourism', category: 'professional', linkedAptitudeKey: 'business', annualIdleDecayPoints: 1.5 },
  { skillCode: 'sales_negotiation', nameTH: 'การขายและเจรจาต่อรอง', nameEN: 'Sales & Negotiation', category: 'professional', linkedAptitudeKey: 'business', annualIdleDecayPoints: 1.5 },
  { skillCode: 'cultural_community', nameTH: 'จิตอาสาและชุมชน', nameEN: 'Community & Culture', category: 'core', linkedAptitudeKey: null, annualIdleDecayPoints: 1.0 },
];

export const SKILL_META_BY_CODE: ReadonlyMap<SkillCode, DecayableSkillMeta> = new Map(
  CORE_DECAYABLE_SKILLS.map((s) => [s.skillCode, s]),
);
