import type { Location, RuleSet } from '../../domain/index.ts';
import { DEFAULT_TH_RULESET } from '../../engine/core/thaiLocations.ts';
import { FOREIGN_COUNTRY_LOCATIONS, FOREIGN_RULESETS } from './foreignCountries.ts';
import { THAI_PROVINCE_LOCATIONS } from './thaiProvinces.ts';

export { FOREIGN_COUNTRY_LOCATIONS, FOREIGN_RULESETS } from './foreignCountries.ts';
export { THAI_PROVINCE_LOCATIONS } from './thaiProvinces.ts';

export const ALL_LOCATIONS: readonly Location[] = [
  ...THAI_PROVINCE_LOCATIONS,
  ...FOREIGN_COUNTRY_LOCATIONS,
];

export const LOCATION_BY_ID: ReadonlyMap<string, Location> = new Map(
  ALL_LOCATIONS.map((loc) => [loc.id, loc]),
);

export const ALL_RULESETS: readonly RuleSet[] = [
  DEFAULT_TH_RULESET,
  ...FOREIGN_RULESETS,
];

export const RULESET_BY_ID: ReadonlyMap<string, RuleSet> = new Map(
  ALL_RULESETS.map((rs) => [rs.id, rs]),
);

export function getLocationById(locationId: string): Location | undefined {
  return LOCATION_BY_ID.get(locationId);
}

export function getLocationOrDefault(locationId?: string): Location {
  if (locationId) {
    const found = LOCATION_BY_ID.get(locationId);
    if (found) return found;
  }
  return THAI_PROVINCE_LOCATIONS[0]!;
}

export function getRuleSetById(ruleSetId: string): RuleSet | undefined {
  return RULESET_BY_ID.get(ruleSetId);
}

export function getRuleSetForLocation(locationId: string): RuleSet {
  const loc = getLocationOrDefault(locationId);
  return RULESET_BY_ID.get(loc.defaultRuleSetId) ?? DEFAULT_TH_RULESET;
}
