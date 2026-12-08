import { describe, expect, it } from 'vitest';
import { CAR_BY_ID, CAR_CATALOG } from '@/game/data/cars';
import { randomizeAiTeam, rqPerCar } from '@/game/engine/raceBudget';
import { getCampaignStages } from '@/game/data/campaign';
import { validateSeries } from '@/game/data/raceSeries';

describe('race budgets', () => {
  it.each([[175, 35], [194, 38], [230, 46], [571, 114]])('rounds %i / 5 down to %i', (limit, average) => expect(rqPerCar(limit)).toBe(average));
  it('keeps five randomized opponents within the total entered RQ budget', () => {
    for (const budget of [100, 175, 200, 250, 400]) {
      for (let index = 0; index < 20; index++) {
        const ids = randomizeAiTeam(CAR_CATALOG, budget);
        expect(ids).toHaveLength(5);
        expect(new Set(ids).size).toBe(5);
        expect(ids.reduce((sum, id) => sum + (CAR_BY_ID[id]?.rq ?? 0), 0)).toBeLessThanOrEqual(budget);
      }
    }
  });
  it('rejects budgets that cannot fit five cars instead of exceeding the budget', () => expect(() => randomizeAiTeam(CAR_CATALOG, 1)).toThrow());
  it('caps the final five campaign stages at 65, 66, 68, 70 and 72 RQ', () => {
    for (const stage of getCampaignStages().filter(stage => stage.stageNumber >= 11)) {
      const cap = [65, 66, 68, 70, 72][stage.stageNumber - 11];
      expect(Math.max(...stage.aiCarIds.map(id => CAR_BY_ID[id]?.rq ?? Infinity))).toBeLessThanOrEqual(cap);
    }
  });
  it('rejects manually edited opponents exceeding the AI team budget', () => {
    const ids = randomizeAiTeam(CAR_CATALOG, 400, () => 0.99);
    expect(() => validateSeries({ id: 'test', title: 'Test', races: [{ id: 'race', title: 'Race', rqLimit: 250, aiBudget: 50, cashReward: 5000, trackIds: Array(5).fill('fast_circuit_dry_asphalt'), aiCarIds: ids }] })).toThrow('RQ rozpočet');
  });
});