import {
  type CareerGroupId,
  type Location,
  LocationSchema,
} from '../../domain/index.ts';
import {
  DEFAULT_TH_RULESET,
  THAI_PROVINCES_77,
  type ThaiProvinceMeta,
  type ThaiRegion,
} from '../../engine/core/thaiLocations.ts';

function roundMoney(n: number): number {
  return Math.round(n / 100) * 100;
}

function buildRegionalLaborDemand(meta: ThaiProvinceMeta): Record<CareerGroupId, number> {
  const base: Record<CareerGroupId, number> = {
    C01: 1.0,
    C02: 1.0,
    C03: 1.0,
    C04: 0.9,
    C05: 0.9,
    C06: 0.95,
    C07: 1.0,
    C08: 1.0,
    C09: 0.95,
    C10: 0.9,
    C11: 0.85,
    C12: 0.9,
    C13: 0.9,
    C14: 0.9,
    C15: 0.95,
    C16: 0.85,
    C17: 0.95,
    C18: 0.9,
    C19: 1.0,
    C20: 1.0,
    C21: 0.9,
    C22: 1.0,
    C23: 0.8,
    C24: 0.7,
    C25: 0.8,
    C26: 0.85,
    C27: 0.9,
    C28: 0.85,
    C29: 0.8,
  };

  if (meta.region === 'bangkok' || meta.id === 'TH-12' || meta.id === 'TH-11' || meta.id === 'TH-13') {
    base.C03 = 1.45; // Tech
    base.C04 = 1.5; // Finance
    base.C05 = 1.4; // Law
    base.C17 = 1.4; // Media/Creative
    base.C25 = 1.35; // Entertainment
    base.C07 = 1.3; // Corporate
    base.C11 = 0.45; // Agriculture lower in BKK metro
  } else if (meta.region === 'east') {
    base.C09 = 1.5; // Manufacturing / Industrial
    base.C13 = 1.35; // Logistics / Port
    base.C02 = 1.25; // Engineering
    base.C10 = 1.2; // Hospitality
  } else if (meta.region === 'south') {
    base.C10 = meta.id === 'TH-83' || meta.id === 'TH-81' || meta.id === 'TH-84' ? 1.65 : 1.15; // Tourism
    base.C11 = 1.25; // Rubber / Palm / Fishery
    base.C13 = 1.15;
  } else if (meta.region === 'north') {
    base.C10 = meta.id === 'TH-50' || meta.id === 'TH-57' ? 1.45 : 1.05;
    base.C11 = 1.3;
    base.C17 = meta.id === 'TH-50' ? 1.25 : 0.95;
  } else if (meta.region === 'northeast') {
    base.C11 = 1.45; // Rice / Agriculture
    base.C09 = 1.1;
    base.C15 = 1.1; // Retail / Trade
  } else {
    base.C11 = 1.25;
    base.C09 = 1.1;
  }

  return base;
}

function buildHazardProfile(region: ThaiRegion, id: string): Location['hazardProfile'] {
  switch (region) {
    case 'bangkok':
      return {
        floodAnnualProb: 0.24,
        droughtAnnualProb: 0.02,
        stormAnnualProb: 0.14,
        smogOrHeatProb: 0.35,
      };
    case 'central':
      return {
        floodAnnualProb: id === 'TH-14' || id === 'TH-15' ? 0.28 : 0.2,
        droughtAnnualProb: 0.08,
        stormAnnualProb: 0.12,
        smogOrHeatProb: 0.22,
      };
    case 'north':
      return {
        floodAnnualProb: 0.12,
        droughtAnnualProb: 0.14,
        stormAnnualProb: 0.1,
        smogOrHeatProb: 0.42,
      };
    case 'northeast':
      return {
        floodAnnualProb: 0.14,
        droughtAnnualProb: 0.32,
        stormAnnualProb: 0.14,
        smogOrHeatProb: 0.25,
      };
    case 'east':
      return {
        floodAnnualProb: 0.16,
        droughtAnnualProb: 0.1,
        stormAnnualProb: 0.18,
        smogOrHeatProb: 0.18,
      };
    case 'west':
      return {
        floodAnnualProb: 0.12,
        droughtAnnualProb: 0.16,
        stormAnnualProb: 0.12,
        smogOrHeatProb: 0.2,
      };
    case 'south':
      return {
        floodAnnualProb: 0.26,
        droughtAnnualProb: 0.04,
        stormAnnualProb: 0.28,
        smogOrHeatProb: 0.08,
      };
  }
}

export const THAI_PROVINCE_LOCATIONS: readonly Location[] = THAI_PROVINCES_77.map((meta) =>
  LocationSchema.parse({
    id: meta.id,
    version: 1,
    status: 'approved',
    ownerId: 'system',
    sourceVerification: {
      isSimulated: true,
      notesTH: 'ข้อมูลจำลองจังหวัดในประเทศไทย 77 จังหวัด อ้างอิงโครงสร้างเศรษฐกิจภูมิภาค',
    },
    countryCode: 'TH',
    countryNameTH: 'ประเทศไทย',
    countryNameEN: 'Thailand',
    isThailand: true,
    isBangkok: meta.id === 'TH-10',
    thaiRegion: meta.region,
    provinceOrStateNameTH: meta.nameTH,
    provinceOrStateNameEN: meta.nameEN,
    currencyCode: 'THB',
    baseFxRateToTHB: 1,
    primaryLanguageCode: 'th',
    costOfLivingMultiplier: meta.costOfLivingMultiplier,
    monthlyLivingBasketTHB: {
      frugal: roundMoney(7000 * meta.costOfLivingMultiplier),
      normal: roundMoney(15000 * meta.costOfLivingMultiplier),
      lavish: roundMoney(45000 * meta.costOfLivingMultiplier),
    },
    wageMarketMultiplier: meta.wageMarketMultiplier,
    laborDemandByGroup: buildRegionalLaborDemand(meta),
    climateType: meta.region === 'south' ? 'tropical_wet' : 'tropical_monsoon',
    hazardProfile: buildHazardProfile(meta.region, meta.id),
    hasInternationalSpaceProgramAccess: false,
    defaultRuleSetId: DEFAULT_TH_RULESET.id,
  }),
);
