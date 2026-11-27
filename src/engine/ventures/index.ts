import {
  roundTHB,
  type ActionExecutionResult,
  type Business,
  type GameState,
  type PlayerActionRequest,
  type SimulationModule,
  type TurnContext,
} from '../../domain/index.ts';
import { postLedgerTransaction } from '../finance/index.ts';

export interface VentureModuleResult {
  success: boolean;
  messageTH: string;
  updatedState: GameState;
}

export function processLandlordTurn(state: GameState): VentureModuleResult {
  let rentIncome = 0;
  for (const asset of Object.values(state.finance.assets)) {
    if (
      asset.assetType === 'real_estate' &&
      (asset.status === 'owned' || asset.status === 'mortgaged') &&
      asset.isRentedOut &&
      asset.monthlyRentalIncomeTHB > 0
    ) {
      rentIncome += roundTHB(asset.monthlyRentalIncomeTHB * 12);
    }
  }
  if (rentIncome <= 0) {
    return { success: true, messageTH: 'เก็บค่าเช่าและจัดการอสังหาริมทรัพย์เรียบร้อย', updatedState: state };
  }
  // FinanceModule.onSubMonthTick already credits monthlyRentalIncomeTHB 12x/year
  // into bank_deposit via postLedgerTransaction; report annual summary without double-crediting.
  return {
    success: true,
    messageTH: `สรุปรายได้ค่าเช่าอสังหาริมทรัพย์ประจำปีรวม ฿${rentIncome.toLocaleString()} (รับเข้าบัญชีรายเดือนแล้ว)`,
    updatedState: state,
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
  let nextState: GameState = {
    ...state,
    ventures: { ...state.ventures, businesses },
  };
  if (ownerDividend > 0) {
    const led = postLedgerTransaction(nextState, {
      transactionId: `biz_dividend_${state.meta.calendarYearCE}`,
      yearCE: state.meta.calendarYearCE,
      subMonth: 12,
      accountScope: 'personal_cash',
      direction: 'inflow',
      category: 'business_dividend',
      amountTHB: ownerDividend,
      descriptionTH: `เงินปันผลจากธุรกิจประจำปี ${state.meta.calendarYearCE}`,
    });
    if (led.ok) {
      nextState = led.state;
    }
  }
  return {
    success: true,
    messageTH:
      ownerDividend > 0
        ? `ธุรกิจมีกำไร ปันผลเข้ากระเป๋า ฿${ownerDividend.toLocaleString()}`
        : 'ธุรกิจดำเนินการตามปกติ',
    updatedState: nextState,
  };
}

export function processThaiFarmingTurn(state: GameState): VentureModuleResult {
  const plotCount = state.ventures.farmPlots.length;
  if (plotCount <= 0) {
    return { success: true, messageTH: 'การเกษตรตามฤดูกาลดำเนินการเรียบร้อย', updatedState: state };
  }
  const harvestTHB = plotCount * 18000;
  const led = postLedgerTransaction(state, {
    transactionId: `farm_harvest_${state.meta.calendarYearCE}`,
    yearCE: state.meta.calendarYearCE,
    subMonth: 12,
    accountScope: 'personal_cash',
    direction: 'inflow',
    category: 'farming_income',
    amountTHB: harvestTHB,
    descriptionTH: `เก็บเกี่ยวผลผลิตการเกษตร ${plotCount} แปลง ประจำปี ${state.meta.calendarYearCE}`,
  });
  return {
    success: true,
    messageTH: `เก็บเกี่ยวผลผลิตการเกษตร ${plotCount} แปลง รับเงิน ฿${harvestTHB.toLocaleString()}`,
    updatedState: led.ok ? led.state : state,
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
      const id = `biz_${state.meta.calendarYearCE}_${Object.keys(state.ventures.businesses).length + 1}`;
      const nameTH = String(action.payload?.nameTH ?? 'ร้านค้าชุมชน');
      const led = postLedgerTransaction(state, {
        transactionId: `found_business_${id}`,
        yearCE: state.meta.calendarYearCE,
        subMonth: state.meta.subMonth,
        accountScope: 'personal_cash',
        direction: 'outflow',
        category: 'business_investment',
        amountTHB: capital,
        descriptionTH: `เงินทุนเริ่มต้นเปิดกิจการ "${nameTH}"`,
      });
      if (!led.ok) {
        return { ok: false, state, errorCode: 'INSUFFICIENT_CASH', messageTH: `ต้องใช้เงินทุนเริ่มต้น ฿${capital.toLocaleString()}` };
      }
      const biz: Business = {
        id,
        version: 1,
        status: 'active',
        startDate: { year: state.meta.calendarYearCE, subMonth: state.meta.subMonth },
        endDate: null,
        ownerId: prot.id,
        nameTH,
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
          ...led.state,
          ventures: { ...led.state.ventures, businesses: { ...led.state.ventures.businesses, [id]: biz } },
        },
        messageTH: `เปิดกิจการ "${biz.nameTH}" เรียบร้อยแล้ว`,
      };
    }

    if (action.actionId === 'buy_farm_plot') {
      const cost = 25000;
      const plotId = `farm_${state.ventures.farmPlots.length + 1}`;
      const led = postLedgerTransaction(state, {
        transactionId: `buy_farm_plot_${plotId}_${state.meta.calendarYearCE}_${state.meta.subMonth}`,
        yearCE: state.meta.calendarYearCE,
        subMonth: state.meta.subMonth,
        accountScope: 'personal_cash',
        direction: 'outflow',
        category: 'farm_investment',
        amountTHB: cost,
        descriptionTH: 'ซื้อแปลงเกษตรเพื่อเพาะปลูกข้าวหอมมะลิ',
      });
      if (!led.ok) {
        return { ok: false, state, errorCode: 'INSUFFICIENT_CASH', messageTH: `ต้องใช้เงินซื้อแปลงเกษตร ฿${cost.toLocaleString()}` };
      }
      const plot = { id: plotId, cropTH: 'ข้าวหอมมะลิ', yearCE: state.meta.calendarYearCE };
      return {
        ok: true,
        state: {
          ...led.state,
          ventures: { ...led.state.ventures, farmPlots: [...led.state.ventures.farmPlots, plot] },
        },
        messageTH: 'ซื้อแปลงเกษตรและเริ่มเพาะปลูกข้าวหอมมะลิแล้ว',
      };
    }

    return { ok: false, state, errorCode: 'UNSUPPORTED_VENTURE_ACTION', messageTH: `ไม่รองรับคำสั่ง ${action.actionId}` };
  }
}
