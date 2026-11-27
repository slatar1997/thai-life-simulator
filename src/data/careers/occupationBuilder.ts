import {
  OccupationSchema,
  type CareerGroupId,
  type ContractKind,
  type EducationLevel,
  type EducationMajorId,
  type Occupation,
  type SalaryBaseTier,
  type SpecialCareerModuleId,
  type WorkplaceActionType,
} from '../../domain/index.ts';
import { CAREER_GROUPS } from './groups.ts';

export interface OccupationSpec {
  id: string;
  groupId: CareerGroupId;
  nameTH: string;
  nameEN: string;
  searchKeywords?: string[];
  salaryBaseTier?: SalaryBaseTier;
  baseMonthlySalaryRangeTHB?: { min: number; max: number };
  payModel?: Occupation['payModel'];
  allowedContractKinds?: ContractKind[];
  minAge?: number;
  maxEntryAge?: number | null;
  requiredEducationLevels?: EducationLevel[];
  acceptedMajorIds?: EducationMajorId[];
  requiredCredentialCodes?: string[];
  minSkillLevels?: Record<string, number>;
  minHealth?: number;
  minFitness?: number;
  disqualifyingCriminalCategories?: string[];
  requiresWorkCountryCitizenship?: boolean;
  requiresCleanEthicsRecord?: boolean;
  allowedRegionScope?: Occupation['allowedRegionScope'];
  standardWeeklyHours?: number;
  annualTimePointsQuota?: number;
  baseAnnualStressDelta?: number;
  annualInjuryRisk?: number;
  disciplinaryRisk?: number;
  supportsRemoteWork?: boolean;
  blocksConflictingSideJobs?: boolean;
  specialCareerModule?: SpecialCareerModuleId | null;
  civilServiceSubTrack?: Occupation['civilServiceSubTrack'];
  availableWorkplaceActions?: WorkplaceActionType[];
  eventThemesTH?: string[];
  rankCountHint?: number;
  hasDegreeRequirement?: boolean;
}

export function buildOccupation(spec: OccupationSpec): Occupation {
  const group = CAREER_GROUPS[spec.groupId];
  const reqEdu = spec.requiredEducationLevels ?? group.defaultRequiredEducation;
  const requiresDegree =
    spec.hasDegreeRequirement ??
    reqEdu.some((lvl) => lvl === 'bachelor' || lvl === 'master' || lvl === 'doctorate');

  const candidateScoreWeights = requiresDegree
    ? { directSkill: 0.35, experience: 0.25, relevantDegree: 0.15, interview: 0.15, portfolioOrRef: 0.1 }
    : { directSkill: 0.42, experience: 0.25, relevantDegree: 0.0, interview: 0.18, portfolioOrRef: 0.15 };

  const entryRankId = `RANK-${spec.id}-1`;
  const rankCount = spec.rankCountHint ?? 4;
  const rankIds = Array.from({ length: rankCount }, (_, i) => `RANK-${spec.id}-${i + 1}`);

  const raw: Occupation = {
    id: spec.id,
    version: 1,
    status: 'approved',
    ownerId: 'system',
    sourceVerification: {
      isSimulated: true,
      sourceName: 'Thai_Life_Simulator_Master_GDD_v3.0',
    },
    nameTH: spec.nameTH,
    nameEN: spec.nameEN,
    searchKeywords: spec.searchKeywords ?? [spec.nameTH, spec.nameEN, group.groupNameTH, spec.id],
    groupId: spec.groupId,
    groupNameTH: group.groupNameTH,
    salaryBaseTier: spec.salaryBaseTier ?? group.defaultSalaryTier,
    baseMonthlySalaryRangeTHB: spec.baseMonthlySalaryRangeTHB ?? group.defaultBaseSalaryRangeTHB,
    payModel: spec.payModel ?? group.defaultPayModel,
    allowedContractKinds: spec.allowedContractKinds ?? group.defaultContractKinds,
    hardRequirements: {
      minAge: spec.minAge ?? 18,
      maxEntryAge: spec.maxEntryAge ?? null,
      requiredEducationLevels: reqEdu,
      acceptedMajorIds: spec.acceptedMajorIds ?? group.defaultAcceptedMajors,
      requiredCredentialCodes: spec.requiredCredentialCodes ?? [],
      minSkillLevels: spec.minSkillLevels ?? group.defaultCoreSkills,
      minHealth: spec.minHealth ?? 30,
      minFitness: spec.minFitness,
      disqualifyingCriminalCategories: spec.disqualifyingCriminalCategories ?? [],
      requiresWorkCountryCitizenship: spec.requiresWorkCountryCitizenship ?? false,
      requiresCleanEthicsRecord: spec.requiresCleanEthicsRecord ?? false,
    },
    candidateScoreWeights,
    allowedRegionScope: spec.allowedRegionScope ?? 'any',
    entryRankIds: [entryRankId],
    rankIds,
    workloadProfile: {
      standardWeeklyHours: spec.standardWeeklyHours ?? group.defaultWeeklyHours,
      annualTimePointsQuota: spec.annualTimePointsQuota ?? group.defaultAnnualTimePoints,
      baseAnnualStressDelta: spec.baseAnnualStressDelta ?? group.defaultBaseStressDelta,
      annualInjuryRisk: spec.annualInjuryRisk ?? group.defaultInjuryRisk,
      disciplinaryRisk: spec.disciplinaryRisk ?? group.defaultDisciplinaryRisk,
      supportsRemoteWork: spec.supportsRemoteWork ?? group.supportsRemoteDefault,
      blocksConflictingSideJobs: spec.blocksConflictingSideJobs ?? group.blocksConflictingSideJobsDefault,
    },
    specialCareerModule: spec.specialCareerModule ?? null,
    civilServiceSubTrack: spec.civilServiceSubTrack ?? null,
    availableWorkplaceActions: spec.availableWorkplaceActions ?? group.defaultWorkplaceActions,
    eventPool: {
      generalWorkWeight: 0.45,
      groupWeight: 0.3,
      rankSpecificWeight: 0.15,
      chainOrWorldWeight: 0.1,
      mandatoryArchetypeTemplateIds: {
        apply: [`EVT-CAREER-${spec.groupId}-APPLY`],
        annual_work: [`EVT-CAREER-${spec.groupId}-WORK`],
        success: [`EVT-CAREER-${spec.groupId}-SUCCESS`],
        mistake: [`EVT-CAREER-${spec.groupId}-MISTAKE`],
        conflict: [`EVT-CAREER-${spec.groupId}-CONFLICT`],
        development: [`EVT-CAREER-${spec.groupId}-DEV`],
        exit: [`EVT-CAREER-${spec.groupId}-EXIT`],
      },
      groupEventThemesTH: spec.eventThemesTH ?? group.defaultEventThemesTH,
    },
  };

  return OccupationSchema.parse(raw);
}
