import { z } from 'zod';
import {
  HospitalTierSchema,
  NonEmptyIdSchema,
  NonNegativeTHBSchema,
  ProbabilitySchema,
  SchemaVersionSchema,
  StatScoreSchema,
  THBAmountSchema,
  YearMonthSchema,
} from './primitives.ts';

export const HealthConditionSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['latent_undiagnosed', 'symptomatic_unverified', 'diagnosed', 'in_remission', 'cured']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  conditionCode: z.string().min(1),
  nameTH: z.string().min(1),
  category: z.enum(['acute_infection', 'chronic_physical', 'injury', 'mental_health', 'addiction', 'genetic']),
  severity: StatScoreSchema,
  isDiagnosedByDoctor: z.boolean(),
  annualMortalityHazardDelta: ProbabilitySchema,
  annualHealthDrain: z.number().min(0),
  activeTreatmentId: NonEmptyIdSchema.nullable().optional(),
});
export type HealthCondition = z.infer<typeof HealthConditionSchema>;

export const TreatmentSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['active', 'completed', 'discontinued']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  conditionId: NonEmptyIdSchema,
  hospitalTier: HospitalTierSchema,
  nameTH: z.string().min(1),
  annualCostTHB: NonNegativeTHBSchema,
  coveredByWelfareOrInsuranceTHB: NonNegativeTHBSchema,
  efficacyProbability: ProbabilitySchema,
  sideEffectProbability: ProbabilitySchema,
});
export type Treatment = z.infer<typeof TreatmentSchema>;

export const AssetSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['owned', 'mortgaged', 'listed_for_sale', 'sold', 'repossessed', 'destroyed']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  assetType: z.enum(['real_estate', 'vehicle', 'investment_holding', 'collectible', 'equipment']),
  subType: z.string().min(1),
  nameTH: z.string().min(1),
  locationId: NonEmptyIdSchema.nullable().optional(),
  purchasePriceTHB: NonNegativeTHBSchema,
  currentMarketValueTHB: NonNegativeTHBSchema,
  annualMaintenanceCostTHB: NonNegativeTHBSchema,
  isRentedOut: z.boolean().default(false),
  monthlyRentalIncomeTHB: NonNegativeTHBSchema.default(0),
  linkedLiabilityId: NonEmptyIdSchema.nullable().optional(),
});
export type Asset = z.infer<typeof AssetSchema>;

export const LiabilitySchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['active', 'paid_off', 'defaulted', 'restructured', 'discharged_bankruptcy']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  liabilityType: z.enum([
    'mortgage',
    'auto_loan',
    'student_loan_slf',
    'personal_loan',
    'credit_card',
    'informal_loan',
    'tenant_security_deposit',
    'court_fine_or_restitution',
  ]),
  lenderNameTH: z.string().min(1),
  principalTHB: NonNegativeTHBSchema,
  remainingBalanceTHB: NonNegativeTHBSchema,
  annualInterestRate: z.number().min(0).max(2.0),
  monthlyPaymentTHB: NonNegativeTHBSchema,
  missedPaymentsCount: z.number().int().min(0),
});
export type Liability = z.infer<typeof LiabilitySchema>;

export const LedgerEntrySchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['posted', 'reversed']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  yearCE: z.number().int(),
  subMonth: z.number().int().min(1).max(12),
  accountScope: z.enum(['personal_cash', 'bank_deposit', 'investment', 'business_cash', 'club_or_public']),
  direction: z.enum(['inflow', 'outflow']),
  category: z.string().min(1),
  amountTHB: NonNegativeTHBSchema,
  balanceAfterTHB: THBAmountSchema,
  descriptionTH: z.string().min(1),
  transactionId: NonEmptyIdSchema,
});
export type LedgerEntry = z.infer<typeof LedgerEntrySchema>;

export const BusinessSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['active', 'suspended', 'bankrupt', 'sold', 'closed']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  nameTH: z.string().min(1),
  sector: z.enum([
    'retail_food',
    'tech_software',
    'manufacturing',
    'farming_agri',
    'museum_gallery',
    'zoo_conservation',
    'services_hospitality',
  ]),
  locationId: NonEmptyIdSchema,
  corporateCashTHB: THBAmountSchema,
  valuationTHB: NonNegativeTHBSchema,
  employeeCount: z.number().int().min(0),
  productionCapacityUnits: z.number().min(0),
  reputationScore: StatScoreSchema,
  lastYearRevenueTHB: NonNegativeTHBSchema,
  lastYearNetProfitTHB: THBAmountSchema,
});
export type Business = z.infer<typeof BusinessSchema>;

export const ProductSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['active', 'discontinued']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  businessId: NonEmptyIdSchema,
  nameTH: z.string().min(1),
  unitPriceTHB: NonNegativeTHBSchema,
  unitCostTHB: NonNegativeTHBSchema,
  inventoryUnits: z.number().int().min(0),
  qualityScore: StatScoreSchema,
});
export type Product = z.infer<typeof ProductSchema>;

export const PetSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['alive', 'deceased', 'rehomed']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  nameTH: z.string().min(1),
  species: z.enum(['dog', 'cat', 'bird', 'fish', 'exotic', 'farm_livestock', 'zoo_animal']),
  ageYears: z.number().int().min(0),
  health: StatScoreSchema,
  happiness: StatScoreSchema,
  annualCareCostTHB: NonNegativeTHBSchema,
});
export type Pet = z.infer<typeof PetSchema>;

export const LegalCaseSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum([
    'investigation',
    'charged_or_filed',
    'trial',
    'convicted_or_liable',
    'acquitted',
    'appealed',
    'serving_sentence',
    'paroled',
    'closed',
  ]),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  caseCategory: z.enum(['criminal', 'civil_family', 'civil_labor', 'civil_contract', 'civil_tort', 'civil_property', 'civil_defamation']),
  titleTH: z.string().min(1),
  fineOrDamagesTHB: NonNegativeTHBSchema,
  sentenceMonths: z.number().int().min(0),
  monthsServed: z.number().int().min(0),
});
export type LegalCase = z.infer<typeof LegalCaseSchema>;

export const WillRecordSchema = z.object({
  id: NonEmptyIdSchema,
  writtenYearCE: z.number().int(),
  beneficiaryShares: z.record(ProbabilitySchema),
  charityShare: ProbabilitySchema,
});
export type WillRecord = z.infer<typeof WillRecordSchema>;

export const EstateSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['pending_probate', 'settled']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  deceasedPersonId: NonEmptyIdSchema,
  grossAssetsTHB: NonNegativeTHBSchema,
  settledDebtsTHB: NonNegativeTHBSchema,
  netDistributableTHB: NonNegativeTHBSchema,
  heirDistributions: z.record(NonNegativeTHBSchema),
  willUsed: WillRecordSchema.nullable(),
});
export type Estate = z.infer<typeof EstateSchema>;
