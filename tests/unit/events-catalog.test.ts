import { describe, expect, it } from 'vitest';
import { APPROVED_EVENT_CATALOG } from '../../src/data/events/index.ts';
import { ContentPipeline } from '../../src/events/ContentPipeline.ts';

describe('approved event catalog', () => {
  it('has at least 620 templates with unique ids and semantic groups', () => {
    expect(APPROVED_EVENT_CATALOG.length).toBeGreaterThanOrEqual(620);
    expect(new Set(APPROVED_EVENT_CATALOG.map((t) => t.id)).size).toBe(APPROVED_EVENT_CATALOG.length);
    expect(new Set(APPROVED_EVENT_CATALOG.map((t) => t.semanticGroupId)).size).toBe(APPROVED_EVENT_CATALOG.length);
  });
  it('every template passes the content pipeline and has no semantic duplicates', () => {
    const cp = new ContentPipeline();
    const failed = APPROVED_EVENT_CATALOG.map((t) => cp.evaluateTemplate(t)).filter((r) => !r.passed);
    expect(failed.slice(0, 3)).toEqual([]);
    expect(cp.detectSemanticDuplicates(APPROVED_EVENT_CATALOG)).toEqual([]);
  });
  it('covers every life stage and has meaningful (>=2) choices with no placeholder text', () => {
    for (const stage of ['infant', 'child', 'teen', 'adult', 'senior'] as const) {
      expect(APPROVED_EVENT_CATALOG.filter((t) => t.allowedLifeStages.includes(stage)).length).toBeGreaterThanOrEqual(30);
    }
    for (const t of APPROVED_EVENT_CATALOG) {
      expect(t.choices.length).toBeGreaterThanOrEqual(2);
      expect(t.titleTH + t.narrativeTH).not.toMatch(/จำลองที่|\{t\}|undefined/);
      for (const c of t.choices) for (const o of c.outcomes) expect(o.narrativeTH).not.toContain('{t}');
    }
  });
});
