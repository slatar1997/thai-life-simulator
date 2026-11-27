import { z } from 'zod';
import {
  DatasetStatusSchema,
  LifeStageSchema,
  MinigameTypeSchema,
  NonEmptyIdSchema,
  ProbabilitySchema,
  RNGStreamNameSchema,
  SchemaVersionSchema,
  SourceVerificationSchema,
  StatScoreSchema,
  YearMonthSchema,
} from './primitives.ts';

export const EffectDomainSchema = z.enum([
  'stat',
  'skill',
  'finance',
  'relationship',
  'education',
  'career',
  'health',
  'law',
  'world_flag',
]);
export type EffectDomain = z.infer<typeof EffectDomainSchema>;

export const EffectDescriptorSchema = z.object({
  domain: EffectDomainSchema,
  op: z.string().min(1),
  targetId: z.string().optional(),
  amount: z.number().finite().optional(),
  payload: z.record(z.unknown()).optional(),
  delayYears: z.number().int().min(0).optional(),
  delayMonths: z.number().int().min(0).optional(),
});
export type EffectDescriptor = z.infer<typeof EffectDescriptorSchema>;

export const EventOutcomeSchema = z.object({
  id: NonEmptyIdSchema,
  tier: z.enum(['critical_success', 'success', 'partial_success', 'failure']).default('success'),
  weight: z.number().min(0).default(1),
  narrativeTH: z.string().min(1),
  effects: z.array(EffectDescriptorSchema),
  followUpChainId: NonEmptyIdSchema.nullable().optional(),
  nextChainStepDelayYears: z.number().int().min(0).optional(),
});
export type EventOutcome = z.infer<typeof EventOutcomeSchema>;

export const EventChoiceSchema = z.object({
  id: NonEmptyIdSchema,
  labelTH: z.string().min(1),
  descriptionTH: z.string().optional(),
  isDisabled: z.boolean().default(false),
  disabledReasonTH: z.string().optional(),
  minCashTHB: z.number().min(0).optional(),
  timePointsCost: z.number().int().min(0).max(12).default(0),
  outcomes: z.array(EventOutcomeSchema).min(1),
});
export type EventChoice = z.infer<typeof EventChoiceSchema>;

export const EventTemplateSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: DatasetStatusSchema,
  effectiveStartYear: z.number().int().optional(),
  effectiveEndYear: z.number().int().nullable().optional(),
  ownerId: NonEmptyIdSchema.default('system'),
  sourceVerification: SourceVerificationSchema.optional(),
  titleTH: z.string().min(1),
  narrativeTH: z.string().min(1),
  category: z.string().min(1),
  semanticGroupId: NonEmptyIdSchema,
  rarity: z.enum(['common', 'uncommon', 'rare', 'epic', 'legendary']),
  tone: z.enum(['positive', 'neutral_mixed', 'negative']),
  allowedLifeStages: z.array(LifeStageSchema).min(1),
  minAge: z.number().int().min(0).max(120).optional(),
  maxAge: z.number().int().min(0).max(120).optional(),
  requiresFantasyMode: z.boolean().default(false),
  requiresOutdoorMode: z.boolean().default(false),
  cooldownYears: z.number().int().min(0).default(3),
  oncePerLife: z.boolean().default(false),
  baseWeight: z.number().min(0).default(10),
  choices: z.array(EventChoiceSchema).min(0).max(4),
});
export type EventTemplate = z.infer<typeof EventTemplateSchema>;

export const EventInstanceSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum([
    'proposed',
    'validated',
    'queued',
    'displayed',
    'awaiting_choice',
    'processing',
    'completed',
    'cancelled',
    'expired',
  ]),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  templateId: NonEmptyIdSchema.nullable(),
  source: z.enum(['approved_catalog', 'procedural_fallback', 'static_fallback', 'ambient', 'ai_generated']),
  yearCE: z.number().int(),
  subMonth: z.number().int().min(1).max(12),
  titleTH: z.string().min(1),
  narrativeTH: z.string().min(1),
  rarity: z.enum(['common', 'uncommon', 'rare', 'epic', 'legendary']),
  choices: z.array(EventChoiceSchema),
  selectedChoiceId: NonEmptyIdSchema.nullable().optional(),
  resolvedOutcomeId: NonEmptyIdSchema.nullable().optional(),
  cancelReason: z.string().nullable().optional(),
  rngRecordIds: z.array(NonEmptyIdSchema),
  aiGenerationRecordId: NonEmptyIdSchema.nullable().optional(),
});
export type EventInstance = z.infer<typeof EventInstanceSchema>;

export const EventChainSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['active', 'completed', 'invalidated', 'expired']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  chainKey: NonEmptyIdSchema,
  currentStepIndex: z.number().int().min(0).max(6),
  maxSteps: z.number().int().min(1).max(6),
  nextDueYearCE: z.number().int(),
  invalidationReason: z.string().nullable().optional(),
  contextFlags: z.record(z.unknown()),
});
export type EventChain = z.infer<typeof EventChainSchema>;

export const MemorySchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['active', 'archived']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  yearCE: z.number().int(),
  horizon: z.enum(['short_term', 'long_term']),
  category: z.string().min(1),
  summaryTH: z.string().min(1),
  emotionalImpact: z.number().min(-100).max(100),
  involvedPersonIds: z.array(NonEmptyIdSchema),
  isPrivateToOwner: z.boolean().default(false),
});
export type Memory = z.infer<typeof MemorySchema>;

export const AchievementSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: DatasetStatusSchema,
  effectiveStartYear: z.number().int().optional(),
  effectiveEndYear: z.number().int().nullable().optional(),
  ownerId: NonEmptyIdSchema.default('system'),
  sourceVerification: SourceVerificationSchema.optional(),
  nameTH: z.string().min(1),
  nameEN: z.string().min(1),
  descriptionTH: z.string().min(1),
  category: z.string().min(1),
  isHidden: z.boolean().default(false),
  points: z.number().int().min(0),
});
export type Achievement = z.infer<typeof AchievementSchema>;

export const RNGRecordSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema.optional(),
  status: z.enum(['recorded']).default('recorded'),
  startDate: YearMonthSchema.optional(),
  endDate: YearMonthSchema.nullable().optional(),
  ownerId: NonEmptyIdSchema.optional(),
  lifeId: NonEmptyIdSchema,
  year: z.number().int(),
  stream: RNGStreamNameSchema,
  contextId: NonEmptyIdSchema,
  step: z.number().int().min(0),
  rngVersion: z.string().min(1),
  ruleSetVersion: z.string().min(1),
  rawUint32: z.number().int().min(0).max(4294967295),
  floatValue: z.number().min(0).lt(1),
  operation: z.enum(['float', 'int_range', 'probability', 'weighted_choice', 'outcome_check']),
  resolvedValue: z.union([z.string(), z.number(), z.boolean(), z.null()]),
  linkedEventInstanceId: NonEmptyIdSchema.optional(),
  linkedChoiceId: NonEmptyIdSchema.optional(),
  createdAtTurnId: NonEmptyIdSchema.optional(),
});
export type RNGRecord = z.infer<typeof RNGRecordSchema>;

export const AIGenerationRecordSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['succeeded', 'timed_out', 'failed_validation', 'rejected_safety', 'fallback_used']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  providerKind: z.enum(['offline_fallback', 'local_onnx', 'external_https', 'mock']),
  modelId: z.string().min(1),
  latencyMs: z.number().min(0),
  validationPassReached: z.number().int().min(0).max(3),
  errorReason: z.string().nullable().optional(),
});
export type AIGenerationRecord = z.infer<typeof AIGenerationRecordSchema>;

// Companion schemas
export const ChallengeDefinitionSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: DatasetStatusSchema,
  nameTH: z.string().min(1),
  descriptionTH: z.string().min(1),
  rules: z.array(z.string()),
});
export type ChallengeDefinition = z.infer<typeof ChallengeDefinitionSchema>;

export const RibbonDefinitionSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: DatasetStatusSchema,
  nameTH: z.string().min(1),
  criteriaTH: z.string().min(1),
});
export type RibbonDefinition = z.infer<typeof RibbonDefinitionSchema>;

export const MinigameSpecSchema = z.object({
  id: MinigameTypeSchema,
  nameTH: z.string().min(1),
  descriptionTH: z.string().min(1),
  supportsAutoResolve: z.boolean().default(true),
});
export type MinigameSpec = z.infer<typeof MinigameSpecSchema>;

export const MetaAccountProfileSchema = z.object({
  profileKey: z.literal('global'),
  schemaVersion: SchemaVersionSchema,
  unlockedAchievementIds: z.array(NonEmptyIdSchema),
  sandboxAchievementIds: z.array(NonEmptyIdSchema),
  completedChallenges: z.record(
    z.object({
      challengeId: NonEmptyIdSchema,
      completedAtISO: z.string(),
      saveId: NonEmptyIdSchema,
    }),
  ),
  compendium: z.object({
    discoveredOccupationIds: z.array(NonEmptyIdSchema),
    discoveredEventTemplateIds: z.array(NonEmptyIdSchema),
    discoveredCollectibleIds: z.array(NonEmptyIdSchema),
  }),
  hallOfFame: z.array(
    z.object({
      lifeId: NonEmptyIdSchema,
      fullNameTH: z.string(),
      finalAge: z.number().int().min(0),
      netWorthTHB: z.number(),
      primaryCareerTH: z.string(),
      endedAtISO: z.string(),
    }),
  ),
  settings: z.object({
    theme: z.enum(['light', 'dark']),
    fontScale: z.enum(['sm', 'md', 'lg']),
    reducedMotion: z.boolean(),
    minigameAutoResolve: z.boolean(),
    aiMode: z.enum(['offline_only', 'local_onnx', 'external_https']),
    externalAiEndpoint: z.string().optional(),
  }),
  updatedAtISO: z.string(),
});
export type MetaAccountProfile = z.infer<typeof MetaAccountProfileSchema>;

// Keep StatScoreSchema & ProbabilitySchema referenced cleanly if needed
export type { StatScoreSchema, ProbabilitySchema };
