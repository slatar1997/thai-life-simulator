import type { EducationMajorId, EducationProgram } from '../../domain/index.ts';

import { matchesMedicalProgramUniversity } from './medicalTraining.ts';

export type UniversityTierId = 'top_public' | 'regional_public' | 'rajabhat_rmut' | 'private' | 'open';

export interface ThaiUniversityDef {
  id: string;
  nameTH: string;
  shortTH: string;
  tier: UniversityTierId;
  tierLabelTH: string;
  provinceTH: string;
  /** ตัวคูณค่าเทอมเทียบกับค่าเทอมพื้นฐานของสาขา */
  tuitionMultiplier: number;
  /** คณะ/สาขาที่เปิดสอนจริงในมหาวิทยาลัยนี้ */
  majors: readonly EducationMajorId[];
}

export const UNIVERSITY_TIER_LABELS: Record<UniversityTierId, string> = {
  top_public: '⭐ ม.รัฐชั้นนำ',
  regional_public: '🗺️ ม.รัฐภูมิภาค',
  rajabhat_rmut: '🏫 ราชภัฏ/ราชมงคล',
  private: '🏢 ม.เอกชน',
  open: '🌐 ม.เปิด',
};

const ALL_UNI_MAJORS: readonly EducationMajorId[] = [
  'computer_science', 'information_technology', 'engineering', 'business_admin', 'accounting',
  'law', 'political_science', 'education_teaching', 'medicine', 'veterinary_medicine',
  'dentistry', 'pharmacy', 'nursing', 'public_health', 'allied_health',
  'communication_media', 'fine_applied_arts', 'architecture', 'agriculture_fisheries',
  'natural_sciences', 'foreign_languages', 'hospitality_culinary',
];

export const THAI_UNIVERSITIES: readonly ThaiUniversityDef[] = [
  // 1. ม.รัฐชั้นนำ (Top Public)
  {
    id: 'uni_cu',
    nameTH: 'จุฬาลงกรณ์มหาวิทยาลัย',
    shortTH: 'จุฬาฯ (CU)',
    tier: 'top_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.top_public,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 1.15,
    majors: ['medicine', 'dentistry', 'pharmacy', 'veterinary_medicine', 'allied_health', 'engineering', 'computer_science', 'architecture', 'business_admin', 'accounting', 'law', 'political_science', 'communication_media', 'fine_applied_arts', 'education_teaching', 'natural_sciences', 'foreign_languages'],
  },
  {
    id: 'uni_tu',
    nameTH: 'มหาวิทยาลัยธรรมศาสตร์',
    shortTH: 'ธรรมศาสตร์ (TU)',
    tier: 'top_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.top_public,
    provinceTH: 'ปทุมธานี / กทม.',
    tuitionMultiplier: 1.1,
    majors: ['law', 'political_science', 'business_admin', 'accounting', 'medicine', 'dentistry', 'pharmacy', 'nursing', 'public_health', 'allied_health', 'engineering', 'computer_science', 'information_technology', 'architecture', 'communication_media', 'fine_applied_arts', 'natural_sciences', 'foreign_languages'],
  },
  {
    id: 'uni_mu',
    nameTH: 'มหาวิทยาลัยมหิดล',
    shortTH: 'มหิดล (MU)',
    tier: 'top_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.top_public,
    provinceTH: 'นครปฐม / กทม.',
    tuitionMultiplier: 1.15,
    majors: ['dentistry', 'pharmacy', 'nursing', 'public_health', 'allied_health', 'veterinary_medicine', 'natural_sciences', 'engineering', 'computer_science', 'information_technology', 'business_admin', 'foreign_languages', 'communication_media'],
  },
  {
    id: 'uni_ku',
    nameTH: 'มหาวิทยาลัยเกษตรศาสตร์',
    shortTH: 'เกษตรศาสตร์ (KU)',
    tier: 'top_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.top_public,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 1.0,
    majors: ['medicine', 'agriculture_fisheries', 'veterinary_medicine', 'engineering', 'computer_science', 'information_technology', 'architecture', 'business_admin', 'accounting', 'natural_sciences', 'education_teaching', 'foreign_languages', 'political_science', 'hospitality_culinary'],
  },
  {
    id: 'uni_kmitl',
    nameTH: 'สถาบันเทคโนโลยีพระจอมเกล้าเจ้าคุณทหารลาดกระบัง',
    shortTH: 'สจล. ลาดกระบัง (KMITL)',
    tier: 'top_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.top_public,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 1.05,
    majors: ['engineering', 'computer_science', 'information_technology', 'architecture', 'medicine', 'dentistry', 'agriculture_fisheries', 'natural_sciences', 'business_admin', 'education_teaching', 'fine_applied_arts'],
  },
  {
    id: 'uni_kmutt',
    nameTH: 'มหาวิทยาลัยเทคโนโลยีพระจอมเกล้าธนบุรี',
    shortTH: 'บางมด (KMUTT)',
    tier: 'top_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.top_public,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 1.05,
    majors: ['engineering', 'computer_science', 'information_technology', 'architecture', 'natural_sciences', 'education_teaching', 'communication_media'],
  },
  {
    id: 'uni_kmutnb',
    nameTH: 'มหาวิทยาลัยเทคโนโลยีพระจอมเกล้าพระนครเหนือ',
    shortTH: 'พระนครเหนือ (KMUTNB)',
    tier: 'top_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.top_public,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 1.0,
    majors: ['engineering', 'computer_science', 'information_technology', 'architecture', 'business_admin', 'accounting', 'natural_sciences', 'education_teaching'],
  },
  {
    id: 'uni_swu',
    nameTH: 'มหาวิทยาลัยศรีนครินทรวิโรฒ',
    shortTH: 'มศว (SWU)',
    tier: 'top_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.top_public,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 1.0,
    majors: ['education_teaching', 'medicine', 'dentistry', 'pharmacy', 'nursing', 'allied_health', 'fine_applied_arts', 'communication_media', 'business_admin', 'engineering', 'computer_science', 'natural_sciences', 'foreign_languages', 'hospitality_culinary'],
  },
  {
    id: 'uni_su',
    nameTH: 'มหาวิทยาลัยศิลปากร',
    shortTH: 'ศิลปากร (SU)',
    tier: 'top_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.top_public,
    provinceTH: 'กรุงเทพมหานคร / นครปฐม',
    tuitionMultiplier: 1.0,
    majors: ['fine_applied_arts', 'architecture', 'pharmacy', 'engineering', 'computer_science', 'information_technology', 'natural_sciences', 'foreign_languages', 'education_teaching', 'business_admin', 'communication_media', 'hospitality_culinary'],
  },

  // 2. ม.รัฐภูมิภาคชั้นนำ (Regional Public)
  {
    id: 'uni_cmu',
    nameTH: 'มหาวิทยาลัยเชียงใหม่',
    shortTH: 'มช. (CMU)',
    tier: 'regional_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.regional_public,
    provinceTH: 'เชียงใหม่',
    tuitionMultiplier: 0.95,
    majors: ALL_UNI_MAJORS,
  },
  {
    id: 'uni_kku',
    nameTH: 'มหาวิทยาลัยขอนแก่น',
    shortTH: 'มข. (KKU)',
    tier: 'regional_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.regional_public,
    provinceTH: 'ขอนแก่น',
    tuitionMultiplier: 0.95,
    majors: ALL_UNI_MAJORS,
  },
  {
    id: 'uni_psu',
    nameTH: 'มหาวิทยาลัยสงขลานครินทร์',
    shortTH: 'ม.อ. (PSU)',
    tier: 'regional_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.regional_public,
    provinceTH: 'สงขลา',
    tuitionMultiplier: 0.95,
    majors: ALL_UNI_MAJORS,
  },
  {
    id: 'uni_buu',
    nameTH: 'มหาวิทยาลัยบูรพา',
    shortTH: 'ม.บูรพา (BUU)',
    tier: 'regional_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.regional_public,
    provinceTH: 'ชลบุรี',
    tuitionMultiplier: 0.9,
    majors: ['medicine', 'pharmacy', 'nursing', 'public_health', 'allied_health', 'engineering', 'computer_science', 'information_technology', 'business_admin', 'accounting', 'political_science', 'law', 'education_teaching', 'communication_media', 'fine_applied_arts', 'natural_sciences', 'foreign_languages', 'hospitality_culinary'],
  },
  {
    id: 'uni_nu',
    nameTH: 'มหาวิทยาลัยนเรศวร',
    shortTH: 'ม.นเรศวร (NU)',
    tier: 'regional_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.regional_public,
    provinceTH: 'พิษณุโลก',
    tuitionMultiplier: 0.9,
    majors: ['medicine', 'dentistry', 'pharmacy', 'nursing', 'public_health', 'allied_health', 'engineering', 'computer_science', 'architecture', 'business_admin', 'accounting', 'law', 'political_science', 'education_teaching', 'agriculture_fisheries', 'natural_sciences', 'foreign_languages'],
  },
  {
    id: 'uni_mfu',
    nameTH: 'มหาวิทยาลัยแม่ฟ้าหลวง',
    shortTH: 'แม่ฟ้าหลวง (MFU)',
    tier: 'regional_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.regional_public,
    provinceTH: 'เชียงราย',
    tuitionMultiplier: 1.05,
    majors: ['medicine', 'dentistry', 'nursing', 'public_health', 'allied_health', 'information_technology', 'computer_science', 'business_admin', 'accounting', 'law', 'foreign_languages', 'hospitality_culinary', 'agriculture_fisheries', 'natural_sciences'],
  },
  {
    id: 'uni_sut',
    nameTH: 'มหาวิทยาลัยเทคโนโลยีสุรนารี',
    shortTH: 'มทส. (SUT)',
    tier: 'regional_public',
    tierLabelTH: UNIVERSITY_TIER_LABELS.regional_public,
    provinceTH: 'นครราชสีมา',
    tuitionMultiplier: 0.9,
    majors: ['engineering', 'computer_science', 'information_technology', 'medicine', 'dentistry', 'nursing', 'public_health', 'agriculture_fisheries', 'natural_sciences', 'business_admin'],
  },

  // 3. ม.ระดับรอง: ราชภัฏ & ราชมงคล (Rajabhat / RMUT)
  {
    id: 'uni_ssru',
    nameTH: 'มหาวิทยาลัยราชภัฏสวนสุนันทา',
    shortTH: 'ราชภัฏสวนสุนันทา (SSRU)',
    tier: 'rajabhat_rmut',
    tierLabelTH: UNIVERSITY_TIER_LABELS.rajabhat_rmut,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 0.75,
    majors: ['education_teaching', 'business_admin', 'accounting', 'communication_media', 'hospitality_culinary', 'nursing', 'public_health', 'computer_science', 'information_technology', 'fine_applied_arts', 'law', 'political_science', 'foreign_languages', 'natural_sciences'],
  },
  {
    id: 'uni_bsru',
    nameTH: 'มหาวิทยาลัยราชภัฏบ้านสมเด็จเจ้าพระยา',
    shortTH: 'ราชภัฏบ้านสมเด็จฯ (BSRU)',
    tier: 'rajabhat_rmut',
    tierLabelTH: UNIVERSITY_TIER_LABELS.rajabhat_rmut,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 0.7,
    majors: ['education_teaching', 'business_admin', 'accounting', 'communication_media', 'computer_science', 'information_technology', 'law', 'political_science', 'fine_applied_arts', 'foreign_languages', 'natural_sciences', 'public_health'],
  },
  {
    id: 'uni_cmru',
    nameTH: 'มหาวิทยาลัยราชภัฏเชียงใหม่',
    shortTH: 'ราชภัฏเชียงใหม่ (CMRU)',
    tier: 'rajabhat_rmut',
    tierLabelTH: UNIVERSITY_TIER_LABELS.rajabhat_rmut,
    provinceTH: 'เชียงใหม่',
    tuitionMultiplier: 0.7,
    majors: ['education_teaching', 'business_admin', 'accounting', 'communication_media', 'hospitality_culinary', 'agriculture_fisheries', 'computer_science', 'information_technology', 'public_health', 'foreign_languages', 'natural_sciences'],
  },
  {
    id: 'uni_rmutt',
    nameTH: 'มหาวิทยาลัยเทคโนโลยีราชมงคลธัญบุรี',
    shortTH: 'ราชมงคลธัญบุรี (RMUTT)',
    tier: 'rajabhat_rmut',
    tierLabelTH: UNIVERSITY_TIER_LABELS.rajabhat_rmut,
    provinceTH: 'ปทุมธานี',
    tuitionMultiplier: 0.8,
    majors: ['engineering', 'computer_science', 'information_technology', 'architecture', 'business_admin', 'accounting', 'communication_media', 'fine_applied_arts', 'hospitality_culinary', 'education_teaching', 'agriculture_fisheries', 'natural_sciences'],
  },
  {
    id: 'uni_rmutk',
    nameTH: 'มหาวิทยาลัยเทคโนโลยีราชมงคลกรุงเทพ',
    shortTH: 'ราชมงคลกรุงเทพ (RMUTK)',
    tier: 'rajabhat_rmut',
    tierLabelTH: UNIVERSITY_TIER_LABELS.rajabhat_rmut,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 0.8,
    majors: ['engineering', 'computer_science', 'information_technology', 'business_admin', 'accounting', 'hospitality_culinary', 'communication_media', 'fine_applied_arts', 'education_teaching', 'natural_sciences'],
  },

  // 4. ม.เอกชน (Private)
  {
    id: 'uni_bu',
    nameTH: 'มหาวิทยาลัยกรุงเทพ',
    shortTH: 'ม.กรุงเทพ (BU)',
    tier: 'private',
    tierLabelTH: UNIVERSITY_TIER_LABELS.private,
    provinceTH: 'ปทุมธานี / กทม.',
    tuitionMultiplier: 1.6,
    majors: ['communication_media', 'fine_applied_arts', 'business_admin', 'accounting', 'hospitality_culinary', 'computer_science', 'information_technology', 'engineering', 'architecture', 'law', 'foreign_languages'],
  },
  {
    id: 'uni_rsu',
    nameTH: 'มหาวิทยาลัยรังสิต',
    shortTH: 'ม.รังสิต (RSU)',
    tier: 'private',
    tierLabelTH: UNIVERSITY_TIER_LABELS.private,
    provinceTH: 'ปทุมธานี',
    tuitionMultiplier: 1.7,
    majors: ['medicine', 'dentistry', 'pharmacy', 'nursing', 'allied_health', 'communication_media', 'fine_applied_arts', 'architecture', 'engineering', 'computer_science', 'information_technology', 'business_admin', 'accounting', 'law', 'political_science', 'hospitality_culinary', 'foreign_languages'],
  },
  {
    id: 'uni_utcc',
    nameTH: 'มหาวิทยาลัยหอการค้าไทย',
    shortTH: 'หอการค้าไทย (UTCC)',
    tier: 'private',
    tierLabelTH: UNIVERSITY_TIER_LABELS.private,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 1.5,
    majors: ['business_admin', 'accounting', 'communication_media', 'hospitality_culinary', 'computer_science', 'information_technology', 'engineering', 'law', 'foreign_languages'],
  },
  {
    id: 'uni_abac',
    nameTH: 'มหาวิทยาลัยอัสสัมชัญ (เอแบค)',
    shortTH: 'เอแบค (ABAC)',
    tier: 'private',
    tierLabelTH: UNIVERSITY_TIER_LABELS.private,
    provinceTH: 'สมุทรปราการ / กทม.',
    tuitionMultiplier: 1.85,
    majors: ['business_admin', 'accounting', 'communication_media', 'architecture', 'engineering', 'computer_science', 'information_technology', 'law', 'nursing', 'foreign_languages', 'hospitality_culinary'],
  },
  {
    id: 'uni_spu',
    nameTH: 'มหาวิทยาลัยศรีปทุม',
    shortTH: 'ม.ศรีปทุม (SPU)',
    tier: 'private',
    tierLabelTH: UNIVERSITY_TIER_LABELS.private,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 1.45,
    majors: ['business_admin', 'accounting', 'communication_media', 'fine_applied_arts', 'architecture', 'engineering', 'computer_science', 'information_technology', 'law', 'hospitality_culinary', 'foreign_languages'],
  },
  {
    id: 'uni_dpu',
    nameTH: 'มหาวิทยาลัยธุรกิจบัณฑิตย์',
    shortTH: 'ธุรกิจบัณฑิตย์ (DPU)',
    tier: 'private',
    tierLabelTH: UNIVERSITY_TIER_LABELS.private,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 1.4,
    majors: ['business_admin', 'accounting', 'communication_media', 'fine_applied_arts', 'engineering', 'computer_science', 'information_technology', 'law', 'political_science', 'hospitality_culinary', 'public_health', 'foreign_languages'],
  },

  ...([
    ['uni_mu_siriraj', 'มหาวิทยาลัยมหิดล (ศิริราชพยาบาล)', 'ศิริราช', 'top_public', 'กรุงเทพมหานคร'],
    ['uni_mu_rama', 'มหาวิทยาลัยมหิดล (โรงพยาบาลรามาธิบดี)', 'รามาธิบดี', 'top_public', 'กรุงเทพมหานคร'],
    ['uni_pcm', 'วิทยาลัยแพทยศาสตร์พระมงกุฎเกล้า', 'พระมงกุฎเกล้า', 'top_public', 'กรุงเทพมหานคร'],
    ['uni_nmu', 'มหาวิทยาลัยนวมินทราธิราช (วชิรพยาบาล)', 'วชิรพยาบาล', 'top_public', 'กรุงเทพมหานคร'],
    ['uni_msu', 'มหาวิทยาลัยมหาสารคาม', 'มมส.', 'regional_public', 'มหาสารคาม'],
    ['uni_wu', 'มหาวิทยาลัยวลัยลักษณ์', 'มวล.', 'regional_public', 'นครศรีธรรมราช'],
    ['uni_up', 'มหาวิทยาลัยพะเยา', 'มพ.', 'regional_public', 'พะเยา'],
    ['uni_ubu', 'มหาวิทยาลัยอุบลราชธานี', 'ม.อุบลฯ', 'regional_public', 'อุบลราชธานี'],
    ['uni_pnu', 'มหาวิทยาลัยนราธิวาสราชนครินทร์', 'มนร.', 'regional_public', 'นราธิวาส'],
    ['uni_pi', 'สถาบันพระบรมราชชนก', 'สบช.', 'regional_public', 'นนทบุรี'],
    ['uni_cra', 'ราชวิทยาลัยจุฬาภรณ์', 'รจภ.', 'top_public', 'กรุงเทพมหานคร'],
    ['uni_siam', 'มหาวิทยาลัยสยาม', 'ม.สยาม', 'private', 'กรุงเทพมหานคร'],
    ['uni_western', 'มหาวิทยาลัยเวสเทิร์น', 'ม.เวสเทิร์น', 'private', 'กาญจนบุรี'],
  ] as const).map(([id, nameTH, shortTH, tier, provinceTH]): ThaiUniversityDef => ({
    id, nameTH, shortTH, tier, provinceTH,
    tierLabelTH: UNIVERSITY_TIER_LABELS[tier],
    tuitionMultiplier: tier === 'private' ? 1.5 : 1,
    majors: ['medicine'],
  })),

  // 5. ม.เปิด (Open Universities)
  {
    id: 'uni_ru',
    nameTH: 'มหาวิทยาลัยรามคำแหง',
    shortTH: 'รามคำแหง (RU)',
    tier: 'open',
    tierLabelTH: UNIVERSITY_TIER_LABELS.open,
    provinceTH: 'กรุงเทพมหานคร',
    tuitionMultiplier: 0.35,
    majors: ['law', 'political_science', 'business_admin', 'accounting', 'education_teaching', 'communication_media', 'computer_science', 'information_technology', 'engineering', 'natural_sciences', 'foreign_languages', 'public_health'],
  },
  {
    id: 'uni_stou',
    nameTH: 'มหาวิทยาลัยสุโขทัยธรรมาธิราช',
    shortTH: 'มสธ. (STOU)',
    tier: 'open',
    tierLabelTH: UNIVERSITY_TIER_LABELS.open,
    provinceTH: 'นนทบุรี (เรียนทางไกล)',
    tuitionMultiplier: 0.35,
    majors: ['law', 'political_science', 'business_admin', 'accounting', 'education_teaching', 'communication_media', 'agriculture_fisheries', 'public_health', 'nursing', 'information_technology', 'natural_sciences'],
  },
];

export const THAI_UNIVERSITY_BY_ID: ReadonlyMap<string, ThaiUniversityDef> = new Map(
  THAI_UNIVERSITIES.map((u) => [u.id, u]),
);

export function getUniversitiesForMajor(majorId: EducationMajorId | null | undefined): ThaiUniversityDef[] {
  if (!majorId) return [...THAI_UNIVERSITIES];
  return THAI_UNIVERSITIES.filter((u) => u.majors.includes(majorId));
}

export function universityOffersProgram(university: ThaiUniversityDef, program: EducationProgram): boolean {
  return program.majorId != null && university.majors.includes(program.majorId) &&
    matchesMedicalProgramUniversity(program.id, university.id);
}
