import { CAR_BY_ID, CAR_CATALOG } from './cars';
import { TRACK_BY_ID } from './tracks';
import {
  CampaignRegion,
  CampaignStage,
  CarSpec,
  Track,
  TuningLevels,
} from '../types/game';

/** Stock RQ ceiling for each campaign stage; difficulty rises gradually instead of spiking. */
export const CAMPAIGN_AI_RQ_CAPS = [24, 28, 32, 36, 40, 44, 48, 53, 58, 64, 70, 77, 84, 92, 100];

const EXPANSION_TRACKS: Record<CampaignRegion, string[]> = {
  USA: [
    'city_streets_dry_asphalt',
    '1_4_mile_drag_dry_asphalt',
    'fast_circuit_wet_asphalt',
    'twisty_road_dry_asphalt',
    'test_bowl_dry_asphalt',
    'city_streets_wet_asphalt',
    'slalom_test_dry_asphalt',
    'forest_road_gravel',
    '1_2_mile_drag_wet_asphalt',
    'karting_circuit_dry_asphalt',
    'motocross_track_gravel',
    'hill_climb_dry_asphalt',
  ],
  Európa: [
    'fast_circuit_dry_asphalt',
    'city_streets_dry_asphalt',
    'twisty_road_wet_asphalt',
    'karting_circuit_dry_asphalt',
    '1_4_mile_drag_dry_asphalt',
    'forest_road_wet_asphalt',
    'g_force_test_dry_asphalt',
    'slalom_test_wet_asphalt',
    'forest_road_gravel',
    'test_bowl_dry_asphalt',
    'city_streets_snow',
    'hill_climb_dry_asphalt',
  ],
  Ázia: [
    'tokyo_loop_dry_asphalt',
    'city_streets_dry_asphalt',
    'twisty_road_dry_asphalt',
    '1_4_mile_drag_dry_asphalt',
    'tokyo_loop_wet_asphalt',
    'karting_circuit_dry_asphalt',
    'g_force_test_wet_asphalt',
    'slalom_test_dry_asphalt',
    'forest_road_gravel',
    '1_2_mile_drag_dry_asphalt',
    'city_streets_snow',
    'hill_climb_dry_asphalt',
  ],
};

const EXPANSION_TITLES: Record<CampaignRegion, string[]> = {
  USA: [
    'Nevada Desert Run',
    'Rocky Mountain Pass',
    'Pacific Coast Rush',
    'Detroit Wet Nights',
    'Dakota Trail',
    'Laguna Seca Cup',
    'Great Lakes Storm',
    'Utah Salt Sprint',
    'American Rallycross',
    'USA Finále: Legends Tour',
  ],
  Európa: [
    'Côte d’Azur Sprint',
    'Black Forest Trophy',
    'Silverstone Rain Cup',
    'Autobahn Express',
    'Transfăgărășan Tour',
    'Monza Speed Weekend',
    'Nordic Winter Trial',
    'Monte Carlo Slalom',
    'European Rally Masters',
    'Európa Finále: Grand Tour',
  ],
  Ázia: [
    'Shanghai Street Cup',
    'Mount Fuji Sprint',
    'Seoul Night Circuit',
    'Fuji Speedway Trophy',
    'Hokkaido Winter Run',
    'Suzuka Club Series',
    'Tokyo Rain Masters',
    'Japanese Rally Trial',
    'Asian Speed Tour',
    'Ázia Finále: Rising Sun',
  ],
};

function stableScore(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 1000) / 1000;
}

function canFinishClimb(car: CarSpec, track: Track): boolean {
  if (!track.isSteepClimb || track.surface === 'Dry Asphalt' || track.surface === 'Wet Asphalt') {
    return true;
  }
  if (car.groundClearance === 'Low') return false;
  if (car.groundClearance === 'Medium') return car.driveType === '4WD';
  return car.driveType === '4WD' || car.tyreType === 'Off-Road';
}

function suitability(car: CarSpec, track: Track, region: CampaignRegion): number {
  let score = 0;
  const offroad = track.surface !== 'Dry Asphalt' && track.surface !== 'Wet Asphalt';
  if (offroad) {
    if (car.tyreType === 'Off-Road') score += 34;
    if (car.tyreType === 'All-Surface') score += 22;
    if (car.tyreType === 'Slick') score -= 60;
    if (car.driveType === '4WD') score += 22;
    if (car.groundClearance === 'High') score += 18;
    if (car.groundClearance === 'Low') score -= 30;
  } else if (track.surface === 'Wet Asphalt') {
    if (car.tyreType === 'Standard') score += 16;
    if (car.tyreType === 'Slick') score -= 28;
    if (car.driveType === '4WD') score += 8;
  } else {
    if (car.tyreType === 'Slick' || car.tyreType === 'Performance') score += 12;
  }
  if (track.category === 'Drag') score += car.topSpeedMph * 0.12 + car.mra * 0.18;
  if (track.category === 'Twisty') score += car.handling * 0.3 - car.weightLbs / 900;
  if (track.hasSpeedBumps && car.groundClearance === 'Low') score -= 24;
  if (
    (region === 'USA' && car.country === 'USA') ||
    (region === 'Ázia' && car.country === 'JPN') ||
    (region === 'Európa' && ['GER', 'GBR', 'ITA', 'FRA', 'SWE', 'CZE'].includes(car.country))
  ) {
    score += 4;
  }
  return score;
}

function selectCampaignCar(
  originalId: string | undefined,
  track: Track,
  cap: number,
  stageNumber: number,
  region: CampaignRegion,
  used: Set<string>,
  seed: string,
  legendaryCount: number
): string {
  const original = originalId ? CAR_BY_ID[originalId] : undefined;
  const minTarget = Math.max(10, cap - (stageNumber <= 2 ? 10 : 14));
  const rarityAllowed = (car: CarSpec) =>
    stageNumber !== 15 || car.rarity !== 'Legendary' || legendaryCount < 2;
  if (
    original &&
    original.rq >= minTarget &&
    original.rq <= cap &&
    !used.has(original.id) &&
    canFinishClimb(original, track) &&
    rarityAllowed(original)
  ) {
    return original.id;
  }

  const ranked = CAR_CATALOG.filter(
    (car) =>
      car.rq <= cap &&
      !used.has(car.id) &&
      canFinishClimb(car, track) &&
      rarityAllowed(car)
  )
    .map((car) => {
      const bandPenalty = car.rq < minTarget ? (minTarget - car.rq) * 2.2 : 0;
      const score =
        suitability(car, track, region) -
        Math.abs(car.rq - (cap - 3)) * 1.35 -
        bandPenalty +
        stableScore(`${seed}:${car.id}`) * 5;
      return { car, score };
    })
    .sort((a, b) => b.score - a.score);

  if (ranked[0]) return ranked[0].car.id;

  const fallback = CAR_CATALOG.filter(
    (car) => car.rq <= cap && !used.has(car.id) && rarityAllowed(car)
  ).sort((a, b) => b.rq - a.rq);
  return (fallback[0] ?? CAR_CATALOG[0]).id;
}

function firstClearPack(stageNumber: number): string | undefined {
  if (stageNumber === 1 || stageNumber === 3) return 'plastics';
  if (stageNumber === 5) return 'steel';
  if (stageNumber === 8) return 'aluminum';
  if (stageNumber === 11) return 'ceramic';
  if (stageNumber === 15) return 'carbon_fiber';
  return undefined;
}

function normalizeStage(stage: CampaignStage): CampaignStage {
  const cap = CAMPAIGN_AI_RQ_CAPS[stage.stageNumber - 1] ?? 100;
  const used = new Set<string>();
  let legendaryCount = 0;
  const aiCarIds = stage.trackIds.map((trackId, index) => {
    const track = TRACK_BY_ID[trackId];
    const carId = selectCampaignCar(
      stage.aiCarIds[index],
      track,
      cap,
      stage.stageNumber,
      stage.region,
      used,
      `${stage.id}:${index}`,
      legendaryCount
    );
    used.add(carId);
    if (CAR_BY_ID[carId]?.rarity === 'Legendary') legendaryCount += 1;
    return carId;
  });

  return {
    ...stage,
    title:
      stage.stageNumber === 5 ? stage.title.replace('Finále:', 'Špeciál:') : stage.title,
    rqLimit: Math.min(580, 165 + (stage.stageNumber - 1) * 29),
    aiCarIds,
    cashReward: Math.round((1800 + stage.stageNumber * 450) * (stage.region === 'Ázia' ? 1.05 : 1)),
    firstClearPackId: firstClearPack(stage.stageNumber),
  };
}

function generatedStage(region: CampaignRegion, stageNumber: number): CampaignStage {
  const prefix = region === 'Európa' ? 'eur' : region === 'Ázia' ? 'asia' : 'usa';
  const pool = EXPANSION_TRACKS[region];
  const trackIds = Array.from({ length: 5 }, (_, index) => pool[(stageNumber + index * 2) % pool.length]);
  return normalizeStage({
    id: `${prefix}_${stageNumber}`,
    region,
    stageNumber,
    title: EXPANSION_TITLES[region][stageNumber - 6],
    subtitle: 'Päť vyvážených tratí · výhra prináša peniaze na ďalšie autá a tuning',
    rqLimit: 165,
    trackIds,
    aiCarIds: [],
    cashReward: 0,
  });
}

export function expandAndBalanceCampaign(baseStages: CampaignStage[]): CampaignStage[] {
  const regions: CampaignRegion[] = ['USA', 'Európa', 'Ázia'];
  return regions.flatMap((region) => {
    const existing = baseStages.filter((stage) => stage.region === region).map(normalizeStage);
    const additions = Array.from({ length: 10 }, (_, index) => generatedStage(region, index + 6));
    return [...existing, ...additions].sort((a, b) => a.stageNumber - b.stageNumber);
  });
}

/** A campaign opponent receives one upgrade at a time, never the same level in all three branches. */
export function getCampaignAiTuning(stageNumber: number, trackId: string): TuningLevels {
  const total = Math.min(4, Math.floor((stageNumber - 1) / 3));
  const track = TRACK_BY_ID[trackId];
  const order: (keyof TuningLevels)[] =
    track?.category === 'Drag'
      ? ['engineLvl', 'weightLvl', 'chassisLvl']
      : track?.category === 'Twisty'
        ? ['chassisLvl', 'weightLvl', 'engineLvl']
        : ['engineLvl', 'chassisLvl', 'weightLvl'];
  const tuning: TuningLevels = { engineLvl: 0, weightLvl: 0, chassisLvl: 0 };
  for (let index = 0; index < total; index++) {
    const branch = order[index % order.length];
    tuning[branch] += 1;
  }
  return tuning;
}
