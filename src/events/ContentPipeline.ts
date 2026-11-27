import { type EventTemplate, EventTemplateSchema } from '../domain/index.ts';
import { ActionEffectRegistry } from './ActionEffectRegistry.ts';
import { SafetyFilter } from './SafetyFilter.ts';

export type ContentPipelineStage =
  | 'draft'
  | 'format_check'
  | 'condition_check'
  | 'all_choices_tested'
  | 'language_safety_check'
  | 'approved'
  | 'published';

export interface ContentPipelineReport {
  templateId: string;
  passed: boolean;
  reachedStage: ContentPipelineStage;
  errors: string[];
}

export class ContentPipeline {
  private registry: ActionEffectRegistry;

  constructor(registry?: ActionEffectRegistry) {
    this.registry = registry ?? new ActionEffectRegistry();
  }

  public evaluateTemplate(template: EventTemplate): ContentPipelineReport {
    const errors: string[] = [];

    // Stage 1 -> 2: Format check
    const parsed = EventTemplateSchema.safeParse(template);
    if (!parsed.success) {
      return {
        templateId: template.id,
        passed: false,
        reachedStage: 'draft',
        errors: ['Schema format validation failed'],
      };
    }

    // Stage 2 -> 3: Condition & effect check
    for (const choice of template.choices) {
      if (choice.isDisabled && !choice.disabledReasonTH) {
        errors.push(`Choice ${choice.id} is disabled without disabledReasonTH`);
      }
      for (const outcome of choice.outcomes) {
        for (const eff of outcome.effects) {
          const check = this.registry.validateEffectDescriptor(eff);
          if (!check.ok) {
            errors.push(`Choice ${choice.id} effect error: ${check.errorCode}`);
          }
        }
      }
    }
    if (errors.length > 0) {
      return { templateId: template.id, passed: false, reachedStage: 'condition_check', errors };
    }

    // Stage 3 -> 4: All choices tested (at least 1 outcome per choice, valid weights)
    for (const choice of template.choices) {
      if (choice.outcomes.length === 0) {
        errors.push(`Choice ${choice.id} has 0 outcomes`);
      }
      const totalWeight = choice.outcomes.reduce((acc, o) => acc + o.weight, 0);
      if (totalWeight <= 0) {
        errors.push(`Choice ${choice.id} has non-positive outcome weight sum`);
      }
    }
    if (errors.length > 0) {
      return { templateId: template.id, passed: false, reachedStage: 'all_choices_tested', errors };
    }

    // Stage 4 -> 5: Language & Safety check
    const minAge = template.allowedLifeStages.includes('child') || template.allowedLifeStages.includes('infant') ? 10 : 18;
    const corpus = `${template.titleTH} ${template.narrativeTH} ${template.choices.map((c) => c.labelTH).join(' ')}`;
    const safety = SafetyFilter.inspectText(corpus, { protagonistAge: minAge });
    if (!safety.safe) {
      return {
        templateId: template.id,
        passed: false,
        reachedStage: 'language_safety_check',
        errors: safety.reasons,
      };
    }

    // Stage 5 -> 6/7: Approved / Published
    const finalStage: ContentPipelineStage = template.status === 'approved' ? 'published' : 'approved';
    return {
      templateId: template.id,
      passed: true,
      reachedStage: finalStage,
      errors: [],
    };
  }

  public detectSemanticDuplicates(templates: readonly EventTemplate[]): Array<{ aId: string; bId: string; reason: string }> {
    const dupes: Array<{ aId: string; bId: string; reason: string }> = [];
    const bySignature = new Map<string, string>();

    for (const tpl of templates) {
      const effectsSig = tpl.choices
        .map((c) =>
          c.outcomes
            .map((o) => o.effects.map((e) => `${e.domain}:${e.op}:${e.targetId ?? ''}:${e.amount ?? ''}`).join(','))
            .join(';'),
        )
        .join('|');
      const sig = `${tpl.semanticGroupId}::${tpl.category}::${effectsSig}`;
      const existing = bySignature.get(sig);
      if (existing) {
        dupes.push({
          aId: existing,
          bId: tpl.id,
          reason: `Identical semanticGroupId/category/effects signature (${tpl.semanticGroupId})`,
        });
      } else {
        bySignature.set(sig, tpl.id);
      }
    }

    return dupes;
  }
}
