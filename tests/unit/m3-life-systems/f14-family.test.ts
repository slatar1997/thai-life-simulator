import { describe, expect, it } from 'vitest';
import {
  createNewLife,
  DEFAULT_TH_RULESET,
  SimulationModuleRegistry,
  TurnProcessor,
} from '../../../src/engine/core/index.ts';
import {
  adoptChild,
  adoptOrBuyPet,
  advanceRomanticStage,
  applyAnnualRelationshipDecay,
  careForPet,
  computeCompatibilityScore,
  conceivePregnancy,
  divorceSpouse,
  ensureMinorGuardianship,
  executeInterpersonalAction,
  FamilyModule,
  marryPartner,
  meetRomanticPartner,
  moveOutToNewHousehold,
} from '../../../src/engine/family/index.ts';

function makeAdultState(seed = 'f14-seed', age = 26) {
  const birthYearCE = 2000;
  let state = createNewLife({
    lifeSeed: seed,
    birthYearCE,
    socioTierOverride: 'middle_class',
    familyStructureOverride: 'two_parent',
  });
  state = {
    ...state,
    meta: { ...state.meta, calendarYearCE: birthYearCE + age },
    people: {
      ...state.people,
      [state.protagonistId]: {
        ...state.people[state.protagonistId]!,
        age,
        lifeStage: age >= 60 ? 'senior' : 'adult',
        stats: { happiness: 75, health: 85, smarts: 70, looks: 70 },
      },
    },
    finance: {
      ...state.finance,
      cashTHB: 500000,
      bankBalanceTHB: 1000000,
    },
  };
  return state;
}

describe('F14: Family, Romance, Children & Pets', () => {
  it('supports interpersonal actions with NPC consent/refusal, reconciliation preserving history, and annual neglect decay', () => {
    const state = makeAdultState();
    const rel = Object.values(state.relationships)[0]!;
    rel.closeness = 65;
    const targetId = rel.personAId === state.protagonistId ? rel.personBId : rel.personAId;

    const talkRes = executeInterpersonalAction(state, 'talk_chat', targetId);
    expect(talkRes.ok).toBe(true);
    expect(talkRes.accepted).toBe(true);
    expect(talkRes.state.relationships[rel.id]!.closeness).toBeGreaterThan(rel.closeness);

    const argueRes = executeInterpersonalAction(talkRes.state, 'argue', targetId);
    expect(argueRes.state.relationships[rel.id]!.conflict).toBeGreaterThan(rel.conflict);
    expect(argueRes.state.relationships[rel.id]!.historyNotesTH.some((n) => n.code === 'ARGUE')).toBe(true);

    const recRes = executeInterpersonalAction(argueRes.state, 'apologize_reconcile', targetId);
    expect(recRes.ok).toBe(true);
    // History notes are preserved, never erased
    expect(recRes.state.relationships[rel.id]!.historyNotesTH.some((n) => n.code === 'ARGUE')).toBe(true);
    expect(recRes.state.relationships[rel.id]!.historyNotesTH.some((n) => n.code === 'RECONCILE')).toBe(true);

    // Annual neglect decay
    const decayed = applyAnnualRelationshipDecay(recRes.state, state.meta.calendarYearCE + 4);
    expect(decayed.relationships[rel.id]!.closeness).toBeLessThan(recRes.state.relationships[rel.id]!.closeness);

    // Move out preserves relationships
    const moved = moveOutToNewHousehold(decayed, { housingType: 'rented_room', monthlyRentTHB: 4500 });
    expect(moved.ok).toBe(true);
    expect(Object.keys(moved.state.relationships).length).toBe(Object.keys(decayed.relationships).length);
  });

  it('supports 4-axis romance, compatibility, RuleSet marriage equality/age gates, prenup, and divorce custody reassignment', () => {
    let state = makeAdultState('f14-rom', 28);
    const met = meetRomanticPartner(state, 'workplace');
    expect(met.ok).toBe(true);
    expect(met.partner).toBeDefined();
    state = met.state;
    const partnerId = met.partner!.id;

    const compat = computeCompatibilityScore(state.people[state.protagonistId]!, state.people[partnerId]!, met.relationship);
    expect(compat).toBeGreaterThanOrEqual(0);
    expect(compat).toBeLessThanOrEqual(100);

    const dated = advanceRomanticStage(state, partnerId, 'dating');
    expect(dated.ok).toBe(true);
    expect(dated.accepted).toBe(true);
    state = dated.state;

    // RuleSet marriage equality gate check
    const restrictedRuleSet = { ...DEFAULT_TH_RULESET, marriageEqualityAllowed: false };
    const sameGenderState = {
      ...state,
      people: {
        ...state.people,
        [partnerId]: {
          ...state.people[partnerId]!,
          genderIdentity: state.people[state.protagonistId]!.genderIdentity,
        },
      },
    };
    const blockedMarriage = marryPartner(sameGenderState, partnerId, { ruleSet: restrictedRuleSet });
    expect(blockedMarriage.ok).toBe(false);

    // Legal marriage with prenup
    const married = marryPartner(state, partnerId, { weddingTier: 'traditional_thai', hasPrenup: true });
    expect(married.ok).toBe(true);
    state = married.state;
    expect(state.people[state.protagonistId]!.spouseId).toBe(partnerId);

    // Adopt a child so we can verify custody reassignment on divorce
    const adopted = adoptChild(state, 4);
    expect(adopted.ok).toBe(true);
    state = adopted.state;
    const childId = adopted.child!.id;

    const divorced = divorceSpouse(state, partnerId, { [childId]: state.protagonistId });
    expect(divorced.ok).toBe(true);
    expect(divorced.state.people[state.protagonistId]!.spouseId).toBeNull();
    expect(divorced.state.people[childId]!.guardianIds).toContain(state.protagonistId);
    expect(divorced.state.people[childId]!.isAlive).toBe(true);
  });

  it('handles 12-submonth pregnancy gestation through TurnProcessor, orphan guardian reassignment, and pet caps', () => {
    let state = makeAdultState('f14-preg', 27);
    const preg = conceivePregnancy(state, null, false);
    expect(preg.ok).toBe(true);
    state = preg.state;

    const registry = new SimulationModuleRegistry();
    registry.register(new FamilyModule());
    const processor = new TurnProcessor(registry);

    // Running 1 full annual turn (12 sub-months) advances gestation from 0 -> 9 and delivers child!
    const turn = processor.startAnnualTurn(state);
    expect(turn.ok).toBe(true);
    state = turn.state;
    expect(state.people[state.protagonistId]!.childIds.length).toBe(1);
    const newbornId = state.people[state.protagonistId]!.childIds[0]!;
    expect(state.people[newbornId]!.age).toBe(0);

    // Orphan guardian reassignment invariant
    const orphanedState = {
      ...state,
      people: {
        ...state.people,
        [state.protagonistId]: {
          ...state.people[state.protagonistId]!,
          isAlive: false,
          status: 'deceased' as const,
        },
      },
    };
    const reassigned = ensureMinorGuardianship(orphanedState);
    expect(reassigned.people[newbornId]!.guardianIds.length).toBeGreaterThan(0);

    // Pet ownership cap enforcement & care
    const hhId = state.people[state.protagonistId]!.householdId!;
    const cappedState = {
      ...state,
      households: {
        ...state.households,
        [hhId]: { ...state.households[hhId]!, maxPetsAllowed: 1 },
      },
    };
    const pet1 = adoptOrBuyPet(cappedState, { nameTH: 'เจ้าตูบ', species: 'dog', fromShelter: true });
    expect(pet1.ok).toBe(true);
    const pet2 = adoptOrBuyPet(pet1.state, { nameTH: 'เจ้าเหมียว', species: 'cat', fromShelter: true });
    expect(pet2.ok).toBe(false);

    const vetRes = careForPet(pet1.state, pet1.pet!.id, 'vet');
    expect(vetRes.ok).toBe(true);
    const rehomeRes = careForPet(vetRes.state, pet1.pet!.id, 'rehome');
    expect(rehomeRes.ok).toBe(true);
    expect(rehomeRes.state.ventures.pets[pet1.pet!.id]!.status).toBe('rehomed');
  });
});
