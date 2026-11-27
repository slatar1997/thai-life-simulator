import {
  clampStat,
  GameState,
  Household,
  Person,
  Relationship,
  roundTHB,
} from '../../domain/index.ts';
import { postLedgerTransaction } from '../finance/index.ts';

export type InterpersonalActionId =
  | 'talk_chat'
  | 'spend_time'
  | 'ask_money'
  | 'give_money'
  | 'give_gift'
  | 'ask_advice'
  | 'help_or_care'
  | 'argue'
  | 'apologize_reconcile'
  | 'set_boundaries'
  | 'join_family_gathering'
  | 'cut_or_block'
  | 'reconnect';

export interface InterpersonalActionResult {
  ok: boolean;
  state: GameState;
  accepted: boolean;
  messageTH: string;
}

export function findRelationshipBetween(
  state: GameState,
  personAId: string,
  personBId: string,
): Relationship | undefined {
  return Object.values(state.relationships).find(
    (r) =>
      (r.personAId === personAId && r.personBId === personBId) ||
      (r.personAId === personBId && r.personBId === personAId),
  );
}

export function executeInterpersonalAction(
  state: GameState,
  actionId: InterpersonalActionId,
  targetPersonId: string,
  amountTHB = 0,
): InterpersonalActionResult {
  const protagonist = state.people[state.protagonistId];
  const target = state.people[targetPersonId];

  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, accepted: false, messageTH: 'ตัวละครหลักเสียชีวิตแล้ว' };
  }
  if (!target || !target.isAlive) {
    return { ok: false, state, accepted: false, messageTH: 'ไม่สามารถทำรายการกับบุคคลที่เสียชีวิตแล้วได้' };
  }

  const rel = findRelationshipBetween(state, protagonist.id, target.id);
  if (!rel) {
    return { ok: false, state, accepted: false, messageTH: 'ไม่พบความสัมพันธ์กับบุคคลนี้' };
  }

  if (rel.status === 'blocked' && actionId !== 'reconnect') {
    return { ok: false, state, accepted: false, messageTH: 'ความสัมพันธ์ถูกบล็อกอยู่ ไม่สามารถติดต่อได้' };
  }

  const yearCE = state.meta.calendarYearCE;
  const repeatFactor = rel.annualInteractionCount >= 3 ? 0.4 : 1.0;

  let nextState = state;
  let nextRel: Relationship = {
    ...rel,
    lastContactYearCE: yearCE,
    annualInteractionCount: rel.annualInteractionCount + 1,
  };
  const nextProtagonist: Person = { ...protagonist };
  const nextTarget: Person = { ...target };

  switch (actionId) {
    case 'talk_chat': {
      nextRel.closeness = clampStat(nextRel.closeness + 3 * repeatFactor);
      if (nextRel.conflict < 40) {
        nextProtagonist.secondaryStats = {
          ...nextProtagonist.secondaryStats,
          stress: clampStat(nextProtagonist.secondaryStats.stress - 2),
        };
      }
      break;
    }

    case 'spend_time': {
      const outingCost = Math.max(0, roundTHB(amountTHB || 200));
      if (outingCost > 0) {
        const led = postLedgerTransaction(nextState, {
          transactionId: `social_outing_${rel.id}_${yearCE}_${nextState.finance.ledger.length + 1}`,
          yearCE,
          subMonth: nextState.meta.subMonth,
          accountScope: 'personal_cash',
          direction: 'outflow',
          category: 'social',
          amountTHB: outingCost,
          descriptionTH: `ใช้เวลาและทำกิจกรรมร่วมกับ ${target.firstNameTH}`,
        });
        if (!led.ok) {
          return { ok: false, state, accepted: false, messageTH: 'เงินสดไม่เพียงพอสำหรับค่าใช้จ่ายกิจกรรม' };
        }
        nextState = led.state;
      }
      nextRel.closeness = clampStat(nextRel.closeness + 5 * repeatFactor);
      nextRel.trust = clampStat(nextRel.trust + 2 * repeatFactor);
      nextProtagonist.stats = {
        ...nextProtagonist.stats,
        happiness: clampStat(nextProtagonist.stats.happiness + 3),
      };
      break;
    }

    case 'ask_money': {
      const reqAmount = Math.max(100, roundTHB(amountTHB || 500));
      const npcCash = target.npcAutonomy?.cashTHB ?? 0;
      const canAfford = npcCash >= reqAmount;
      const willing =
        rel.closeness >= 40 &&
        rel.trust >= 35 &&
        rel.conflict < 60 &&
        target.personality.compassion >= 30;

      if (!canAfford || !willing) {
        nextRel.conflict = clampStat(nextRel.conflict + 3);
        nextState = {
          ...nextState,
          relationships: { ...nextState.relationships, [rel.id]: nextRel },
        };
        return {
          ok: true,
          state: nextState,
          accepted: false,
          messageTH: `${target.firstNameTH} ปฏิเสธคำขอเงิน (${!canAfford ? 'งบประมาณไม่พอ' : 'ความสัมพันธ์ยังไม่พร้อม'})`,
        };
      }

      const led = postLedgerTransaction(nextState, {
        transactionId: `ask_money_${rel.id}_${yearCE}_${nextState.finance.ledger.length + 1}`,
        yearCE,
        subMonth: nextState.meta.subMonth,
        accountScope: 'personal_cash',
        direction: 'inflow',
        category: 'gift',
        amountTHB: reqAmount,
        descriptionTH: `ได้รับเงินช่วยเหลือจาก ${target.firstNameTH}`,
      });
      if (led.ok) nextState = led.state;
      if (nextTarget.npcAutonomy) {
        nextTarget.npcAutonomy = {
          ...nextTarget.npcAutonomy,
          cashTHB: roundTHB(npcCash - reqAmount),
        };
      }
      nextRel.closeness = clampStat(nextRel.closeness + 1);
      break;
    }

    case 'give_money': {
      const giveAmount = Math.max(100, roundTHB(amountTHB || 1000));
      const led = postLedgerTransaction(nextState, {
        transactionId: `give_money_${rel.id}_${yearCE}_${nextState.finance.ledger.length + 1}`,
        yearCE,
        subMonth: nextState.meta.subMonth,
        accountScope: 'personal_cash',
        direction: 'outflow',
        category: 'gift',
        amountTHB: giveAmount,
        descriptionTH: `ให้เงิน ${target.firstNameTH}`,
      });
      if (!led.ok) {
        return { ok: false, state, accepted: false, messageTH: 'เงินสดไม่เพียงพอ' };
      }
      nextState = led.state;
      if (nextTarget.npcAutonomy) {
        nextTarget.npcAutonomy = {
          ...nextTarget.npcAutonomy,
          cashTHB: roundTHB(nextTarget.npcAutonomy.cashTHB + giveAmount),
        };
      }
      nextRel.closeness = clampStat(nextRel.closeness + 4 * repeatFactor);
      nextRel.respect = clampStat(nextRel.respect + 3 * repeatFactor);
      break;
    }

    case 'give_gift': {
      const giftCost = Math.max(100, roundTHB(amountTHB || 500));
      const led = postLedgerTransaction(nextState, {
        transactionId: `give_gift_${rel.id}_${yearCE}_${nextState.finance.ledger.length + 1}`,
        yearCE,
        subMonth: nextState.meta.subMonth,
        accountScope: 'personal_cash',
        direction: 'outflow',
        category: 'gift',
        amountTHB: giftCost,
        descriptionTH: `มอบของขวัญให้ ${target.firstNameTH}`,
      });
      if (!led.ok) {
        return { ok: false, state, accepted: false, messageTH: 'เงินสดไม่เพียงพอสำหรับซื้อของขวัญ' };
      }
      nextState = led.state;
      nextRel.closeness = clampStat(nextRel.closeness + 5 * repeatFactor);
      break;
    }

    case 'ask_advice': {
      if (rel.conflict > 60) {
        return { ok: true, state, accepted: false, messageTH: `${target.firstNameTH} ปฏิเสธการให้คำแนะนำเนื่องจากมีความขัดแย้งสูง` };
      }
      nextRel.respect = clampStat(nextRel.respect + 3 * repeatFactor);
      nextProtagonist.secondaryStats = {
        ...nextProtagonist.secondaryStats,
        conduct: clampStat(nextProtagonist.secondaryStats.conduct + 1),
      };
      break;
    }

    case 'help_or_care': {
      nextRel.closeness = clampStat(nextRel.closeness + 5 * repeatFactor);
      nextRel.trust = clampStat(nextRel.trust + 4 * repeatFactor);
      nextProtagonist.secondaryStats = {
        ...nextProtagonist.secondaryStats,
        conduct: clampStat(nextProtagonist.secondaryStats.conduct + 2),
        energy: clampStat(nextProtagonist.secondaryStats.energy - 5),
      };
      break;
    }

    case 'argue': {
      nextRel.conflict = clampStat(nextRel.conflict + 12);
      nextRel.closeness = clampStat(nextRel.closeness - 7);
      nextRel.trust = clampStat(nextRel.trust - 4);
      nextProtagonist.secondaryStats = {
        ...nextProtagonist.secondaryStats,
        stress: clampStat(nextProtagonist.secondaryStats.stress + 8),
      };
      nextRel.historyNotesTH = [
        ...nextRel.historyNotesTH,
        { year: yearCE, code: 'ARGUE', summaryTH: 'เกิดการโต้เถียงขัดแย้ง' },
      ];
      break;
    }

    case 'apologize_reconcile': {
      const canReconcile = nextRel.trust >= 15 || target.personality.compassion >= 50;
      if (!canReconcile) {
        return {
          ok: true,
          state,
          accepted: false,
          messageTH: `${target.firstNameTH} ยังไม่พร้อมให้อภัยในตอนนี้`,
        };
      }
      nextRel.conflict = clampStat(nextRel.conflict - 12);
      nextRel.closeness = clampStat(nextRel.closeness + 4);
      // Gradual trust recovery, never erases historyNotesTH
      nextRel.trust = clampStat(nextRel.trust + 3);
      nextRel.historyNotesTH = [
        ...nextRel.historyNotesTH,
        { year: yearCE, code: 'RECONCILE', summaryTH: 'ขอโทษและปรับความเข้าใจกัน (ยังบันทึกประวัติเดิมไว้)' },
      ];
      break;
    }

    case 'set_boundaries': {
      nextRel.conflict = clampStat(nextRel.conflict - 6);
      nextRel.closeness = clampStat(nextRel.closeness - 2);
      break;
    }

    case 'join_family_gathering': {
      const updatedRels = { ...nextState.relationships };
      for (const r of Object.values(updatedRels)) {
        if (r.relationCategory === 'family' && r.status === 'active') {
          updatedRels[r.id] = {
            ...r,
            closeness: clampStat(r.closeness + 3),
            lastContactYearCE: yearCE,
          };
        }
      }
      nextState = { ...nextState, relationships: updatedRels };
      nextRel = updatedRels[rel.id] ?? nextRel;
      break;
    }

    case 'cut_or_block': {
      nextRel.status = 'blocked';
      nextRel.closeness = clampStat(nextRel.closeness - 20);
      nextRel.historyNotesTH = [
        ...nextRel.historyNotesTH,
        { year: yearCE, code: 'BLOCKED', summaryTH: 'ตัดการติดต่อและบล็อกความสัมพันธ์' },
      ];
      break;
    }

    case 'reconnect': {
      if (nextRel.status === 'estranged' || nextRel.status === 'distant' || nextRel.status === 'blocked') {
        if (nextRel.trust < 10) {
          return {
            ok: true,
            state,
            accepted: false,
            messageTH: `${target.firstNameTH} ปฏิเสธการกลับมาติดต่อใหม่เนื่องจากความไว้วางใจต่ำเกินไป`,
          };
        }
        nextRel.status = 'active';
        nextRel.closeness = clampStat(nextRel.closeness + 5);
        nextRel.historyNotesTH = [
          ...nextRel.historyNotesTH,
          { year: yearCE, code: 'RECONNECT', summaryTH: 'กลับมาติดต่อกันอีกครั้ง' },
        ];
      }
      break;
    }
  }

  return {
    ok: true,
    accepted: true,
    state: {
      ...nextState,
      people: {
        ...nextState.people,
        [nextProtagonist.id]: nextProtagonist,
        [nextTarget.id]: nextTarget,
      },
      relationships: {
        ...nextState.relationships,
        [nextRel.id]: nextRel,
      },
    },
    messageTH: `ดำเนินการ ${actionId} กับ ${target.firstNameTH} เรียบร้อยแล้ว`,
  };
}

export function applyAnnualRelationshipDecay(state: GameState, currentYearCE: number): GameState {
  const nextRels = { ...state.relationships };

  for (const rel of Object.values(nextRels)) {
    if (rel.status === 'deceased_historical' || rel.status === 'divorced_ended' || rel.status === 'blocked') {
      continue;
    }
    const yearsSince = Math.max(0, currentYearCE - rel.lastContactYearCE);
    let nextCloseness = rel.closeness;
    let nextStatus = rel.status;

    if (yearsSince >= 1) {
      const rate = rel.relationCategory === 'family' ? 1.5 : 3.0;
      const decay = rate * Math.min(yearsSince, 5);
      nextCloseness = clampStat(rel.closeness - decay);
      if (nextCloseness < 20 && nextStatus === 'active') {
        nextStatus = 'distant';
      }
    }

    // เด็ก (≤12 ปี) ต้องสนิทกับครอบครัวมาก และไม่มีข้อขัดแย้ง
    const protagonistAge = state.people[state.protagonistId]?.age ?? 0;
    const childFamily = rel.relationCategory === 'family' && protagonistAge <= 12;
    if (childFamily) {
      nextCloseness = Math.max(nextCloseness, 85);
      nextStatus = 'active';
    }

    nextRels[rel.id] = {
      ...rel,
      conflict: childFamily ? 0 : rel.conflict,
      trust: childFamily ? Math.max(rel.trust, 85) : rel.trust,
      closeness: nextCloseness,
      status: nextStatus,
      annualInteractionCount: 0,
    };
  }

  return {
    ...state,
    relationships: nextRels,
  };
}

export function moveOutToNewHousehold(
  state: GameState,
  params: {
    housingType: Household['housingType'];
    monthlyRentTHB?: number;
    maxPetsAllowed?: number;
    nameTH?: string;
  },
): { ok: boolean; state: GameState; householdId?: string; messageTH: string } {
  const protagonist = state.people[state.protagonistId];
  if (!protagonist || !protagonist.isAlive) {
    return { ok: false, state, messageTH: 'ตัวละครเสียชีวิตแล้ว' };
  }
  if (protagonist.age < 18) {
    return { ok: false, state, messageTH: 'ผู้เยาว์อายุต่ำกว่า 18 ปีไม่สามารถย้ายออกแยกครัวเรือนเองได้' };
  }

  const nextHouseholds = { ...state.households };
  if (protagonist.householdId && nextHouseholds[protagonist.householdId]) {
    const oldHh = nextHouseholds[protagonist.householdId]!;
    nextHouseholds[oldHh.id] = {
      ...oldHh,
      memberPersonIds: oldHh.memberPersonIds.filter((id) => id !== protagonist.id),
      headPersonIds: oldHh.headPersonIds.filter((id) => id !== protagonist.id),
    };
  }

  const newHhId = `hh_${protagonist.id}_${state.meta.calendarYearCE}_${Object.keys(nextHouseholds).length + 1}`;
  const newHousehold: Household = {
    id: newHhId,
    version: 1,
    status: 'active',
    startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
    endDate: null,
    ownerId: protagonist.id,
    nameTH: params.nameTH ?? `บ้านของ${protagonist.firstNameTH}`,
    locationId: protagonist.residencyLocationId,
    housingType: params.housingType,
    residenceAssetId: null,
    activeRentMonthlyTHB: Math.max(0, params.monthlyRentTHB ?? (params.housingType === 'rented_room' ? 4500 : 0)),
    memberPersonIds: [protagonist.id],
    headPersonIds: [protagonist.id],
    expenseShareRatioByPersonId: { [protagonist.id]: 1.0 },
    minorCaregiverMap: {},
    sharedAssetIds: [],
    sharedLiabilityIds: [],
    wealthTier: 'working_class',
    lifestyleTier: 'normal',
    maxPetsAllowed: params.maxPetsAllowed ?? (params.housingType === 'rented_room' ? 1 : 2),
    petIds: [],
  };

  nextHouseholds[newHhId] = newHousehold;

  // Invariant: Moving out NEVER deletes Relationship records or financial obligations!
  return {
    ok: true,
    householdId: newHhId,
    state: {
      ...state,
      people: {
        ...state.people,
        [protagonist.id]: {
          ...protagonist,
          householdId: newHhId,
        },
      },
      households: nextHouseholds,
    },
    messageTH: 'ย้ายออกแยกครัวเรือนสำเร็จ (ความสัมพันธ์และภาระผูกพันเดิมยังคงอยู่ครบถ้วน)',
  };
}
