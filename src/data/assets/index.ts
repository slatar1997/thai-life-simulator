import type { Asset, Liability, RuleSet } from '../../domain/index.ts';

export type HousingTemplateType =
  | 'rented_room'
  | 'rented_house'
  | 'owned_condo'
  | 'owned_house'
  | 'commercial_shophouse';

export interface HousingTemplate {
  id: string;
  status: 'approved';
  nameTH: string;
  nameEN: string;
  housingType: HousingTemplateType;
  subType: string;
  regionScope: 'bangkok_metro' | 'major_city' | 'provincial' | 'any';
  purchasePriceTHB: number;
  monthlyRentTHB: number;
  annualMaintenanceCostTHB: number;
  maxPetsAllowed: number;
  rooms: number;
  lifestyleRequired: 'frugal' | 'normal' | 'lavish';
}

export const HOUSING_CATALOG: readonly HousingTemplate[] = [
  {
    id: 'house_rent_room_basic',
    status: 'approved',
    nameTH: 'ห้องเช่าพัดลมชานเมือง',
    nameEN: 'Basic Suburban Rented Room',
    housingType: 'rented_room',
    subType: 'rented_room_basic',
    regionScope: 'any',
    purchasePriceTHB: 0,
    monthlyRentTHB: 2800,
    annualMaintenanceCostTHB: 1200,
    maxPetsAllowed: 0,
    rooms: 1,
    lifestyleRequired: 'frugal',
  },
  {
    id: 'house_rent_room_ac_bkk',
    status: 'approved',
    nameTH: 'หอพักแอร์ใกล้รถไฟฟ้า',
    nameEN: 'Bangkok Transit Air-Con Studio',
    housingType: 'rented_room',
    subType: 'rented_room_ac',
    regionScope: 'bangkok_metro',
    purchasePriceTHB: 0,
    monthlyRentTHB: 6500,
    annualMaintenanceCostTHB: 2400,
    maxPetsAllowed: 1,
    rooms: 1,
    lifestyleRequired: 'normal',
  },
  {
    id: 'house_rent_house_provincial',
    status: 'approved',
    nameTH: 'บ้านเช่าชั้นเดียวต่างจังหวัด',
    nameEN: 'Provincial Single-Story Rented House',
    housingType: 'rented_house',
    subType: 'rented_house_provincial',
    regionScope: 'provincial',
    purchasePriceTHB: 0,
    monthlyRentTHB: 5500,
    annualMaintenanceCostTHB: 4000,
    maxPetsAllowed: 2,
    rooms: 2,
    lifestyleRequired: 'frugal',
  },
  {
    id: 'house_rent_townhome_city',
    status: 'approved',
    nameTH: 'ทาวน์โฮมให้เช่าในเมือง',
    nameEN: 'Urban Rented Townhome',
    housingType: 'rented_house',
    subType: 'rented_townhome',
    regionScope: 'major_city',
    purchasePriceTHB: 0,
    monthlyRentTHB: 14000,
    annualMaintenanceCostTHB: 6000,
    maxPetsAllowed: 2,
    rooms: 3,
    lifestyleRequired: 'normal',
  },
  {
    id: 'house_condo_studio_bkk',
    status: 'approved',
    nameTH: 'คอนโดมิเนียมสตูดิโอชานเมือง',
    nameEN: 'Suburban Studio Condominium',
    housingType: 'owned_condo',
    subType: 'condo_studio',
    regionScope: 'bangkok_metro',
    purchasePriceTHB: 1450000,
    monthlyRentTHB: 7500,
    annualMaintenanceCostTHB: 14400,
    maxPetsAllowed: 1,
    rooms: 1,
    lifestyleRequired: 'normal',
  },
  {
    id: 'house_condo_1bed_bts',
    status: 'approved',
    nameTH: 'คอนโดมิเนียม 1 ห้องนอนติดรถไฟฟ้า',
    nameEN: 'Transit-Adjacent 1BR Condominium',
    housingType: 'owned_condo',
    subType: 'condo_1br_transit',
    regionScope: 'bangkok_metro',
    purchasePriceTHB: 3200000,
    monthlyRentTHB: 15000,
    annualMaintenanceCostTHB: 28000,
    maxPetsAllowed: 1,
    rooms: 2,
    lifestyleRequired: 'normal',
  },
  {
    id: 'house_condo_2bed_chiangmai',
    status: 'approved',
    nameTH: 'คอนโดมิเนียม 2 ห้องนอนเชียงใหม่',
    nameEN: 'Chiang Mai 2BR Condominium',
    housingType: 'owned_condo',
    subType: 'condo_2br_regional',
    regionScope: 'major_city',
    purchasePriceTHB: 2600000,
    monthlyRentTHB: 12000,
    annualMaintenanceCostTHB: 22000,
    maxPetsAllowed: 1,
    rooms: 2,
    lifestyleRequired: 'normal',
  },
  {
    id: 'house_condo_luxury_penthouse',
    status: 'approved',
    nameTH: 'เพนท์เฮาส์หรูใจกลางเมือง',
    nameEN: 'Downtown Luxury Penthouse',
    housingType: 'owned_condo',
    subType: 'condo_luxury_penthouse',
    regionScope: 'bangkok_metro',
    purchasePriceTHB: 18500000,
    monthlyRentTHB: 75000,
    annualMaintenanceCostTHB: 140000,
    maxPetsAllowed: 2,
    rooms: 4,
    lifestyleRequired: 'lavish',
  },
  {
    id: 'house_owned_provincial_wood',
    status: 'approved',
    nameTH: 'บ้านเดี่ยวชั้นเดียวต่างจังหวัด',
    nameEN: 'Provincial Detached House',
    housingType: 'owned_house',
    subType: 'detached_house_provincial',
    regionScope: 'provincial',
    purchasePriceTHB: 1200000,
    monthlyRentTHB: 6000,
    annualMaintenanceCostTHB: 12000,
    maxPetsAllowed: 4,
    rooms: 3,
    lifestyleRequired: 'frugal',
  },
  {
    id: 'house_owned_townhome_suburb',
    status: 'approved',
    nameTH: 'ทาวน์โฮม 2 ชั้นชานเมือง',
    nameEN: 'Suburban 2-Story Townhome',
    housingType: 'owned_house',
    subType: 'townhome_2story',
    regionScope: 'any',
    purchasePriceTHB: 2450000,
    monthlyRentTHB: 12000,
    annualMaintenanceCostTHB: 18000,
    maxPetsAllowed: 2,
    rooms: 3,
    lifestyleRequired: 'normal',
  },
  {
    id: 'house_owned_single_suburb',
    status: 'approved',
    nameTH: 'บ้านเดี่ยว 2 ชั้นหมู่บ้านจัดสรร',
    nameEN: 'Gated Community 2-Story House',
    housingType: 'owned_house',
    subType: 'detached_house_2story',
    regionScope: 'any',
    purchasePriceTHB: 5400000,
    monthlyRentTHB: 25000,
    annualMaintenanceCostTHB: 36000,
    maxPetsAllowed: 3,
    rooms: 4,
    lifestyleRequired: 'normal',
  },
  {
    id: 'house_owned_pool_villa_phuket',
    status: 'approved',
    nameTH: 'พูลวิลล่าตากอากาศ',
    nameEN: 'Resort Pool Villa',
    housingType: 'owned_house',
    subType: 'luxury_pool_villa',
    regionScope: 'major_city',
    purchasePriceTHB: 14500000,
    monthlyRentTHB: 60000,
    annualMaintenanceCostTHB: 120000,
    maxPetsAllowed: 4,
    rooms: 5,
    lifestyleRequired: 'lavish',
  },
  {
    id: 'house_owned_mansion_bkk',
    status: 'approved',
    nameTH: 'คฤหาสน์หรูพร้อมสวนกว้าง',
    nameEN: 'Grand Estate Mansion',
    housingType: 'owned_house',
    subType: 'grand_mansion',
    regionScope: 'bangkok_metro',
    purchasePriceTHB: 35000000,
    monthlyRentTHB: 130000,
    annualMaintenanceCostTHB: 280000,
    maxPetsAllowed: 5,
    rooms: 7,
    lifestyleRequired: 'lavish',
  },
  {
    id: 'house_shophouse_3story',
    status: 'approved',
    nameTH: 'อาคารพาณิชย์ 3 ชั้นทำเลค้าขาย',
    nameEN: '3-Story Commercial Shophouse',
    housingType: 'commercial_shophouse',
    subType: 'shophouse_3story',
    regionScope: 'any',
    purchasePriceTHB: 4200000,
    monthlyRentTHB: 20000,
    annualMaintenanceCostTHB: 26000,
    maxPetsAllowed: 2,
    rooms: 4,
    lifestyleRequired: 'normal',
  },
  {
    id: 'house_shophouse_market',
    status: 'approved',
    nameTH: 'ตึกแถวตลาดเก่าพร้อมห้องเช่าชั้นบน',
    nameEN: 'Old-Market Shophouse with Upper Rooms',
    housingType: 'commercial_shophouse',
    subType: 'shophouse_market',
    regionScope: 'provincial',
    purchasePriceTHB: 2900000,
    monthlyRentTHB: 14500,
    annualMaintenanceCostTHB: 20000,
    maxPetsAllowed: 2,
    rooms: 4,
    lifestyleRequired: 'normal',
  },
];

export type VehicleCategory = 'motorcycle' | 'car' | 'luxury_car' | 'boat' | 'aircraft';

export interface VehicleTemplate {
  id: string;
  status: 'approved';
  nameTH: string;
  nameEN: string;
  subType: VehicleCategory;
  conditionTier: 'new' | 'used';
  purchasePriceTHB: number;
  annualMaintenanceCostTHB: number;
  annualFuelAndTaxTHB: number;
  annualDepreciationRate: number;
  requiredLicenseCode: string;
  minDrivingSkill: number;
}

export const VEHICLE_CATALOG: readonly VehicleTemplate[] = [
  {
    id: 'veh_moto_used_commuter',
    status: 'approved',
    nameTH: 'รถจักรยานยนต์ครอบครัวมือสอง 110cc',
    nameEN: 'Used 110cc Commuter Motorcycle',
    subType: 'motorcycle',
    conditionTier: 'used',
    purchasePriceTHB: 22000,
    annualMaintenanceCostTHB: 2500,
    annualFuelAndTaxTHB: 4200,
    annualDepreciationRate: 0.08,
    requiredLicenseCode: 'LIC_MOTO',
    minDrivingSkill: 10,
  },
  {
    id: 'veh_moto_new_scooter',
    status: 'approved',
    nameTH: 'รถจักรยานยนต์ออโตเมติกป้ายแดง 125cc',
    nameEN: 'New 125cc Automatic Scooter',
    subType: 'motorcycle',
    conditionTier: 'new',
    purchasePriceTHB: 54000,
    annualMaintenanceCostTHB: 3000,
    annualFuelAndTaxTHB: 4800,
    annualDepreciationRate: 0.12,
    requiredLicenseCode: 'LIC_MOTO',
    minDrivingSkill: 15,
  },
  {
    id: 'veh_moto_bigbike',
    status: 'approved',
    nameTH: 'บิ๊กไบค์สปอร์ตทัวร์ริ่ง 650cc',
    nameEN: '650cc Sport Touring Big Bike',
    subType: 'motorcycle',
    conditionTier: 'new',
    purchasePriceTHB: 310000,
    annualMaintenanceCostTHB: 16000,
    annualFuelAndTaxTHB: 15000,
    annualDepreciationRate: 0.12,
    requiredLicenseCode: 'LIC_MOTO',
    minDrivingSkill: 45,
  },
  {
    id: 'veh_car_used_ecocar',
    status: 'approved',
    nameTH: 'รถเก๋งอีโคคาร์มือสอง',
    nameEN: 'Used Eco-Car Sedan',
    subType: 'car',
    conditionTier: 'used',
    purchasePriceTHB: 240000,
    annualMaintenanceCostTHB: 14000,
    annualFuelAndTaxTHB: 22000,
    annualDepreciationRate: 0.09,
    requiredLicenseCode: 'LIC_CAR',
    minDrivingSkill: 20,
  },
  {
    id: 'veh_car_new_ecocar',
    status: 'approved',
    nameTH: 'รถยนต์อีโคคาร์ป้ายแดง',
    nameEN: 'New Eco-Car Hatchback',
    subType: 'car',
    conditionTier: 'new',
    purchasePriceTHB: 560000,
    annualMaintenanceCostTHB: 12000,
    annualFuelAndTaxTHB: 20000,
    annualDepreciationRate: 0.14,
    requiredLicenseCode: 'LIC_CAR',
    minDrivingSkill: 20,
  },
  {
    id: 'veh_car_pickup_thai',
    status: 'approved',
    nameTH: 'รถกระบะ 4 ประตูอเนกประสงค์',
    nameEN: '4-Door Utility Pickup Truck',
    subType: 'car',
    conditionTier: 'new',
    purchasePriceTHB: 850000,
    annualMaintenanceCostTHB: 18000,
    annualFuelAndTaxTHB: 30000,
    annualDepreciationRate: 0.11,
    requiredLicenseCode: 'LIC_CAR',
    minDrivingSkill: 25,
  },
  {
    id: 'veh_car_ev_suv',
    status: 'approved',
    nameTH: 'รถยนต์ไฟฟ้า SUV รุ่นใหม่',
    nameEN: 'New Electric SUV',
    subType: 'car',
    conditionTier: 'new',
    purchasePriceTHB: 1150000,
    annualMaintenanceCostTHB: 14000,
    annualFuelAndTaxTHB: 12000,
    annualDepreciationRate: 0.15,
    requiredLicenseCode: 'LIC_CAR',
    minDrivingSkill: 25,
  },
  {
    id: 'veh_car_used_suv',
    status: 'approved',
    nameTH: 'รถยนต์อเนกประสงค์ SUV มือสอง',
    nameEN: 'Used Family SUV',
    subType: 'car',
    conditionTier: 'used',
    purchasePriceTHB: 520000,
    annualMaintenanceCostTHB: 22000,
    annualFuelAndTaxTHB: 32000,
    annualDepreciationRate: 0.1,
    requiredLicenseCode: 'LIC_CAR',
    minDrivingSkill: 25,
  },
  {
    id: 'veh_lux_used_euro',
    status: 'approved',
    nameTH: 'รถหรูยุโรปมือสองสภาพดี',
    nameEN: 'Used European Luxury Sedan',
    subType: 'luxury_car',
    conditionTier: 'used',
    purchasePriceTHB: 1450000,
    annualMaintenanceCostTHB: 55000,
    annualFuelAndTaxTHB: 45000,
    annualDepreciationRate: 0.12,
    requiredLicenseCode: 'LIC_CAR',
    minDrivingSkill: 35,
  },
  {
    id: 'veh_lux_new_sedan',
    status: 'approved',
    nameTH: 'รถซีดานหรูระดับผู้บริหาร',
    nameEN: 'New Executive Luxury Sedan',
    subType: 'luxury_car',
    conditionTier: 'new',
    purchasePriceTHB: 4200000,
    annualMaintenanceCostTHB: 85000,
    annualFuelAndTaxTHB: 55000,
    annualDepreciationRate: 0.16,
    requiredLicenseCode: 'LIC_CAR',
    minDrivingSkill: 35,
  },
  {
    id: 'veh_lux_supercar',
    status: 'approved',
    nameTH: 'ซูเปอร์คาร์สมรรถนะสูง',
    nameEN: 'High-Performance Supercar',
    subType: 'luxury_car',
    conditionTier: 'new',
    purchasePriceTHB: 18000000,
    annualMaintenanceCostTHB: 350000,
    annualFuelAndTaxTHB: 120000,
    annualDepreciationRate: 0.12,
    requiredLicenseCode: 'LIC_CAR',
    minDrivingSkill: 60,
  },
  {
    id: 'veh_boat_longtail',
    status: 'approved',
    nameTH: 'เรือหางยาวพื้นบ้าน',
    nameEN: 'Traditional Thai Longtail Boat',
    subType: 'boat',
    conditionTier: 'used',
    purchasePriceTHB: 95000,
    annualMaintenanceCostTHB: 12000,
    annualFuelAndTaxTHB: 18000,
    annualDepreciationRate: 0.08,
    requiredLicenseCode: 'LIC_BOAT',
    minDrivingSkill: 25,
  },
  {
    id: 'veh_boat_speedboat',
    status: 'approved',
    nameTH: 'เรือสปีดโบ๊ทท่องเที่ยว',
    nameEN: 'Touring Speedboat',
    subType: 'boat',
    conditionTier: 'new',
    purchasePriceTHB: 1800000,
    annualMaintenanceCostTHB: 120000,
    annualFuelAndTaxTHB: 90000,
    annualDepreciationRate: 0.12,
    requiredLicenseCode: 'LIC_BOAT',
    minDrivingSkill: 45,
  },
  {
    id: 'veh_boat_yacht',
    status: 'approved',
    nameTH: 'เรือยอชต์ส่วนตัว',
    nameEN: 'Private Motor Yacht',
    subType: 'boat',
    conditionTier: 'new',
    purchasePriceTHB: 24000000,
    annualMaintenanceCostTHB: 1200000,
    annualFuelAndTaxTHB: 350000,
    annualDepreciationRate: 0.1,
    requiredLicenseCode: 'LIC_BOAT',
    minDrivingSkill: 65,
  },
  {
    id: 'veh_aircraft_light',
    status: 'approved',
    nameTH: 'เครื่องบินเล็กส่วนบุคคล 4 ที่นั่ง',
    nameEN: '4-Seat Light Private Aircraft',
    subType: 'aircraft',
    conditionTier: 'new',
    purchasePriceTHB: 16500000,
    annualMaintenanceCostTHB: 950000,
    annualFuelAndTaxTHB: 450000,
    annualDepreciationRate: 0.08,
    requiredLicenseCode: 'LIC_PILOT_PPL',
    minDrivingSkill: 70,
  },
];

export type InsuranceType = 'health_insurance' | 'life_insurance' | 'auto_insurance' | 'property_insurance';

export interface InsurancePlanTemplate {
  id: string;
  status: 'approved';
  insuranceType: InsuranceType;
  nameTH: string;
  baseAnnualPremiumTHB: number;
  coverageRatio: number;
  maxAnnualPayoutTHB: number;
  deductibleTHB: number;
  excludesPreExisting: boolean;
}

export const INSURANCE_CATALOG: readonly InsurancePlanTemplate[] = [
  {
    id: 'ins_health_standard',
    status: 'approved',
    insuranceType: 'health_insurance',
    nameTH: 'ประกันสุขภาพภาคเอกชน (เหมาจ่าย)',
    baseAnnualPremiumTHB: 18000,
    coverageRatio: 0.85,
    maxAnnualPayoutTHB: 1500000,
    deductibleTHB: 2000,
    excludesPreExisting: true,
  },
  {
    id: 'ins_life_term',
    status: 'approved',
    insuranceType: 'life_insurance',
    nameTH: 'ประกันชีวิตคุ้มครองครอบครัว',
    baseAnnualPremiumTHB: 12000,
    coverageRatio: 1.0,
    maxAnnualPayoutTHB: 2000000,
    deductibleTHB: 0,
    excludesPreExisting: false,
  },
  {
    id: 'ins_auto_class1',
    status: 'approved',
    insuranceType: 'auto_insurance',
    nameTH: 'ประกันภัยรถยนต์ชั้น 1 + พ.ร.บ.',
    baseAnnualPremiumTHB: 16500,
    coverageRatio: 0.9,
    maxAnnualPayoutTHB: 1000000,
    deductibleTHB: 3000,
    excludesPreExisting: false,
  },
  {
    id: 'ins_property_fire_flood',
    status: 'approved',
    insuranceType: 'property_insurance',
    nameTH: 'ประกันอัคคีภัยและภัยธรรมชาติที่อยู่อาศัย',
    baseAnnualPremiumTHB: 4500,
    coverageRatio: 0.85,
    maxAnnualPayoutTHB: 3000000,
    deductibleTHB: 5000,
    excludesPreExisting: false,
  },
];

export interface LoanProductTemplate {
  id: string;
  status: 'approved';
  liabilityType: Liability['liabilityType'];
  nameTH: string;
  lenderNameTH: string;
  annualInterestRate: number;
  maxLtvRatio: number;
  minCreditScore: number;
  minTermMonths: number;
  maxTermMonths: number;
  isFormal: boolean;
}

export const LOAN_PRODUCT_CATALOG: readonly LoanProductTemplate[] = [
  {
    id: 'loan_mortgage_home',
    status: 'approved',
    liabilityType: 'mortgage',
    nameTH: 'สินเชื่อเคหะเพื่อที่อยู่อาศัย',
    lenderNameTH: 'ธนาคารอาคารสงเคราะห์ (จำลอง)',
    annualInterestRate: 0.045,
    maxLtvRatio: 0.85,
    minCreditScore: 600,
    minTermMonths: 120,
    maxTermMonths: 360,
    isFormal: true,
  },
  {
    id: 'loan_auto_hire',
    status: 'approved',
    liabilityType: 'auto_loan',
    nameTH: 'สินเชื่อเช่าซื้อยานพาหนะ',
    lenderNameTH: 'ลีสซิ่งไทยพาณิชย์ (จำลอง)',
    annualInterestRate: 0.06,
    maxLtvRatio: 0.8,
    minCreditScore: 580,
    minTermMonths: 36,
    maxTermMonths: 84,
    isFormal: true,
  },
  {
    id: 'loan_slf_education',
    status: 'approved',
    liabilityType: 'student_loan_slf',
    nameTH: 'กองทุนเงินให้กู้ยืมเพื่อการศึกษา (กยศ.)',
    lenderNameTH: 'กองทุน กยศ. (จำลอง)',
    annualInterestRate: 0.01,
    maxLtvRatio: 1.0,
    minCreditScore: 300,
    minTermMonths: 60,
    maxTermMonths: 180,
    isFormal: true,
  },
  {
    id: 'loan_personal_bank',
    status: 'approved',
    liabilityType: 'personal_loan',
    nameTH: 'สินเชื่อส่วนบุคคลในระบบ',
    lenderNameTH: 'ธนาคารพาณิชย์ไทย (จำลอง)',
    annualInterestRate: 0.18,
    maxLtvRatio: 1.0,
    minCreditScore: 580,
    minTermMonths: 12,
    maxTermMonths: 60,
    isFormal: true,
  },
  {
    id: 'loan_credit_card',
    status: 'approved',
    liabilityType: 'credit_card',
    nameTH: 'วงเงินบัตรเครดิต',
    lenderNameTH: 'บัตรเครดิตธนาคาร (จำลอง)',
    annualInterestRate: 0.16,
    maxLtvRatio: 1.0,
    minCreditScore: 600,
    minTermMonths: 12,
    maxTermMonths: 36,
    isFormal: true,
  },
  {
    id: 'loan_informal_high_rate',
    status: 'approved',
    liabilityType: 'informal_loan',
    nameTH: 'เงินกู้นอกระบบดอกเบี้ยสูง',
    lenderNameTH: 'เจ้าหนี้นอกระบบ',
    annualInterestRate: 0.6,
    maxLtvRatio: 1.0,
    minCreditScore: 300,
    minTermMonths: 6,
    maxTermMonths: 24,
    isFormal: false,
  },
];

export interface WelfareProgramSpec {
  id: string;
  code: string;
  nameTH: string;
  descriptionTH: string;
  isSimulated: boolean;
}

export const THAI_WELFARE_PROGRAMS: readonly WelfareProgramSpec[] = [
  {
    id: 'welfare_universal_gold_card',
    code: 'universal_gold_card',
    nameTH: 'สิทธิหลักประกันสุขภาพแห่งชาติ (บัตรทอง 30 บาท)',
    descriptionTH: 'คุ้มครองการรักษาพยาบาลสำหรับผู้มีสัญชาติไทยที่ไม่มีสิทธิประกันสังคมหรือสวัสดิการข้าราชการ',
    isSimulated: true,
  },
  {
    id: 'welfare_social_security',
    code: 'social_security',
    nameTH: 'สิทธิประกันสังคม (มาตรา 33/39/40)',
    descriptionTH: 'คุ้มครองค่ารักษาพยาบาล กรณีว่างงาน และบำเหน็จ/บำนาญชราภาพสำหรับผู้ประกันตน',
    isSimulated: true,
  },
  {
    id: 'welfare_unemployment_benefit',
    code: 'unemployment_benefit',
    nameTH: 'เงินทดแทนกรณีว่างงาน',
    descriptionTH: 'จ่ายเงินทดแทน 30%-50% ของฐานค่าจ้างสูงสุด 15,000 บาท เป็นเวลา 3-6 เดือน',
    isSimulated: true,
  },
  {
    id: 'welfare_child_support_grant',
    code: 'child_support_grant',
    nameTH: 'เงินอุดหนุนเพื่อการเลี้ยงดูเด็กแรกเกิด',
    descriptionTH: 'อุดหนุน 600 บาท/เดือน สำหรับครัวเรือนรายได้น้อยที่มีบุตรอายุ 0-6 ปี',
    isSimulated: true,
  },
  {
    id: 'welfare_elderly_allowance',
    code: 'elderly_allowance',
    nameTH: 'เบี้ยยังชีพผู้สูงอายุ',
    descriptionTH: 'อุดหนุนรายเดือนแบบขั้นบันได 600-1,000 บาท/เดือน สำหรับพลเมืองไทยอายุ 60 ปีขึ้นไปที่ไม่มีบำนาญประจำ',
    isSimulated: true,
  },
  {
    id: 'welfare_disability_allowance',
    code: 'disability_allowance',
    nameTH: 'เบี้ยความพิการและสิ่งอำนวยความสะดวก',
    descriptionTH: 'อุดหนุน 800-1,000 บาท/เดือน พร้อมสิทธิสนับสนุนสิ่งอำนวยความสะดวก',
    isSimulated: true,
  },
  {
    id: 'welfare_student_loan_slf',
    code: 'student_loan_slf',
    nameTH: 'กองทุนเงินให้กู้ยืมเพื่อการศึกษา (กยศ.) / ทุนเสมอภาค',
    descriptionTH: 'สนับสนุนค่าเล่าเรียนและค่าครองชีพสำหรับนักเรียนนักศึกษาที่เข้าเกณฑ์',
    isSimulated: true,
  },
  {
    id: 'welfare_old_age_pension',
    code: 'old_age_pension',
    nameTH: 'บำนาญชราภาพ / บำนาญข้าราชการ',
    descriptionTH: 'จ่ายเงินบำนาญรายเดือนเมื่อเกษียณอายุตามอายุงานและเงินสมทบ',
    isSimulated: true,
  },
];

export const DEFAULT_SIMULATED_THAI_PIT_BRACKETS: RuleSet['taxRules']['brackets'] = [
  { minAssessableTHB: 0, maxAssessableTHB: 150000, marginalRate: 0 },
  { minAssessableTHB: 150000, maxAssessableTHB: 300000, marginalRate: 0.05 },
  { minAssessableTHB: 300000, maxAssessableTHB: 500000, marginalRate: 0.1 },
  { minAssessableTHB: 500000, maxAssessableTHB: 750000, marginalRate: 0.15 },
  { minAssessableTHB: 750000, maxAssessableTHB: 1000000, marginalRate: 0.2 },
  { minAssessableTHB: 1000000, maxAssessableTHB: 2000000, marginalRate: 0.25 },
  { minAssessableTHB: 2000000, maxAssessableTHB: 5000000, marginalRate: 0.3 },
  { minAssessableTHB: 5000000, maxAssessableTHB: null, marginalRate: 0.35 },
];

export const HOUSING_BY_ID: ReadonlyMap<string, HousingTemplate> = new Map(
  HOUSING_CATALOG.map((h) => [h.id, h]),
);
export const VEHICLE_BY_ID: ReadonlyMap<string, VehicleTemplate> = new Map(
  VEHICLE_CATALOG.map((v) => [v.id, v]),
);
export const INSURANCE_BY_TYPE: ReadonlyMap<InsuranceType, InsurancePlanTemplate> = new Map(
  INSURANCE_CATALOG.map((i) => [i.insuranceType, i]),
);
export const LOAN_BY_TYPE: ReadonlyMap<Liability['liabilityType'], LoanProductTemplate> = new Map(
  LOAN_PRODUCT_CATALOG.map((l) => [l.liabilityType, l]),
);

export type AssetOwnershipCheck = Pick<Asset, 'id' | 'assetType' | 'subType' | 'status'>;
