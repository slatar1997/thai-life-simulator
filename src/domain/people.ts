import { z } from 'zod';
import {
  DatasetStatusSchema,
  EmploymentStatusSchema,
  LifeStageSchema,
  LifestyleTierSchema,
  NonEmptyIdSchema,
  NonNegativeTHBSchema,
  RelationshipRoleSchema,
  SchemaVersionSchema,
  SkillCodeSchema,
  StatScoreSchema,
  THBAmountSchema,
  WealthTierSchema,
  YearMonthSchema,
} from './primitives.ts';

export const PersonStatsSchema = z.object({
  happiness: StatScoreSchema,
  health: StatScoreSchema,
  smarts: StatScoreSchema,
  looks: StatScoreSchema,
});

export const PersonSecondaryStatsSchema = z.object({
  stress: StatScoreSchema,
  energy: StatScoreSchema,
  fitness: StatScoreSchema,
  conduct: StatScoreSchema,
  fame: StatScoreSchema,
  skillsSummary: StatScoreSchema,
  lifeSatisfaction: StatScoreSchema,
});

export const FameProfileSchema = z.object({
  localFame: StatScoreSchema,
  nationalFame: StatScoreSchema,
  internationalFame: StatScoreSchema,
  popularity: StatScoreSchema,
  publicImage: StatScoreSchema,
  lastActivePublicYear: z.number().int().nullable(),
});

export const HiddenTraitsSchema = z.object({
  riskPropensity: StatScoreSchema,
  endurance: StatScoreSchema,
  specificAptitude: StatScoreSchema,
  emotionalResilience: StatScoreSchema,
  personalPreferenceIndex: StatScoreSchema,
});

export const PersonalityAxesSchema = z.object({
  sociability: StatScoreSchema,
  caution: StatScoreSchema,
  discipline: StatScoreSchema,
  impulsiveness: StatScoreSchema,
  riskTaking: StatScoreSchema,
  compassion: StatScoreSchema,
  ambition: StatScoreSchema,
});

export const AptitudesSchema = z.object({
  sports: StatScoreSchema,
  music: StatScoreSchema,
  art: StatScoreSchema,
  academics: StatScoreSchema,
  business: StatScoreSchema,
  acting: StatScoreSchema,
  technology: StatScoreSchema,
});

export const PersonSchema = z
  .object({
    id: NonEmptyIdSchema,
    version: SchemaVersionSchema,
    status: z.enum(['alive', 'deceased']),
    approvalStatus: DatasetStatusSchema.optional(),
    startDate: YearMonthSchema,
    endDate: YearMonthSchema.nullable(),
    ownerId: NonEmptyIdSchema.nullable(),
    firstNameTH: z.string().min(1).max(80),
    lastNameTH: z.string().min(1).max(80),
    nicknameTH: z.string().max(40).optional(),
    birthYearCE: z.number().int().min(1850).max(2500),
    birthSubMonth: z.number().int().min(1).max(12),
    age: z.number().int().min(0),
    isAlive: z.boolean(),
    deathCauseTH: z.string().nullable().optional(),
    lifeStage: LifeStageSchema,
    genderIdentity: z.enum(['male', 'female', 'non_binary', 'trans_male', 'trans_female', 'other']),
    birthSex: z.enum(['male', 'female', 'intersex']),
    pronounCode: z.enum(['phom', 'chan', 'dichan', 'rao', 'khao', 'neutral']),
    appearance: z.object({
      hairStyle: z.string().min(1),
      skinTone: z.string().min(1),
      attireStyle: z.string().min(1),
      cosmeticModifications: z.array(z.string()),
    }),
    birthLocationId: NonEmptyIdSchema,
    residencyLocationId: NonEmptyIdSchema,
    citizenshipLocationIds: z.array(NonEmptyIdSchema).min(1),
    activeVisa: z
      .object({
        countryCode: z.string().min(2),
        visaType: z.enum(['tourist', 'student', 'work_permit', 'permanent_resident', 'dependent']),
        expiresYearCE: z.number().int().nullable(),
        allowsEmployment: z.boolean(),
      })
      .nullable()
      .optional(),
    stats: PersonStatsSchema,
    secondaryStats: PersonSecondaryStatsSchema,
    fameProfile: FameProfileSchema,
    hiddenTraits: HiddenTraitsSchema,
    personalPreferences: z.array(z.string()),
    innatePersonality: PersonalityAxesSchema,
    personality: PersonalityAxesSchema,
    aptitudes: AptitudesSchema,
    isPlayer: z.boolean(),
    simulationTier: z.enum(['protagonist', 'inner_circle', 'outer_circle', 'historical']),
    householdId: NonEmptyIdSchema.nullable(),
    biologicalParentIds: z.array(NonEmptyIdSchema).max(2),
    adoptiveParentIds: z.array(NonEmptyIdSchema),
    guardianIds: z.array(NonEmptyIdSchema),
    spouseId: NonEmptyIdSchema.nullable(),
    childIds: z.array(NonEmptyIdSchema),
    employmentStatus: EmploymentStatusSchema,
    primaryContractId: NonEmptyIdSchema.nullable(),
    secondaryContractIds: z.array(NonEmptyIdSchema),
    skillIds: z.array(NonEmptyIdSchema),
    credentialIds: z.array(NonEmptyIdSchema),
    activeConditionIds: z.array(NonEmptyIdSchema),
    disabilities: z.array(
      z.object({
        code: z.string().min(1),
        nameTH: z.string().min(1),
        accommodations: z.array(z.string()),
        welfareEligible: z.boolean(),
      }),
    ),
    alternativePathState: z
      .object({
        pathType: z.enum([
          'none',
          'ordained_monastic',
          'commune_member',
          'fictional_foreign_royalty',
          'homeless',
          'incarcerated',
        ]),
        orgOrTitleTH: z.string().optional(),
        preceptsOrStandingScore: StatScoreSchema.optional(),
        enteredYear: z.number().int().optional(),
      })
      .nullable()
      .optional(),
    npcAutonomy: z
      .object({
        goals: z.array(z.string()),
        cashTHB: THBAmountSchema,
        annualIncomeTHB: NonNegativeTHBSchema,
        wealthTier: WealthTierSchema,
        occupationId: NonEmptyIdSchema.nullable().optional(),
        occupationTH: z.string().optional(),
        isPrestigeOccupation: z.boolean().optional(),
        rankId: NonEmptyIdSchema.nullable().optional(),
        knownFactMemoryIds: z.array(NonEmptyIdSchema),
        lastSimulatedYear: z.number().int(),
      })
      .nullable()
      .optional(),
  })
  .refine((p) => p.isAlive === (p.status === 'alive'), {
    message: 'Person.isAlive must match status === "alive"',
  });
export type Person = z.infer<typeof PersonSchema>;

export const HouseholdSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['active', 'dissolved']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema.nullable(),
  nameTH: z.string().min(1),
  locationId: NonEmptyIdSchema,
  housingType: z.enum([
    'with_parents_or_kin',
    'rented_room',
    'rented_house',
    'owned_condo',
    'owned_house',
    'commercial_shophouse',
    'monastic_or_institutional',
    'prison_custody',
    'homeless_or_shelter',
  ]),
  residenceAssetId: NonEmptyIdSchema.nullable(),
  activeRentMonthlyTHB: NonNegativeTHBSchema,
  memberPersonIds: z.array(NonEmptyIdSchema),
  headPersonIds: z.array(NonEmptyIdSchema),
  expenseShareRatioByPersonId: z.record(z.number().min(0).max(1)),
  minorCaregiverMap: z.record(z.array(NonEmptyIdSchema)),
  sharedAssetIds: z.array(NonEmptyIdSchema),
  sharedLiabilityIds: z.array(NonEmptyIdSchema),
  wealthTier: WealthTierSchema,
  lifestyleTier: LifestyleTierSchema,
  maxPetsAllowed: z.number().int().min(0),
  petIds: z.array(NonEmptyIdSchema),
});
export type Household = z.infer<typeof HouseholdSchema>;

export const RelationshipSchema = z
  .object({
    id: NonEmptyIdSchema,
    version: SchemaVersionSchema,
    status: z.enum([
      'active',
      'distant',
      'estranged',
      'blocked',
      'divorced_ended',
      'deceased_historical',
    ]),
    startDate: YearMonthSchema,
    endDate: YearMonthSchema.nullable(),
    ownerId: NonEmptyIdSchema,
    personAId: NonEmptyIdSchema,
    personBId: NonEmptyIdSchema,
    relationCategory: z.enum([
      'family',
      'social',
      'school',
      'workplace',
      'romantic',
      'civic_or_tenant',
    ]),
    roleAtoB: RelationshipRoleSchema,
    roleBtoA: RelationshipRoleSchema,
    closeness: StatScoreSchema,
    trust: StatScoreSchema,
    respect: StatScoreSchema,
    conflict: StatScoreSchema,
    lastContactYearCE: z.number().int(),
    romanticAxes: z
      .object({
        trust: StatScoreSchema,
        attachment: StatScoreSchema,
        conflict: StatScoreSchema,
        sharedGoals: StatScoreSchema,
        stage: z.enum([
          'none',
          'talking',
          'dating',
          'exclusive',
          'cohabiting',
          'engaged',
          'married',
          'separated',
          'divorced',
          'co_parenting_only',
        ]),
      })
      .nullable()
      .optional(),
    maritalTerms: z
      .object({
        marriageYearCE: z.number().int(),
        weddingCostTHB: NonNegativeTHBSchema,
        hasPrenup: z.boolean(),
        separateAssetIdsByPerson: z.record(z.array(NonEmptyIdSchema)),
        maritalAssetIds: z.array(NonEmptyIdSchema),
        jointLiabilityIds: z.array(NonEmptyIdSchema),
        divorceYearCE: z.number().int().nullable().optional(),
        custodyAssignmentsByChildId: z.record(NonEmptyIdSchema),
        monthlyChildSupportTHB: NonNegativeTHBSchema,
        monthlyAlimonyTHB: NonNegativeTHBSchema,
      })
      .nullable()
      .optional(),
    annualInteractionCount: z.number().int().min(0),
    historyNotesTH: z.array(
      z.object({
        year: z.number().int(),
        code: z.string().min(1),
        summaryTH: z.string().min(1),
      }),
    ),
  })
  .refine((r) => r.personAId !== r.personBId, {
    message: 'Relationship cannot link a person to themselves',
  });
export type Relationship = z.infer<typeof RelationshipSchema>;

export const SkillSchema = z.object({
  id: NonEmptyIdSchema,
  version: SchemaVersionSchema,
  status: z.enum(['active', 'dormant']),
  startDate: YearMonthSchema,
  endDate: YearMonthSchema.nullable(),
  ownerId: NonEmptyIdSchema,
  skillCode: SkillCodeSchema,
  nameTH: z.string().min(1),
  nameEN: z.string().min(1),
  category: z.enum(['core', 'technical', 'creative', 'physical', 'professional', 'craft']),
  level: StatScoreSchema,
  linkedAptitudeKey: z
    .enum(['sports', 'music', 'art', 'academics', 'business', 'acting', 'technology'])
    .nullable()
    .optional(),
  practiceCountCurrentYear: z.number().int().min(0),
  lastPracticedYearCE: z.number().int(),
  annualIdleDecayPoints: z.number().min(0).max(5),
});
export type Skill = z.infer<typeof SkillSchema>;
