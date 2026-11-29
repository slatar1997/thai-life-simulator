import { z } from 'zod';
import {
  CareerGroupIdSchema,
  DatasetStatus,
  EducationLevelSchema,
  GameModeSchema,
  NonEmptyIdSchema,
  NonNegativeTHBSchema,
  SchemaVersionSchema,
  THBAmountSchema,
  YearMonthSchema,
} from './primitives.ts';
import { HouseholdSchema, PersonSchema, RelationshipSchema, SkillSchema } from './people.ts';
import { CalendarSchema, LocationSchema, MarketSchema, RuleSetSchema } from './world.ts';
import { ActivitySchema, CredentialSchema, EducationProgramSchema } from './education.ts';
import {
  ApplicationSchema,
  EmployerSchema,
  EmploymentContractSchema,
  OccupationSchema,
  RankSchema,
  VacancySchema,
  WorkProjectSchema,
} from './career.ts';
import {
  AssetSchema,
  BusinessSchema,
  EstateSchema,
  HealthConditionSchema,
  LedgerEntrySchema,
  LegalCaseSchema,
  LiabilitySchema,
  PetSchema,
  ProductSchema,
  TreatmentSchema,
  WillRecordSchema,
} from './financeHealthLaw.ts';
import {
  AchievementSchema,
  AIGenerationRecordSchema,
  EffectDescriptor,
  EventChainSchema,
  EventInstanceSchema,
  EventTemplateSchema,
  MemorySchema,
  RNGRecordSchema,
} from './eventsAndMeta.ts';

export const TurnPhaseSchema = z.enum([
  'locked_init',
  'building_subperiods',
  'running_submonths',
  'queueing_events',
  'awaiting_ai',
  'awaiting_event_choice',
  'processing_choice',
  'evaluating_mortality',
  'summarizing',
]);
export type TurnPhase = z.infer<typeof TurnPhaseSchema>;

export const TurnLockStateSchema = z.object({
  turnId: NonEmptyIdSchema,
  targetYearCE: z.number().int(),
  phase: TurnPhaseSchema,
  completedSubMonth: z.number().int().min(0).max(12),
  completedModuleSteps: z.array(z.string()),
  activeEventInstanceId: NonEmptyIdSchema.nullable(),
  queuedEventInstanceIds: z.array(NonEmptyIdSchema),
  recoveredViaOfflineFallback: z.boolean().optional(),
  startedAtISO: z.string(),
});
export type TurnLockState = z.infer<typeof TurnLockStateSchema>;

export const LifeLogEntrySchema = z.object({
  id: NonEmptyIdSchema,
  yearCE: z.number().int(),
  subMonth: z.number().int().min(1).max(12),
  age: z.number().int().min(0),
  category: z.string().min(1),
  textTH: z.string().min(1),
});
export type LifeLogEntry = z.infer<typeof LifeLogEntrySchema>;

export const GameStateSchema = z.object({
  meta: z.object({
    schemaVersion: z.number().int().min(1),
    saveId: NonEmptyIdSchema,
    lifeSeed: z.string().min(1),
    mode: GameModeSchema,
    creationMethod: z
      .enum(['random', 'custom_identity', 'preset_scenario', 'sandbox_custom', 'challenge_rules'])
      .default('random'),
    scenarioId: z.string().nullable().optional(),
    challengeId: z.string().nullable().optional(),
    challengeCompleted: z.boolean().optional(),
    fantasyEnabled: z.boolean(),
    outdoorEnabled: z.boolean(),
    isSandboxTagged: z.boolean().default(false),
    timeRewindUsed: z.boolean().default(false),
    rewoundFromSnapshotId: NonEmptyIdSchema.nullable().optional(),
    calendarYearCE: z.number().int().min(1850).max(2500),
    subMonth: z.number().int().min(1).max(12),
    remainingTimePoints: z.number().int().min(0).max(24),
    generationIndex: z.number().int().min(1),
    turnLock: TurnLockStateSchema.nullable(),
    migrationNotes: z.array(z.string()).optional(),
  }),
  protagonistId: NonEmptyIdSchema,
  people: z.record(PersonSchema),
  households: z.record(HouseholdSchema),
  relationships: z.record(RelationshipSchema),
  skills: z.record(SkillSchema).default({}),
  calendar: CalendarSchema.optional(),
  education: z.object({
    enrolledProgramIds: z.array(NonEmptyIdSchema),
    credentialIds: z.array(NonEmptyIdSchema),
    credentials: z.record(CredentialSchema).default({}),
    currentGPA: z.number().min(0).max(4).nullable(),
    studentLoanBalanceTHB: NonNegativeTHBSchema,
    clubIds: z.array(NonEmptyIdSchema),
    medicalResidency: z.object({
      specialtyId: NonEmptyIdSchema,
      institutionId: NonEmptyIdSchema,
      yearsCompleted: z.number().int().nonnegative(),
      lastTrainingYearCE: z.number().int(),
    }).nullable().optional(),
  }),
  career: z.object({
    contracts: z.record(EmploymentContractSchema).default({}),
    applications: z.record(ApplicationSchema).default({}),
    vacancies: z.record(VacancySchema).default({}),
    employers: z.record(EmployerSchema).default({}),
    workProjects: z.record(WorkProjectSchema).default({}),
    civilServiceStatus: z.string().nullable().optional(),
    conscriptionStatus: z.string().nullable().optional(),
    licenseCredentialIds: z.array(NonEmptyIdSchema).default([]),
    specialCareerData: z.record(z.unknown()).default({}),
  }),
  finance: z.object({
    cashTHB: THBAmountSchema,
    bankBalanceTHB: THBAmountSchema,
    creditScore: z.number().min(300).max(900).default(650),
    assets: z.record(AssetSchema).default({}),
    liabilities: z.record(LiabilitySchema).default({}),
    ledger: z.array(LedgerEntrySchema).default([]),
    isBankrupt: z.boolean().default(false),
    welfareFlags: z.array(z.string()).default([]),
  }),
  ventures: z.object({
    businesses: z.record(BusinessSchema).default({}),
    products: z.record(ProductSchema).default({}),
    pets: z.record(PetSchema).default({}),
    rentalLeaseIds: z.array(NonEmptyIdSchema).default([]),
    farmPlots: z.array(z.record(z.unknown())).default([]),
    museums: z.array(z.record(z.unknown())).default([]),
    zoos: z.array(z.record(z.unknown())).default([]),
  }),
  health: z.object({
    conditions: z.record(HealthConditionSchema).default({}),
    treatments: z.record(TreatmentSchema).default({}),
    mentalHealthScore: z.number().min(0).max(100).default(75),
    addictions: z.array(z.string()).default([]),
    hospitalTier: z.string().default('universal_gold_card'),
  }),
  law: z.object({
    cases: z.record(LegalCaseSchema).default({}),
    criminalRecordCodes: z.array(z.string()).default([]),
    isIncarcerated: z.boolean().default(false),
    paroleActive: z.boolean().default(false),
  }),
  world: z.object({
    currentLocationId: NonEmptyIdSchema,
    ruleSetId: NonEmptyIdSchema,
    market: MarketSchema.nullable().optional(),
    flags: z.record(z.unknown()).default({}),
  }),
  events: z.object({
    instances: z.record(EventInstanceSchema).default({}),
    chains: z.record(EventChainSchema).default({}),
    cooldownsByTemplateId: z.record(z.number().int()).default({}),
    memories: z.array(MemorySchema).default([]),
    appliedTransactionIds: z.array(NonEmptyIdSchema).default([]),
    rngRecords: z.array(RNGRecordSchema).default([]),
    rngCursors: z.record(z.number().int().min(0)).default({}),
    aiRecords: z.array(AIGenerationRecordSchema).default([]),
    annualActivityCounts: z.record(z.number().int().min(0)).default({}),
  }),
  dynasty: z.object({
    deceasedAncestorIds: z.array(NonEmptyIdSchema).default([]),
    wills: z.record(WillRecordSchema).default({}),
    estates: z.record(EstateSchema).default({}),
    unlockedAchievementIds: z.array(NonEmptyIdSchema).default([]),
    ribbonIds: z.array(NonEmptyIdSchema).default([]),
    compendiumIds: z.array(NonEmptyIdSchema).default([]),
    lifeLog: z.array(LifeLogEntrySchema).default([]),
  }),
});
export type GameState = z.infer<typeof GameStateSchema>;

export const SaveSnapshotSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['active', 'archived']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  snapshotId: NonEmptyIdSchema,
  slotId: NonEmptyIdSchema,
  lifeId: NonEmptyIdSchema,
  reason: z.enum(['pre_turn', 'milestone', 'pre_migration', 'manual_rewind_point']),
  calendarYearCE: z.number().int(),
  protagonistAge: z.number().int().min(0),
  labelThai: z.string().min(1),
  createdAtISO: z.string(),
  state: GameStateSchema,
});
export type SaveSnapshot = z.infer<typeof SaveSnapshotSchema>;

export interface TurnContext {
  yearCE: number;
  subMonth?: number;
  turnId: string;
  ruleSetId: string;
}

export interface PlayerActionRequest {
  actionId: string;
  domain: string;
  timePointsCost: number;
  payload?: Record<string, unknown>;
}

export interface ActionExecutionResult {
  ok: boolean;
  state: GameState;
  errorCode?: string;
  messageTH?: string;
  appliedEffects?: EffectDescriptor[];
}

export interface ValidationIssue {
  code: string;
  severity: 'error' | 'warning';
  messageTH: string;
  path?: string;
}

export interface SimulationModule {
  id: string;
  onSubMonthTick?(state: GameState, ctx: TurnContext, month: number): GameState;
  onYearEnd?(state: GameState, ctx: TurnContext): GameState;
  executePlayerAction?(
    state: GameState,
    action: PlayerActionRequest,
    ctx: TurnContext,
  ): ActionExecutionResult;
  validateInvariants?(state: GameState): ValidationIssue[];
}

export const CANONICAL_ENTITY_SCHEMAS = {
  Person: PersonSchema,
  Household: HouseholdSchema,
  Relationship: RelationshipSchema,
  Location: LocationSchema,
  Calendar: CalendarSchema,
  RuleSet: RuleSetSchema,
  EducationProgram: EducationProgramSchema,
  Credential: CredentialSchema,
  Occupation: OccupationSchema,
  Rank: RankSchema,
  Employer: EmployerSchema,
  Vacancy: VacancySchema,
  Application: ApplicationSchema,
  EmploymentContract: EmploymentContractSchema,
  WorkProject: WorkProjectSchema,
  Skill: SkillSchema,
  Activity: ActivitySchema,
  HealthCondition: HealthConditionSchema,
  Treatment: TreatmentSchema,
  Asset: AssetSchema,
  Liability: LiabilitySchema,
  LedgerEntry: LedgerEntrySchema,
  Business: BusinessSchema,
  Product: ProductSchema,
  Market: MarketSchema,
  Pet: PetSchema,
  LegalCase: LegalCaseSchema,
  Estate: EstateSchema,
  EventTemplate: EventTemplateSchema,
  EventInstance: EventInstanceSchema,
  EventChain: EventChainSchema,
  Memory: MemorySchema,
  Achievement: AchievementSchema,
  SaveSnapshot: SaveSnapshotSchema,
  RNGRecord: RNGRecordSchema,
  AIGenerationRecord: AIGenerationRecordSchema,
} as const;

export function isCatalogRecordApproved(
  record: { status: DatasetStatus; effectiveStartYear?: number; effectiveEndYear?: number | null },
  yearCE?: number,
): boolean {
  if (record.status !== 'approved') return false;
  if (yearCE !== undefined) {
    if (record.effectiveStartYear !== undefined && yearCE < record.effectiveStartYear) {
      return false;
    }
    if (record.effectiveEndYear !== undefined && record.effectiveEndYear !== null && yearCE > record.effectiveEndYear) {
      return false;
    }
  }
  return true;
}

export type { CareerGroupIdSchema, EducationLevelSchema };
