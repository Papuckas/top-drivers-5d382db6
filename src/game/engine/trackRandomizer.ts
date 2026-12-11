import type { RaceRequirements, SurfaceType, Track } from '../types/game';
import { summarizeRaceRequirements } from './raceRequirements';

const LOOSE_SURFACES: SurfaceType[] = ['Gravel', 'Mud', 'Snow', 'Ice'];
const ASPHALT_SURFACES: SurfaceType[] = ['Dry Asphalt', 'Wet Asphalt'];

function trackUsesClearance(track: Track): boolean {
  return (
    track.hasSpeedBumps ||
    track.isSteepClimb ||
    track.isDeepTerrain ||
    track.category === 'Offroad' ||
    track.surface === 'Gravel' ||
    track.surface === 'Mud' ||
    track.surface === 'Snow' ||
    track.sectors.some((s) => s.kind === 'bump' || s.kind === 'climb' || s.kind === 'offroad')
  );
}

function isOffroadClimbTrack(track: Track): boolean {
  return track.isSteepClimb && !ASPHALT_SURFACES.includes(track.surface);
}

function scoreTrackForRequirements(track: Track, req?: RaceRequirements): number {
  if (!req) return 1;
  let score = 1;

  if (req.tyreType === 'Off-Road') {
    if (!LOOSE_SURFACES.includes(track.surface)) return 0;
    score += 4;
    if (track.category === 'Offroad') score += 5;
    if (track.isDeepTerrain) score += 3;
    if (track.surface === 'Mud' || track.surface === 'Gravel') score += 2;
  } else if (req.tyreType === 'All-Surface') {
    if (LOOSE_SURFACES.includes(track.surface) || track.surface === 'Wet Asphalt') {
      score += 4;
    } else if (track.hasSpeedBumps || track.isSteepClimb) {
      score += 2;
    } else {
      return 0;
    }
    if (track.category === 'Offroad' || track.hasSpeedBumps) score += 2;
  } else if (req.tyreType === 'Standard') {
    if (track.isDeepTerrain || isOffroadClimbTrack(track)) return 0;
    if (track.surface === 'Wet Asphalt') score += 5;
    else if (track.surface === 'Dry Asphalt' || track.category === 'City') score += 2;
    else if (track.surface === 'Gravel' || track.surface === 'Snow') score += 1;
    else return 0;
  } else if (req.tyreType === 'Performance') {
    if (!ASPHALT_SURFACES.includes(track.surface)) return 0;
    if (track.isDeepTerrain) return 0;
    score += track.surface === 'Dry Asphalt' ? 4 : 2;
  } else if (req.tyreType === 'Slick') {
    if (!ASPHALT_SURFACES.includes(track.surface)) return 0;
    if (track.isDeepTerrain || track.isSteepClimb) return 0;
    if (req.groundClearance === 'Low' && track.hasSpeedBumps) return 0;
    score += track.surface === 'Dry Asphalt' ? 6 : 1;
    if (track.category === 'Circuit' || track.category === 'Drag' || track.category === 'Twisty') {
      score += 2;
    }
  }

  if (req.groundClearance === 'High') {
    if (!trackUsesClearance(track)) return 0;
    score += 3;
    if (track.hasSpeedBumps || track.isSteepClimb || track.isDeepTerrain) score += 4;
    if (track.category === 'Offroad' || track.category === 'City') score += 3;
  } else if (req.groundClearance === 'Medium') {
    if (!trackUsesClearance(track)) return 0;
    // Medium FWD/RWD without Off-Road tyres cannot finish steep offroad climbs
    if (
      (req.driveType === 'FWD' || req.driveType === 'RWD') &&
      req.tyreType !== 'Off-Road' &&
      isOffroadClimbTrack(track)
    ) {
      return 0;
    }
    score += 3;
    if (track.hasSpeedBumps || track.sectors.some((s) => s.kind === 'bump' || s.kind === 'climb')) {
      score += 4;
    }
    if (track.category === 'City' || track.archetype === 'Alpine Pass' || track.archetype === 'Forest Road') {
      score += 2;
    }
  } else if (req.groundClearance === 'Low') {
    if (track.hasSpeedBumps || track.isDeepTerrain || isOffroadClimbTrack(track)) return 0;
    if (ASPHALT_SURFACES.includes(track.surface)) score += 3;
    if (track.category === 'Circuit' || track.category === 'Drag' || track.category === 'Twisty') {
      score += 2;
    }
  }

  if (req.driveType === '4WD') {
    if (req.tyreType !== 'Slick') {
      if (track.surface === 'Wet Asphalt' || LOOSE_SURFACES.includes(track.surface)) score += 3;
      if (track.isSteepClimb || track.category === 'Offroad') score += 2;
    }
  } else if (req.driveType === 'FWD' || req.driveType === 'RWD') {
    if (req.tyreType !== 'Off-Road' && isOffroadClimbTrack(track)) return 0;
    if (track.surface === 'Ice' && req.tyreType !== 'Off-Road') score = Math.max(1, score - 2);
  }

  if (req.bodyType === 'SUV' || req.bodyType === 'Pickup' || req.bodyType === 'Rally') {
    if (trackUsesClearance(track) || LOOSE_SURFACES.includes(track.surface)) score += 3;
  } else if (req.bodyType === 'Supercar' || req.bodyType === 'Track') {
    if (ASPHALT_SURFACES.includes(track.surface) && !track.hasSpeedBumps) score += 3;
    if (track.category === 'Circuit' || track.category === 'Drag') score += 2;
  }

  if (typeof req.maxWeightKg === 'number' && req.maxWeightKg <= 1150) {
    if (track.category === 'Twisty' || track.weightHandling >= 0.6) score += 3;
  }

  if (req.country === 'JPN' && track.archetype === 'Tokyo Loop') score += 3;
  if (req.country === 'GER' && (track.archetype === 'Autobahn Sprint' || track.category === 'Circuit')) {
    score += 2;
  }
  if (req.country === 'SWE' && track.archetype === 'Nordic Circle' && req.tyreType !== 'Slick') {
    score += 3;
  }
  if (req.country === 'USA' && (track.category === 'Drag' || track.category === 'City')) {
    score += 2;
  }

  return score;
}

function pickWeightedIndex(weights: number[], random: () => number): number {
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (total <= 0) return Math.min(weights.length - 1, Math.floor(random() * weights.length));
  let target = random() * total;
  for (let i = 0; i < weights.length; i++) {
    target -= weights[i];
    if (target <= 0) return i;
  }
  return weights.length - 1;
}

export function randomizeTracksForRequirements(
  tracks: Track[],
  requirements?: RaceRequirements,
  random: () => number = Math.random
): { trackIds: string[]; summary: string } {
  if (tracks.length === 0) {
    throw new Error('Katalóg tratí je prázdny.');
  }

  const scored = tracks
    .map((track) => ({ track, weight: scoreTrackForRequirements(track, requirements) }))
    .filter((entry) => entry.weight > 0);

  // Progressive fallback if combined conditions leave too few strict matches
  let pool = scored;
  if (pool.length === 0 && requirements?.groundClearance) {
    pool = tracks
      .map((track) => ({
        track,
        weight: scoreTrackForRequirements(track, { groundClearance: requirements.groundClearance }),
      }))
      .filter((entry) => entry.weight > 0);
  }
  if (pool.length === 0 && requirements?.tyreType) {
    pool = tracks
      .map((track) => ({
        track,
        weight: scoreTrackForRequirements(track, { tyreType: requirements.tyreType }),
      }))
      .filter((entry) => entry.weight > 0);
  }
  if (pool.length === 0) {
    pool = tracks.map((track) => ({ track, weight: 1 }));
  }

  const remaining = [...pool];
  const chosen: Track[] = [];

  for (let slot = 0; slot < 5; slot++) {
    const source = remaining.length > 0 ? remaining : pool;
    // Slight diversity boost if an archetype or category wasn't picked yet
    const weights = source.map((entry) => {
      const sameArchetype = chosen.some((c) => c.archetype === entry.track.archetype);
      const sameCategory = chosen.filter((c) => c.category === entry.track.category).length;
      const diversity = (sameArchetype ? 0.45 : 1) * (sameCategory >= 2 ? 0.6 : 1);
      return Math.max(0.1, entry.weight * diversity);
    });

    const pickedIdx = pickWeightedIndex(weights, random);
    const picked = source[pickedIdx];
    chosen.push(picked.track);
    if (remaining.length > 0) {
      remaining.splice(pickedIdx, 1);
    }
  }

  const reqSummary = summarizeRaceRequirements(requirements);
  return {
    trackIds: chosen.map((t) => t.id),
    summary: reqSummary
      ? `Vygenerovaných 5 tratí podľa podmienok (${reqSummary}).`
      : 'Vygenerovaných 5 náhodných tratí.',
  };
}
