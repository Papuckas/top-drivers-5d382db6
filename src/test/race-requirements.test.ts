import { describe, expect, it } from 'vitest';
import { CAR_BY_ID } from '@/game/data/cars';
import { matchesRaceRequirements, summarizeRaceRequirements, validateRaceRequirements } from '@/game/engine/raceRequirements';
import { validateSeries } from '@/game/data/raceSeries';

describe('thematic race requirements', () => {
  it('accepts only cars matching every configured condition', () => {
    const car = CAR_BY_ID['fiat_panda_4x4'];
    expect(car).toBeDefined();
    const requirements = { driveType: '4WD', tyreType: 'All-Surface', groundClearance: 'High', minYear: 1990, maxYear: 1999 } as const;
    expect(matchesRaceRequirements(car, requirements)).toBe(true);
    expect(matchesRaceRequirements(car, { ...requirements, driveType: 'FWD' })).toBe(false);
    expect(matchesRaceRequirements(car, { ...requirements, maxYear: 1985 })).toBe(false);
    expect(matchesRaceRequirements(car, { ...requirements, tyreType: 'Off-Road' })).toBe(false);
  });

  it('summarizes active conditions for the race and garage', () => {
    expect(summarizeRaceRequirements({ driveType: '4WD', tyreType: 'Off-Road', groundClearance: 'Medium' })).toBe('Pohon: 4x4 · Pneu: Off-Road · Svetlá výška: Medium');
    expect(summarizeRaceRequirements({})).toBe('');
  });

  it('persists valid requirements and rejects an impossible year interval', () => {
    const race = { id: 'race', title: 'Race', rqLimit: 250, aiBudget: 200, cashReward: 5000, trackIds: Array(5).fill('fast_circuit_dry_asphalt'), aiCarIds: Array(5).fill('honda_civic_eg') };
    expect(() => validateSeries({ id: 'series', title: 'Series', races: [{ ...race, requirements: { driveType: '4WD', minYear: 1990, maxYear: 1999 } }] })).not.toThrow();
    expect(() => validateSeries({ id: 'series', title: 'Series', races: [{ ...race, requirements: { minYear: 2000, maxYear: 1990 } }] })).toThrow('podmienky');
    expect(validateRaceRequirements({ maxWeightKg: 0 })).toBe(false);
  });
});
