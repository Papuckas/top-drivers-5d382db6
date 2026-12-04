import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCampaignStages, THEMATIC_CHALLENGES } from '@/game/data/campaign';
import { CAMPAIGN_THEMES } from '@/game/data/campaignThemes';
import { TRACK_BY_ID, TRACK_CATALOG } from '@/game/data/tracks';
import { CAR_BY_ID } from '@/game/data/cars';
import { generateRandomRaceScenario } from '@/game/engine/randomizer';
import { simulateRound } from '@/game/engine/simulation';

afterEach(() => vi.restoreAllMocks());

describe('thematic race itineraries', () => {
  it('allows the identical map in multiple rounds of a random race', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const rounds = generateRandomRaceScenario('Easy', [], 175).rounds;
    expect(rounds).toHaveLength(5);
    expect(new Set(rounds.map(round => round.trackId)).size).toBe(1);
  });

  it('still generates varied maps when independent draws differ', () => {
    let call = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => (++call % 10) / 10);
    const rounds = generateRandomRaceScenario('Easy', [], 175).rounds;
    expect(new Set(rounds.map(round => round.trackId)).size).toBeGreaterThan(1);
  });

  it('gives all 45 campaign stages explicit valid five-round themes', () => {
    const stages = getCampaignStages();
    expect(stages).toHaveLength(45);
    expect(Object.keys(CAMPAIGN_THEMES)).toHaveLength(45);
    for (const stage of stages) {
      expect(stage.trackIds).toHaveLength(5);
      expect(stage.trackIds).toEqual(CAMPAIGN_THEMES[stage.id]?.trackIds);
      for (const id of stage.trackIds) expect(TRACK_BY_ID[id]).toBeDefined();
    }
  });

  it('uses speed circuits, highways and drags for Nürburgring and Autobahn events', () => {
    for (const stage of getCampaignStages().filter(s => ['eur_4', 'eur_9'].includes(s.id))) {
      for (const id of stage.trackIds) {
        expect(['Fast Circuit', 'Autobahn Sprint', '1 Mile Drag', '1/2 Mile Drag']).toContain(TRACK_BY_ID[id]?.archetype);
        expect(['Dry Asphalt', 'Wet Asphalt']).toContain(TRACK_BY_ID[id]?.surface);
      }
      expect(stage.trackIds).toContain('autobahn_sprint_dry_asphalt');
    }
  });

  it('keeps Nordic and winter events on snow or ice without a Tokyo Loop', () => {
    for (const stage of getCampaignStages().filter(s => ['eur_3', 'eur_12', 'asia_10'].includes(s.id))) {
      for (const id of stage.trackIds) {
        expect(['Snow', 'Ice']).toContain(TRACK_BY_ID[id]?.surface);
        expect(TRACK_BY_ID[id]?.archetype).not.toBe('Tokyo Loop');
      }
    }
  });

  it('keeps rain cups wet, Suzuka on circuits, and Moab on dirt', () => {
    const stages = getCampaignStages();
    for (const stage of stages.filter(s => ['eur_2', 'eur_8', 'usa_9', 'usa_12', 'asia_12'].includes(s.id))) {
      for (const id of stage.trackIds) expect(TRACK_BY_ID[id]?.surface).toBe('Wet Asphalt');
    }
    for (const stage of stages.filter(s => ['asia_5', 'asia_11'].includes(s.id))) {
      for (const id of stage.trackIds) expect(['Fast Circuit', 'Karting Circuit']).toContain(TRACK_BY_ID[id]?.archetype);
    }
    for (const id of stages.find(s => s.id === 'usa_3')?.trackIds ?? []) {
      expect(['Gravel', 'Mud']).toContain(TRACK_BY_ID[id]?.surface);
    }
  });

  it('allows campaign repeats and keeps Tokyo out of non-Japanese events', () => {
    const stages = getCampaignStages();
    expect(stages.filter(s => new Set(s.trackIds).size < 5).length).toBeGreaterThan(30);
    for (const stage of stages.filter(s => s.region !== 'Ázia' || ['asia_6', 'asia_8'].includes(s.id))) {
      for (const id of stage.trackIds) expect(TRACK_BY_ID[id]?.archetype).not.toBe('Tokyo Loop');
    }
  });

  it('keeps city sprint entirely on city streets and featherweight on technical maps', () => {
    for (const id of THEMATIC_CHALLENGES.find(s => s.id === 'chal_city_sprint')?.trackIds ?? []) {
      expect(TRACK_BY_ID[id]?.archetype).toBe('City Streets');
    }
    for (const id of THEMATIC_CHALLENGES.find(s => s.id === 'chal_featherweight')?.trackIds ?? []) {
      expect(TRACK_BY_ID[id]?.category).toBe('Twisty');
    }
  });

  it.each(['Autobahn Sprint', 'Nordic Circle', 'Alpine Pass', 'Desert Highway'])('makes %s playable with valid sectors and a finite result', (archetype) => {
    const maps = TRACK_CATALOG.filter(t => t.archetype === archetype);
    expect(maps.length).toBeGreaterThan(0);
    for (const map of maps) {
      expect(map.sectors.reduce((sum, sector) => sum + sector.lengthFraction, 0)).toBeCloseTo(1);
      const car = CAR_BY_ID['ford_f150_raptor'];
      if (!car) throw new Error('Missing fixture');
      const stock = { engineLvl: 0, weightLvl: 0, chassisLvl: 0 };
      const result = simulateRound(1, map, car, stock, car, stock);
      expect(Number.isFinite(result.playerTime)).toBe(true);
      expect(result.playerTime).toBeGreaterThan(0);
      expect(result.playerDnf).toBe(false);
    }
  });
});