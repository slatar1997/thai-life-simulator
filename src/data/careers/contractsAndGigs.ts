import { z } from 'zod';
import { MEDICAL_LICENSE_CODE, MEDICAL_SPECIALTIES } from '../education/medicalTraining.ts';
import {
  DatasetStatusSchema,
  EducationLevelSchema,
  EducationMajorIdSchema,
  FreelanceServiceDefSchema,
  PartTimeJobDefSchema,
  type FreelanceServiceDef,
  type PartTimeJobDef,
} from '../../domain/index.ts';

export const IllegalJobDefSchema = z.object({
  id: z.string().regex(/^ILL-\d{2}$/),
  version: z.number().int().min(1),
  status: DatasetStatusSchema,
  nameTH: z.string().min(1),
  nameEN: z.string().min(1),
  abstractCategory: z.enum(['theft', 'fraud', 'intimidation', 'smuggling', 'syndicate_ops']),
  minAge: z.number().int().min(18),
  payoutRangeTHB: z.object({ min: z.number().min(0), max: z.number().min(0) }),
  arrestRiskProbability: z.number().min(0).max(1),
  minSyndicateTrust: z.number().int().min(0).max(100),
  timePointsCost: z.number().int().min(1).max(6),
  disqualifiesFutureRegulatedRoles: z.boolean(),
});
export type IllegalJobDef = z.infer<typeof IllegalJobDefSchema>;

export const LicenseDefSchema = z.object({
  code: z.string().min(1),
  version: z.number().int().min(1),
  status: DatasetStatusSchema,
  nameTH: z.string().min(1),
  nameEN: z.string().min(1),
  issuingInstitutionTH: z.string().min(1),
  credentialType: z.enum([
    'professional_license',
    'civil_service_exam_pass',
    'driver_license',
    'aviation_license',
    'motorsport_license',
    'trade_safety_cert',
  ]),
  minAge: z.number().int().min(15),
  requiredEducationLevels: z.array(EducationLevelSchema),
  acceptedMajorIds: z.array(EducationMajorIdSchema),
  prerequisiteLicenseCodes: z.array(z.string()),
  examPassScore: z.number().min(0).max(100),
  minPracticeOrFlightHours: z.number().min(0),
  requiresMedicalCheck: z.boolean(),
  requiresCleanCriminalRecord: z.boolean(),
  validityYears: z.number().int().min(1).nullable(),
  renewalFeeTHB: z.number().min(0),
  retrainingPathHintTH: z.string().min(1),
});
export type LicenseDef = z.infer<typeof LicenseDefSchema>;

const RAW_PART_TIME_JOBS: PartTimeJobDef[] = [
  { id: 'PT-01', version: 1, status: 'approved', nameTH: 'แพ็กของ', nameEN: 'Packing / Fulfillment Helper', minAge: 15, hourlyOrShiftPayTHB: 380, timePointsCost: 2, stressDelta: 3 },
  { id: 'PT-02', version: 1, status: 'approved', nameTH: 'จัดชั้นสินค้า', nameEN: 'Shelf Stocker', minAge: 15, hourlyOrShiftPayTHB: 370, timePointsCost: 2, stressDelta: 3 },
  { id: 'PT-03', version: 1, status: 'approved', nameTH: 'เสิร์ฟ', nameEN: 'Food Server / Waitstaff', minAge: 15, hourlyOrShiftPayTHB: 400, timePointsCost: 2, stressDelta: 4 },
  { id: 'PT-04', version: 1, status: 'approved', nameTH: 'ล้างจาน', nameEN: 'Dishwasher', minAge: 15, hourlyOrShiftPayTHB: 370, timePointsCost: 2, stressDelta: 4 },
  { id: 'PT-05', version: 1, status: 'approved', nameTH: 'บาริสต้า', nameEN: 'Part-Time Barista', minAge: 16, hourlyOrShiftPayTHB: 420, timePointsCost: 2, stressDelta: 3 },
  { id: 'PT-06', version: 1, status: 'approved', nameTH: 'ช่วยงานโรงแรม', nameEN: 'Hotel Helper', minAge: 16, hourlyOrShiftPayTHB: 430, timePointsCost: 2, stressDelta: 3 },
  { id: 'PT-07', version: 1, status: 'approved', nameTH: 'แจกใบปลิว', nameEN: 'Flyer Distributor', minAge: 15, hourlyOrShiftPayTHB: 350, timePointsCost: 1, stressDelta: 3 },
  { id: 'PT-08', version: 1, status: 'approved', nameTH: 'ช่วยงานอีเวนต์', nameEN: 'Event Crew / Helper', minAge: 16, hourlyOrShiftPayTHB: 500, timePointsCost: 2, stressDelta: 5 },
  { id: 'PT-09', version: 1, status: 'approved', nameTH: 'ติวหนังสือ', nameEN: 'Academic Tutor', minAge: 16, hourlyOrShiftPayTHB: 650, timePointsCost: 2, stressDelta: 3 },
  { id: 'PT-10', version: 1, status: 'approved', nameTH: 'ช่วยร้านครอบครัว', nameEN: 'Family Shop Helper', minAge: 15, hourlyOrShiftPayTHB: 320, timePointsCost: 2, stressDelta: 2 },
  { id: 'PT-11', version: 1, status: 'approved', nameTH: 'ดูแลสัตว์', nameEN: 'Pet Sitter / Care Helper', minAge: 15, hourlyOrShiftPayTHB: 420, timePointsCost: 2, stressDelta: 2 },
  { id: 'PT-12', version: 1, status: 'approved', nameTH: 'ล้างรถ', nameEN: 'Car Wash Attendant', minAge: 15, hourlyOrShiftPayTHB: 380, timePointsCost: 2, stressDelta: 4 },
  { id: 'PT-13', version: 1, status: 'approved', nameTH: 'จัดสวน', nameEN: 'Gardening Helper', minAge: 15, hourlyOrShiftPayTHB: 420, timePointsCost: 2, stressDelta: 3 },
  { id: 'PT-14', version: 1, status: 'approved', nameTH: 'คีย์ข้อมูล', nameEN: 'Data Entry Clerk', minAge: 16, hourlyOrShiftPayTHB: 450, timePointsCost: 2, stressDelta: 3 },
  { id: 'PT-15', version: 1, status: 'approved', nameTH: 'พนักงานตลาด', nameEN: 'Market Stall Helper', minAge: 15, hourlyOrShiftPayTHB: 380, timePointsCost: 2, stressDelta: 4 },
  { id: 'PT-16', version: 1, status: 'approved', nameTH: 'งานฤดูกาล', nameEN: 'Seasonal Worker', minAge: 15, hourlyOrShiftPayTHB: 410, timePointsCost: 3, stressDelta: 5 },
  { id: 'PT-17', version: 1, status: 'approved', nameTH: 'ขายของงานวัด', nameEN: 'Temple Fair Vendor Helper', minAge: 15, hourlyOrShiftPayTHB: 400, timePointsCost: 1, stressDelta: 3 },
  { id: 'PT-18', version: 1, status: 'approved', nameTH: 'รับโทรศัพท์', nameEN: 'Phone Receptionist', minAge: 17, hourlyOrShiftPayTHB: 440, timePointsCost: 2, stressDelta: 4 },
  { id: 'PT-19', version: 1, status: 'approved', nameTH: 'พนักงานบูธ', nameEN: 'Booth / Promo Staff', minAge: 17, hourlyOrShiftPayTHB: 550, timePointsCost: 2, stressDelta: 4 },
  { id: 'PT-20', version: 1, status: 'approved', nameTH: 'ส่งสินค้า', nameEN: 'Delivery Helper', minAge: 18, hourlyOrShiftPayTHB: 480, timePointsCost: 2, stressDelta: 5 },
];

export const PART_TIME_JOBS: PartTimeJobDef[] = RAW_PART_TIME_JOBS.map((j) =>
  PartTimeJobDefSchema.parse(j),
);

const RAW_FREELANCE_SERVICES: FreelanceServiceDef[] = [
  { id: 'FL-01', version: 1, status: 'approved', nameTH: 'ออกแบบโลโก้', nameEN: 'Logo Design', baseFeeTHB: 3500, timePointsCost: 2, requiredSkillCodes: ['creative_media'] },
  { id: 'FL-02', version: 1, status: 'approved', nameTH: 'ตัดต่อวิดีโอ', nameEN: 'Video Editing', baseFeeTHB: 4500, timePointsCost: 2, requiredSkillCodes: ['creative_media', 'computing'] },
  { id: 'FL-03', version: 1, status: 'approved', nameTH: 'ถ่ายภาพงาน', nameEN: 'Event Photography', baseFeeTHB: 5000, timePointsCost: 2, requiredSkillCodes: ['creative_media'] },
  { id: 'FL-04', version: 1, status: 'approved', nameTH: 'รับพากย์', nameEN: 'Voiceover Service', baseFeeTHB: 3000, timePointsCost: 1, requiredSkillCodes: ['acting_performance', 'communication'] },
  { id: 'FL-05', version: 1, status: 'approved', nameTH: 'แปลภาษา', nameEN: 'Translation Service', baseFeeTHB: 3800, timePointsCost: 2, requiredSkillCodes: ['language'] },
  { id: 'FL-06', version: 1, status: 'approved', nameTH: 'เขียนบทความ', nameEN: 'Article / Copywriting', baseFeeTHB: 2500, timePointsCost: 1, requiredSkillCodes: ['language', 'digital_creator'] },
  { id: 'FL-07', version: 1, status: 'approved', nameTH: 'ทำเว็บไซต์', nameEN: 'Website Development', baseFeeTHB: 12000, timePointsCost: 3, requiredSkillCodes: ['computing'] },
  { id: 'FL-08', version: 1, status: 'approved', nameTH: 'ทดสอบเว็บ', nameEN: 'Web QA / Testing', baseFeeTHB: 4500, timePointsCost: 2, requiredSkillCodes: ['computing'] },
  { id: 'FL-09', version: 1, status: 'approved', nameTH: 'ซ่อมคอม', nameEN: 'PC Repair Service', baseFeeTHB: 2000, timePointsCost: 1, requiredSkillCodes: ['computing', 'craft_trades'] },
  { id: 'FL-10', version: 1, status: 'approved', nameTH: 'แต่งเพลง', nameEN: 'Music Composition', baseFeeTHB: 6000, timePointsCost: 2, requiredSkillCodes: ['music'] },
  { id: 'FL-11', version: 1, status: 'approved', nameTH: 'วาดภาพ', nameEN: 'Illustration / Artwork', baseFeeTHB: 4000, timePointsCost: 2, requiredSkillCodes: ['creative_media'] },
  { id: 'FL-12', version: 1, status: 'approved', nameTH: 'ทำขนม', nameEN: 'Custom Baking / Pastries', baseFeeTHB: 3200, timePointsCost: 2, requiredSkillCodes: ['cooking'] },
  { id: 'FL-13', version: 1, status: 'approved', nameTH: 'สอนดนตรี', nameEN: 'Music Lessons', baseFeeTHB: 3000, timePointsCost: 2, requiredSkillCodes: ['music', 'teaching_academics'] },
  { id: 'FL-14', version: 1, status: 'approved', nameTH: 'สอนกีฬา', nameEN: 'Sports Coaching / Lessons', baseFeeTHB: 3500, timePointsCost: 2, requiredSkillCodes: ['sports', 'teaching_academics'] },
  { id: 'FL-15', version: 1, status: 'approved', nameTH: 'ติวออนไลน์', nameEN: 'Online Tutoring', baseFeeTHB: 3200, timePointsCost: 2, requiredSkillCodes: ['teaching_academics'] },
  { id: 'FL-16', version: 1, status: 'approved', nameTH: 'รับจัดงาน', nameEN: 'Event Planning Service', baseFeeTHB: 10000, timePointsCost: 3, requiredSkillCodes: ['management', 'communication'] },
  { id: 'FL-17', version: 1, status: 'approved', nameTH: 'ทำงานช่าง', nameEN: 'Handyman / Repair Service', baseFeeTHB: 2800, timePointsCost: 2, requiredSkillCodes: ['craft_trades'] },
  { id: 'FL-18', version: 1, status: 'approved', nameTH: 'ทำบัญชีตามสิทธิ', nameEN: 'Bookkeeping (License-Gated)', baseFeeTHB: 7500, timePointsCost: 2, requiredSkillCodes: ['accounting_finance'] },
  { id: 'FL-19', version: 1, status: 'approved', nameTH: 'ดูแลเพจ', nameEN: 'Social Media Page Management', baseFeeTHB: 5500, timePointsCost: 2, requiredSkillCodes: ['digital_creator', 'communication'] },
  { id: 'FL-20', version: 1, status: 'approved', nameTH: 'ออกแบบงานพิมพ์', nameEN: 'Print Graphic Design', baseFeeTHB: 4000, timePointsCost: 2, requiredSkillCodes: ['creative_media'] },
];

export const FREELANCE_SERVICES: FreelanceServiceDef[] = RAW_FREELANCE_SERVICES.map((f) =>
  FreelanceServiceDefSchema.parse(f),
);

const RAW_ILLEGAL_JOBS: IllegalJobDef[] = [
  { id: 'ILL-01', version: 1, status: 'approved', nameTH: 'งานลักทรัพย์สมมติ', nameEN: 'Abstract Theft Ops', abstractCategory: 'theft', minAge: 18, payoutRangeTHB: { min: 4000, max: 18000 }, arrestRiskProbability: 0.24, minSyndicateTrust: 0, timePointsCost: 2, disqualifiesFutureRegulatedRoles: true },
  { id: 'ILL-02', version: 1, status: 'approved', nameTH: 'งานฉ้อโกงและเอกสารปลอมสมมติ', nameEN: 'Abstract Fraud Ops', abstractCategory: 'fraud', minAge: 18, payoutRangeTHB: { min: 8000, max: 35000 }, arrestRiskProbability: 0.28, minSyndicateTrust: 15, timePointsCost: 2, disqualifiesFutureRegulatedRoles: true },
  { id: 'ILL-03', version: 1, status: 'approved', nameTH: 'งานข่มขู่และทวงหนี้นอกระบบ', nameEN: 'Abstract Illicit Debt Ops', abstractCategory: 'intimidation', minAge: 18, payoutRangeTHB: { min: 6000, max: 25000 }, arrestRiskProbability: 0.26, minSyndicateTrust: 20, timePointsCost: 2, disqualifiesFutureRegulatedRoles: true },
  { id: 'ILL-04', version: 1, status: 'approved', nameTH: 'งานขนส่งสิ่งผิดกฎหมายสมมติ', nameEN: 'Abstract Contraband Courier', abstractCategory: 'smuggling', minAge: 18, payoutRangeTHB: { min: 15000, max: 65000 }, arrestRiskProbability: 0.35, minSyndicateTrust: 40, timePointsCost: 3, disqualifiesFutureRegulatedRoles: true },
  { id: 'ILL-05', version: 1, status: 'approved', nameTH: 'งานเครือข่ายใต้ดินระดับสูง', nameEN: 'Abstract Syndicate Ops', abstractCategory: 'syndicate_ops', minAge: 20, payoutRangeTHB: { min: 30000, max: 120000 }, arrestRiskProbability: 0.38, minSyndicateTrust: 65, timePointsCost: 3, disqualifiesFutureRegulatedRoles: true },
];

export const ILLEGAL_JOBS: IllegalJobDef[] = RAW_ILLEGAL_JOBS.map((ill) =>
  IllegalJobDefSchema.parse(ill),
);

const MEDICAL_BOARD_LICENSES: LicenseDef[] = MEDICAL_SPECIALTIES.map((specialty) => ({
  code: specialty.boardCode,
  version: 1,
  status: 'approved',
  nameTH: `วุฒิบัตร สาขา${specialty.nameTH}`,
  nameEN: `Specialty Board: ${specialty.jobEN}`,
  issuingInstitutionTH: 'แพทยสภาจำลอง',
  credentialType: 'professional_license',
  minAge: 23,
  requiredEducationLevels: ['bachelor'],
  acceptedMajorIds: ['medicine'],
  prerequisiteLicenseCodes: [MEDICAL_LICENSE_CODE, specialty.trainingCode],
  examPassScore: 75,
  minPracticeOrFlightHours: 0,
  requiresMedicalCheck: false,
  requiresCleanCriminalRecord: true,
  validityYears: null,
  renewalFeeTHB: 0,
  retrainingPathHintTH: `ต้องผ่านการฝึกแพทย์ประจำบ้านสาขา${specialty.nameTH} และมีใบประกอบวิชาชีพเวชกรรม`,
}));

const RAW_LICENSES: LicenseDef[] = [
  ...MEDICAL_BOARD_LICENSES,
  { code: 'LIC_MEDICAL_MD', version: 1, status: 'approved', nameTH: 'ใบประกอบวิชาชีพเวชกรรม', nameEN: 'Medical License (MD)', issuingInstitutionTH: 'แพทยสภาจำลอง', credentialType: 'professional_license', minAge: 23, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['medicine'], prerequisiteLicenseCodes: [], examPassScore: 70, minPracticeOrFlightHours: 200, requiresMedicalCheck: true, requiresCleanCriminalRecord: true, validityYears: 5, renewalFeeTHB: 3000, retrainingPathHintTH: 'จบแพทยศาสตรบัณฑิตและสอบผ่านใบประกอบวิชาชีพเวชกรรม' },
  { code: 'LIC_MEDICAL_SPEC', version: 1, status: 'approved', nameTH: 'วุฒิบัตรแพทย์เฉพาะทาง', nameEN: 'Medical Specialty Board', issuingInstitutionTH: 'แพทยสภาจำลอง', credentialType: 'professional_license', minAge: 26, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['medicine'], prerequisiteLicenseCodes: ['LIC_MEDICAL_MD'], examPassScore: 75, minPracticeOrFlightHours: 500, requiresMedicalCheck: true, requiresCleanCriminalRecord: true, validityYears: 5, renewalFeeTHB: 4000, retrainingPathHintTH: 'ต้องมีใบประกอบวิชาชีพเวชกรรมและผ่านการฝึกอบรมแพทย์เฉพาะทาง' },
  { code: 'LIC_DENTAL', version: 1, status: 'approved', nameTH: 'ใบประกอบวิชาชีพทันตกรรม', nameEN: 'Dental License', issuingInstitutionTH: 'ทันตแพทยสภาจำลอง', credentialType: 'professional_license', minAge: 23, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['dentistry'], prerequisiteLicenseCodes: [], examPassScore: 70, minPracticeOrFlightHours: 150, requiresMedicalCheck: true, requiresCleanCriminalRecord: true, validityYears: 5, renewalFeeTHB: 2500, retrainingPathHintTH: 'จบหลักสูตรทันตแพทยศาสตร์และสอบผ่านทันตแพทยสภา' },
  { code: 'LIC_PHARMACY', version: 1, status: 'approved', nameTH: 'ใบประกอบวิชาชีพเภสัชกรรม', nameEN: 'Pharmacy License', issuingInstitutionTH: 'สภาเภสัชกรรมจำลอง', credentialType: 'professional_license', minAge: 23, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['pharmacy'], prerequisiteLicenseCodes: [], examPassScore: 68, minPracticeOrFlightHours: 120, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 5, renewalFeeTHB: 2000, retrainingPathHintTH: 'จบเภสัชศาสตร์และสอบผ่านสภาเภสัชกรรม' },
  { code: 'LIC_NURSING', version: 1, status: 'approved', nameTH: 'ใบประกอบวิชาชีพการพยาบาล', nameEN: 'Nursing License', issuingInstitutionTH: 'สภาการพยาบาลจำลอง', credentialType: 'professional_license', minAge: 21, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['nursing'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 120, requiresMedicalCheck: true, requiresCleanCriminalRecord: true, validityYears: 5, renewalFeeTHB: 1500, retrainingPathHintTH: 'จบพยาบาลศาสตรบัณฑิตและสอบขึ้นทะเบียนสภาการพยาบาล' },
  { code: 'LIC_ALLIED_HEALTH', version: 1, status: 'approved', nameTH: 'ใบประกอบวิชาชีพสหเวชศาสตร์/สาธารณสุข', nameEN: 'Allied Health License', issuingInstitutionTH: 'สภาวิชาชีพสหเวชจำลอง', credentialType: 'professional_license', minAge: 21, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['allied_health', 'public_health'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 100, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 5, renewalFeeTHB: 1500, retrainingPathHintTH: 'จบหลักสูตรสหเวชศาสตร์หรือสาธารณสุขศาสตร์และสอบขึ้นทะเบียน' },
  { code: 'LIC_VET', version: 1, status: 'approved', nameTH: 'ใบอนุญาตประกอบวิชาชีพการสัตวแพทย์', nameEN: 'Veterinary License', issuingInstitutionTH: 'สัตวแพทยสภาจำลอง', credentialType: 'professional_license', minAge: 23, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['veterinary_medicine'], prerequisiteLicenseCodes: [], examPassScore: 68, minPracticeOrFlightHours: 120, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 5, renewalFeeTHB: 2000, retrainingPathHintTH: 'จบสัตวแพทยศาสตร์และสอบผ่านสัตวแพทยสภา' },
  { code: 'LIC_LAWYER', version: 1, status: 'approved', nameTH: 'ใบอนุญาตว่าความ (ทนายความ)', nameEN: 'Attorney License', issuingInstitutionTH: 'สภาทนายความจำลอง', credentialType: 'professional_license', minAge: 22, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['law'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 50, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 2, renewalFeeTHB: 1500, retrainingPathHintTH: 'จบนิติศาสตรบัณฑิตและอบรม/สอบตั๋วทนาย' },
  { code: 'LIC_PROSECUTOR_EXAM', version: 1, status: 'approved', nameTH: 'วุฒิสอบบรรจุอัยการ', nameEN: 'Prosecutor Qualification', issuingInstitutionTH: 'สำนักงานอัยการจำลอง', credentialType: 'civil_service_exam_pass', minAge: 25, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['law'], prerequisiteLicenseCodes: [], examPassScore: 75, minPracticeOrFlightHours: 100, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: null, renewalFeeTHB: 0, retrainingPathHintTH: 'จบนิติศาสตร์ สอบเนติบัณฑิต และสอบคัดเลือกอัยการผู้ช่วย' },
  { code: 'LIC_JUDGE_EXAM', version: 1, status: 'approved', nameTH: 'วุฒิสอบบรรจุผู้พิพากษา', nameEN: 'Judge Qualification', issuingInstitutionTH: 'สำนักงานศาลยุติธรรมจำลอง', credentialType: 'civil_service_exam_pass', minAge: 25, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['law'], prerequisiteLicenseCodes: [], examPassScore: 78, minPracticeOrFlightHours: 100, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: null, renewalFeeTHB: 0, retrainingPathHintTH: 'จบนิติศาสตร์ สอบเนติบัณฑิต และสอบคัดเลือกผู้ช่วยผู้พิพากษา' },
  { code: 'LIC_ACCOUNTANT_REG', version: 1, status: 'approved', nameTH: 'ขึ้นทะเบียนผู้ทำบัญชี', nameEN: 'Registered Accountant', issuingInstitutionTH: 'สภาวิชาชีพบัญชีจำลอง', credentialType: 'professional_license', minAge: 21, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['accounting'], prerequisiteLicenseCodes: [], examPassScore: 60, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 3, renewalFeeTHB: 1000, retrainingPathHintTH: 'จบบัญชีและเก็บชั่วโมงอบรม CPD' },
  { code: 'LIC_CPA', version: 1, status: 'approved', nameTH: 'ใบอนุญาตผู้สอบบัญชีรับอนุญาต (CPA)', nameEN: 'CPA License', issuingInstitutionTH: 'สภาวิชาชีพบัญชีจำลอง', credentialType: 'professional_license', minAge: 22, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['accounting'], prerequisiteLicenseCodes: ['LIC_ACCOUNTANT_REG'], examPassScore: 72, minPracticeOrFlightHours: 200, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 3, renewalFeeTHB: 2500, retrainingPathHintTH: 'เก็บชั่วโมงฝึกงานสอบบัญชีและสอบผ่าน CPA' },
  { code: 'LIC_FUND_MANAGER', version: 1, status: 'approved', nameTH: 'ใบอนุญาตผู้จัดการกองทุน', nameEN: 'Fund Manager License', issuingInstitutionTH: 'ก.ล.ต. จำลอง', credentialType: 'professional_license', minAge: 22, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['business_admin', 'accounting'], prerequisiteLicenseCodes: [], examPassScore: 72, minPracticeOrFlightHours: 50, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 2, renewalFeeTHB: 3000, retrainingPathHintTH: 'สอบผ่านหลักสูตรผู้จัดการกองทุนตามเกณฑ์ตลาดทุน' },
  { code: 'LIC_INSURANCE_AGENT', version: 1, status: 'approved', nameTH: 'ใบอนุญาตตัวแทนประกัน', nameEN: 'Insurance Agent License', issuingInstitutionTH: 'คปภ. จำลอง', credentialType: 'professional_license', minAge: 20, requiredEducationLevels: ['upper_secondary'], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 60, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 2, renewalFeeTHB: 500, retrainingPathHintTH: 'สอบผ่านหลักสูตรตัวแทนประกันภัย' },
  { code: 'LIC_ENG_CIVIL', version: 1, status: 'approved', nameTH: 'ใบอนุญาต กว. โยธา', nameEN: 'Civil Engineer License', issuingInstitutionTH: 'สภาวิศวกรจำลอง', credentialType: 'professional_license', minAge: 22, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['engineering'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: 5, renewalFeeTHB: 1500, retrainingPathHintTH: 'จบวิศวกรรมโยธาและสอบผ่าน กว.' },
  { code: 'LIC_ENG_ELEC', version: 1, status: 'approved', nameTH: 'ใบอนุญาต กว. ไฟฟ้า', nameEN: 'Electrical Engineer License', issuingInstitutionTH: 'สภาวิศวกรจำลอง', credentialType: 'professional_license', minAge: 22, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['engineering'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: 5, renewalFeeTHB: 1500, retrainingPathHintTH: 'จบวิศวกรรมไฟฟ้าและสอบผ่าน กว.' },
  { code: 'LIC_ENG_MECH', version: 1, status: 'approved', nameTH: 'ใบอนุญาต กว. เครื่องกล', nameEN: 'Mechanical Engineer License', issuingInstitutionTH: 'สภาวิศวกรจำลอง', credentialType: 'professional_license', minAge: 22, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['engineering'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: 5, renewalFeeTHB: 1500, retrainingPathHintTH: 'จบวิศวกรรมเครื่องกลและสอบผ่าน กว.' },
  { code: 'LIC_ENG_IND', version: 1, status: 'approved', nameTH: 'ใบอนุญาต กว. อุตสาหการ', nameEN: 'Industrial Engineer License', issuingInstitutionTH: 'สภาวิศวกรจำลอง', credentialType: 'professional_license', minAge: 22, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['engineering'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: 5, renewalFeeTHB: 1500, retrainingPathHintTH: 'จบวิศวกรรมอุตสาหการและสอบผ่าน กว.' },
  { code: 'LIC_ENG_CHEM', version: 1, status: 'approved', nameTH: 'ใบอนุญาต กว. เคมี', nameEN: 'Chemical Engineer License', issuingInstitutionTH: 'สภาวิศวกรจำลอง', credentialType: 'professional_license', minAge: 22, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['engineering'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: 5, renewalFeeTHB: 1500, retrainingPathHintTH: 'จบวิศวกรรมเคมีและสอบผ่าน กว.' },
  { code: 'LIC_ENG_ENV', version: 1, status: 'approved', nameTH: 'ใบอนุญาต กว. สิ่งแวดล้อม', nameEN: 'Environmental Engineer License', issuingInstitutionTH: 'สภาวิศวกรจำลอง', credentialType: 'professional_license', minAge: 22, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['engineering'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: 5, renewalFeeTHB: 1500, retrainingPathHintTH: 'จบวิศวกรรมสิ่งแวดล้อมและสอบผ่าน กว.' },
  { code: 'LIC_ARCHITECT', version: 1, status: 'approved', nameTH: 'ใบอนุญาตประกอบวิชาชีพสถาปัตยกรรม (สถ.)', nameEN: 'Architect License', issuingInstitutionTH: 'สภาสถาปนิกจำลอง', credentialType: 'professional_license', minAge: 22, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['architecture'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: 5, renewalFeeTHB: 1500, retrainingPathHintTH: 'จบสถาปัตยกรรมและสอบผ่าน สภ.' },
  { code: 'LIC_LANDSCAPE_ARCH', version: 1, status: 'approved', nameTH: 'ใบอนุญาตภูมิสถาปัตยกรรม', nameEN: 'Landscape Architect License', issuingInstitutionTH: 'สภาสถาปนิกจำลอง', credentialType: 'professional_license', minAge: 22, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['architecture'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: 5, renewalFeeTHB: 1500, retrainingPathHintTH: 'จบภูมิสถาปัตยกรรมและสอบผ่านใบอนุญาต' },
  { code: 'LIC_INTERIOR_ARCH', version: 1, status: 'approved', nameTH: 'ใบอนุญาตมัณฑนศิลป์/สถาปัตยกรรมภายใน', nameEN: 'Interior Architect License', issuingInstitutionTH: 'สภาสถาปนิกจำลอง', credentialType: 'professional_license', minAge: 22, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['architecture', 'fine_applied_arts'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: 5, renewalFeeTHB: 1500, retrainingPathHintTH: 'จบออกแบบภายในและสอบผ่านใบอนุญาต' },
  { code: 'LIC_TEACHER', version: 1, status: 'approved', nameTH: 'ใบอนุญาตประกอบวิชาชีพครู', nameEN: 'Teaching License', issuingInstitutionTH: 'คุรุสภาจำลอง', credentialType: 'professional_license', minAge: 21, requiredEducationLevels: ['bachelor'], acceptedMajorIds: ['education_teaching'], prerequisiteLicenseCodes: [], examPassScore: 60, minPracticeOrFlightHours: 60, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 5, renewalFeeTHB: 1000, retrainingPathHintTH: 'จบครุศาสตร์/ศึกษาศาสตร์หรือผ่านมาตรฐานวิชาชีพครู' },
  { code: 'LIC_PILOT_CPL', version: 1, status: 'approved', nameTH: 'ใบอนุญาตนักบินพาณิชย์ (CPL)', nameEN: 'Commercial Pilot License', issuingInstitutionTH: 'สำนักงานการบินพลเรือนจำลอง', credentialType: 'aviation_license', minAge: 21, requiredEducationLevels: ['bachelor'], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 75, minPracticeOrFlightHours: 200, requiresMedicalCheck: true, requiresCleanCriminalRecord: true, validityYears: 1, renewalFeeTHB: 5000, retrainingPathHintTH: 'ผ่านตรวจเวชศาสตร์การบิน Class 1 สะสมชั่วโมงบิน และสอบเครื่องจำลอง' },
  { code: 'LIC_ATC', version: 1, status: 'approved', nameTH: 'ใบอนุญาตผู้ควบคุมจราจรทางอากาศ', nameEN: 'ATC License', issuingInstitutionTH: 'สำนักงานการบินพลเรือนจำลอง', credentialType: 'aviation_license', minAge: 21, requiredEducationLevels: ['bachelor'], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 75, minPracticeOrFlightHours: 100, requiresMedicalCheck: true, requiresCleanCriminalRecord: true, validityYears: 1, renewalFeeTHB: 3000, retrainingPathHintTH: 'ผ่านตรวจสุขภาพการบิน สอบภาษาอังกฤษและมาตรฐาน ATC' },
  { code: 'LIC_AIRCRAFT_MECH', version: 1, status: 'approved', nameTH: 'ใบอนุญาตช่างซ่อมบำรุงอากาศยาน', nameEN: 'Aircraft Maintenance License', issuingInstitutionTH: 'สำนักงานการบินพลเรือนจำลอง', credentialType: 'aviation_license', minAge: 20, requiredEducationLevels: ['vocational_diploma_pws', 'bachelor'], acceptedMajorIds: ['engineering'], prerequisiteLicenseCodes: [], examPassScore: 70, minPracticeOrFlightHours: 120, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 2, renewalFeeTHB: 2500, retrainingPathHintTH: 'อบรมช่างอากาศยานและสอบมาตรฐานการบิน' },
  { code: 'LIC_FLIGHT_DISPATCH', version: 1, status: 'approved', nameTH: 'ใบอนุญาตพนักงานอำนวยการบิน', nameEN: 'Flight Dispatcher License', issuingInstitutionTH: 'สำนักงานการบินพลเรือนจำลอง', credentialType: 'aviation_license', minAge: 21, requiredEducationLevels: ['bachelor'], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 70, minPracticeOrFlightHours: 60, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 2, renewalFeeTHB: 2000, retrainingPathHintTH: 'อบรมและสอบมาตรฐานพนักงานอำนวยการบิน' },
  { code: 'LIC_MARITIME_MASTER', version: 1, status: 'approved', nameTH: 'ประกาศนียบัตรนายเรือ (กัปตัน)', nameEN: 'Master Mariner Cert', issuingInstitutionTH: 'กรมเจ้าท่าจำลอง', credentialType: 'aviation_license', minAge: 24, requiredEducationLevels: ['bachelor'], acceptedMajorIds: [], prerequisiteLicenseCodes: ['LIC_MARITIME_OFFICER'], examPassScore: 72, minPracticeOrFlightHours: 300, requiresMedicalCheck: true, requiresCleanCriminalRecord: true, validityYears: 5, renewalFeeTHB: 3000, retrainingPathHintTH: 'สะสมชั่วโมงเดินเรือในฐานะนายประจำเรือและสอบเลื่อนชั้น' },
  { code: 'LIC_MARITIME_OFFICER', version: 1, status: 'approved', nameTH: 'ประกาศนียบัตรนายประจำเรือ', nameEN: 'Maritime Officer Cert', issuingInstitutionTH: 'กรมเจ้าท่าจำลอง', credentialType: 'aviation_license', minAge: 20, requiredEducationLevels: ['vocational_diploma_pws', 'bachelor'], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 100, requiresMedicalCheck: true, requiresCleanCriminalRecord: true, validityYears: 5, renewalFeeTHB: 2000, retrainingPathHintTH: 'จบพาณิชย์นาวีและสอบกรมเจ้าท่า' },
  { code: 'LIC_MARINE_ENG', version: 1, status: 'approved', nameTH: 'ประกาศนียบัตรช่างเครื่องเรือ', nameEN: 'Marine Engineer Cert', issuingInstitutionTH: 'กรมเจ้าท่าจำลอง', credentialType: 'aviation_license', minAge: 20, requiredEducationLevels: ['vocational_diploma_pws', 'bachelor'], acceptedMajorIds: ['engineering'], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 100, requiresMedicalCheck: true, requiresCleanCriminalRecord: true, validityYears: 5, renewalFeeTHB: 2000, retrainingPathHintTH: 'จบช่างกลเรือและสอบกรมเจ้าท่า' },
  { code: 'LIC_DRIVER_MOTO', version: 1, status: 'approved', nameTH: 'ใบขับขี่รถจักรยานยนต์', nameEN: 'Motorcycle License', issuingInstitutionTH: 'กรมการขนส่งทางบกจำลอง', credentialType: 'driver_license', minAge: 15, requiredEducationLevels: [], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 50, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: 5, renewalFeeTHB: 300, retrainingPathHintTH: 'อบรมและสอบขับขี่รถจักรยานยนต์' },
  { code: 'LIC_DRIVER_CAR', version: 1, status: 'approved', nameTH: 'ใบขับขี่รถยนต์ส่วนบุคคล', nameEN: 'Car Driver License', issuingInstitutionTH: 'กรมการขนส่งทางบกจำลอง', credentialType: 'driver_license', minAge: 18, requiredEducationLevels: [], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 55, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: 5, renewalFeeTHB: 500, retrainingPathHintTH: 'อบรมและสอบขับขี่รถยนต์' },
  { code: 'LIC_DRIVER_PUBLIC', version: 1, status: 'approved', nameTH: 'ใบขับขี่รถยนต์สาธารณะ', nameEN: 'Public Taxi Driver License', issuingInstitutionTH: 'กรมการขนส่งทางบกจำลอง', credentialType: 'driver_license', minAge: 20, requiredEducationLevels: [], acceptedMajorIds: [], prerequisiteLicenseCodes: ['LIC_DRIVER_CAR'], examPassScore: 60, minPracticeOrFlightHours: 0, requiresMedicalCheck: true, requiresCleanCriminalRecord: true, validityYears: 3, renewalFeeTHB: 600, retrainingPathHintTH: 'มีใบขับขี่รถยนต์ส่วนบุคคล ตรวจประวัติ และสอบใบขับขี่สาธารณะ' },
  { code: 'LIC_DRIVER_HEAVY_PUBLIC', version: 1, status: 'approved', nameTH: 'ใบขับขี่รถโดยสารสาธารณะ (ท.2/ท.3)', nameEN: 'Public Bus Driver License', issuingInstitutionTH: 'กรมการขนส่งทางบกจำลอง', credentialType: 'driver_license', minAge: 22, requiredEducationLevels: [], acceptedMajorIds: [], prerequisiteLicenseCodes: ['LIC_DRIVER_CAR'], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: true, requiresCleanCriminalRecord: true, validityYears: 3, renewalFeeTHB: 800, retrainingPathHintTH: 'มีใบขับขี่รถยนต์และสอบใบอนุญาตขับรถสาธารณะขนาดใหญ่' },
  { code: 'LIC_DRIVER_TRUCK', version: 1, status: 'approved', nameTH: 'ใบขับขี่รถบรรทุกขนาดใหญ่', nameEN: 'Heavy Truck Driver License', issuingInstitutionTH: 'กรมการขนส่งทางบกจำลอง', credentialType: 'driver_license', minAge: 22, requiredEducationLevels: [], acceptedMajorIds: [], prerequisiteLicenseCodes: ['LIC_DRIVER_CAR'], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: true, requiresCleanCriminalRecord: false, validityYears: 3, renewalFeeTHB: 800, retrainingPathHintTH: 'มีใบขับขี่รถยนต์และสอบใบอนุญาตขับรถบรรทุก' },
  { code: 'LIC_RACE_CIRCUIT', version: 1, status: 'approved', nameTH: 'ใบอนุญาตนักแข่งรถในสนามปิด', nameEN: 'Closed-Circuit Racing License', issuingInstitutionTH: 'สมาคมกีฬายานยนต์จำลอง', credentialType: 'motorsport_license', minAge: 18, requiredEducationLevels: [], acceptedMajorIds: [], prerequisiteLicenseCodes: ['LIC_DRIVER_CAR'], examPassScore: 65, minPracticeOrFlightHours: 20, requiresMedicalCheck: true, requiresCleanCriminalRecord: false, validityYears: 1, renewalFeeTHB: 3500, retrainingPathHintTH: 'มีใบขับขี่ ผ่านอบรมความปลอดภัยสนามปิด และตรวจสุขภาพ' },
  { code: 'LIC_ELECTRICIAN_CERT', version: 1, status: 'approved', nameTH: 'หนังสือรับรองความรู้ความสามารถช่างไฟฟ้า', nameEN: 'Certified Electrician License', issuingInstitutionTH: 'กรมพัฒนาฝีมือแรงงานจำลอง', credentialType: 'trade_safety_cert', minAge: 18, requiredEducationLevels: [], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 60, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: 5, renewalFeeTHB: 500, retrainingPathHintTH: 'ผ่านการทดสอบมาตรฐานฝีมือแรงงานช่างไฟฟ้า' },
  { code: 'LIC_SAFETY_OFFICER', version: 1, status: 'approved', nameTH: 'ใบรับรองเจ้าหน้าที่ความปลอดภัย (จป.)', nameEN: 'Safety Officer Certificate', issuingInstitutionTH: 'กรมสวัสดิการและคุ้มครองแรงงานจำลอง', credentialType: 'trade_safety_cert', minAge: 21, requiredEducationLevels: ['bachelor'], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: null, renewalFeeTHB: 0, retrainingPathHintTH: 'จบอาชีวอนามัยหรือผ่านการอบรม จป. วิชาชีพ' },
  { code: 'LIC_TOUR_GUIDE', version: 1, status: 'approved', nameTH: 'ใบอนุญาตมัคคุเทศก์', nameEN: 'Tour Guide License', issuingInstitutionTH: 'กรมการท่องเที่ยวจำลอง', credentialType: 'professional_license', minAge: 20, requiredEducationLevels: ['upper_secondary'], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 2, renewalFeeTHB: 800, retrainingPathHintTH: 'อบรมมัคคุเทศก์และสอบขึ้นทะเบียน' },
  { code: 'LIC_SOCIAL_WORKER', version: 1, status: 'approved', nameTH: 'ใบอนุญาตผู้ประกอบวิชาชีพสังคมสงเคราะห์', nameEN: 'Social Worker License', issuingInstitutionTH: 'สภาวิชาชีพสังคมสงเคราะห์จำลอง', credentialType: 'professional_license', minAge: 21, requiredEducationLevels: ['bachelor'], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 65, minPracticeOrFlightHours: 50, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 5, renewalFeeTHB: 1000, retrainingPathHintTH: 'จบสังคมสงเคราะห์และสอบขึ้นทะเบียน' },
  { code: 'LIC_THAI_MASSAGE', version: 1, status: 'approved', nameTH: 'ใบรับรองหมอนวดแผนไทย', nameEN: 'Thai Traditional Massage Cert', issuingInstitutionTH: 'กรมการแพทย์แผนไทยจำลอง', credentialType: 'trade_safety_cert', minAge: 18, requiredEducationLevels: [], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 60, minPracticeOrFlightHours: 150, requiresMedicalCheck: false, requiresCleanCriminalRecord: false, validityYears: null, renewalFeeTHB: 0, retrainingPathHintTH: 'ผ่านการอบรมนวดไทยมาตรฐาน 150 ชั่วโมงขึ้นไป' },
  { code: 'LIC_MUSEUM_PERMIT', version: 1, status: 'approved', nameTH: 'ใบอนุญาตจัดตั้งพิพิธภัณฑ์', nameEN: 'Museum Operation Permit', issuingInstitutionTH: 'กรมศิลปากรจำลอง', credentialType: 'trade_safety_cert', minAge: 20, requiredEducationLevels: [], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 60, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 1, renewalFeeTHB: 2000, retrainingPathHintTH: 'ผ่านตรวจมาตรฐานการจัดเก็บและที่มาโบราณวัตถุ' },
  { code: 'LIC_ZOO_PERMIT', version: 1, status: 'approved', nameTH: 'ใบอนุญาตจัดตั้งและดูแลสวนสัตว์', nameEN: 'Zoo Operation Permit', issuingInstitutionTH: 'กรมอุทยานจำลอง', credentialType: 'trade_safety_cert', minAge: 20, requiredEducationLevels: [], acceptedMajorIds: [], prerequisiteLicenseCodes: [], examPassScore: 60, minPracticeOrFlightHours: 0, requiresMedicalCheck: false, requiresCleanCriminalRecord: true, validityYears: 1, renewalFeeTHB: 5000, retrainingPathHintTH: 'ผ่านตรวจมาตรฐานสวัสดิภาพสัตว์และความปลอดภัย' },
];

export const LICENSE_CATALOG: LicenseDef[] = RAW_LICENSES.map((l) => LicenseDefSchema.parse(l));
