import type {
  BodyType,
  CarSpec,
  CountryCode,
  DriveType,
  GroundClearance,
  RaceRequirements,
  RarityTier,
  TyreType,
} from "../types/game";

const DRIVE_TYPES: DriveType[] = ["FWD", "RWD", "4WD"];
const TYRE_TYPES: TyreType[] = ["Slick", "Performance", "Standard", "All-Surface", "Off-Road"];
const CLEARANCES: GroundClearance[] = ["Low", "Medium", "High"];
const BODY_TYPES: BodyType[] = [
  "Hatchback",
  "Coupe",
  "Sedan",
  "Combi",
  "Supercar",
  "SUV",
  "Rally",
  "Pickup",
  "Track",
];
const RARITIES: RarityTier[] = [
  "Common",
  "Uncommon",
  "Rare",
  "Super Rare",
  "Ultra Rare",
  "Epic",
  "Legendary",
];
const COUNTRIES: CountryCode[] = [
  "USA",
  "JPN",
  "GER",
  "GBR",
  "ITA",
  "FRA",
  "SWE",
  "KOR",
  "CZE",
  "AUS",
];

export interface NormalizedRequirementLists {
  driveTypes: DriveType[];
  tyreTypes: TyreType[];
  groundClearances: GroundClearance[];
  bodyTypes: BodyType[];
  rarities: RarityTier[];
  countries: CountryCode[];
}

function dedupe<T extends string>(single?: T, multi?: T[]): T[] {
  const out: T[] = [];
  if (single && !out.includes(single)) out.push(single);
  if (multi) {
    for (const item of multi) {
      if (item && !out.includes(item)) out.push(item);
    }
  }
  return out;
}

export function getRequirementLists(requirements?: RaceRequirements): NormalizedRequirementLists {
  return {
    driveTypes: dedupe(requirements?.driveType, requirements?.driveTypes),
    tyreTypes: dedupe(requirements?.tyreType, requirements?.tyreTypes),
    groundClearances: dedupe(requirements?.groundClearance, requirements?.groundClearances),
    bodyTypes: dedupe(requirements?.bodyType, requirements?.bodyTypes),
    rarities: dedupe(requirements?.rarity, requirements?.rarities),
    countries: dedupe(requirements?.country, requirements?.countries),
  };
}

export function normalizeRaceRequirements(
  requirements?: RaceRequirements,
): RaceRequirements | undefined {
  if (!requirements) return undefined;
  const lists = getRequirementLists(requirements);
  const out: RaceRequirements = {};

  if (lists.driveTypes.length === 1) out.driveType = lists.driveTypes[0];
  else if (lists.driveTypes.length > 1) out.driveTypes = lists.driveTypes;

  if (lists.tyreTypes.length === 1) out.tyreType = lists.tyreTypes[0];
  else if (lists.tyreTypes.length > 1) out.tyreTypes = lists.tyreTypes;

  if (lists.groundClearances.length === 1) out.groundClearance = lists.groundClearances[0];
  else if (lists.groundClearances.length > 1) out.groundClearances = lists.groundClearances;

  if (lists.bodyTypes.length === 1) out.bodyType = lists.bodyTypes[0];
  else if (lists.bodyTypes.length > 1) out.bodyTypes = lists.bodyTypes;

  if (lists.rarities.length === 1) out.rarity = lists.rarities[0];
  else if (lists.rarities.length > 1) out.rarities = lists.rarities;

  if (lists.countries.length === 1) out.country = lists.countries[0];
  else if (lists.countries.length > 1) out.countries = lists.countries;

  if (typeof requirements.minYear === "number" && Number.isFinite(requirements.minYear)) {
    out.minYear = Math.trunc(requirements.minYear);
  }
  if (typeof requirements.maxYear === "number" && Number.isFinite(requirements.maxYear)) {
    out.maxYear = Math.trunc(requirements.maxYear);
  }
  if (typeof requirements.maxWeightKg === "number" && Number.isFinite(requirements.maxWeightKg)) {
    out.maxWeightKg = requirements.maxWeightKg;
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

export type MultiReqCategoryKey =
  "driveTypes" | "tyreTypes" | "groundClearances" | "bodyTypes" | "rarities" | "countries";

export function toggleRequirementOption<K extends MultiReqCategoryKey>(
  requirements: RaceRequirements | undefined,
  key: K,
  value: NormalizedRequirementLists[K][number],
): RaceRequirements | undefined {
  const lists = getRequirementLists(requirements);
  const current = lists[key] as string[];
  const next = current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];

  const draft: RaceRequirements = {
    driveTypes: lists.driveTypes,
    tyreTypes: lists.tyreTypes,
    groundClearances: lists.groundClearances,
    bodyTypes: lists.bodyTypes,
    rarities: lists.rarities,
    countries: lists.countries,
    minYear: requirements?.minYear,
    maxYear: requirements?.maxYear,
    maxWeightKg: requirements?.maxWeightKg,
    [key]: next,
  };
  return normalizeRaceRequirements(draft);
}

export function mergeRaceRequirements(
  base?: RaceRequirements,
  override?: RaceRequirements,
): RaceRequirements | undefined {
  if (!base && !override) return undefined;
  const b = getRequirementLists(base);
  const o = getRequirementLists(override);
  const union = <T extends string>(a: T[], c: T[]): T[] => [...new Set([...a, ...c])];
  return normalizeRaceRequirements({
    driveTypes: union(b.driveTypes, o.driveTypes),
    tyreTypes: union(b.tyreTypes, o.tyreTypes),
    groundClearances: union(b.groundClearances, o.groundClearances),
    bodyTypes: union(b.bodyTypes, o.bodyTypes),
    rarities: union(b.rarities, o.rarities),
    countries: union(b.countries, o.countries),
    minYear: override?.minYear ?? base?.minYear,
    maxYear: override?.maxYear ?? base?.maxYear,
    maxWeightKg: override?.maxWeightKg ?? base?.maxWeightKg,
  });
}

export function hasRaceRequirements(requirements?: RaceRequirements): boolean {
  if (!requirements) return false;
  const lists = getRequirementLists(requirements);
  return (
    lists.driveTypes.length > 0 ||
    lists.tyreTypes.length > 0 ||
    lists.groundClearances.length > 0 ||
    lists.bodyTypes.length > 0 ||
    lists.rarities.length > 0 ||
    lists.countries.length > 0 ||
    requirements.minYear !== undefined ||
    requirements.maxYear !== undefined ||
    requirements.maxWeightKg !== undefined
  );
}

export function validateRaceRequirements(requirements?: RaceRequirements): boolean {
  if (!requirements) return true;
  const lists = getRequirementLists(requirements);
  if (lists.driveTypes.some((v) => !DRIVE_TYPES.includes(v))) return false;
  if (lists.tyreTypes.some((v) => !TYRE_TYPES.includes(v))) return false;
  if (lists.groundClearances.some((v) => !CLEARANCES.includes(v))) return false;
  if (lists.bodyTypes.some((v) => !BODY_TYPES.includes(v))) return false;
  if (lists.rarities.some((v) => !RARITIES.includes(v))) return false;
  if (lists.countries.some((v) => !COUNTRIES.includes(v))) return false;
  for (const value of [requirements.minYear, requirements.maxYear]) {
    if (value !== undefined && (!Number.isInteger(value) || value < 1900 || value > 2200))
      return false;
  }
  if (
    requirements.minYear !== undefined &&
    requirements.maxYear !== undefined &&
    requirements.minYear > requirements.maxYear
  ) {
    return false;
  }
  if (
    requirements.maxWeightKg !== undefined &&
    (!Number.isFinite(requirements.maxWeightKg) || requirements.maxWeightKg <= 0)
  ) {
    return false;
  }
  return true;
}

export function matchesRaceRequirements(car: CarSpec, requirements?: RaceRequirements): boolean {
  if (!requirements) return true;
  const lists = getRequirementLists(requirements);
  if (lists.driveTypes.length > 0 && !lists.driveTypes.includes(car.driveType)) return false;
  if (lists.tyreTypes.length > 0 && !lists.tyreTypes.includes(car.tyreType)) return false;
  if (lists.groundClearances.length > 0 && !lists.groundClearances.includes(car.groundClearance)) {
    return false;
  }
  if (lists.bodyTypes.length > 0 && !lists.bodyTypes.includes(car.bodyType)) return false;
  if (lists.rarities.length > 0 && !lists.rarities.includes(car.rarity)) return false;
  if (lists.countries.length > 0 && !lists.countries.includes(car.country)) return false;
  if (requirements.minYear !== undefined && car.year < requirements.minYear) return false;
  if (requirements.maxYear !== undefined && car.year > requirements.maxYear) return false;
  if (
    requirements.maxWeightKg !== undefined &&
    car.weightLbs * 0.45359237 > requirements.maxWeightKg
  ) {
    return false;
  }
  return true;
}

export function summarizeRaceRequirements(requirements?: RaceRequirements): string {
  if (!hasRaceRequirements(requirements) || !requirements) return "";
  const lists = getRequirementLists(requirements);
  const parts: string[] = [];
  if (lists.driveTypes.length > 0) {
    parts.push(`Pohon: ${lists.driveTypes.map((d) => (d === "4WD" ? "4x4" : d)).join(" / ")}`);
  }
  if (lists.tyreTypes.length > 0) parts.push(`Pneu: ${lists.tyreTypes.join(" / ")}`);
  if (lists.groundClearances.length > 0) {
    parts.push(`Svetlá výška: ${lists.groundClearances.join(" / ")}`);
  }
  if (lists.bodyTypes.length > 0) parts.push(`Karoséria: ${lists.bodyTypes.join(" / ")}`);
  if (lists.rarities.length > 0) parts.push(`Rarita: ${lists.rarities.join(" / ")}`);
  if (lists.countries.length > 0) parts.push(`Krajina: ${lists.countries.join(" / ")}`);
  if (requirements.minYear !== undefined || requirements.maxYear !== undefined) {
    parts.push(`Rok: ${requirements.minYear ?? "…"}–${requirements.maxYear ?? "…"}`);
  }
  if (requirements.maxWeightKg !== undefined) {
    parts.push(`Hmotnosť: max. ${requirements.maxWeightKg} kg`);
  }
  return parts.join(" · ");
}
