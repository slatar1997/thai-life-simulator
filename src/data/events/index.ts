import { EventTemplateSchema, type EffectDescriptor, type EventTemplate } from '../../domain/index.ts';
import type { ChoiceDef, EventFamily, FxShort } from './familyTypes.ts';
import { CHILDHOOD_EDUCATION_FAMILIES } from './families/childhoodEducation.ts';
import { ADULT_WORK_MONEY_FAMILIES } from './families/adultWorkMoney.ts';
import { ADULT_LIFE_HEALTH_FAMILIES } from './families/adultLifeHealth.ts';
import { SENIOR_AND_RARE_FAMILIES } from './families/seniorAndRare.ts';

export type { EventFamily } from './familyTypes.ts';

export const EVENT_FAMILIES: readonly EventFamily[] = [
  ...CHILDHOOD_EDUCATION_FAMILIES,
  ...ADULT_WORK_MONEY_FAMILIES,
  ...ADULT_LIFE_HEALTH_FAMILIES,
  ...SENIOR_AND_RARE_FAMILIES,
];

const STAT_TARGET: Record<Exclude<keyof FxShort, '$'>, string> = {
  h: 'happiness',
  hl: 'health',
  sm: 'smarts',
  lk: 'looks',
  st: 'stress',
  en: 'energy',
  fi: 'fitness',
  co: 'conduct',
  fa: 'fame',
  ls: 'lifeSatisfaction',
};

/** Dependants (infant/child) have no personal cash: guardians pay, so costs are never charged to them. */
function toEffects(fx: FxShort, dependant: boolean): EffectDescriptor[] {
  const out: EffectDescriptor[] = [];
  for (const [k, v] of Object.entries(fx) as [keyof FxShort, number][]) {
    if (!v) continue;
    if (k === '$' && v < 0 && dependant) continue;
    if (k === '$') {
      out.push(
        v > 0
          ? { domain: 'finance', op: 'add_cash', amount: v, payload: { descriptionTH: 'รายรับจากเหตุการณ์' } }
          : { domain: 'finance', op: 'deduct_cash', amount: Math.abs(v), payload: { descriptionTH: 'ค่าใช้จ่ายจากเหตุการณ์' } },
      );
    } else {
      out.push({ domain: 'stat', op: 'add_stat', targetId: STAT_TARGET[k], amount: v });
    }
  }
  return out;
}

function maxSpend(c: ChoiceDef, dependant: boolean): number {
  if (dependant) return 0;
  return Math.max(0, -(c.ok[1].$ ?? 0), -(c.bad[1].$ ?? 0));
}

function buildChoice(c: ChoiceDef, title: string, dependant: boolean) {
  const fill = (s: string) => s.replaceAll('{t}', title);
  const outcomes = [
    {
      id: `${c.id}_ok`,
      tier: c.pOk >= 85 ? ('success' as const) : ('partial_success' as const),
      weight: c.pOk,
      narrativeTH: fill(c.ok[0]),
      effects: toEffects(c.ok[1], dependant),
    },
  ];
  if (c.pOk < 100) {
    outcomes.push({
      id: `${c.id}_bad`,
      tier: 'failure' as never,
      weight: 100 - c.pOk,
      narrativeTH: fill(c.bad[0]),
      effects: toEffects(c.bad[1], dependant),
    });
  }
  const spend = maxSpend(c, dependant);
  return {
    id: c.id,
    labelTH: c.label,
    isDisabled: false,
    timePointsCost: c.cost ?? 0,
    ...(spend > 0 ? { minCashTHB: spend } : {}),
    outcomes,
  };
}

export function buildTemplatesFromFamily(f: EventFamily): EventTemplate[] {
  const dependant = f.stages.includes('infant') || f.stages.includes('child');
  return f.variants.map(([key, title, flavor]) =>
    EventTemplateSchema.parse({
      id: `tpl_${f.id}_${key}`,
      version: 1,
      status: 'approved',
      ownerId: 'system',
      sourceVerification: { isSimulated: true, sourceName: 'Thai Life Simulator original content' },
      titleTH: title,
      narrativeTH: `${f.intro} — ${flavor}`,
      category: f.category,
      semanticGroupId: `${f.id}_${key}`,
      rarity: f.rarity,
      tone: f.tone,
      allowedLifeStages: f.stages,
      ...(f.minAge !== undefined ? { minAge: f.minAge } : {}),
      ...(f.maxAge !== undefined ? { maxAge: f.maxAge } : {}),
      requiresFantasyMode: false,
      requiresOutdoorMode: false,
      cooldownYears: f.cooldown ?? 3,
      oncePerLife: f.oncePerLife ?? false,
      baseWeight: f.weight,
      choices: f.choices.map((c) => buildChoice(c, title, dependant)),
    }),
  );
}

/** Full approved catalog built from structured family data (>= 620 templates). */
export const APPROVED_EVENT_CATALOG: readonly EventTemplate[] = EVENT_FAMILIES.flatMap(buildTemplatesFromFamily);

export const sampleEventTemplatesCatalog = APPROVED_EVENT_CATALOG;
