import { describe, expect, it } from 'vitest';
import { CAR_BY_ID, CAR_CATALOG } from '@/game/data/cars';
import { selectQuickTeam } from '@/game/engine/quickSelect';
import type { CarSpec, PlayerCar, RaceScenario } from '@/game/types/game';

const playerCar = (car: CarSpec, index: number): PlayerCar => ({ instanceId: `${car.id}-${index}`, carId: car.id, engineLvl: 0, weightLvl: 0, chassisLvl: 0, acquiredAt: index });
const scenario = (trackId: string, rqLimit = 500): RaceScenario => ({
  id: 'quick-test', mode: 'random_race', title: 'Test', subtitle: '', sourceId: 'test', rqLimit, cashRewardBase: 0,
  rounds: Array.from({ length: 5 }, (_, index) => ({ roundNumber: index + 1, trackId, aiCarId: 'honda_civic_eg', aiTuning: { engineLvl: 0, weightLvl: 0, chassisLvl: 0 } })),
});

describe('quick team selection', () => {
  it('selects five unique cars inside the RQ limit and applies race conditions', () => {
    const garage = CAR_CATALOG.filter(car => car.driveType === '4WD').sort((a, b) => a.rq - b.rq).slice(0, 10).map(playerCar);
    const selected = selectQuickTeam(garage, scenario('fast_circuit_dry_asphalt', 175), 175, car => car.driveType === '4WD');
    const specs = selected.map(id => CAR_BY_ID[garage.find(item => item.instanceId === id)?.carId ?? '']);
    expect(selected).toHaveLength(5);
    expect(new Set(selected).size).toBe(5);
    expect(specs.reduce((sum, car) => sum + (car?.rq ?? 0), 0)).toBeLessThanOrEqual(175);
    for (const car of specs) expect(car?.driveType).toBe('4WD');
  });

  it('uses Off-Road cars for every muddy round instead of high-RQ Slick cars', () => {
    const offroad = CAR_CATALOG.filter(car => car.tyreType === 'Off-Road' && car.groundClearance === 'High').slice(0, 5);
    const slick = CAR_CATALOG.filter(car => car.tyreType === 'Slick').slice(0, 5);
    const garage = [...offroad, ...slick].map(playerCar);
    const selected = selectQuickTeam(garage, scenario('motocross_track_mud'));
    expect(selected.every(id => id !== null)).toBe(true);
    for (const id of selected) {
      const item = garage.find(car => car.instanceId === id);
      expect(CAR_BY_ID[item?.carId ?? '']?.tyreType).toBe('Off-Road');
    }
  });

  it('does not spend early rounds on expensive cars and leave weak fillers at the end', () => {
    const byRq = (rq: number, count: number) => CAR_CATALOG.filter(car => car.rq === rq).slice(0, count);
    const garage = [...byRq(24, 5), ...byRq(60, 3), ...byRq(14, 5)].map(playerCar);
    expect(garage).toHaveLength(13);
    const selected = selectQuickTeam(garage, scenario('fast_circuit_dry_asphalt', 120));
    const specs = selected.map(id => CAR_BY_ID[garage.find(item => item.instanceId === id)?.carId ?? '']);
    expect(specs.filter(car => car?.rq === 14)).toHaveLength(0);
    expect(specs.reduce((sum, car) => sum + (car?.rq ?? 0), 0)).toBe(120);
  });

  it('returns empty slots when five eligible cars cannot fit instead of exceeding the limit', () => {
    const garage = CAR_CATALOG.filter(car => car.rq >= 60).slice(0, 8).map(playerCar);
    expect(selectQuickTeam(garage, scenario('fast_circuit_dry_asphalt', 120))).toEqual(Array(5).fill(null));
  });

  it('uses the supplied player limit even when the event permits a higher RQ', () => {
    const garage = CAR_CATALOG.slice(0, 40).map(playerCar);
    const selected = selectQuickTeam(garage, scenario('fast_circuit_dry_asphalt', 500), 175);
    expect(selected.every(id => id !== null)).toBe(true);
    expect(selected.reduce((total, id) => total + (CAR_BY_ID[garage.find(car => car.instanceId === id)?.carId ?? '']?.rq ?? 0), 0)).toBeLessThanOrEqual(175);
  });
});
