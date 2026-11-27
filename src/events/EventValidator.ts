import {
  type EventInstance,
  EventInstanceSchema,
  type GameState,
} from '../domain/index.ts';
import { ActionEffectRegistry } from './ActionEffectRegistry.ts';
import { SafetyFilter } from './SafetyFilter.ts';

export type ValidationPass = 'pre_queue' | 'pre_display' | 'pre_apply';

export interface EventValidationError {
  layer:
    | 'schema_format'
    | 'context'
    | 'feasibility'
    | 'narrative_consistency'
    | 'choice_completeness'
    | 'effect_bounds'
    | 'safety_injection';
  code: string;
  messageTH: string;
}

export interface EventValidationResult {
  valid: boolean;
  pass: ValidationPass;
  errors: EventValidationError[];
  referencedNpcIds: string[];
}

export class EventValidator {
  private registry: ActionEffectRegistry;

  constructor(registry?: ActionEffectRegistry) {
    this.registry = registry ?? new ActionEffectRegistry();
  }

  public validate(
    state: GameState,
    event: EventInstance,
    pass: ValidationPass,
    options?: {
      selectedChoiceId?: string;
      previouslyDisplayedEvent?: EventInstance;
      allowDeceasedNpcContext?: boolean;
    },
  ): EventValidationResult {
    const errors: EventValidationError[] = [];
    const referencedNpcIds = new Set<string>();

    // Layer 1: Schema / Format
    const schemaRes = EventInstanceSchema.safeParse(event);
    if (!schemaRes.success) {
      errors.push({
        layer: 'schema_format',
        code: 'INVALID_EVENT_SCHEMA',
        messageTH: 'โครงสร้างเหตุการณ์ไม่ผ่านการตรวจสอบ Schema',
      });
    }
    if (event.titleTH.length > 140 || event.narrativeTH.length > 1200) {
      errors.push({
        layer: 'schema_format',
        code: 'TEXT_LENGTH_EXCEEDED',
        messageTH: 'ข้อความเหตุการณ์ยาวเกินกำหนด',
      });
    }

    // Immutability Rule (Sec 74 L675): Once displayed, never silently swap choices
    if (options?.previouslyDisplayedEvent && (pass === 'pre_display' || pass === 'pre_apply')) {
      const prevIds = options.previouslyDisplayedEvent.choices.map((c) => c.id).join('|');
      const curIds = event.choices.map((c) => c.id).join('|');
      if (prevIds !== curIds) {
        errors.push({
          layer: 'choice_completeness',
          code: 'DISPLAYED_CHOICES_MUTATED',
          messageTH: 'ห้ามเปลี่ยนรายการตัวเลือกของเหตุการณ์ที่แสดงให้ผู้เล่นเห็นแล้ว',
        });
      }
    }

    // Layer 2: Context (yearCE, protagonist alive, referenced NPCs exist & alive)
    const prot = state.people[state.protagonistId];
    if (!prot || !prot.isAlive) {
      errors.push({
        layer: 'context',
        code: 'PROTAGONIST_DECEASED',
        messageTH: 'ตัวละครหลักเสียชีวิตแล้ว',
      });
    }

    if (event.yearCE !== state.meta.calendarYearCE) {
      errors.push({
        layer: 'context',
        code: 'STALE_EVENT_YEAR',
        messageTH: `ปีของเหตุการณ์ (${event.yearCE}) ไม่ตรงกับปีปัจจุบัน (${state.meta.calendarYearCE})`,
      });
    }

    // Layer 7: Safety & Prompt Injection on title/narrative/choices
    const protAge = prot?.age ?? 0;
    const textCorpus = [
      event.titleTH,
      event.narrativeTH,
      ...event.choices.map((c) => `${c.labelTH} ${c.descriptionTH ?? ''}`),
      ...event.choices.flatMap((c) => c.outcomes.map((o) => o.narrativeTH)),
    ].join('\n');

    const safety = SafetyFilter.inspectText(textCorpus, { protagonistAge: protAge });
    if (!safety.safe) {
      errors.push({
        layer: 'safety_injection',
        code: safety.reasons[0] ?? 'SAFETY_VIOLATION',
        messageTH: 'เนื้อหาเหตุการณ์ไม่ผ่านตัวกรองความปลอดภัยหรือพบข้อความแทรกคำสั่ง',
      });
    }

    // Check choices, feasibility, effect bounds, and referenced NPCs
    let executableChoicesCount = 0;
    for (const choice of event.choices) {
      if (choice.isDisabled && !choice.disabledReasonTH) {
        errors.push({
          layer: 'choice_completeness',
          code: 'DISABLED_CHOICE_MISSING_REASON',
          messageTH: `ตัวเลือกที่ถูกปิด (${choice.id}) ต้องระบุ disabledReasonTH`,
        });
      }

      const hasCash = choice.minCashTHB === undefined || state.finance.cashTHB >= choice.minCashTHB;
      if (!choice.isDisabled && hasCash) {
        executableChoicesCount += 1;
      }

      if (pass === 'pre_apply' && options?.selectedChoiceId && choice.id !== options.selectedChoiceId) {
        continue;
      }

      for (const outcome of choice.outcomes) {
        for (const eff of outcome.effects) {
          // Layer 6: Effect Bounds & High-Privilege Exclusion
          const effCheck = this.registry.validateEffectDescriptor(eff);
          if (!effCheck.ok) {
            errors.push({
              layer: 'effect_bounds',
              code: effCheck.errorCode ?? 'INVALID_EFFECT',
              messageTH: effCheck.messageTH ?? 'ผลลัพธ์ไม่ผ่านเกณฑ์ความปลอดภัย',
            });
          }

          // Layer 2 & 3: Referenced NPC existence & living check + asset ownership
          if (eff.domain === 'relationship' && eff.targetId) {
            referencedNpcIds.add(eff.targetId);
            const npc = state.people[eff.targetId];
            if (!npc) {
              errors.push({
                layer: 'context',
                code: 'REFERENCED_NPC_MISSING',
                messageTH: `ไม่พบบุคคลที่อ้างอิงในเหตุการณ์ (${eff.targetId})`,
              });
            } else if (!npc.isAlive && !options?.allowDeceasedNpcContext) {
              errors.push({
                layer: 'context',
                code: 'REFERENCED_NPC_DECEASED',
                messageTH: `บุคคลที่อ้างอิงในเหตุการณ์เสียชีวิตแล้ว (${npc.firstNameTH})`,
              });
            }
          }

          if (eff.domain === 'finance' && eff.op === 'remove_asset' && eff.targetId) {
            const asset = state.finance.assets[eff.targetId];
            if (!asset || asset.status === 'sold' || asset.status === 'destroyed') {
              errors.push({
                layer: 'feasibility',
                code: 'UNOWNED_ASSET_SALE',
                messageTH: 'ไม่สามารถขายทรัพย์สินที่ไม่ได้ถือครองอยู่',
              });
            }
          }

          if (eff.domain === 'finance' && eff.op === 'deduct_cash' && eff.amount !== undefined) {
            if (pass === 'pre_apply' && options?.selectedChoiceId === choice.id && state.finance.cashTHB < eff.amount) {
              errors.push({
                layer: 'feasibility',
                code: 'INSUFFICIENT_CASH_FOR_EFFECT',
                messageTH: 'เงินสดไม่เพียงพอสำหรับผลลัพธ์ที่เลือก',
              });
            }
          }
        }
      }
    }

    // Layer 5: Choice Completeness (ambient has 0 choices; interactive events must have >= 1 executable choice)
    if (event.source !== 'ambient' && event.choices.length > 0 && executableChoicesCount === 0) {
      errors.push({
        layer: 'choice_completeness',
        code: 'NO_EXECUTABLE_CHOICE',
        messageTH: 'ไม่มีตัวเลือกที่สามารถกดใช้งานได้เลย',
      });
    }

    // Layer 4: Narrative–Effect Consistency (if AI generated and claims bereavement/deceased parent gift while dead)
    if (event.source === 'ai_generated' && /รับเงิน|ของขวัญ|โอนเงิน/.test(event.narrativeTH)) {
      const hasAnyFinanceGain = event.choices.some((c) =>
        c.outcomes.some((o) =>
          o.effects.some((e) => e.domain === 'finance' && (e.op === 'add_cash' || e.op === 'add_bank')),
        ),
      );
      if (!hasAnyFinanceGain && event.choices.length > 0) {
        errors.push({
          layer: 'narrative_consistency',
          code: 'NARRATIVE_EFFECT_MISMATCH',
          messageTH: 'ข้อความเหตุการณ์ระบุการรับเงินแต่ไม่มีผลลัพธ์ทางการเงินที่สอดคล้องกัน',
        });
      }
    }

    // Pre-apply specific check: selected choice must exist and be executable
    if (pass === 'pre_apply' && options?.selectedChoiceId) {
      const chosen = event.choices.find((c) => c.id === options.selectedChoiceId);
      if (!chosen) {
        errors.push({
          layer: 'choice_completeness',
          code: 'CHOICE_NOT_FOUND',
          messageTH: 'ไม่พบตัวเลือกที่ระบุ',
        });
      } else if (chosen.isDisabled) {
        errors.push({
          layer: 'feasibility',
          code: 'CHOICE_DISABLED',
          messageTH: chosen.disabledReasonTH ?? 'ตัวเลือกนี้ไม่สามารถใช้งานได้',
        });
      } else if (chosen.minCashTHB !== undefined && state.finance.cashTHB < chosen.minCashTHB) {
        errors.push({
          layer: 'feasibility',
          code: 'INSUFFICIENT_MIN_CASH',
          messageTH: 'เงินสดไม่ถึงเกณฑ์ขั้นต่ำของตัวเลือกนี้',
        });
      }
    }

    return {
      valid: errors.length === 0,
      pass,
      errors,
      referencedNpcIds: [...referencedNpcIds],
    };
  }
}
