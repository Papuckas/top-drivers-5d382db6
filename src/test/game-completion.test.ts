import { describe, expect, it, vi } from 'vitest';
import { CAR_BY_ID } from '@/game/data/cars';
import { getCampaignStages } from '@/game/data/campaign';
import { CAMPAIGN_AI_RQ_CAPS, getCampaignAiTuning } from '@/game/data/campaignExpansion';
import { DIFFICULTY_CONFIGS, generateRandomRaceScenario } from '@/game/engine/randomizer';
import { computeMatchXp } from '@/game/engine/progression';
import { acceptParkedCar, sellParkedCar } from '@/game/engine/parking';
import { TRACK_BY_ID } from '@/game/data/tracks';
import { simulateRound } from '@/game/engine/simulation';
import type { CarSpec, MatchSimulationResult, PlayerProfile } from '@/game/types/game';

describe('completed game rules', () => {
  it('awards exactly 15 XP for a win regardless of score', () => {
    expect(computeMatchXp({ playerWon: true, playerTotalScore: 1200 } as MatchSimulationResult)).toBe(15);
    expect(computeMatchXp({ playerWon: true, playerTotalScore: 1 } as MatchSimulationResult)).toBe(15);
  });
  it('awards no XP for a loss or draw', () => {
    expect(computeMatchXp({ playerWon: false, playerTotalScore: 0, aiTotalScore: 100 } as MatchSimulationResult)).toBe(0);
    expect(computeMatchXp({ playerWon: false, playerTotalScore: 100, aiTotalScore: 100 } as MatchSimulationResult)).toBe(0);
  });
  it.each([
    ['Peaceful', 2500], ['Easy', 5000], ['Medium', 7500], ['Extreme', 10000], ['Impossible', 12500],
  ] as const)('%s wins have a fixed cash reward of %i regardless of RQ', (difficulty, reward) => {
    expect(generateRandomRaceScenario(difficulty, [], 175).cashRewardBase).toBe(reward);
    const garage = Object.values(CAR_BY_ID).sort((a, b) => b.rq - a.rq).slice(0, 5)
      .map((car, i) => ({ instanceId: `reward-${i}`, carId: car.id, engineLvl: 0, weightLvl: 0, chassisLvl: 0, acquiredAt: 0 }));
    expect(generateRandomRaceScenario(difficulty, garage, 600).cashRewardBase).toBe(reward);
  });
  it('has 15 sequential stages per region with valid opponents within the stage cap', () => {
    const stages = getCampaignStages();
    for (const region of ['USA', 'Európa', 'Ázia']) {
      expect(stages.filter(s => s.region === region).map(s => s.stageNumber)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    }
    for (const stage of stages) {
      expect(stage.aiCarIds).toHaveLength(5);
      for (const id of stage.aiCarIds) {
        const spec = CAR_BY_ID[id];
        expect(spec).toBeDefined();
        expect(spec?.rq).toBeLessThanOrEqual(CAMPAIGN_AI_RQ_CAPS[stage.stageNumber - 1]);
      }
      for (const id of stage.trackIds) expect(TRACK_BY_ID[id]).toBeDefined();
    }
    expect(getCampaignAiTuning(1, 'tokyo_loop_dry_asphalt')).toEqual({ engineLvl: 0, weightLvl: 0, chassisLvl: 0 });
  });
  it('keeps campaign RQ growth gentle and limits each final stage to two Legendary opponents', () => {
    expect(CAMPAIGN_AI_RQ_CAPS).toEqual([24, 28, 32, 36, 40, 44, 48, 53, 58, 64, 70, 77, 84, 92, 100]);
    expect(getCampaignAiTuning(15, 'fast_circuit_dry_asphalt')).toEqual({ engineLvl: 2, weightLvl: 1, chassisLvl: 1 });
    for (const stage of getCampaignStages().filter((item) => item.stageNumber === 15)) {
      const legendaryCount = stage.aiCarIds.filter((id) => CAR_BY_ID[id]?.rarity === 'Legendary').length;
      expect(legendaryCount).toBeLessThanOrEqual(2);
    }
  });
  it.each(['Performance', 'Slick'] as const)('%s tyres lose to Off-Road tyres off-road even with a maxed 4x4 car', (tyreType) => {
    const base = CAR_BY_ID['nissan_gtr_nismo'];
    expect(base).toBeDefined();
    const roadCar = { ...base, id: `test_${tyreType}`, tyreType, groundClearance: 'High' } as CarSpec;
    const offroadCar = { ...base, id: `test_offroad_${tyreType}`, tyreType: 'Off-Road', groundClearance: 'High' } as CarSpec;
    const maxTuning = { engineLvl: 9, weightLvl: 9, chassisLvl: 9 };
    const stock = { engineLvl: 0, weightLvl: 0, chassisLvl: 0 };
    for (const trackId of ['forest_road_gravel', 'motocross_track_mud', 'forest_road_snow', 'slalom_test_ice']) {
      const result = simulateRound(1, TRACK_BY_ID[trackId], roadCar, maxTuning, offroadCar, stock);
      expect(result.winner).toBe('ai');
    }
  });
  it('caps all difficulty levels at 35, 45, 58, 88 and 120 RQ', () => {
    const caps = { Peaceful: 35, Easy: 45, Medium: 58, Extreme: 88, Impossible: 120 };
    for (const cfg of DIFFICULTY_CONFIGS) for (let i = 0; i < 20; i++) {
      const scenario = generateRandomRaceScenario(cfg.level, [], 600);
      for (const round of scenario.rounds) expect(CAR_BY_ID[round.aiCarId]?.rq).toBeLessThanOrEqual(caps[cfg.level]);
    }
  });
  it('orders dry, wet and offroad frequency and chooses those surface buckets', () => {
    for (const cfg of DIFFICULTY_CONFIGS) {
      expect(cfg.drySurfaceChance).toBeGreaterThan(cfg.wetSurfaceChance);
      expect(cfg.wetSurfaceChance).toBeGreaterThan(1 - cfg.drySurfaceChance - cfg.wetSurfaceChance);
    }
    for (const [roll, surface] of [[0, 'Dry Asphalt'], [0.73, 'Wet Asphalt'], [0.99, 'offroad']] as const) {
      vi.spyOn(Math, 'random').mockReturnValue(roll);
      const scenario = generateRandomRaceScenario('Easy', [], 175);
      const first = TRACK_BY_ID[scenario.rounds[0]?.trackId ?? ''];
      expect(first).toBeDefined();
      if (surface === 'offroad') expect(['Snow', 'Ice', 'Mud', 'Gravel']).toContain(first?.surface);
      else expect(first?.surface).toBe(surface);
      vi.restoreAllMocks();
    }
  });
  const parked = { instanceId: 'parked', carId: 'honda_civic_eg', engineLvl: 0, weightLvl: 0, chassisLvl: 0, acquiredAt: 0 };
  const profile = { parking: [parked], garage: [], cash: 100 } as unknown as PlayerProfile;
  it('moves a parked card into the garage exactly once', () => {
    const accepted = acceptParkedCar(profile, 'parked');
    expect(accepted.parking).toHaveLength(0);
    expect(accepted.garage).toEqual([parked]);
    expect(acceptParkedCar(accepted, 'parked')).toEqual(accepted);
  });
  it('sells a parked card without granting cash twice', () => {
    const sold = sellParkedCar(profile, 'parked');
    expect(sold.parking).toHaveLength(0);
    expect(sold.garage).toHaveLength(0);
    expect(sold.cash).toBeGreaterThan(100);
    expect(sellParkedCar(sold, 'parked').cash).toBe(sold.cash);
  });
});