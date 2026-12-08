import { describe, expect, it } from 'vitest';
import { getCampaignStages, THEMATIC_CHALLENGES } from '@/game/data/campaign';
import type { RaceSeries } from '@/game/data/raceSeries';
import { countRaceContent } from '@/game/engine/raceCounts';
import { getCampaignAiTuning } from '@/game/data/campaignExpansion';

const race = (id: string) => ({ id, title: id, rqLimit: 250, aiBudget: 250, cashReward: 5000, trackIds: [], aiCarIds: [] });
const series: RaceSeries[] = [
  { id: 'admin', title: 'Admin séria', races: [race('admin_1'), race('admin_2')] },
  { id: 'empty', title: 'Prázdna séria', races: [] },
];

describe('live race counts', () => {
  it('counts all 45 campaign races across three regions', () => {
    const counts = countRaceContent(getCampaignStages(), THEMATIC_CHALLENGES, series, ['usa_1', 'usa_1', 'removed'], []);
    expect(counts.campaignTotal).toBe(45);
    expect(counts.regionTotal).toBe(3);
    expect(counts.campaignCompleted).toBe(1);
  });
  it('includes admin races and counts only existing completed races', () => {
    const counts = countRaceContent([], THEMATIC_CHALLENGES, series, [], ['admin_1', 'admin_1', 'chal_90s_jdm', 'deleted']);
    expect(counts.thematicTotal).toBe(6);
    expect(counts.thematicCompleted).toBe(2);
    expect(counts.themeTotal).toBe(5);
    expect(countRaceContent([], THEMATIC_CHALLENGES, [], [], ['admin_1']).thematicTotal).toBe(4);
    expect(countRaceContent([], THEMATIC_CHALLENGES, [], [], ['admin_1']).thematicCompleted).toBe(0);
  });
  it.each([11, 12, 13, 14, 15])('limits stage %i to two AI upgrades in total', stage => {
    for (const track of ['fast_circuit_dry_asphalt', 'slalom_test_ice', 'drag_1_mile_dry_asphalt']) {
      const tuning = getCampaignAiTuning(stage, track);
      expect(tuning.engineLvl + tuning.weightLvl + tuning.chassisLvl).toBe(2);
    }
  });
});