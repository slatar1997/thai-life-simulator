import {
  type CareerGroupId,
  type GameState,
  type Market,
  MarketSchema,
  roundTHB,
} from '../../domain/index.ts';
import { ALL_LOCATIONS, FOREIGN_COUNTRY_LOCATIONS, getLocationById } from '../../data/locations/index.ts';
import { SeededRNGEngine } from '../../rng/index.ts';

type EconomicRegime = Market['economicRegime'];

const REGIME_TRANSITIONS: Record<EconomicRegime, Array<{ regime: EconomicRegime; weight: number }>> = {
  boom: [
    { regime: 'boom', weight: 30 },
    { regime: 'expansion', weight: 45 },
    { regime: 'neutral', weight: 20 },
    { regime: 'slowdown', weight: 5 },
  ],
  expansion: [
    { regime: 'boom', weight: 15 },
    { regime: 'expansion', weight: 45 },
    { regime: 'neutral', weight: 30 },
    { regime: 'slowdown', weight: 10 },
  ],
  neutral: [
    { regime: 'expansion', weight: 25 },
    { regime: 'neutral', weight: 45 },
    { regime: 'slowdown', weight: 22 },
    { regime: 'recession', weight: 8 },
  ],
  slowdown: [
    { regime: 'neutral', weight: 30 },
    { regime: 'slowdown', weight: 40 },
    { regime: 'recession', weight: 20 },
    { regime: 'expansion', weight: 10 },
  ],
  recession: [
    { regime: 'recession', weight: 25 },
    { regime: 'slowdown', weight: 40 },
    { regime: 'neutral', weight: 30 },
    { regime: 'expansion', weight: 5 },
  ],
};

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function buildInitialFxMap(): Record<string, number> {
  const fx: Record<string, number> = { THB: 1 };
  for (const loc of FOREIGN_COUNTRY_LOCATIONS) {
    fx[loc.currencyCode] = loc.baseFxRateToTHB;
  }
  return fx;
}

export function createInitialMarket(yearCE: number, scopeLocationId = 'TH-10'): Market {
  return MarketSchema.parse({
    id: `market_${yearCE}`,
    version: 1,
    status: 'active',
    startDate: { year: yearCE, subMonth: 1 },
    endDate: null,
    ownerId: 'world',
    yearCE,
    baseAnchorYearCE: yearCE,
    scopeLocationId,
    economicRegime: 'neutral',
    inflationRate: 0.024,
    cumulativeCpiIndex: 1.0,
    policyInterestRate: 0.025,
    loanBaseSpread: 0.045,
    realEstatePriceIndex: 1.0,
    assetClassAnnualReturns: {
      stocks: 0.07,
      mutualFunds: 0.055,
      bonds: 0.032,
      gold: 0.04,
      crypto: 0.1,
      termDeposit: 0.018,
    },
    laborDemandMultiplierByGroup: {
      C01: 1.0,
      C02: 1.0,
      C03: 1.1,
      C04: 1.0,
      C10: 1.05,
      C11: 0.95,
    },
    agriCommodityPricesTHB: {
      paddyRicePerTon: 10500,
      rubberSheetPerKg: 58,
      oilPalmPerKg: 6.2,
      tropicalFruitPerKg: 35,
      sugarcanePerTon: 1150,
      coffeePerKg: 95,
      broilerPerKg: 42,
      beefCattlePerHead: 28000,
      farmedFishPerKg: 68,
      farmedShrimpPerKg: 185,
    },
    fxRatesToTHB: buildInitialFxMap(),
    noisyMarketSignalsTH: [
      {
        sectorOrAsset: 'หุ้นไทยและเทคโนโลยี',
        headlineTH: 'นักวิเคราะห์คาดการณ์เศรษฐกิจทรงตัวในกรอบปกติ',
        reliabilityHint: 'macro_report',
      },
    ],
    activeWorldEvents: [],
  });
}

function getRegimeInflationBase(regime: EconomicRegime): number {
  switch (regime) {
    case 'boom':
      return 0.045;
    case 'expansion':
      return 0.03;
    case 'neutral':
      return 0.022;
    case 'slowdown':
      return 0.012;
    case 'recession':
      return -0.005;
  }
}

export function advanceAnnualMarket(state: GameState, yearCE: number): GameState {
  const prev = state.world.market ?? createInitialMarket(yearCE - 1, state.world.currentLocationId);
  const rng = SeededRNGEngine.fromSerialized({
    lifeId: state.meta.saveId,
    lifeSeed: state.meta.lifeSeed,
    rngVersion: 'tls-rng-v1',
    ruleSetVersion: state.world.ruleSetId,
    streamCursors: state.events.rngCursors,
    records: state.events.rngRecords,
  });

  // 1. Regime Markov transition
  const transitions = REGIME_TRANSITIONS[prev.economicRegime];
  const regimeRes = rng.selectWeighted(
    'world',
    yearCE,
    `macro_regime_${yearCE}`,
    transitions.map((t) => ({ item: t.regime, eligible: true, baseWeight: t.weight })),
  );
  const nextRegime: EconomicRegime = regimeRes.selected ?? 'neutral';

  // 2. Bounded inflation & cumulative CPI [0.5, 5.0]
  const infNoise = (rng.nextFloat('world', yearCE, `macro_inf_${yearCE}`) - 0.5) * 0.024;
  const inflationRate = Number(clamp(getRegimeInflationBase(nextRegime) + infNoise, -0.05, 0.2).toFixed(4));
  const cumulativeCpiIndex = Number(clamp(prev.cumulativeCpiIndex * (1 + inflationRate), 0.5, 5.0).toFixed(4));

  const policyInterestRate = Number(
    clamp(
      nextRegime === 'boom' ? 0.04 : nextRegime === 'recession' ? 0.0125 : 0.025 + inflationRate * 0.3,
      0,
      0.25,
    ).toFixed(4),
  );
  const realEstateDelta =
    nextRegime === 'boom' ? 0.06 : nextRegime === 'expansion' ? 0.035 : nextRegime === 'recession' ? -0.04 : 0.015;
  const realEstatePriceIndex = Number(clamp(prev.realEstatePriceIndex * (1 + realEstateDelta), 0.4, 4.0).toFixed(4));

  const stockBase =
    nextRegime === 'boom' ? 0.16 : nextRegime === 'expansion' ? 0.1 : nextRegime === 'neutral' ? 0.06 : nextRegime === 'slowdown' ? 0.01 : -0.12;
  const stockNoise = (rng.nextFloat('world', yearCE, `macro_stock_${yearCE}`) - 0.5) * 0.14;
  const cryptoNoise = (rng.nextFloat('world', yearCE, `macro_crypto_${yearCE}`) - 0.5) * 0.5;
  const goldNoise = (rng.nextFloat('world', yearCE, `macro_gold_${yearCE}`) - 0.5) * 0.1;

  // 3. FX drift bounded within [0.5 * base, 2.0 * base]
  const nextFxRates: Record<string, number> = { THB: 1 };
  for (const loc of FOREIGN_COUNTRY_LOCATIONS) {
    const prevRate = prev.fxRatesToTHB[loc.currencyCode] ?? loc.baseFxRateToTHB;
    const drift = (rng.nextFloat('world', yearCE, `fx_${loc.currencyCode}_${yearCE}`) - 0.5) * 0.1; // +-5%
    nextFxRates[loc.currencyCode] = Number(
      clamp(prevRate * (1 + drift), loc.baseFxRateToTHB * 0.5, loc.baseFxRateToTHB * 2.0).toFixed(4),
    );
  }

  // 4. Agri commodity bounded drift
  const agriNoise = () => 1 + (rng.nextFloat('world', yearCE, `agri_${yearCE}`) - 0.5) * 0.18;
  const agri = prev.agriCommodityPricesTHB;

  // 5. Canonical province-scoped or sector-scoped World Events (single worldEventId)
  const activeWorldEvents: Market['activeWorldEvents'] = [];
  const targetLoc = getLocationById(state.world.currentLocationId) ?? ALL_LOCATIONS[0]!;
  const floodRoll = rng.rollProbability('world', yearCE, `world_flood_${yearCE}`, targetLoc.hazardProfile.floodAnnualProb * 0.45);
  if (floodRoll.success) {
    // Pick 1-3 affected provinces deterministically
    const affectedIds = [targetLoc.id];
    activeWorldEvents.push({
      worldEventId: `we_flood_${yearCE}_${targetLoc.id}`,
      type: 'flood',
      affectedLocationIds: affectedIds,
      affectedGroups: ['C11', 'C15'],
      startYearCE: yearCE,
      endYearCE: yearCE,
      severity: Number((0.25 + rng.nextFloat('world', yearCE, `flood_sev_${yearCE}`) * 0.5).toFixed(2)),
      headlineTH: `น้ำท่วมฉับพลันในพื้นที่${targetLoc.provinceOrStateNameTH} กระทบการเดินทางและเกษตรกรรมท้องถิ่น`,
    });
  } else if (nextRegime === 'recession') {
    activeWorldEvents.push({
      worldEventId: `we_layoffs_${yearCE}`,
      type: 'sector_layoffs',
      affectedLocationIds: ALL_LOCATIONS.slice(0, 5).map((l) => l.id),
      affectedGroups: ['C07', 'C09', 'C15'],
      startYearCE: yearCE,
      endYearCE: yearCE,
      severity: 0.45,
      headlineTH: 'ภาวะเศรษฐกิจชะลอตัวทำให้บางภาคธุรกิจปรับลดพนักงานบางส่วน',
    });
  } else if (nextRegime === 'boom') {
    activeWorldEvents.push({
      worldEventId: `we_tech_boom_${yearCE}`,
      type: 'sector_boom',
      affectedLocationIds: ['TH-10', 'TH-20', 'TH-50'],
      affectedGroups: ['C03', 'C04', 'C17'],
      startYearCE: yearCE,
      endYearCE: yearCE,
      severity: 0.6,
      headlineTH: 'ตลาดเทคโนโลยีและการเงินขยายตัวโดดเด่น ความต้องการแรงงานทักษะสูงเพิ่ม',
    });
  }

  const nextMarket: Market = MarketSchema.parse({
    ...prev,
    id: `market_${yearCE}`,
    yearCE,
    economicRegime: nextRegime,
    inflationRate,
    cumulativeCpiIndex,
    policyInterestRate,
    loanBaseSpread: Number(clamp(0.03 + policyInterestRate * 0.5, 0.01, 0.25).toFixed(4)),
    realEstatePriceIndex,
    assetClassAnnualReturns: {
      stocks: Number((stockBase + stockNoise).toFixed(4)),
      mutualFunds: Number((stockBase * 0.7 + stockNoise * 0.6).toFixed(4)),
      bonds: Number((policyInterestRate + 0.01).toFixed(4)),
      gold: Number((0.03 + goldNoise).toFixed(4)),
      crypto: Number((stockBase * 1.2 + cryptoNoise).toFixed(4)),
      termDeposit: Number(clamp(policyInterestRate * 0.75, 0.005, 0.08).toFixed(4)),
    },
    laborDemandMultiplierByGroup: {
      ...prev.laborDemandMultiplierByGroup,
      C03: nextRegime === 'boom' ? 1.35 : nextRegime === 'recession' ? 0.85 : 1.1,
      C09: nextRegime === 'recession' ? 0.75 : 1.0,
      C11: floodRoll.success ? 0.8 : 1.0,
    } satisfies Partial<Record<CareerGroupId, number>>,
    agriCommodityPricesTHB: {
      paddyRicePerTon: roundTHB(clamp(agri.paddyRicePerTon * agriNoise(), 6000, 22000)),
      rubberSheetPerKg: roundTHB(clamp(agri.rubberSheetPerKg * agriNoise(), 28, 120)),
      oilPalmPerKg: roundTHB(clamp(agri.oilPalmPerKg * agriNoise(), 3, 14)),
      tropicalFruitPerKg: roundTHB(clamp(agri.tropicalFruitPerKg * agriNoise(), 15, 90)),
      sugarcanePerTon: roundTHB(clamp(agri.sugarcanePerTon * agriNoise(), 700, 2200)),
      coffeePerKg: roundTHB(clamp(agri.coffeePerKg * agriNoise(), 50, 250)),
      broilerPerKg: roundTHB(clamp(agri.broilerPerKg * agriNoise(), 25, 80)),
      beefCattlePerHead: roundTHB(clamp(agri.beefCattlePerHead * agriNoise(), 15000, 55000)),
      farmedFishPerKg: roundTHB(clamp(agri.farmedFishPerKg * agriNoise(), 35, 130)),
      farmedShrimpPerKg: roundTHB(clamp(agri.farmedShrimpPerKg * agriNoise(), 95, 350)),
    },
    fxRatesToTHB: nextFxRates,
    noisyMarketSignalsTH: [
      {
        sectorOrAsset: nextRegime === 'boom' ? 'ตลาดทุน' : 'อสังหาริมทรัพย์',
        headlineTH:
          nextRegime === 'boom'
            ? 'กระแสเงินทุนไหลเข้าต่อเนื่อง แต่ผู้เชี่ยวชาญเตือนความผันผวน'
            : 'ตลาดยังมีความไม่แน่นอน นักลงทุนควรกระจายความเสี่ยง',
        reliabilityHint: 'analyst_view',
      },
    ],
    activeWorldEvents,
  });

  const serialized = rng.serialize(10, yearCE);
  let nextState: GameState = {
    ...state,
    world: {
      ...state.world,
      market: nextMarket,
    },
    events: {
      ...state.events,
      rngRecords: serialized.records,
      rngCursors: serialized.streamCursors,
    },
  };

  nextState = applyWorldEventImpacts(nextState, nextMarket, yearCE);
  return nextState;
}

export function applyWorldEventImpacts(state: GameState, market: Market, yearCE: number): GameState {
  if (market.activeWorldEvents.length === 0) return state;

  const nextAssets = { ...state.finance.assets };
  let totalRepairCostTHB = 0;

  for (const we of market.activeWorldEvents) {
    if (yearCE < we.startYearCE || yearCE > we.endYearCE) continue;
    if (we.type === 'flood' || we.type === 'drought' || we.type === 'storm') {
      const affectedSet = new Set(we.affectedLocationIds);
      for (const [aid, asset] of Object.entries(nextAssets)) {
        if (asset.status !== 'owned' && asset.status !== 'mortgaged') continue;
        // Province-scoped impact: ONLY assets in affectedLocationIds are impacted!
        if (!asset.locationId || !affectedSet.has(asset.locationId)) continue;
        const damageRatio = 0.03 * we.severity;
        const newVal = roundTHB(Math.max(1000, asset.currentMarketValueTHB * (1 - damageRatio)));
        totalRepairCostTHB = roundTHB(totalRepairCostTHB + asset.currentMarketValueTHB * damageRatio * 0.25);
        nextAssets[aid] = {
          ...asset,
          currentMarketValueTHB: newVal,
        };
      }
    }
  }

  return {
    ...state,
    finance: {
      ...state.finance,
      assets: nextAssets,
      bankBalanceTHB: roundTHB(Math.max(0, state.finance.bankBalanceTHB - Math.min(Math.max(0, state.finance.bankBalanceTHB), totalRepairCostTHB))),
      cashTHB: roundTHB(Math.max(0, state.finance.cashTHB - Math.max(0, totalRepairCostTHB - Math.max(0, state.finance.bankBalanceTHB)))),
    },
  };
}
