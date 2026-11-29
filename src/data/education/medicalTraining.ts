// สาขาและกลุ่มสถาบันอ้างอิงข้อมูลที่เจ้าของเกมให้ ระยะฝึกเป็นกติกาจำลองของเกม
export const MEDICAL_LICENSE_CODE = 'LIC_MEDICAL_MD';

interface SpecialtyRow {
  id: string;
  nameTH: string;
  jobTH: string;
  jobEN: string;
  years: number;
  existingOccupationId?: string;
}

const SPECIALTY_ROWS: readonly SpecialtyRow[] = [
  { id: 'internal', nameTH: 'อายุรศาสตร์', jobTH: 'อายุรแพทย์', jobEN: 'Internist', years: 3, existingOccupationId: 'C10-02' },
  { id: 'surgery', nameTH: 'ศัลยศาสตร์', jobTH: 'ศัลยแพทย์', jobEN: 'Surgeon', years: 4, existingOccupationId: 'C10-03' },
  { id: 'pediatrics', nameTH: 'กุมารเวชศาสตร์', jobTH: 'กุมารแพทย์', jobEN: 'Pediatrician', years: 3, existingOccupationId: 'C10-04' },
  { id: 'psychiatry', nameTH: 'จิตเวชศาสตร์', jobTH: 'จิตแพทย์', jobEN: 'Psychiatrist', years: 3, existingOccupationId: 'C10-05' },
  { id: 'obgyn', nameTH: 'สูติศาสตร์และนรีเวชวิทยา', jobTH: 'สูตินรีแพทย์', jobEN: 'Obstetrician and Gynecologist', years: 3 },
  { id: 'family', nameTH: 'เวชศาสตร์ครอบครัว', jobTH: 'แพทย์เวชศาสตร์ครอบครัว', jobEN: 'Family Physician', years: 3 },
  { id: 'orthopedics', nameTH: 'ออร์โธปิดิกส์', jobTH: 'ศัลยแพทย์ออร์โธปิดิกส์', jobEN: 'Orthopedic Surgeon', years: 4 },
  { id: 'ophthalmology', nameTH: 'จักษุวิทยา', jobTH: 'จักษุแพทย์', jobEN: 'Ophthalmologist', years: 3 },
  { id: 'ent', nameTH: 'โสต ศอ นาสิกวิทยา', jobTH: 'โสต ศอ นาสิกแพทย์', jobEN: 'Otolaryngologist', years: 3 },
  { id: 'anesthesiology', nameTH: 'วิสัญญีวิทยา', jobTH: 'วิสัญญีแพทย์', jobEN: 'Anesthesiologist', years: 3 },
  { id: 'radiology', nameTH: 'รังสีวิทยา (รังสีวินิจฉัย)', jobTH: 'รังสีแพทย์วินิจฉัย', jobEN: 'Diagnostic Radiologist', years: 3 },
  { id: 'emergency', nameTH: 'เวชศาสตร์ฉุกเฉิน', jobTH: 'แพทย์เวชศาสตร์ฉุกเฉิน', jobEN: 'Emergency Physician', years: 3 },
  { id: 'pathology', nameTH: 'พยาธิวิทยา', jobTH: 'พยาธิแพทย์', jobEN: 'Pathologist', years: 3 },
  { id: 'forensics', nameTH: 'นิติเวชศาสตร์', jobTH: 'แพทย์นิติเวช', jobEN: 'Forensic Physician', years: 3 },
  { id: 'rehabilitation', nameTH: 'เวชศาสตร์ฟื้นฟู', jobTH: 'แพทย์เวชศาสตร์ฟื้นฟู', jobEN: 'Rehabilitation Physician', years: 3 },
  { id: 'preventive', nameTH: 'เวชศาสตร์ป้องกัน', jobTH: 'แพทย์เวชศาสตร์ป้องกัน', jobEN: 'Preventive Medicine Physician', years: 3 },
];

export const MEDICAL_SPECIALTIES = SPECIALTY_ROWS.map((specialty) => ({
  ...specialty,
  boardCode: `LIC_MEDICAL_SPEC_${specialty.id.toUpperCase()}`,
  trainingCode: `TRAIN_MEDICAL_${specialty.id.toUpperCase()}`,
  occupationId: specialty.existingOccupationId ?? `EXT-MED-${specialty.id.toUpperCase()}`,
}));

const coreSpecialties = ['internal', 'surgery', 'pediatrics', 'obgyn', 'family'];

const TRAINING_INSTITUTION_ROWS = [
  ['uni_mu_siriraj', 'ศิริราชพยาบาล (มหิดล)', 'broad'],
  ['uni_mu_rama', 'โรงพยาบาลรามาธิบดี (มหิดล)', 'broad'],
  ['uni_cu', 'จุฬาลงกรณ์มหาวิทยาลัย', 'broad'],
  ['uni_pcm', 'วิทยาลัยแพทยศาสตร์พระมงกุฎเกล้า', 'broad'],
  ['uni_cmu', 'มหาวิทยาลัยเชียงใหม่', 'broad'],
  ['uni_kku', 'มหาวิทยาลัยขอนแก่น', 'broad'],
  ['uni_psu', 'มหาวิทยาลัยสงขลานครินทร์', 'broad'],
  ['uni_tu', 'มหาวิทยาลัยธรรมศาสตร์', 'broad'],
  ['uni_nmu', 'วชิรพยาบาล (นวมินทราธิราช)', 'broad'],
  ['uni_swu', 'มหาวิทยาลัยศรีนครินทรวิโรฒ', 'broad'],
  ['uni_nu', 'มหาวิทยาลัยนเรศวร', 'broad'],
  ['hospital_rajavithi', 'โรงพยาบาลราชวิถี', 'broad'],
  ['hospital_lerdsin', 'โรงพยาบาลเลิดสิน', 'broad'],
  ['hospital_bhumibol', 'โรงพยาบาลภูมิพลอดุลยเดช', 'broad'],
  ['hospital_police', 'โรงพยาบาลตำรวจ', 'broad'],
  ['uni_buu', 'มหาวิทยาลัยบูรพา', 'core'],
  ['uni_msu', 'มหาวิทยาลัยมหาสารคาม', 'core'],
  ['uni_wu', 'มหาวิทยาลัยวลัยลักษณ์', 'core'],
  ['uni_sut', 'มหาวิทยาลัยเทคโนโลยีสุรนารี', 'core'],
  ['uni_ubu', 'มหาวิทยาลัยอุบลราชธานี', 'core'],
] as const;

export const MEDICAL_TRAINING_INSTITUTIONS = TRAINING_INSTITUTION_ROWS.map(([id, nameTH, scope]) => ({
  id,
  nameTH,
  specialtyIds: scope === 'core' ? coreSpecialties : MEDICAL_SPECIALTIES.map((s) => s.id),
}));

// เส้นทางที่มีข้อกำหนดเฉพาะสถาบัน ครอบคลุมหลักสูตรที่ระบุระยะเวลาไว้ในข้อมูลต้นทาง
const SPECIAL_MEDICAL_PROGRAM_UNIVERSITIES: Readonly<Record<string, string>> = {
  edu_medicine_cumedi: 'uni_cu',
  edu_medicine_cra: 'uni_cra',
  edu_medicine_cicm: 'uni_tu',
  edu_medicine_kmitl: 'uni_kmitl',
};

export function matchesMedicalProgramUniversity(programId: string, universityId: string | undefined): boolean {
  const requiredUniversity = SPECIAL_MEDICAL_PROGRAM_UNIVERSITIES[programId];
  if (requiredUniversity) return universityId === requiredUniversity;
  return programId !== 'edu_bachelor_medicine' || (universityId !== 'uni_cra' && universityId !== 'uni_kmitl');
}
