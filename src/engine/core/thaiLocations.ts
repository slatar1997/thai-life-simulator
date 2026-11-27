import type { RuleSet } from '../../domain/index.ts';

export type ThaiRegion =
  | 'bangkok'
  | 'central'
  | 'east'
  | 'northeast'
  | 'north'
  | 'west'
  | 'south';

export interface ThaiProvinceMeta {
  id: string;
  nameTH: string;
  nameEN: string;
  region: ThaiRegion;
  costOfLivingMultiplier: number;
  wageMarketMultiplier: number;
}

export const THAI_PROVINCES_77: readonly ThaiProvinceMeta[] = [
  // Central + Bangkok (22)
  { id: 'TH-10', nameTH: 'กรุงเทพมหานคร', nameEN: 'Bangkok', region: 'bangkok', costOfLivingMultiplier: 1.35, wageMarketMultiplier: 1.4 },
  { id: 'TH-11', nameTH: 'สมุทรปราการ', nameEN: 'Samut Prakan', region: 'central', costOfLivingMultiplier: 1.15, wageMarketMultiplier: 1.2 },
  { id: 'TH-12', nameTH: 'นนทบุรี', nameEN: 'Nonthaburi', region: 'central', costOfLivingMultiplier: 1.2, wageMarketMultiplier: 1.25 },
  { id: 'TH-13', nameTH: 'ปทุมธานี', nameEN: 'Pathum Thani', region: 'central', costOfLivingMultiplier: 1.15, wageMarketMultiplier: 1.2 },
  { id: 'TH-14', nameTH: 'พระนครศรีอยุธยา', nameEN: 'Phra Nakhon Si Ayutthaya', region: 'central', costOfLivingMultiplier: 1.0, wageMarketMultiplier: 1.05 },
  { id: 'TH-15', nameTH: 'อ่างทอง', nameEN: 'Ang Thong', region: 'central', costOfLivingMultiplier: 0.9, wageMarketMultiplier: 0.9 },
  { id: 'TH-16', nameTH: 'ลพบุรี', nameEN: 'Lopburi', region: 'central', costOfLivingMultiplier: 0.9, wageMarketMultiplier: 0.92 },
  { id: 'TH-17', nameTH: 'สิงห์บุรี', nameEN: 'Sing Buri', region: 'central', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.9 },
  { id: 'TH-18', nameTH: 'ชัยนาท', nameEN: 'Chai Nat', region: 'central', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.88 },
  { id: 'TH-19', nameTH: 'สระบุรี', nameEN: 'Saraburi', region: 'central', costOfLivingMultiplier: 0.98, wageMarketMultiplier: 1.02 },
  { id: 'TH-26', nameTH: 'นครนายก', nameEN: 'Nakhon Nayok', region: 'central', costOfLivingMultiplier: 0.92, wageMarketMultiplier: 0.92 },
  { id: 'TH-60', nameTH: 'นครสวรรค์', nameEN: 'Nakhon Sawan', region: 'central', costOfLivingMultiplier: 0.92, wageMarketMultiplier: 0.94 },
  { id: 'TH-61', nameTH: 'อุทัยธานี', nameEN: 'Uthai Thani', region: 'central', costOfLivingMultiplier: 0.85, wageMarketMultiplier: 0.85 },
  { id: 'TH-62', nameTH: 'กำแพงเพชร', nameEN: 'Kamphaeng Phet', region: 'central', costOfLivingMultiplier: 0.86, wageMarketMultiplier: 0.88 },
  { id: 'TH-64', nameTH: 'สุโขทัย', nameEN: 'Sukhothai', region: 'central', costOfLivingMultiplier: 0.86, wageMarketMultiplier: 0.88 },
  { id: 'TH-65', nameTH: 'พิษณุโลก', nameEN: 'Phitsanulok', region: 'central', costOfLivingMultiplier: 0.95, wageMarketMultiplier: 0.96 },
  { id: 'TH-66', nameTH: 'พิจิตร', nameEN: 'Phichit', region: 'central', costOfLivingMultiplier: 0.85, wageMarketMultiplier: 0.86 },
  { id: 'TH-67', nameTH: 'เพชรบูรณ์', nameEN: 'Phetchabun', region: 'central', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.88 },
  { id: 'TH-72', nameTH: 'สุพรรณบุรี', nameEN: 'Suphan Buri', region: 'central', costOfLivingMultiplier: 0.92, wageMarketMultiplier: 0.94 },
  { id: 'TH-73', nameTH: 'นครปฐม', nameEN: 'Nakhon Pathom', region: 'central', costOfLivingMultiplier: 1.08, wageMarketMultiplier: 1.1 },
  { id: 'TH-74', nameTH: 'สมุทรสาคร', nameEN: 'Samut Sakhon', region: 'central', costOfLivingMultiplier: 1.05, wageMarketMultiplier: 1.1 },
  { id: 'TH-75', nameTH: 'สมุทรสงคราม', nameEN: 'Samut Songkhram', region: 'central', costOfLivingMultiplier: 0.92, wageMarketMultiplier: 0.94 },

  // East (7)
  { id: 'TH-20', nameTH: 'ชลบุรี', nameEN: 'Chonburi', region: 'east', costOfLivingMultiplier: 1.15, wageMarketMultiplier: 1.2 },
  { id: 'TH-21', nameTH: 'ระยอง', nameEN: 'Rayong', region: 'east', costOfLivingMultiplier: 1.12, wageMarketMultiplier: 1.22 },
  { id: 'TH-22', nameTH: 'จันทบุรี', nameEN: 'Chanthaburi', region: 'east', costOfLivingMultiplier: 0.95, wageMarketMultiplier: 0.96 },
  { id: 'TH-23', nameTH: 'ตราด', nameEN: 'Trat', region: 'east', costOfLivingMultiplier: 0.95, wageMarketMultiplier: 0.94 },
  { id: 'TH-24', nameTH: 'ฉะเชิงเทรา', nameEN: 'Chachoengsao', region: 'east', costOfLivingMultiplier: 1.02, wageMarketMultiplier: 1.08 },
  { id: 'TH-25', nameTH: 'ปราจีนบุรี', nameEN: 'Prachinburi', region: 'east', costOfLivingMultiplier: 0.95, wageMarketMultiplier: 1.0 },
  { id: 'TH-27', nameTH: 'สระแก้ว', nameEN: 'Sa Kaeo', region: 'east', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.88 },

  // Northeast (20)
  { id: 'TH-30', nameTH: 'นครราชสีมา', nameEN: 'Nakhon Ratchasima', region: 'northeast', costOfLivingMultiplier: 0.96, wageMarketMultiplier: 0.98 },
  { id: 'TH-31', nameTH: 'บุรีรัมย์', nameEN: 'Buri Ram', region: 'northeast', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.88 },
  { id: 'TH-32', nameTH: 'สุรินทร์', nameEN: 'Surin', region: 'northeast', costOfLivingMultiplier: 0.86, wageMarketMultiplier: 0.86 },
  { id: 'TH-33', nameTH: 'ศรีสะเกษ', nameEN: 'Si Sa Ket', region: 'northeast', costOfLivingMultiplier: 0.84, wageMarketMultiplier: 0.84 },
  { id: 'TH-34', nameTH: 'อุบลราชธานี', nameEN: 'Ubon Ratchathani', region: 'northeast', costOfLivingMultiplier: 0.92, wageMarketMultiplier: 0.94 },
  { id: 'TH-35', nameTH: 'ยโสธร', nameEN: 'Yasothon', region: 'northeast', costOfLivingMultiplier: 0.84, wageMarketMultiplier: 0.84 },
  { id: 'TH-36', nameTH: 'ชัยภูมิ', nameEN: 'Chaiyaphum', region: 'northeast', costOfLivingMultiplier: 0.86, wageMarketMultiplier: 0.86 },
  { id: 'TH-37', nameTH: 'อำนาจเจริญ', nameEN: 'Amnat Charoen', region: 'northeast', costOfLivingMultiplier: 0.84, wageMarketMultiplier: 0.84 },
  { id: 'TH-38', nameTH: 'บึงกาฬ', nameEN: 'Bueng Kan', region: 'northeast', costOfLivingMultiplier: 0.85, wageMarketMultiplier: 0.85 },
  { id: 'TH-39', nameTH: 'หนองบัวลำภู', nameEN: 'Nong Bua Lam Phu', region: 'northeast', costOfLivingMultiplier: 0.84, wageMarketMultiplier: 0.84 },
  { id: 'TH-40', nameTH: 'ขอนแก่น', nameEN: 'Khon Kaen', region: 'northeast', costOfLivingMultiplier: 0.98, wageMarketMultiplier: 1.0 },
  { id: 'TH-41', nameTH: 'อุดรธานี', nameEN: 'Udon Thani', region: 'northeast', costOfLivingMultiplier: 0.95, wageMarketMultiplier: 0.96 },
  { id: 'TH-42', nameTH: 'เลย', nameEN: 'Loei', region: 'northeast', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.88 },
  { id: 'TH-43', nameTH: 'หนองคาย', nameEN: 'Nong Khai', region: 'northeast', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.88 },
  { id: 'TH-44', nameTH: 'มหาสารคาม', nameEN: 'Maha Sarakham', region: 'northeast', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.88 },
  { id: 'TH-45', nameTH: 'ร้อยเอ็ด', nameEN: 'Roi Et', region: 'northeast', costOfLivingMultiplier: 0.86, wageMarketMultiplier: 0.86 },
  { id: 'TH-46', nameTH: 'กาฬสินธุ์', nameEN: 'Kalasin', region: 'northeast', costOfLivingMultiplier: 0.85, wageMarketMultiplier: 0.85 },
  { id: 'TH-47', nameTH: 'สกลนคร', nameEN: 'Sakon Nakhon', region: 'northeast', costOfLivingMultiplier: 0.86, wageMarketMultiplier: 0.86 },
  { id: 'TH-48', nameTH: 'นครพนม', nameEN: 'Nakhon Phanom', region: 'northeast', costOfLivingMultiplier: 0.86, wageMarketMultiplier: 0.86 },
  { id: 'TH-49', nameTH: 'มุกดาหาร', nameEN: 'Mukdahan', region: 'northeast', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.88 },

  // North (9)
  { id: 'TH-50', nameTH: 'เชียงใหม่', nameEN: 'Chiang Mai', region: 'north', costOfLivingMultiplier: 1.08, wageMarketMultiplier: 1.08 },
  { id: 'TH-51', nameTH: 'ลำพูน', nameEN: 'Lamphun', region: 'north', costOfLivingMultiplier: 0.92, wageMarketMultiplier: 0.95 },
  { id: 'TH-52', nameTH: 'ลำปาง', nameEN: 'Lampang', region: 'north', costOfLivingMultiplier: 0.9, wageMarketMultiplier: 0.92 },
  { id: 'TH-53', nameTH: 'อุตรดิตถ์', nameEN: 'Uttaradit', region: 'north', costOfLivingMultiplier: 0.86, wageMarketMultiplier: 0.86 },
  { id: 'TH-54', nameTH: 'แพร่', nameEN: 'Phrae', region: 'north', costOfLivingMultiplier: 0.86, wageMarketMultiplier: 0.86 },
  { id: 'TH-55', nameTH: 'น่าน', nameEN: 'Nan', region: 'north', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.86 },
  { id: 'TH-56', nameTH: 'พะเยา', nameEN: 'Phayao', region: 'north', costOfLivingMultiplier: 0.86, wageMarketMultiplier: 0.86 },
  { id: 'TH-57', nameTH: 'เชียงราย', nameEN: 'Chiang Rai', region: 'north', costOfLivingMultiplier: 0.94, wageMarketMultiplier: 0.94 },
  { id: 'TH-58', nameTH: 'แม่ฮ่องสอน', nameEN: 'Mae Hong Son', region: 'north', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.84 },

  // West (5)
  { id: 'TH-63', nameTH: 'ตาก', nameEN: 'Tak', region: 'west', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.88 },
  { id: 'TH-70', nameTH: 'ราชบุรี', nameEN: 'Ratchaburi', region: 'west', costOfLivingMultiplier: 0.95, wageMarketMultiplier: 0.96 },
  { id: 'TH-71', nameTH: 'กาญจนบุรี', nameEN: 'Kanchanaburi', region: 'west', costOfLivingMultiplier: 0.94, wageMarketMultiplier: 0.94 },
  { id: 'TH-76', nameTH: 'เพชรบุรี', nameEN: 'Phetchaburi', region: 'west', costOfLivingMultiplier: 0.96, wageMarketMultiplier: 0.96 },
  { id: 'TH-77', nameTH: 'ประจวบคีรีขันธ์', nameEN: 'Prachuap Khiri Khan', region: 'west', costOfLivingMultiplier: 0.98, wageMarketMultiplier: 0.98 },

  // South (14)
  { id: 'TH-80', nameTH: 'นครศรีธรรมราช', nameEN: 'Nakhon Si Thammarat', region: 'south', costOfLivingMultiplier: 0.94, wageMarketMultiplier: 0.94 },
  { id: 'TH-81', nameTH: 'กระบี่', nameEN: 'Krabi', region: 'south', costOfLivingMultiplier: 1.08, wageMarketMultiplier: 1.04 },
  { id: 'TH-82', nameTH: 'พังงา', nameEN: 'Phang Nga', region: 'south', costOfLivingMultiplier: 1.04, wageMarketMultiplier: 1.02 },
  { id: 'TH-83', nameTH: 'ภูเก็ต', nameEN: 'Phuket', region: 'south', costOfLivingMultiplier: 1.3, wageMarketMultiplier: 1.25 },
  { id: 'TH-84', nameTH: 'สุราษฎร์ธานี', nameEN: 'Surat Thani', region: 'south', costOfLivingMultiplier: 1.04, wageMarketMultiplier: 1.04 },
  { id: 'TH-85', nameTH: 'ระนอง', nameEN: 'Ranong', region: 'south', costOfLivingMultiplier: 0.92, wageMarketMultiplier: 0.92 },
  { id: 'TH-86', nameTH: 'ชุมพร', nameEN: 'Chumphon', region: 'south', costOfLivingMultiplier: 0.92, wageMarketMultiplier: 0.94 },
  { id: 'TH-90', nameTH: 'สงขลา', nameEN: 'Songkhla', region: 'south', costOfLivingMultiplier: 1.0, wageMarketMultiplier: 1.02 },
  { id: 'TH-91', nameTH: 'สตูล', nameEN: 'Satun', region: 'south', costOfLivingMultiplier: 0.9, wageMarketMultiplier: 0.88 },
  { id: 'TH-92', nameTH: 'ตรัง', nameEN: 'Trang', region: 'south', costOfLivingMultiplier: 0.92, wageMarketMultiplier: 0.92 },
  { id: 'TH-93', nameTH: 'พัทลุง', nameEN: 'Phatthalung', region: 'south', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.88 },
  { id: 'TH-94', nameTH: 'ปัตตานี', nameEN: 'Pattani', region: 'south', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.88 },
  { id: 'TH-95', nameTH: 'ยะลา', nameEN: 'Yala', region: 'south', costOfLivingMultiplier: 0.9, wageMarketMultiplier: 0.9 },
  { id: 'TH-96', nameTH: 'นราธิวาส', nameEN: 'Narathiwat', region: 'south', costOfLivingMultiplier: 0.88, wageMarketMultiplier: 0.88 },
] as const;

export const THAI_PROVINCE_BY_ID: ReadonlyMap<string, ThaiProvinceMeta> = new Map(
  THAI_PROVINCES_77.map((p) => [p.id, p]),
);

export function getThaiProvinceOrDefault(locationId?: string): ThaiProvinceMeta {
  if (locationId && THAI_PROVINCE_BY_ID.has(locationId)) {
    return THAI_PROVINCE_BY_ID.get(locationId)!;
  }
  return THAI_PROVINCES_77[0]!;
}

export const DEFAULT_TH_RULESET: RuleSet = {
  id: 'ruleset-th-v1',
  version: 1,
  status: 'approved',
  effectiveStartYear: 1950,
  effectiveEndYear: null,
  ownerId: 'system',
  sourceVerification: {
    isSimulated: true,
    notesTH: 'เกณฑ์กฎหมายและสวัสดิการจำลองสำหรับประเทศไทย (ค่าเริ่มต้นที่ปรับแต่งได้)',
  },
  countryCode: 'TH',
  nameTH: 'กติกาจำลองประเทศไทย (ค่าเริ่มต้น)',
  legalAges: {
    partTimeWorkMinAge: 15,
    fullTimeWorkMinAge: 18,
    motorcycleLicenseMinAge: 15,
    carLicenseMinAge: 18,
    marriageWithParentalConsentMinAge: 17,
    marriageIndependentMinAge: 20,
    lotteryPurchaseMinAge: 20,
    casinoEntryMinAge: 20,
    electiveSurgeryConsentMinAge: 20,
    criminalResponsibilityMinAge: 12,
    standardRetirementAge: 60,
    civilServiceRetirementAge: 60,
  },
  marriageEqualityAllowed: true,
  minimumWage: {
    dailyTHB: 370,
    monthlyFullTimeFloorTHB: 11100,
  },
  conscriptionPolicy: {
    enabled: true,
    appliesToBirthSex: 'male',
    draftAge: 21,
    fullLotteryServiceMonths: 24,
    voluntaryEnlistmentMonths: 12,
    studentDefermentMaxAge: 26,
    territorialDefenseExemptionSupported: true,
  },
  taxRules: {
    personalAllowanceTHB: 60000,
    spouseAllowanceTHB: 60000,
    childAllowancePerChildTHB: 30000,
    parentCareAllowanceTHB: 30000,
    brackets: [
      { minAssessableTHB: 0, maxAssessableTHB: 150000, marginalRate: 0 },
      { minAssessableTHB: 150001, maxAssessableTHB: 300000, marginalRate: 0.05 },
      { minAssessableTHB: 300001, maxAssessableTHB: 500000, marginalRate: 0.1 },
      { minAssessableTHB: 500001, maxAssessableTHB: 750000, marginalRate: 0.15 },
      { minAssessableTHB: 750001, maxAssessableTHB: 1000000, marginalRate: 0.2 },
      { minAssessableTHB: 1000001, maxAssessableTHB: 2000000, marginalRate: 0.25 },
      { minAssessableTHB: 2000001, maxAssessableTHB: 5000000, marginalRate: 0.3 },
      { minAssessableTHB: 5000001, maxAssessableTHB: null, marginalRate: 0.35 },
    ],
    corporateTaxRate: 0.2,
  },
  welfarePrograms: {
    universalHealthcareEnabled: true,
    socialSecurityEmployeeRate: 0.05,
    socialSecurityCapMonthlyTHB: 750,
    unemploymentReplacementRate: 0.5,
    unemploymentMaxMonths: 6,
    childSupportGrantMonthlyTHB: 600,
    elderlyAllowanceMonthlyByAge: [
      { minAge: 60, monthlyTHB: 600 },
      { minAge: 70, monthlyTHB: 700 },
      { minAge: 80, monthlyTHB: 800 },
      { minAge: 90, monthlyTHB: 1000 },
    ],
    disabilityMonthlyAllowanceTHB: 800,
    studentLoanFundEnabled: true,
    studentLoanInterestRate: 0.01,
  },
  intestateSuccessionOrder: {
    spouseShareRatio: 0.5,
    childrenEqualShareRatio: 0.5,
    parentsShareRatioIfNoIssue: 0.5,
    siblingsFallbackEnabled: true,
  },
  jurisdictionPermissions: {
    legalCasinoVenueAllowed: false,
    stateLotteryAllowed: true,
    fictionalRoyaltySystemEnabled: false,
    fantasySupernaturalEnabled: false,
  },
};
