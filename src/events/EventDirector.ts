import {
  type EventInstance,
  type EventTemplate,
  type GameState,
} from '../domain/index.ts';
import { type EventRarity, SeededRNGEngine } from '../rng/index.ts';
import { EventChainEngine } from './EventChainEngine.ts';
import { EventValidator } from './EventValidator.ts';
import { APPROVED_EVENT_CATALOG } from '../data/events/index.ts';
import { BASELINE_APPROVED_TEMPLATES, FallbackEngine } from './FallbackEngine.ts';

const DEFAULT_CATALOG: readonly EventTemplate[] = [...BASELINE_APPROVED_TEMPLATES, ...APPROVED_EVENT_CATALOG];

// Optional time alone does not make routine events worth interrupting play.
// Keep monetary decisions, lasting changes, and significant stat effects interactive.
function needsPlayerChoice(choices: EventInstance['choices']): boolean {
  return choices.some((choice) =>
    !choice.isDisabled && (
      (choice.minCashTHB ?? 0) > 0 ||
      choice.outcomes.some((outcome) =>
        outcome.weight > 0 && (
          Boolean(outcome.followUpChainId) ||
          outcome.effects.some((effect) =>
            effect.domain !== 'stat' ||
            effect.op !== 'add_stat' ||
            (effect.delayYears ?? 0) > 0 ||
            (effect.delayMonths ?? 0) > 0 ||
            Math.abs(effect.amount ?? 0) >= (effect.targetId === 'health' ? 8 : 15),
          )
        ),
      )
    ),
  );
}

export class EventDirector {
  private catalog: readonly EventTemplate[];
  private validator: EventValidator;

  constructor(catalog: readonly EventTemplate[] = DEFAULT_CATALOG, validator?: EventValidator) {
    this.catalog = catalog;
    this.validator = validator ?? new EventValidator();
  }

  public isTemplateEligible(state: GameState, tpl: EventTemplate, yearCE: number): boolean {
    if (tpl.status !== 'approved') return false;
    const prot = state.people[state.protagonistId];
    if (!prot || !prot.isAlive) return false;
    if (!tpl.allowedLifeStages.includes(prot.lifeStage)) return false;
    if (tpl.minAge !== undefined && prot.age < tpl.minAge) return false;
    if (tpl.maxAge !== undefined && prot.age > tpl.maxAge) return false;
    if (tpl.category === 'education' && prot.age < 18 && state.education.enrolledProgramIds.length === 0) return false;
    if (tpl.requiresFantasyMode && !state.meta.fantasyEnabled) return false;
    if (tpl.requiresOutdoorMode && !state.meta.outdoorEnabled) return false;
    if (tpl.effectiveStartYear !== undefined && yearCE < tpl.effectiveStartYear) return false;
    if (tpl.effectiveEndYear !== undefined && tpl.effectiveEndYear !== null && yearCE > tpl.effectiveEndYear) {
      return false;
    }

    // Cooldowns: 3y default, 10y for rare/epic/legendary, or oncePerLife
    const lastFiredYear = state.events.cooldownsByTemplateId[tpl.id];
    if (lastFiredYear !== undefined) {
      if (tpl.oncePerLife) return false;
      const requiredCooldown =
        tpl.rarity === 'rare' || tpl.rarity === 'epic' || tpl.rarity === 'legendary'
          ? Math.max(10, tpl.cooldownYears)
          : Math.max(3, tpl.cooldownYears);
      if (yearCE - lastFiredYear < requiredCooldown) {
        return false;
      }
    }

    return true;
  }

  public generateAnnualEvents(state: GameState, yearCE: number): {
    state: GameState;
    queuedEvents: EventInstance[];
  } {
    const prot = state.people[state.protagonistId];
    if (!prot || !prot.isAlive) {
      return { state, queuedEvents: [] };
    }

    const rng = SeededRNGEngine.fromSerialized({
      lifeId: state.meta.saveId,
      lifeSeed: state.meta.lifeSeed,
      rngVersion: 'tls-rng-v1',
      ruleSetVersion: state.world.ruleSetId,
      streamCursors: state.events.rngCursors,
      records: state.events.rngRecords,
    });

    // 1. Check due EventChains first (Priority 4 before random slots)
    const chainCheck = EventChainEngine.validateAndAdvanceChains(state, yearCE);
    let workingState = chainCheck.state;
    const proposedEvents: EventInstance[] = [];

    for (const dueChain of chainCheck.dueChains) {
      const chainEv: EventInstance = {
        id: `ev_chain_${dueChain.id}_${dueChain.currentStepIndex + 1}`,
        version: 1,
        status: 'proposed',
        startDate: { year: yearCE, subMonth: workingState.meta.subMonth },
        endDate: null,
        ownerId: prot.id,
        templateId: `chain_${dueChain.chainKey}`,
        source: 'procedural_fallback',
        yearCE,
        subMonth: workingState.meta.subMonth,
        titleTH: `เรื่องราวต่อเนื่อง: ${dueChain.chainKey} (ขั้นที่ ${dueChain.currentStepIndex + 1})`,
        narrativeTH: `เหตุการณ์ต่อเนื่องจากเรื่องราว "${dueChain.chainKey}" เดินทางมาถึงช่วงสำคัญแล้ว`,
        rarity: 'uncommon',
        choices: [
          {
            id: 'continue_chain',
            labelTH: 'ดำเนินการต่อตามสถานการณ์',
            isDisabled: false,
            timePointsCost: 0,
            outcomes: [
              {
                id: 'chain_step_ok',
                tier: 'success',
                weight: 100,
                narrativeTH: 'คุณก้าวผ่านช่วงสำคัญของเรื่องราวนี้ไปได้',
                effects: [{ domain: 'stat', op: 'add_stat', targetId: 'happiness', amount: 3 }],
                followUpChainId: dueChain.id,
                nextChainStepDelayYears: 1,
              },
            ],
          },
        ],
        rngRecordIds: [],
      };
      const v = this.validator.validate(workingState, chainEv, 'pre_queue');
      if (v.valid) {
        proposedEvents.push({ ...chainEv, status: 'queued' });
        workingState = EventChainEngine.advanceChainStep(workingState, dueChain.id, 1);
      }
    }

    // 2. Roll annual random event count (10/45/35/10%)
    const slotCount = rng.rollAnnualRandomEventCount(yearCE, `annual_count_${yearCE}`);
    const eligibleTemplates = this.catalog.filter((tpl) => this.isTemplateEligible(workingState, tpl, yearCE));

    const usedSemanticGroups = new Set<string>();
    const cooldowns = { ...workingState.events.cooldownsByTemplateId };
    let hasDecision = proposedEvents.length > 0;

    for (let slot = 0; slot < slotCount; slot += 1) {
      const remainingEligible = eligibleTemplates.filter((t) =>
        !usedSemanticGroups.has(t.semanticGroupId) && (!hasDecision || !needsPlayerChoice(t.choices)),
      );
      const countsByRarity: Record<EventRarity, number> = {
        common: 0,
        uncommon: 0,
        rare: 0,
        epic: 0,
        legendary: 0,
      };
      for (const t of remainingEligible) {
        countsByRarity[t.rarity] = countsByRarity[t.rarity] + 1;
      }

      const rolledRarity = rng.rollEventRarity(yearCE, countsByRarity, `rarity_${yearCE}_${slot}`);
      let chosenInstance: EventInstance | null = null;

      if (rolledRarity) {
        const pool = remainingEligible.filter((t) => t.rarity === rolledRarity);
        const candidates = (pool.length > 0 ? pool : remainingEligible).map((t) => ({
          item: t,
          eligible: true,
          baseWeight: t.baseWeight,
          semanticGroupId: t.semanticGroupId,
        }));
        const pick = rng.selectWeighted('event', yearCE, `pick_tpl_${yearCE}_${slot}`, candidates);
        if (pick.selected) {
          const inst = FallbackEngine.templateToInstance(
            workingState,
            pick.selected,
            'approved_catalog',
            `ev_${yearCE}_${slot}_${pick.selected.id}`,
            [pick.record.id],
          );
          const val = this.validator.validate(workingState, inst, 'pre_queue');
          if (val.valid) {
            chosenInstance = { ...inst, status: 'queued' };
            usedSemanticGroups.add(pick.selected.semanticGroupId);
            cooldowns[pick.selected.id] = yearCE;
          }
        }
      }

      // Tier 2 -> Tier 3 -> Tier 4 Offline Fallback Cascade
      if (!chosenInstance) {
        // A second consequential random event can wait for a future year.
        if (hasDecision) continue;
        const proc = FallbackEngine.generateProceduralEvent(workingState, rng, slot);
        if (this.validator.validate(workingState, proc, 'pre_queue').valid) {
          chosenInstance = { ...proc, status: 'queued' };
        } else {
          const statEv = FallbackEngine.generateStaticFallbackEvent(workingState, String(slot));
          if (this.validator.validate(workingState, statEv, 'pre_queue').valid) {
            chosenInstance = { ...statEv, status: 'queued' };
          } else {
            chosenInstance = { ...FallbackEngine.generateAmbientEvent(workingState, String(slot)), status: 'queued' };
          }
        }
      }

      if (needsPlayerChoice(chosenInstance.choices)) {
        hasDecision = true;
        proposedEvents.push(chosenInstance);
      } else {
        proposedEvents.push({ ...chosenInstance, choices: [] });
      }
    }

    const serialized = rng.serialize(10, yearCE);
    workingState = {
      ...workingState,
      events: {
        ...workingState.events,
        cooldownsByTemplateId: cooldowns,
        rngRecords: serialized.records,
        rngCursors: serialized.streamCursors,
      },
    };

    return {
      state: workingState,
      queuedEvents: proposedEvents,
    };
  }

  public revalidateQueuedEvent(state: GameState, event: EventInstance): boolean {
    const res = this.validator.validate(state, event, 'pre_display');
    return res.valid;
  }
}
