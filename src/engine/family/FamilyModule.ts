import {
  ActionExecutionResult,
  GameState,
  Household,
  PlayerActionRequest,
  SimulationModule,
  TurnContext,
  ValidationIssue,
} from '../../domain/index.ts';
import { spendTimePoints } from '../core/index.ts';
import {
  adoptChild,
  adoptOrBuyPet,
  advancePregnanciesSubMonth,
  careForPet,
  conceivePregnancy,
  ensureMinorGuardianship,
  processAnnualPets,
} from './childrenAndPets.ts';
import {
  applyAnnualRelationshipDecay,
  executeInterpersonalAction,
  InterpersonalActionId,
  moveOutToNewHousehold,
} from './relationships.ts';
import {
  advanceRomanticStage,
  attendCouplesCounseling,
  divorceSpouse,
  marryPartner,
  adultRomanticIntimacy,
  flirtWithPerson,
  makeFriendOrConnection,
  meetRomanticPartner,
  processMonthlySpousalAndChildSupport,
} from './romanceAndMarriage.ts';

export class FamilyModule implements SimulationModule {
  public readonly id = 'family';

  public onSubMonthTick(state: GameState, ctx: TurnContext, month: number): GameState {
    const protagonist = state.people[state.protagonistId];
    if (!protagonist || !protagonist.isAlive) return state;

    let nextState = advancePregnanciesSubMonth(state, ctx.yearCE, month);
    nextState = processMonthlySpousalAndChildSupport(nextState, ctx.yearCE, month);
    nextState = ensureMinorGuardianship(nextState);
    return nextState;
  }

  public onYearEnd(state: GameState, ctx: TurnContext): GameState {
    let nextState = applyAnnualRelationshipDecay(state, ctx.yearCE);
    nextState = processAnnualPets(nextState, ctx.yearCE);
    nextState = ensureMinorGuardianship(nextState);
    return nextState;
  }

  public executePlayerAction(
    state: GameState,
    action: PlayerActionRequest,
    _ctx: TurnContext,
  ): ActionExecutionResult {
    const tp = spendTimePoints(state, action.timePointsCost);
    if (!tp.ok) {
      return { ok: false, state, errorCode: tp.errorCode, messageTH: 'แต้มเวลาไม่เพียงพอหรือไม่สามารถทำรายการได้' };
    }
    const workingState = tp.state;
    const payload = action.payload ?? {};

    switch (action.actionId) {
      case 'interpersonal': {
        const res = executeInterpersonalAction(
          workingState,
          payload.interpersonalAction as InterpersonalActionId,
          String(payload.targetPersonId ?? ''),
          payload.amountTHB !== undefined ? Number(payload.amountTHB) : 0,
        );
        return {
          ok: res.ok,
          state: res.ok ? res.state : state,
          messageTH: res.messageTH,
        };
      }

      case 'move_out_household': {
        const res = moveOutToNewHousehold(workingState, {
          housingType: (payload.housingType as Household['housingType']) ?? 'rented_room',
          monthlyRentTHB: payload.monthlyRentTHB !== undefined ? Number(payload.monthlyRentTHB) : undefined,
          maxPetsAllowed: payload.maxPetsAllowed !== undefined ? Number(payload.maxPetsAllowed) : undefined,
        });
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'romantic_intimacy': {
        const res = adultRomanticIntimacy(workingState, String(payload.targetPersonId ?? ''), {
          protectedIntimacy: payload.protectedIntimacy !== false,
        });
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'flirt_person': {
        const res = flirtWithPerson(workingState, String(payload.targetPersonId ?? ''));
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'make_friend': {
        const res = makeFriendOrConnection(
          workingState,
          (payload.channel as 'school' | 'social' | 'workplace') ?? 'social',
        );
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'meet_romantic_partner': {
        const res = meetRomanticPartner(
          workingState,
          (payload.channel as Parameters<typeof meetRomanticPartner>[1]) ?? 'activity',
        );
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'advance_romantic_stage': {
        const res = advanceRomanticStage(
          workingState,
          String(payload.partnerId ?? ''),
          payload.targetStage as 'dating' | 'exclusive' | 'cohabiting' | 'engaged',
        );
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'marry_partner': {
        const res = marryPartner(workingState, String(payload.partnerId ?? ''), {
          weddingTier: payload.weddingTier as 'simple_registry' | 'traditional_thai' | 'grand_hotel' | undefined,
          hasPrenup: Boolean(payload.hasPrenup),
        });
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'couples_counseling': {
        const res = attendCouplesCounseling(workingState, String(payload.partnerId ?? ''));
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'divorce_spouse': {
        const res = divorceSpouse(
          workingState,
          String(payload.partnerId ?? ''),
          payload.custodialParentByChildId as Record<string, string> | undefined,
        );
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'conceive_pregnancy': {
        const res = conceivePregnancy(
          workingState,
          payload.coParentPersonId ? String(payload.coParentPersonId) : null,
          Boolean(payload.isIVF),
        );
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'adopt_child': {
        const res = adoptChild(
          workingState,
          payload.childAge !== undefined ? Number(payload.childAge) : 3,
        );
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'adopt_pet': {
        const res = adoptOrBuyPet(workingState, {
          nameTH: String(payload.nameTH ?? 'น้องหมา'),
          species: (payload.species as 'dog' | 'cat' | 'bird' | 'fish' | 'exotic') ?? 'dog',
          fromShelter: Boolean(payload.fromShelter),
        });
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      case 'care_pet': {
        const res = careForPet(
          workingState,
          String(payload.petId ?? ''),
          (payload.petAction as 'feed' | 'play' | 'walk' | 'train' | 'vet' | 'rehome') ?? 'feed',
        );
        return { ok: res.ok, state: res.ok ? res.state : state, messageTH: res.messageTH };
      }

      default:
        return { ok: false, state, errorCode: 'UNKNOWN_ACTION', messageTH: `ไม่รู้จักคำสั่งครอบครัว: ${action.actionId}` };
    }
  }

  public validateInvariants(state: GameState): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    for (const person of Object.values(state.people)) {
      if (person.isAlive && person.age < 18) {
        const hasLivingGuardian = person.guardianIds.some(
          (gid) => gid === 'foster_care_institution' || state.people[gid]?.isAlive,
        );
        if (!hasLivingGuardian) {
          issues.push({
            code: 'FAMILY_ORPHAN_NO_GUARDIAN',
            severity: 'error',
            messageTH: `ผู้เยาว์ ${person.id} ไม่มีผู้ปกครองที่มีชีวิต`,
            path: `people.${person.id}.guardianIds`,
          });
        }
      }
    }

    for (const hh of Object.values(state.households)) {
      const alivePets = hh.petIds.filter((pid) => state.ventures.pets[pid]?.status === 'alive');
      if (alivePets.length > hh.maxPetsAllowed) {
        issues.push({
          code: 'FAMILY_PET_CAP_EXCEEDED',
          severity: 'error',
          messageTH: `ครัวเรือน ${hh.id} มีสัตว์เลี้ยงเกินจำนวนที่อนุญาต (${alivePets.length}/${hh.maxPetsAllowed})`,
          path: `households.${hh.id}.petIds`,
        });
      }
    }

    return issues;
  }
}
