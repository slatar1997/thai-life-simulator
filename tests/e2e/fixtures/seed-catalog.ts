export const E2E_SEEDS = {
  CORE_DEFAULT: 'E2E-SEED-CORE-001',
  DETERMINISM_REPLAY: 'E2E-SEED-REPLAY-777',
  CAREER_TRACK: 'E2E-SEED-CAREER-001',
  EDUCATION_TRACK: 'E2E-SEED-EDU-102',
  FAMILY_DYNASTY: 'E2E-SEED-DYNASTY-303',
  FINANCE_VENTURES: 'E2E-SEED-FINANCE-404',
  LAW_PRISON: 'E2E-SEED-LAW-505',
  FANTASY_MODE: 'E2E-SEED-FANTASY-606',
  SANDBOX_MODE: 'E2E-SEED-SANDBOX-707',
  CHALLENGE_MODE: 'E2E-SEED-CHALLENGE-808',
} as const;

export const SAMPLE_THAI_NAMES = {
  MALE: { firstName: 'กิตติ', lastName: 'สุวรรณภูมิ' },
  FEMALE: { firstName: 'พิมลพรรณ', lastName: 'รัตนโกสินทร์' },
  NEUTRAL: { firstName: 'ธนากร', lastName: 'ชัยมงคล' },
  HEIR: { firstName: 'ปวีณ์', lastName: 'ศรีอยุธยา' },
} as const;

export const SAMPLE_THAI_PROVINCES = {
  BANGKOK: 'กรุงเทพมหานคร',
  CHIANG_MAI: 'เชียงใหม่',
  PHUKET: 'ภูเก็ต',
  KHON_KAEN: 'ขอนแก่น',
  SONGKHLA: 'สงขลา',
  CHONBURI: 'ชลบุรี',
  NAKHON_RATCHASIMA: 'นครราชสีมา',
} as const;

export const SAMPLE_OCCUPATION_IDS = {
  CASHIER: 'C01-01',
  HOUSEKEEPER: 'C02-01',
  ASTRONAUT: 'C29-01',
  INTELLIGENCE_OFFICER: 'C29-02',
  LOCAL_POLITICIAN: 'C29-03',
  PARLIAMENT_MEMBER: 'C29-04',
  GOVERNMENT_EXECUTIVE: 'C29-05',
  CASINO_MANAGER: 'C29-06',
  MUSEUM_OWNER: 'C29-07',
  ZOO_OWNER: 'C29-08',
  SPORTS_TEAM_MANAGER: 'C29-09',
  TALENT_MANAGER: 'C29-10',
  STREET_PERFORMER: 'C29-11',
  MONK: 'C29-12',
  ALT_COMMUNITY_LEADER: 'C29-13',
} as const;
