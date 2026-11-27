import {
  type ActionExecutionResult,
  type GameState,
  type PlayerActionRequest,
  type SimulationModule,
  type TurnContext,
  type ValidationIssue,
} from '../../domain/index.ts';
import { getLocationById } from '../../data/locations/index.ts';
import { advanceAnnualMarket } from './macroEconomy.ts';
import {
  applyForNaturalization,
  applyForVisa,
  convertCurrency,
  migrateAbroad,
  processAnnualResidencyAndVisas,
  relocateDomesticProvince,
  travelToDestination,
  type VisaType,
} from './migrationAndTravel.ts';
import {
  catchUpOuterCircleNpc,
  simulateInnerCircleNpcsAnnual,
  validateFamilyGraphInvariants,
} from './npcSimulation.ts';
import { generateOfflineNpcDialogue } from './npcDialogue.ts';

export class WorldModule implements SimulationModule {
  public readonly id = 'world';

  public onSubMonthTick(state: GameState, ctx: TurnContext, month: number): GameState {
    if (month === 12) {
      return processAnnualResidencyAndVisas(state, ctx.yearCE);
    }
    return state;
  }

  public onYearEnd(state: GameState, ctx: TurnContext): GameState {
    let nextState = advanceAnnualMarket(state, ctx.yearCE);
    nextState = simulateInnerCircleNpcsAnnual(nextState, ctx.yearCE);
    return nextState;
  }

  public executePlayerAction(
    state: GameState,
    action: PlayerActionRequest,
    ctx: TurnContext,
  ): ActionExecutionResult {
    const payload = action.payload ?? {};

    switch (action.actionId) {
      case 'world:travel_domestic':
      case 'world:travel_abroad': {
        const destId = typeof payload.destinationLocationId === 'string' ? payload.destinationLocationId : '';
        const cost = typeof payload.costTHB === 'number' ? payload.costTHB : undefined;
        const res = travelToDestination(state, destId, cost);
        return { ok: res.ok, state: res.state, errorCode: res.errorCode, messageTH: res.messageTH };
      }
      case 'world:relocate_province': {
        const targetId = typeof payload.targetProvinceId === 'string' ? payload.targetProvinceId : '';
        const cost = typeof payload.movingCostTHB === 'number' ? payload.movingCostTHB : 12000;
        const res = relocateDomesticProvince(state, targetId, cost);
        return { ok: res.ok, state: res.state, errorCode: res.errorCode, messageTH: res.messageTH };
      }
      case 'world:apply_visa': {
        const targetId = typeof payload.targetLocationId === 'string' ? payload.targetLocationId : '';
        const visaType = (typeof payload.visaType === 'string' ? payload.visaType : 'tourist') as VisaType;
        const res = applyForVisa(state, targetId, visaType);
        return { ok: res.ok, state: res.state, errorCode: res.errorCode, messageTH: res.messageTH };
      }
      case 'world:migrate_abroad': {
        const targetId = typeof payload.targetLocationId === 'string' ? payload.targetLocationId : '';
        const cost = typeof payload.movingCostTHB === 'number' ? payload.movingCostTHB : 45000;
        const res = migrateAbroad(state, targetId, cost);
        return { ok: res.ok, state: res.state, errorCode: res.errorCode, messageTH: res.messageTH };
      }
      case 'world:apply_naturalization': {
        const targetId = typeof payload.targetLocationId === 'string' ? payload.targetLocationId : undefined;
        const res = applyForNaturalization(state, targetId);
        return { ok: res.ok, state: res.state, errorCode: res.errorCode, messageTH: res.messageTH };
      }
      case 'world:convert_currency': {
        const from = typeof payload.fromCurrency === 'string' ? payload.fromCurrency : 'THB';
        const to = typeof payload.toCurrency === 'string' ? payload.toCurrency : 'USD';
        const amount = typeof payload.amount === 'number' ? payload.amount : 0;
        const res = convertCurrency(state, from, to, amount);
        return { ok: res.ok, state: res.state, errorCode: res.errorCode, messageTH: res.messageTH };
      }
      case 'npc:interact_structured': {
        const npcId = typeof payload.npcId === 'string' ? payload.npcId : '';
        const npc = state.people[npcId];
        if (!npc || !npc.isAlive) {
          return {
            ok: false,
            state,
            errorCode: 'NPC_DECEASED_OR_MISSING',
            messageTH: 'ไม่สามารถโต้ตอบกับบุคคลที่เสียชีวิตหรือไม่มีอยู่ได้',
          };
        }
        let nextState = catchUpOuterCircleNpc(state, npcId, ctx.yearCE);
        const topic = (typeof payload.topic === 'string' ? payload.topic : 'greeting') as
          | 'greeting'
          | 'catch_up'
          | 'advice'
          | 'ask_help';
        const dialogue = generateOfflineNpcDialogue(nextState, npcId, topic);
        const relEntry = Object.entries(nextState.relationships).find(
          ([, r]) =>
            (r.personAId === nextState.protagonistId && r.personBId === npcId) ||
            (r.personBId === nextState.protagonistId && r.personAId === npcId),
        );
        if (relEntry) {
          const [rid, rel] = relEntry;
          nextState = {
            ...nextState,
            relationships: {
              ...nextState.relationships,
              [rid]: {
                ...rel,
                lastContactYearCE: ctx.yearCE,
                closeness: Math.min(100, rel.closeness + 2),
              },
            },
          };
        }
        return {
          ok: true,
          state: nextState,
          messageTH: dialogue?.lineTH ?? 'สนทนากับตัวละครเรียบร้อย',
        };
      }
      default:
        return {
          ok: false,
          state,
          errorCode: 'UNSUPPORTED_WORLD_ACTION',
          messageTH: `ไม่รองรับคำสั่ง ${action.actionId}`,
        };
    }
  }

  public validateInvariants(state: GameState): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const prot = state.people[state.protagonistId];

    if (prot) {
      if (!getLocationById(prot.birthLocationId)) {
        issues.push({
          code: 'INVALID_BIRTH_LOCATION',
          severity: 'error',
          messageTH: `ไม่พบ birthLocationId: ${prot.birthLocationId}`,
          path: 'people.protagonist.birthLocationId',
        });
      }
      if (!getLocationById(prot.residencyLocationId)) {
        issues.push({
          code: 'INVALID_RESIDENCY_LOCATION',
          severity: 'error',
          messageTH: `ไม่พบ residencyLocationId: ${prot.residencyLocationId}`,
          path: 'people.protagonist.residencyLocationId',
        });
      }
      if (prot.citizenshipLocationIds.length < 1) {
        issues.push({
          code: 'MISSING_CITIZENSHIP',
          severity: 'error',
          messageTH: 'ตัวละครต้องมีสัญชาติอย่างน้อย 1 แห่ง',
          path: 'people.protagonist.citizenshipLocationIds',
        });
      }
    }

    if (state.world.market) {
      const cpi = state.world.market.cumulativeCpiIndex;
      if (cpi < 0.5 || cpi > 5.0) {
        issues.push({
          code: 'CPI_OUT_OF_BOUNDS',
          severity: 'error',
          messageTH: `cumulativeCpiIndex (${cpi}) ออกนอกกรอบ [0.5, 5.0]`,
          path: 'world.market.cumulativeCpiIndex',
        });
      }
      const inf = state.world.market.inflationRate;
      if (inf < -0.05 || inf > 0.2) {
        issues.push({
          code: 'INFLATION_OUT_OF_BOUNDS',
          severity: 'error',
          messageTH: `inflationRate (${inf}) ออกนอกกรอบ [-0.05, 0.20]`,
          path: 'world.market.inflationRate',
        });
      }
    }

    issues.push(...validateFamilyGraphInvariants(state));
    return issues;
  }
}
