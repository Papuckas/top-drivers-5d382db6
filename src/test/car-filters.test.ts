import { describe, expect, it } from 'vitest';
import { CAR_CATALOG } from '@/game/data/cars';
import {
  countActiveCarFilters,
  DEFAULT_CAR_FILTERS,
  matchesCarFilters,
  toggleFilterValue,
} from '@/game/engine/carFilters';

describe('multi-select car filters', () => {
  it('allows selecting multiple drive types such as FWD and RWD simultaneously', () => {
    let filters = { ...DEFAULT_CAR_FILTERS };
    filters = { ...filters, driveTypes: toggleFilterValue(filters.driveTypes, 'FWD') };
    filters = { ...filters, driveTypes: toggleFilterValue(filters.driveTypes, 'RWD') };

    const matched = CAR_CATALOG.filter((car) => matchesCarFilters(car, filters));
    expect(matched.length).toBeGreaterThan(0);
    expect(matched.some((car) => car.driveType === 'FWD')).toBe(true);
    expect(matched.some((car) => car.driveType === 'RWD')).toBe(true);
    expect(matched.some((car) => car.driveType === '4WD')).toBe(false);
    expect(countActiveCarFilters(filters)).toBe(2);
  });

  it('combines multi-select clearances and tyre types accurately', () => {
    const filters = {
      ...DEFAULT_CAR_FILTERS,
      clearances: ['Medium', 'High'] as ('Medium' | 'High')[],
      tyreTypes: ['All-Surface', 'Off-Road'] as ('All-Surface' | 'Off-Road')[],
    };

    const matched = CAR_CATALOG.filter((car) => matchesCarFilters(car, filters));
    expect(matched.length).toBeGreaterThan(0);
    for (const car of matched) {
      expect(['Medium', 'High']).toContain(car.groundClearance);
      expect(['All-Surface', 'Off-Road']).toContain(car.tyreType);
    }
  });
});
