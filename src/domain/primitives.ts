import { z } from 'zod';

export const BUDDHIST_ERA_OFFSET = 543;

export const NonEmptyIdSchema = z.string().min(1).max(128);
export type NonEmptyId = z.infer<typeof NonEmptyIdSchema>;

export const SchemaVersionSchema = z.number().int().min(1).default(1);

export const DatasetStatusSchema = z.enum(['draft', 'reviewed', 'approved', 'retired']);
export type DatasetStatus = z.infer<typeof DatasetStatusSchema>;

export const SourceVerificationSchema = z.object({
  isSimulated: z.boolean().default(true),
  sourceName: z.string().optional(),
  verifiedDateISO: z.string().optional(),
  notesTH: z.string().optional(),
});
export type SourceVerification = z.infer<typeof SourceVerificationSchema>;

export const YearMonthSchema = z.object({
  year: z.number().int().min(1850).max(2500),
  subMonth: z.number().int().min(1).max(12),
});
export type YearMonth = z.infer<typeof YearMonthSchema>;

export function toBuddhistEraYear(ceYear: number): number {
  return ceYear + BUDDHIST_ERA_OFFSET;
}

export function fromBuddhistEraYear(beYear: number): number {
  return beYear - BUDDHIST_ERA_OFFSET;
}

export const StatScoreSchema = z.number().min(0).max(100);
export type StatScore = z.infer<typeof StatScoreSchema>;

export function clampStat(n: number, min = 0, max = 100): number {
  if (Number.isNaN(n)) return min;
  const clamped = Math.max(min, Math.min(max, n));
  return Math.round(clamped * 100) / 100;
}

export const ProbabilitySchema = z.number().min(0).max(1);
export type Probability = z.infer<typeof ProbabilitySchema>;

export const PercentProbabilitySchema = z.number().min(0).max(100);
export type PercentProbability = z.infer<typeof PercentProbabilitySchema>;

export const THBAmountSchema = z.number().finite();
export const NonNegativeTHBSchema = z.number().finite().min(0);

export function roundTHB(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100) / 100;
}

export function roundWholeTHB(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount);
}

export const LifeStageSchema = z.enum(['infant', 'child', 'teen', 'adult', 'senior']);
export type LifeStage = z.infer<typeof LifeStageSchema>;

export function getLifeStageFromAge(age: number): LifeStage {
  const safeAge = Math.max(0, Math.floor(age));
  if (safeAge <= 2) return 'infant';
  if (safeAge <= 11) return 'child';
  if (safeAge <= 17) return 'teen';
  if (safeAge <= 59) return 'adult';
  return 'senior';
}

export const GameModeSchema = z.enum(['normal', 'scenario', 'sandbox', 'challenge']);
export type GameMode = z.infer<typeof GameModeSchema>;

export const RNGStreamNameSchema = z.enum([
  'character',
  'world',
  'npc',
  'event',
  'outcome',
  'health',
  'finance',
  'rare',
]);
export type RNGStreamName = z.infer<typeof RNGStreamNameSchema>;

export const CareerGroupIdSchema = z.enum([
  'C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10',
  'C11', 'C12', 'C13', 'C14', 'C15', 'C16', 'C17', 'C18', 'C19', 'C20',
  'C21', 'C22', 'C23', 'C24', 'C25', 'C26', 'C27', 'C28', 'C29',
]);
export type CareerGroupId = z.infer<typeof CareerGroupIdSchema>;

export const SalaryBaseTierSchema = z.enum(['E1', 'E2', 'E3', 'E4', 'S']);
export type SalaryBaseTier = z.infer<typeof SalaryBaseTierSchema>;

export const DEFAULT_SALARY_BANDS_THB: Record<'E1' | 'E2' | 'E3' | 'E4', { min: number; max: number }> = {
  E1: { min: 10000, max: 16000 },
  E2: { min: 14000, max: 25000 },
  E3: { min: 20000, max: 40000 },
  E4: { min: 30000, max: 70000 },
};

export const DEFAULT_RANK_MULTIPLIERS = {
  intern: 0.75,
  entry: 1.0,
  skilled: 1.35,
  senior: 1.8,
  executive: 2.5,
} as const;

export const EmploymentStatusSchema = z.enum([
  'not_in_labor_force',
  'student',
  'job_seeking',
  'probation',
  'employed',
  'temporary_worker',
  'freelance',
  'business_owner',
  'on_leave',
  'suspended',
  'terminated',
  'retired',
  'returned_post_retirement',
]);
export type EmploymentStatus = z.infer<typeof EmploymentStatusSchema>;

export const WealthTierSchema = z.enum([
  'destitute',
  'low_income',
  'working_class',
  'middle_class',
  'upper_middle',
  'wealthy',
  'ultra_wealthy',
]);
export type WealthTier = z.infer<typeof WealthTierSchema>;

export const LifestyleTierSchema = z.enum(['frugal', 'normal', 'lavish']);
export type LifestyleTier = z.infer<typeof LifestyleTierSchema>;

export const SkillCodeSchema = z.enum([
  'language',
  'computing',
  'music',
  'sports',
  'cooking',
  'communication',
  'driving',
  'management',
  'calculation',
  'service',
  'sales_negotiation',
  'accounting_finance',
  'engineering_design',
  'craft_trades',
  'machinery_qc',
  'medical_care',
  'teaching_academics',
  'science_research',
  'law_justice',
  'public_admin',
  'tactical_rescue',
  'aviation_marine',
  'farming_agri',
  'hospitality_tourism',
  'creative_media',
  'acting_performance',
  'digital_creator',
  'beauty_wellness',
  'animal_conservation',
  'cultural_community',
]);
export type SkillCode = z.infer<typeof SkillCodeSchema>;

export const EducationLevelSchema = z.enum([
  'preschool',
  'primary',
  'lower_secondary',
  'upper_secondary',
  'vocational_cert_pwc',
  'vocational_diploma_pws',
  'bachelor',
  'master',
  'doctorate',
  'non_formal_nfe',
]);
export type EducationLevel = z.infer<typeof EducationLevelSchema>;

export const EducationMajorIdSchema = z.enum([
  'general',
  'science_math',
  'arts_language',
  'computer_science',
  'information_technology',
  'engineering',
  'business_admin',
  'accounting',
  'law',
  'political_science',
  'education_teaching',
  'medicine',
  'veterinary_medicine',
  'dentistry',
  'pharmacy',
  'nursing',
  'public_health',
  'allied_health',
  'communication_media',
  'fine_applied_arts',
  'architecture',
  'agriculture_fisheries',
  'natural_sciences',
  'foreign_languages',
  'hospitality_culinary',
  'industrial_trades',
]);
export type EducationMajorId = z.infer<typeof EducationMajorIdSchema>;

export const ContractKindSchema = z.enum([
  'full_time_permanent',
  'fixed_term',
  'civil_service_appointed',
  'military_service',
  'part_time_hourly_or_shift',
  'daily_casual',
  'freelance_deliverable',
  'pro_sports_season',
  'entertainment_agency_or_label',
  'elected_public_term',
  'monastic_ordination',
]);
export type ContractKind = z.infer<typeof ContractKindSchema>;

export const WorkplaceActionTypeSchema = z.enum([
  'work_hard',
  'ease_off',
  'request_overtime',
  'develop_skill',
  'request_promotion',
  'request_raise',
  'request_transfer',
  'take_leave',
  'report_misconduct',
  'network_coworkers',
  'resign',
]);
export type WorkplaceActionType = z.infer<typeof WorkplaceActionTypeSchema>;

export const SpecialCareerModuleIdSchema = z.enum([
  'civil_service_track',
  'military_and_conscription',
  'police_and_rescue',
  'regulated_medical',
  'regulated_legal',
  'regulated_aviation',
  'regulated_teaching',
  'music_and_producing',
  'acting_modeling_directing',
  'pro_sports_and_club_mgr',
  'motorsports',
  'astronaut_high_science',
  'intelligence_and_politics',
  'creator_and_freelance',
  'monkhood_and_commune',
  'executive_and_venture',
]);
export type SpecialCareerModuleId = z.infer<typeof SpecialCareerModuleIdSchema>;

export const HospitalTierSchema = z.enum([
  'universal_gold_card',
  'social_security',
  'private_hospital',
  'abroad_specialist',
  'prison_infirmary',
]);
export type HospitalTier = z.infer<typeof HospitalTierSchema>;

export const RelationshipRoleSchema = z.enum([
  'biological_parent',
  'adoptive_parent',
  'step_parent',
  'guardian',
  'child',
  'sibling',
  'grandparent',
  'grandchild',
  'extended_relative',
  'friend',
  'best_friend',
  'classmate',
  'teacher',
  'student',
  'coworker',
  'supervisor',
  'subordinate',
  'client',
  'neighbor',
  'rival',
  'landlord',
  'tenant',
  'talking_stage',
  'dating',
  'partner',
  'cohabiting_partner',
  'fiance',
  'spouse',
  'ex_partner',
  'ex_spouse',
  'co_parent',
]);
export type RelationshipRole = z.infer<typeof RelationshipRoleSchema>;

export const MinigameTypeSchema = z.enum([
  'exam_memory_quiz',
  'work_precision_timing',
  'driving_hazard_reflex',
  'business_allocation_puzzle',
  'farming_weather_harvest',
  'sports_rhythm_timing',
  'music_melody_pattern',
  'debate_negotiation_logic',
  'escape_stealth_pattern',
]);
export type MinigameType = z.infer<typeof MinigameTypeSchema>;
