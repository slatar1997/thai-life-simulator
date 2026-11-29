import type { CareerGroupId, Occupation, Rank } from '../../domain/index.ts';
import { OCCUPATIONS_PART_1 } from './occupationsPart1.ts';
import { OCCUPATIONS_PART_2 } from './occupationsPart2.ts';
import { OCCUPATIONS_PART_3 } from './occupationsPart3.ts';
import { buildAllRanks } from './ranks.ts';
import { buildOccupation } from './occupationBuilder.ts';
import { MEDICAL_LICENSE_CODE, MEDICAL_SPECIALTIES } from '../education/medicalTraining.ts';
import {
  FREELANCE_SERVICES,
  ILLEGAL_JOBS,
  LICENSE_CATALOG,
  PART_TIME_JOBS,
  type IllegalJobDef,
  type LicenseDef,
} from './contractsAndGigs.ts';

export { CAREER_GROUPS, type CareerGroupMeta } from './groups.ts';
export {
  PART_TIME_JOBS,
  FREELANCE_SERVICES,
  ILLEGAL_JOBS,
  LICENSE_CATALOG,
  IllegalJobDefSchema,
  LicenseDefSchema,
  type IllegalJobDef,
  type LicenseDef,
} from './contractsAndGigs.ts';

export const OCCUPATIONS: Occupation[] = [
  ...OCCUPATIONS_PART_1,
  ...OCCUPATIONS_PART_2,
  ...OCCUPATIONS_PART_3,
  ...MEDICAL_SPECIALTIES.filter((specialty) => !specialty.existingOccupationId).map((specialty) => ({
    ...buildOccupation({
      id: specialty.occupationId,
      groupId: 'C10',
      nameTH: specialty.jobTH,
      nameEN: specialty.jobEN,
      acceptedMajorIds: ['medicine'],
      requiredCredentialCodes: [MEDICAL_LICENSE_CODE, specialty.boardCode],
      specialCareerModule: 'regulated_medical',
      minSkillLevels: { medical_care: 70 },
    }),
    sourceVerification: { isSimulated: true, sourceName: 'รายการสาขาแพทย์ที่เจ้าของเกมให้' },
  })),
];

export const OCCUPATIONS_BY_ID: Record<string, Occupation> = Object.fromEntries(
  OCCUPATIONS.map((occ) => [occ.id, occ]),
);

export const OCCUPATIONS_BY_GROUP: Record<CareerGroupId, Occupation[]> = OCCUPATIONS.reduce(
  (acc, occ) => {
    acc[occ.groupId].push(occ);
    return acc;
  },
  {
    C01: [], C02: [], C03: [], C04: [], C05: [], C06: [], C07: [], C08: [], C09: [], C10: [],
    C11: [], C12: [], C13: [], C14: [], C15: [], C16: [], C17: [], C18: [], C19: [], C20: [],
    C21: [], C22: [], C23: [], C24: [], C25: [], C26: [], C27: [], C28: [], C29: [],
  } as Record<CareerGroupId, Occupation[]>,
);

export const RANKS: Rank[] = buildAllRanks(OCCUPATIONS);

export const RANKS_BY_ID: Record<string, Rank> = Object.fromEntries(
  RANKS.map((rank) => [rank.id, rank]),
);

export const RANKS_BY_OCCUPATION_ID: Record<string, Rank[]> = RANKS.reduce(
  (acc, rank) => {
    const bucket = acc[rank.occupationId];
    if (bucket) {
      bucket.push(rank);
    } else {
      acc[rank.occupationId] = [rank];
    }
    return acc;
  },
  {} as Record<string, Rank[]>,
);

export const LICENSES_BY_CODE: Record<string, LicenseDef> = Object.fromEntries(
  LICENSE_CATALOG.map((lic) => [lic.code, lic]),
);

export const ILLEGAL_JOBS_BY_ID: Record<string, IllegalJobDef> = Object.fromEntries(
  ILLEGAL_JOBS.map((ill) => [ill.id, ill]),
);

export function getOccupationById(id: string): Occupation | undefined {
  return OCCUPATIONS_BY_ID[id];
}

export function getRankById(id: string): Rank | undefined {
  return RANKS_BY_ID[id];
}

export function getRanksForOccupation(occupationId: string): Rank[] {
  return RANKS_BY_OCCUPATION_ID[occupationId] ?? [];
}

export function getPartTimeJobById(id: string) {
  return PART_TIME_JOBS.find((item) => item.id === id);
}

export function getFreelanceServiceById(id: string) {
  return FREELANCE_SERVICES.find((item) => item.id === id);
}
