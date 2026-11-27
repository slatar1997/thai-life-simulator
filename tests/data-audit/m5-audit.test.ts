import { describe, it, expect } from 'vitest';
import { sampleEventTemplatesCatalog } from '../../src/data/events/index.ts';
import { sampleVentureCatalog } from '../../src/data/ventures/index.ts';
import { sampleAchievementsCatalog } from '../../src/data/achievements/index.ts';

describe('Milestone 5 Data Audit', () => {
  it('has at least 620 event templates', () => {
    expect(sampleEventTemplatesCatalog.length).toBeGreaterThanOrEqual(620);
  });

  it('has valid ventures and achievements catalogs', () => {
    expect(sampleVentureCatalog.length).toBeGreaterThan(0);
    expect(sampleAchievementsCatalog.length).toBeGreaterThan(0);
  });
});
