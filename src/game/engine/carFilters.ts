import type {
  BodyType,
  CarSpec,
  CountryCode,
  DriveType,
  GroundClearance,
  RarityTier,
  TyreType,
} from '../types/game';

export type CarSortKey = 'rq' | 'speed' | 'accel' | 'handling' | 'weight';

export interface CarFilterState {
  query: string;
  rarities: RarityTier[];
  bodyTypes: BodyType[];
  driveTypes: DriveType[];
  tyreTypes: TyreType[];
  clearances: GroundClearance[];
  countries: CountryCode[];
  decades: string[];
  sortBy: CarSortKey;
}

export const DEFAULT_CAR_FILTERS: CarFilterState = {
  query: '',
  rarities: [],
  bodyTypes: [],
  driveTypes: [],
  tyreTypes: [],
  clearances: [],
  countries: [],
  decades: [],
  sortBy: 'rq',
};

export function toggleFilterValue<T>(items: T[], value: T): T[] {
  return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
}

export function countActiveCarFilters(filters: CarFilterState): number {
  return (
    (filters.query.trim() ? 1 : 0) +
    filters.rarities.length +
    filters.bodyTypes.length +
    filters.driveTypes.length +
    filters.tyreTypes.length +
    filters.clearances.length +
    filters.countries.length +
    filters.decades.length
  );
}

export function matchesCarFilters(spec: CarSpec, filters: CarFilterState): boolean {
  const q = filters.query.trim().toLowerCase();
  if (
    q &&
    !`${spec.make} ${spec.model} ${spec.tags.join(' ')} ${spec.country}`
      .toLowerCase()
      .includes(q)
  ) {
    return false;
  }
  if (filters.rarities.length > 0 && !filters.rarities.includes(spec.rarity)) return false;
  if (filters.bodyTypes.length > 0 && !filters.bodyTypes.includes(spec.bodyType)) return false;
  if (filters.driveTypes.length > 0 && !filters.driveTypes.includes(spec.driveType)) return false;
  if (filters.tyreTypes.length > 0 && !filters.tyreTypes.includes(spec.tyreType)) return false;
  if (filters.clearances.length > 0 && !filters.clearances.includes(spec.groundClearance)) {
    return false;
  }
  if (filters.countries.length > 0 && !filters.countries.includes(spec.country)) return false;
  if (filters.decades.length > 0) {
    const dec = `${Math.floor(spec.year / 10) * 10}`;
    if (!filters.decades.includes(dec)) return false;
  }
  return true;
}

export function sortCarSpecs(sa: CarSpec, sb: CarSpec, sortBy: CarSortKey): number {
  if (sortBy === 'rq') return sb.rq - sa.rq || sa.make.localeCompare(sb.make);
  if (sortBy === 'speed') return sb.topSpeedMph - sa.topSpeedMph;
  if (sortBy === 'accel') return sa.accel0to60 - sb.accel0to60;
  if (sortBy === 'handling') return sb.handling - sa.handling;
  return sa.weightLbs - sb.weightLbs;
}
