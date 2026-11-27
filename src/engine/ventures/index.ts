import {
  roundTHB,
  type ActionExecutionResult,
  type Business,
  type GameState,
  type PlayerActionRequest,
  type SimulationModule,
  type TurnContext,
} from '../../domain/index.ts';

export interface VentureModuleResult {
  success: boolean;
  messageTH: string;
  updatedState: GameState;
}

export function processLandlordTurn(state: GameState): VentureModuleResult {
  let rentIncome = 0;
  for (const asset of Object.values(state.finance.assets)) {
    if (asset.assetType === 'real_estate' && asset.isRentedOut) {
      rentIncome += roundTHB(asset.monthlyRentalIncomeTHB * 12);
    }
  }
  if (rentIncome <= 0) {
    return { success: true, messageTH: 'เก็บค่าเช่าและจัดการอสังหาริมทรัพย์เรียบร้อย', updatedState: state };
  }
  return {
    success: true,
    messageTH: `เก็บค่าเช่าอสังหาริมทรัพย์รวม ฿${rentIncome.toLocaleString()}`,
    updatedState: {
      ...state,
      finance: { ...state.finance, cashTHB: roundTHB(state.finance.cashTHB + rentIncome) },
    },
  };
}

export function processBusinessTurn(state: GameState): VentureModuleResult {
  const businesses = { ...state.ventures.businesses };
  let ownerDividend = 0;
  for (const [id, biz] of Object.entries(businesses)) {
    if (biz.status !== 'active') continue;
    const net = roundTHB(biz.lastYearRevenueTHB * 0.25);
    const nextCorpCash = roundTHB(biz.corporateCashTHB + net);
    const payout = net > 0 ? roundTHB(net * 0.4) : 0;
    ownerDividend += payout;
    businesses[id] = {
      ...biz,
      lastYearNetProfitTHB: net,
      corporateCashTHB: roundTHB(nextCorpCash - payout),
    };
  }
  return {
    success: true,
    messageTH:
      ownerDividend > 0
        ? `ธุรกิจมีกำไร ปันผลเข้ากระเป๋า ฿${ownerDividend.toLocaleString()}`
        : 'ธุรกิจดำเนินการตามปกติ',
    updatedState: {
      ...state,
      finance: { ...state.finance, cashTHB: roundTHB(state.finance.cashTHB + ownerDividend) },
      ventures: { ...state.ventures, businesses },
    },
  };
}

export function processThaiFarmingTurn(state: GameState): VentureModuleResult {
  const plotCount = state.ventures.farmPlots.length;
  if (plotCount <= 0) {
    return { success: true, messageTH: 'การเกษตรตามฤดูกาลดำเนินการเรียบร้อย', updatedState: state };
  }
  const harvestTHB = plotCount * 18000;
  return {
    success: true,
    messageTH: `เก็บเกี่ยวผลผลิตการเกษตร ${plotCount} แปลง รับเงิน ฿${harvestTHB.toLocaleString()}`,
    updatedState: {
      ...state,
      finance: { ...state.finance, cashTHB: roundTHB(state.finance.cashTHB + harvestTHB) },
    },
  };
}

export class VenturesModule implements SimulationModule {
  public readonly id = 'ventures';

  public onYearEnd(state: GameState, _ctx: TurnContext): GameState {
    let next = processLandlordTurn(state).updatedState;
    next = processBusinessTurn(next).updatedState;
    next = processThaiFarmingTurn(next).updatedState;
    return next;
  }

  public executePlayerAction(state: GameState, action: PlayerActionRequest, _ctx: TurnContext): ActionExecutionResult {
    const prot = state.people[state.protagonistId];
    if (!prot) return { ok: false, state, errorCode: 'NO_PROTAGONIST', messageTH: 'ไม่พบตัวละครหลัก' };

    if (action.actionId === 'found_business') {
      const capital = 30000;
      if (state.finance.cashTHB < capital) {
        return { ok: false, state, errorCode: 'INSUFFICIENT_CASH', messageTH: `ต้องใช้เงินทุนเริ่มต้น ฿${capital.toLocaleString()}` };
      }
      const id = `biz_${state.meta.calendarYearCE}_${Object.keys(state.ventures.businesses).length + 1}`;
      const biz: Business = {
        id,
        version: 1,
        status: 'active',
        startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
        endDate: null,
        ownerId: prot.id,
        nameTH: String(action.payload?.nameTH ?? 'ร้านค้าชุมชน'),
        sector: 'retail_food',
        locationId: state.world.currentLocationId,
        corporateCashTHB: capital,
        valuationTHB: capital * 2,
        employeeCount: 2,
        productionCapacityUnits: 100,
        reputationScore: 55,
        lastYearRevenueTHB: 120000,
        lastYearNetProfitTHB: 24000,
      };
      return {
        ok: true,
        state: {
          ...state,
          finance: { ...state.finance, cashTHB: roundTHB(state.finance.cashTHB - capital) },
          ventures: { ...state.ventures, businesses: { ...state.ventures.businesses, [id]: biz } },
        },
        messageTH: `เปิดกิจการ "${biz.nameTH}" เรียบร้อยแล้ว`,
      };
    }

    if (action.actionId === 'buy_farm_plot') {
      const cost = 25000;
      if (state.finance.cashTHB < cost) {
        return { ok: false, state, errorCode: 'INSUFFICIENT_CASH', messageTH: `ต้องใช้เงินซื้อแปลงเกษตร ฿${cost.toLocaleString()}` };
      }
      const plot = { id: `farm_${state.ventures.farmPlots.length + 1}`, cropTH: 'ข้าวหอมมะลิ', yearCE: state.meta.calendarYearCE };
      return {
        ok: true,
        state: {
          ...state,
          finance: { ...state.finance, cashTHB: roundTHB(state.finance.cashTHB - cost) },
          ventures: { ...state.ventures, farmPlots: [...state.ventures.farmPlots, plot] },
        },
        messageTH: 'ซื้อแปลงเกษตรและเริ่มเพาะปลูกข้าวหอมมะลิแล้ว',
      };
    }

    return { ok: false, state, errorCode: 'UNSUPPORTED_VENTURE_ACTION', messageTH: `ไม่รองรับคำสั่ง ${action.actionId}` };
  }
}
