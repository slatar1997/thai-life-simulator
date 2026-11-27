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

import { EventDirector } from '../../src/events/EventDirector.ts';
import { createNewLife } from '../../src/engine/core/index.ts';

describe('event age appropriateness', () => {
  it('enforces minAge/maxAge so teen/adult events never fire for young children', () => {
    const dir = new EventDirector();
    const base = createNewLife({ lifeSeed: 'age_check', birthYearCE: 2000 });
    const child5 = {
      ...base,
      meta: { ...base.meta, calendarYearCE: 2005 },
      people: {
        ...base.people,
        [base.protagonistId]: { ...base.people[base.protagonistId]!, age: 5, lifeStage: 'child' as const },
      },
    };
    const bullying = APPROVED_EVENT_CATALOG.find((t) => t.id.startsWith('tpl_school_bullying_'))!;
    const scam = APPROVED_EVENT_CATALOG.find((t) => t.id.startsWith('tpl_scam_attempt_'))!;
    const toddler = APPROVED_EVENT_CATALOG.find((t) => t.id.startsWith('tpl_toddler_milestone_'))!;
    expect(dir.isTemplateEligible(child5, bullying, 2005)).toBe(false);
    expect(dir.isTemplateEligible(child5, scam, 2005)).toBe(false);
    expect(dir.isTemplateEligible(child5, toddler, 2005)).toBe(true);
  });
});

describe('infant and preschool event realism', () => {
  it('age 2 never gets toothache or school reunion events', () => {
    const dir = new EventDirector();
    const base = createNewLife({ lifeSeed: 'baby_check', birthYearCE: 2000 });
    const age2 = {
      ...base,
      meta: { ...base.meta, calendarYearCE: 2002 },
      people: {
        ...base.people,
        [base.protagonistId]: { ...base.people[base.protagonistId]!, age: 2, lifeStage: 'infant' as const },
      },
    };
    const eligibleAt2 = APPROVED_EVENT_CATALOG.filter((t) => dir.isTemplateEligible(age2, t, 2002));
    expect(eligibleAt2.length).toBeGreaterThanOrEqual(20);
    for (const t of eligibleAt2) {
      expect(t.titleTH + t.narrativeTH).not.toMatch(/ปวดฟัน|โรงเรียนเดิม|เพื่อนเก่า|สอบปลายภาค/);
    }
  });
});
