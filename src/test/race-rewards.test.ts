import { describe, expect, it } from 'vitest';
import { CAR_BY_ID } from '@/game/data/cars';
import { TRACK_CATALOG } from '@/game/data/tracks';
import { simulateMatch } from '@/game/engine/simulation';
import type { DifficultyLevel, PlayerCar, RaceScenario } from '@/game/types/game';

function fixture(difficulty: DifficultyLevel, playerLevel: number, aiLevel: number) {
  const car = Object.values(CAR_BY_ID).find((c) => c.tyreType === 'Performance');
  const track = TRACK_CATALOG.find((t) => t.archetype === '1/4 Mile Drag' && t.surface === 'Dry Asphalt');
  if (!car || !track) throw new Error('Missing race reward fixtures');
  const scenario: RaceScenario = {
    id: 'saved-old-random', mode: 'random_race', title: 'Saved race', subtitle: '',
    sourceId: difficulty, difficulty, rqLimit: 500,
    cashRewardBase: 99999, // A persisted scenario must not keep its obsolete reward.
    rounds: Array.from({ length: 5 }, (_, i) => ({
      roundNumber: i + 1, trackId: track.id, aiCarId: car.id,
      aiTuning: { engineLvl: aiLevel, weightLvl: aiLevel, chassisLvl: aiLevel },
    })),
  };
  const cars: PlayerCar[] = scenario.rounds.map((_, i) => ({
    instanceId: `fixture-${i}`, carId: car.id, acquiredAt: 0,
    engineLvl: playerLevel, weightLvl: playerLevel, chassisLvl: playerLevel,
  }));
  return { scenario, cars };
}

describe('actual match rewards, including saved random races', () => {
  it.each([
    ['Peaceful', 2500], ['Easy', 5000], ['Medium', 7500], ['Extreme', 10000], ['Impossible', 12500],
  ] as const)('%s win awards %i cash and 15 XP', (difficulty, reward) => {
    const { scenario, cars } = fixture(difficulty, 9, 0);
    const result = simulateMatch(scenario, cars);
    expect(result.playerWon).toBe(true);
    expect(result.cashEarned).toBe(reward);
    expect(result.xpEarned).toBe(15);
  });
  it('a lost race awards no cash and no XP', () => {
    const { scenario, cars } = fixture('Impossible', 0, 9);
    const result = simulateMatch(scenario, cars);
    expect(result.playerTotalScore).toBeLessThan(result.aiTotalScore);
    expect(result.cashEarned).toBe(0);
    expect(result.xpEarned).toBe(0);
  });
  it('a draw awards no cash and no XP', () => {
    const { scenario, cars } = fixture('Medium', 0, 0);
    const result = simulateMatch(scenario, cars);
    expect(result.playerTotalScore).toBe(result.aiTotalScore);
    expect(result.cashEarned).toBe(0);
    expect(result.xpEarned).toBe(0);
  });
  it('campaign cash remains unchanged while win XP is 15', () => {
    const { scenario, cars } = fixture('Medium', 9, 0);
    const result = simulateMatch({ ...scenario, mode: 'campaign', cashRewardBase: 2250 }, cars);
    expect(result.playerWon).toBe(true);
    expect(result.cashEarned).toBe(2250);
    expect(result.xpEarned).toBe(15);
  });
});