import type { CarSpec, RaceRequirements } from '../types/game';

const DRIVE_TYPES = ['FWD', 'RWD', '4WD'];
const TYRE_TYPES = ['Slick', 'Performance', 'Standard', 'All-Surface', 'Off-Road'];
const CLEARANCES = ['Low', 'Medium', 'High'];
const BODY_TYPES = ['Hatchback', 'Coupe', 'Sedan', 'Combi', 'Supercar', 'SUV', 'Rally', 'Pickup', 'Track'];
const RARITIES = ['Common', 'Uncommon', 'Rare', 'Super Rare', 'Ultra Rare', 'Epic', 'Legendary'];
const COUNTRIES = ['USA', 'JPN', 'GER', 'GBR', 'ITA', 'FRA', 'SWE', 'KOR', 'CZE', 'AUS'];

export function hasRaceRequirements(requirements?: RaceRequirements): boolean {
  return Boolean(requirements && Object.values(requirements).some(value => value !== undefined));
}

export function validateRaceRequirements(requirements?: RaceRequirements): boolean {
  if (!requirements) return true;
  if (requirements.driveType !== undefined && !DRIVE_TYPES.includes(requirements.driveType)) return false;
  if (requirements.tyreType !== undefined && !TYRE_TYPES.includes(requirements.tyreType)) return false;
  if (requirements.groundClearance !== undefined && !CLEARANCES.includes(requirements.groundClearance)) return false;
  if (requirements.bodyType !== undefined && !BODY_TYPES.includes(requirements.bodyType)) return false;
  if (requirements.rarity !== undefined && !RARITIES.includes(requirements.rarity)) return false;
  if (requirements.country !== undefined && !COUNTRIES.includes(requirements.country)) return false;
  for (const value of [requirements.minYear, requirements.maxYear]) {
    if (value !== undefined && (!Number.isInteger(value) || value < 1900 || value > 2200)) return false;
  }
  if (requirements.minYear !== undefined && requirements.maxYear !== undefined && requirements.minYear > requirements.maxYear) return false;
  if (requirements.maxWeightKg !== undefined && (!Number.isFinite(requirements.maxWeightKg) || requirements.maxWeightKg <= 0)) return false;
  return true;
}

export function matchesRaceRequirements(car: CarSpec, requirements?: RaceRequirements): boolean {
  if (!requirements) return true;
  if (requirements.driveType && car.driveType !== requirements.driveType) return false;
  if (requirements.tyreType && car.tyreType !== requirements.tyreType) return false;
  if (requirements.groundClearance && car.groundClearance !== requirements.groundClearance) return false;
  if (requirements.bodyType && car.bodyType !== requirements.bodyType) return false;
  if (requirements.rarity && car.rarity !== requirements.rarity) return false;
  if (requirements.country && car.country !== requirements.country) return false;
  if (requirements.minYear !== undefined && car.year < requirements.minYear) return false;
  if (requirements.maxYear !== undefined && car.year > requirements.maxYear) return false;
  if (requirements.maxWeightKg !== undefined && car.weightLbs * 0.45359237 > requirements.maxWeightKg) return false;
  return true;
}

export function summarizeRaceRequirements(requirements?: RaceRequirements): string {
  if (!hasRaceRequirements(requirements) || !requirements) return '';
  const parts: string[] = [];
  if (requirements.driveType) parts.push(`Pohon: ${requirements.driveType === '4WD' ? '4x4' : requirements.driveType}`);
  if (requirements.tyreType) parts.push(`Pneu: ${requirements.tyreType}`);
  if (requirements.groundClearance) parts.push(`Svetlá výška: ${requirements.groundClearance}`);
  if (requirements.bodyType) parts.push(`Karoséria: ${requirements.bodyType}`);
  if (requirements.rarity) parts.push(`Rarita: ${requirements.rarity}`);
  if (requirements.country) parts.push(`Krajina: ${requirements.country}`);
  if (requirements.minYear !== undefined || requirements.maxYear !== undefined) {
    parts.push(`Rok: ${requirements.minYear ?? '…'}–${requirements.maxYear ?? '…'}`);
  }
  if (requirements.maxWeightKg !== undefined) parts.push(`Hmotnosť: max. ${requirements.maxWeightKg} kg`);
  return parts.join(' · ');
}
