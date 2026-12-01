import { describe, expect, it } from 'vitest';
import { CAR_CATALOG } from '@/game/data/cars';
import {
  ADVENT_DAY_COUNT,
  applyAdventGrant,
  DEFAULT_ADVENT_DAYS,
  getAdventDayStatus,
  normalizeAdventDays,
  rollAdventRewards,
} from '@/game/engine/advent';
import type { PlayerProfile } from '@/game/types/game';

const profile = { cash: 1000, unopenedPacks: [], parking: [], garage: [] } as unknown as PlayerProfile;

describe('advent calendar', () => {
  it('has a reward for each of the 24 December days by default', () => {
    for (let day = 1; day <= ADVENT_DAY_COUNT; day++) {
      expect(DEFAULT_ADVENT_DAYS[String(day)]?.length).toBeGreaterThan(0);
    }
  });

  it('opens a door on its December day and keeps earlier doors open', () => {
    const dec5 = new Date(2026, 11, 5, 12);
    expect(getAdventDayStatus(5, dec5, [])).toBe('available');
    expect(getAdventDayStatus(1, dec5, [])).toBe('available');
    expect(getAdventDayStatus(6, dec5, [])).toBe('locked');
    expect(getAdventDayStatus(3, dec5, [3])).toBe('claimed');
  });

  it('keeps every door locked outside December', () => {
    expect(getAdventDayStatus(1, new Date(2026, 10, 30), [])).toBe('locked');
    expect(getAdventDayStatus(24, new Date(2027, 0, 2), [])).toBe('locked');
  });

  it('gives cash, packs and cars once per day', () => {
    const grant = rollAdventRewards(
      [{ type: 'cash', amount: 5000 }, { type: 'pack', packId: 'steel' }, { type: 'random_car', rarity: 'Epic' }],
      CAR_CATALOG,
      () => 0
    );
    expect(grant.cash).toBe(5000);
    expect(grant.packIds).toEqual(['steel']);
    expect(CAR_CATALOG.find((c) => c.id === grant.carIds[0])?.rarity).toBe('Epic');

    const once = applyAdventGrant(profile, 2026, 6, grant, (id) => `${id}_x`, 0);
    expect(once.cash).toBe(6000);
    expect(once.unopenedPacks).toEqual(['steel']);
    expect(once.parking.map((c) => c.carId)).toEqual(grant.carIds);
    expect(once.garage).toHaveLength(0);
    expect(applyAdventGrant(once, 2026, 6, grant, (id) => `${id}_y`, 0)).toBe(once);
    // A new year starts a fresh calendar.
    expect(applyAdventGrant(once, 2027, 6, grant, (id) => `${id}_z`, 0).cash).toBe(11000);
  });

  it('keeps an admin calendar as saved, dropping invalid rewards', () => {
    const days = normalizeAdventDays({ '1': [{ type: 'cash', amount: 777 }, { type: 'cash', amount: -5 }, { type: 'nope' }], '2': [] });
    expect(days['1']).toEqual([{ type: 'cash', amount: 777 }]);
    expect(days['2']).toEqual([]);
    expect(days['24']).toEqual([]);
    expect(normalizeAdventDays(null)).toBe(DEFAULT_ADVENT_DAYS);
  });
});
