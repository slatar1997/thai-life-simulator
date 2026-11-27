import { describe, expect, it } from 'vitest';
import {
  CANONICAL_ENTITY_SCHEMAS,
  ChallengeDefinitionSchema,
  clampStat,
  DEFAULT_RANK_MULTIPLIERS,
  DEFAULT_SALARY_BANDS_THB,
  EffectDescriptorSchema,
  EventChoiceSchema,
  EventOutcomeSchema,
  FreelanceServiceDefSchema,
  fromBuddhistEraYear,
  GameStateSchema,
  getLifeStageFromAge,
  isCatalogRecordApproved,
  MetaAccountProfileSchema,
  MinigameSpecSchema,
  PartTimeJobDefSchema,
  PersonSchema,
  RelationshipSchema,
  RibbonDefinitionSchema,
  roundTHB,
  roundWholeTHB,
  toBuddhistEraYear,
  WillRecordSchema,
} from '../../../src/domain/index.ts';

describe('Canonical Domain Schemas (F03)', () => {
  it('exports all 36 canonical entity schemas matching GDD Sec 131 + Sec 47/72', () => {
    const keys = Object.keys(CANONICAL_ENTITY_SCHEMAS);
    expect(keys).toHaveLength(36);

    const expectedEntities = [
      'Person',
      'Household',
      'Relationship',
      'Location',
      'Calendar',
      'RuleSet',
      'EducationProgram',
      'Credential',
      'Occupation',
      'Rank',
      'Employer',
      'Vacancy',
      'Application',
      'EmploymentContract',
      'WorkProject',
      'Skill',
      'Activity',
      'HealthCondition',
      'Treatment',
      'Asset',
      'Liability',
      'LedgerEntry',
      'Business',
      'Product',
      'Market',
      'Pet',
      'LegalCase',
      'Estate',
      'EventTemplate',
      'EventInstance',
      'EventChain',
      'Memory',
      'Achievement',
      'SaveSnapshot',
      'RNGRecord',
      'AIGenerationRecord',
    ];
    for (const name of expectedEntities) {
      expect(keys).toContain(name);
      expect(CANONICAL_ENTITY_SCHEMAS[name as keyof typeof CANONICAL_ENTITY_SCHEMAS]).toBeDefined();
    }
  });

  it('exports all 10 companion schemas', () => {
    expect(EventChoiceSchema).toBeDefined();
    expect(EventOutcomeSchema).toBeDefined();
    expect(EffectDescriptorSchema).toBeDefined();
    expect(WillRecordSchema).toBeDefined();
    expect(ChallengeDefinitionSchema).toBeDefined();
    expect(RibbonDefinitionSchema).toBeDefined();
    expect(PartTimeJobDefSchema).toBeDefined();
    expect(FreelanceServiceDefSchema).toBeDefined();
    expect(MinigameSpecSchema).toBeDefined();
    expect(MetaAccountProfileSchema).toBeDefined();
    expect(GameStateSchema).toBeDefined();
  });

  it('enforces CE internal / พ.ศ. display conversion, clamping, and THB rounding helpers', () => {
    expect(toBuddhistEraYear(2000)).toBe(2543);
    expect(toBuddhistEraYear(2025)).toBe(2568);
    expect(fromBuddhistEraYear(2568)).toBe(2025);

    expect(clampStat(-15)).toBe(0);
    expect(clampStat(150)).toBe(100);
    expect(clampStat(Number.NaN)).toBe(0);
    expect(clampStat(72.345)).toBe(72.35);

    expect(roundTHB(1234.567)).toBe(1234.57);
    expect(roundWholeTHB(15000.6)).toBe(15001);

    expect(getLifeStageFromAge(0)).toBe('infant');
    expect(getLifeStageFromAge(2)).toBe('infant');
    expect(getLifeStageFromAge(3)).toBe('child');
    expect(getLifeStageFromAge(11)).toBe('child');
    expect(getLifeStageFromAge(12)).toBe('teen');
    expect(getLifeStageFromAge(17)).toBe('teen');
    expect(getLifeStageFromAge(18)).toBe('adult');
    expect(getLifeStageFromAge(59)).toBe('adult');
    expect(getLifeStageFromAge(60)).toBe('senior');
    expect(getLifeStageFromAge(122)).toBe('senior');

    expect(DEFAULT_SALARY_BANDS_THB.E1.min).toBe(10000);
    expect(DEFAULT_RANK_MULTIPLIERS.executive).toBe(2.5);
  });

  it('gates catalog records strictly on approved status and era bounds (Sec 131)', () => {
    expect(isCatalogRecordApproved({ status: 'approved' })).toBe(true);
    expect(isCatalogRecordApproved({ status: 'draft' })).toBe(false);
    expect(isCatalogRecordApproved({ status: 'reviewed' })).toBe(false);
    expect(isCatalogRecordApproved({ status: 'retired' })).toBe(false);
    expect(
      isCatalogRecordApproved(
        { status: 'approved', effectiveStartYear: 2000, effectiveEndYear: 2020 },
        2010,
      ),
    ).toBe(true);
    expect(
      isCatalogRecordApproved(
        { status: 'approved', effectiveStartYear: 2000, effectiveEndYear: 2020 },
        2025,
      ),
    ).toBe(false);
  });

  it('rejects inconsistent Person.isAlive vs status and self-relationships', () => {
    const validPerson = {
      id: 'p_1',
      version: 1,
      status: 'alive' as const,
      startDate: { year: 2000, subMonth: 1 },
      endDate: null,
      ownerId: 'save_1',
      firstNameTH: 'สมชาย',
      lastNameTH: 'ใจดี',
      birthYearCE: 2000,
      birthSubMonth: 1,
      age: 25,
      isAlive: true,
      lifeStage: 'adult' as const,
      genderIdentity: 'male' as const,
      birthSex: 'male' as const,
      pronounCode: 'phom' as const,
      appearance: {
        hairStyle: 'short',
        skinTone: 'medium',
        attireStyle: 'casual',
        cosmeticModifications: [],
      },
      birthLocationId: 'TH-10',
      residencyLocationId: 'TH-10',
      citizenshipLocationIds: ['TH'],
      stats: { happiness: 70, health: 80, smarts: 65, looks: 60 },
      secondaryStats: {
        stress: 10,
        energy: 80,
        fitness: 70,
        conduct: 80,
        fame: 0,
        skillsSummary: 10,
        lifeSatisfaction: 75,
      },
      fameProfile: {
        localFame: 0,
        nationalFame: 0,
        internationalFame: 0,
        popularity: 0,
        publicImage: 50,
        lastActivePublicYear: null,
      },
      hiddenTraits: {
        riskPropensity: 40,
        endurance: 60,
        specificAptitude: 70,
        emotionalResilience: 65,
        personalPreferenceIndex: 50,
      },
      personalPreferences: ['reading'],
      innatePersonality: {
        sociability: 50,
        caution: 50,
        discipline: 50,
        impulsiveness: 40,
        riskTaking: 45,
        compassion: 60,
        ambition: 65,
      },
      personality: {
        sociability: 50,
        caution: 50,
        discipline: 50,
        impulsiveness: 40,
        riskTaking: 45,
        compassion: 60,
        ambition: 65,
      },
      aptitudes: {
        sports: 50,
        music: 40,
        art: 45,
        academics: 70,
        business: 60,
        acting: 35,
        technology: 75,
      },
      isPlayer: true,
      simulationTier: 'protagonist' as const,
      householdId: 'hh_1',
      biologicalParentIds: [],
      adoptiveParentIds: [],
      guardianIds: [],
      spouseId: null,
      childIds: [],
      employmentStatus: 'employed' as const,
      primaryContractId: null,
      secondaryContractIds: [],
      skillIds: [],
      credentialIds: [],
      activeConditionIds: [],
      disabilities: [],
    };

    expect(PersonSchema.safeParse(validPerson).success).toBe(true);
    expect(PersonSchema.safeParse({ ...validPerson, isAlive: false }).success).toBe(false);

    const selfRel = {
      id: 'rel_1',
      version: 1,
      status: 'active' as const,
      startDate: { year: 2000, subMonth: 1 },
      endDate: null,
      ownerId: 'p_1',
      personAId: 'p_1',
      personBId: 'p_1',
      relationCategory: 'family' as const,
      roleAtoB: 'friend' as const,
      roleBtoA: 'friend' as const,
      closeness: 50,
      trust: 50,
      respect: 50,
      conflict: 0,
      lastContactYearCE: 2025,
      annualInteractionCount: 0,
      historyNotesTH: [],
    };
    expect(RelationshipSchema.safeParse(selfRel).success).toBe(false);
  });
});
