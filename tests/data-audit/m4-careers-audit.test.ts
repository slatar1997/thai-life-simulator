import { describe, expect, it } from 'vitest';
import {
  FreelanceServiceDefSchema,
  OccupationSchema,
  PartTimeJobDefSchema,
  RankSchema,
  isCatalogRecordApproved,
} from '../../src/domain/index.ts';
import {
  CAREER_GROUPS,
  FREELANCE_SERVICES,
  ILLEGAL_JOBS,
  IllegalJobDefSchema,
  LICENSE_CATALOG,
  LicenseDefSchema,
  OCCUPATIONS,
  OCCUPATIONS_BY_GROUP,
  OCCUPATIONS_BY_ID,
  PART_TIME_JOBS,
  RANKS,
  RANKS_BY_ID,
} from '../../src/data/careers/index.ts';

describe('M4 F19 Careers Dataset Audit', () => {
  it('preserves all 330 core occupations across 29 groups and validates extensions', () => {
    expect(OCCUPATIONS.filter((occupation) => !occupation.id.startsWith('EXT-'))).toHaveLength(330);
    expect(Object.keys(CAREER_GROUPS)).toHaveLength(29);
    expect(Object.keys(OCCUPATIONS_BY_GROUP)).toHaveLength(29);

    const uniqueIds = new Set(OCCUPATIONS.map((o) => o.id));
    expect(uniqueIds.size).toBe(OCCUPATIONS.length);

    for (const occ of OCCUPATIONS) {
      expect(isCatalogRecordApproved(occ)).toBe(true);
      expect(() => OccupationSchema.parse(occ)).not.toThrow();
      expect(occ.nameTH.length).toBeGreaterThan(0);
      expect(occ.nameEN.length).toBeGreaterThan(0);
    }
  });

  it('contains >= 1,000 concrete approved Rank records with valid directed-graph links', () => {
    expect(RANKS.length).toBeGreaterThanOrEqual(1000);

    const uniqueRankIds = new Set(RANKS.map((r) => r.id));
    expect(uniqueRankIds.size).toBe(RANKS.length);

    let branchingCount = 0;
    for (const rank of RANKS) {
      expect(isCatalogRecordApproved(rank)).toBe(true);
      expect(() => RankSchema.parse(rank)).not.toThrow();
      expect(OCCUPATIONS_BY_ID[rank.occupationId]).toBeDefined();

      if (rank.nextRankIds.length > 1) {
        branchingCount += 1;
      }
      for (const nextId of rank.nextRankIds) {
        const target = RANKS_BY_ID[nextId];
        expect(target).toBeDefined();
        expect(target?.occupationId).toBe(rank.occupationId);
      }
    }

    // Non-linear IC vs Management branching exists across the dataset
    expect(branchingCount).toBeGreaterThan(100);
  });

  it('enforces anti-shortcut rules across regulated ranks', () => {
    const nurseAideRanks = RANKS.filter((r) => r.occupationId === 'C10-16');
    for (const r of nurseAideRanks) {
      for (const nextId of r.nextRankIds) {
        expect(RANKS_BY_ID[nextId]?.occupationId).toBe('C10-16');
      }
    }

    const courtOfficerRanks = RANKS.filter((r) => r.occupationId === 'C13-05');
    for (const r of courtOfficerRanks) {
      for (const nextId of r.nextRankIds) {
        expect(RANKS_BY_ID[nextId]?.occupationId).toBe('C13-05');
      }
    }

    const vetAssistRanks = RANKS.filter((r) => r.occupationId === 'C26-02');
    for (const r of vetAssistRanks) {
      for (const nextId of r.nextRankIds) {
        expect(RANKS_BY_ID[nextId]?.occupationId).toBe('C26-02');
      }
    }
  });

  it('contains 20 approved part-time jobs, 20 approved freelance services, 5 isolated illegal jobs, and licenses', () => {
    expect(PART_TIME_JOBS).toHaveLength(20);
    for (const pt of PART_TIME_JOBS) {
      expect(isCatalogRecordApproved(pt)).toBe(true);
      expect(() => PartTimeJobDefSchema.parse(pt)).not.toThrow();
    }

    expect(FREELANCE_SERVICES).toHaveLength(20);
    for (const fl of FREELANCE_SERVICES) {
      expect(isCatalogRecordApproved(fl)).toBe(true);
      expect(() => FreelanceServiceDefSchema.parse(fl)).not.toThrow();
    }

    expect(ILLEGAL_JOBS).toHaveLength(5);
    for (const ill of ILLEGAL_JOBS) {
      expect(isCatalogRecordApproved(ill)).toBe(true);
      expect(() => IllegalJobDefSchema.parse(ill)).not.toThrow();
      expect(OCCUPATIONS_BY_ID[ill.id]).toBeUndefined();
    }

    expect(LICENSE_CATALOG.length).toBeGreaterThanOrEqual(40);
    for (const lic of LICENSE_CATALOG) {
      expect(isCatalogRecordApproved(lic)).toBe(true);
      expect(() => LicenseDefSchema.parse(lic)).not.toThrow();
    }
  });
});
