import { CAR_BY_ID, computeEffectiveCarStats } from '../data/cars';
import { TRACK_BY_ID } from '../data/tracks';
import type { CarSpec, PlayerCar, RaceScenario, RaceRoundSetup, Track } from '../types/game';
import { checkOffroadHillClimbDnf } from './simulation';

interface RankedCar {
  item: PlayerCar;
  spec: CarSpec;
  score: number;
}

interface TeamState {
  picked: PlayerCar[];
  usedRq: number;
  score: number;
}

const EMPTY_TEAM = [null, null, null, null, null];

function likelyDnf(car: CarSpec, track: Track): boolean {
  if (checkOffroadHillClimbDnf(car, track).dnf) return true;
  if (car.tyreType === 'Slick' && ['Mud', 'Snow', 'Ice'].includes(track.surface)) return true;
  if (track.isSteepClimb && car.driveType === 'FWD' && car.groundClearance !== 'High') return true;
  if (track.isSteepClimb && ['Mud', 'Snow', 'Ice'].includes(track.surface) && car.tyreType === 'Performance' && car.driveType !== '4WD') return true;
  return track.isDeepTerrain && ['Mud', 'Snow'].includes(track.surface) && car.groundClearance === 'Low' && !['Off-Road', 'All-Surface'].includes(car.tyreType);
}

/** Track-specific racing value; RQ is only a small part, tyres and DNF risk matter much more. */
function scoreCarForRound(item: PlayerCar, round: RaceRoundSetup): RankedCar | null {
  const spec = CAR_BY_ID[item.carId];
  const track = TRACK_BY_ID[round.trackId];
  if (!spec || !track) return null;
  if (likelyDnf(spec, track)) return { item, spec, score: -100000 - spec.rq };

  const stats = computeEffectiveCarStats(spec, item);
  const offroad = track.surface !== 'Dry Asphalt' && track.surface !== 'Wet Asphalt';
  let score = spec.rq * 0.3
    + stats.topSpeedMph * track.weightSpeed * 0.2
    + stats.mra * track.weightSpeed * 0.16
    + stats.handling * track.weightHandling * 0.8
    + Math.max(0, 16 - stats.accel0to60) * track.weightSpeed * 2;

  if (offroad) {
    const tyreScore = { 'Off-Road': 130, 'All-Surface': 82, Standard: 22, Performance: -95, Slick: -190 }[spec.tyreType];
    score += tyreScore;
    score += spec.driveType === '4WD' ? 52 : spec.driveType === 'FWD' ? -8 : -22;
    score += spec.groundClearance === 'High' ? 42 : spec.groundClearance === 'Medium' ? 5 : -85;
  } else if (track.surface === 'Wet Asphalt') {
    const tyreScore = { Standard: 30, 'All-Surface': 24, 'Off-Road': 12, Performance: -8, Slick: -85 }[spec.tyreType];
    score += tyreScore + (spec.driveType === '4WD' ? 18 : 0);
  } else {
    const tyreScore = { Slick: 24, Performance: 17, Standard: 5, 'All-Surface': 0, 'Off-Road': -15 }[spec.tyreType];
    score += tyreScore;
  }

  if (track.category === 'Drag') score += stats.topSpeedMph * 0.35 + stats.mra * 0.55 + stats.ola * 15;
  if (track.category === 'Twisty') score += stats.handling * 0.65 - stats.weightLbs / 180;
  if (track.hasSpeedBumps && spec.groundClearance === 'Low') score -= 90;
  return { item, spec, score };
}

function cheapestReserve(sorted: PlayerCar[], excluded: Set<string>, count: number): number {
  if (count <= 0) return 0;
  let total = 0;
  let found = 0;
  for (const item of sorted) {
    if (excluded.has(item.instanceId)) continue;
    total += CAR_BY_ID[item.carId]?.rq ?? 0;
    found++;
    if (found === count) break;
  }
  return found === count ? total : Number.POSITIVE_INFINITY;
}

/**
 * Beam-searches complete five-car teams. Every expansion reserves enough RQ for all remaining
 * rounds, while a global score prevents strong early picks from forcing unsuitable late picks.
 */
export function selectQuickTeam(
  garage: PlayerCar[],
  scenario: RaceScenario,
  rqLimit: number = scenario.rqLimit,
  filterCheck?: (car: CarSpec) => boolean,
): (string | null)[] {
  const eligible = garage.filter(item => {
    const spec = CAR_BY_ID[item.carId];
    return Boolean(spec && (!filterCheck || filterCheck(spec)));
  });
  if (eligible.length < 5 || scenario.rounds.length < 5) return [...EMPTY_TEAM];

  const byRq = [...eligible].sort((a, b) => (CAR_BY_ID[a.carId]?.rq ?? 0) - (CAR_BY_ID[b.carId]?.rq ?? 0));
  if (cheapestReserve(byRq, new Set(), 5) > rqLimit) return [...EMPTY_TEAM];

  const rankedByRound = scenario.rounds.slice(0, 5).map(round => eligible
    .map(item => scoreCarForRound(item, round))
    .filter((entry): entry is RankedCar => Boolean(entry))
    .sort((a, b) => b.score - a.score));

  let states: TeamState[] = [{ picked: [], usedRq: 0, score: 0 }];
  for (let roundIndex = 0; roundIndex < 5; roundIndex++) {
    const ranked = rankedByRound[roundIndex] ?? [];
    const byValue = [...ranked].sort((a, b) => (b.score - b.spec.rq * 0.7) - (a.score - a.spec.rq * 0.7));
    const candidates = new Map<string, RankedCar>();
    for (const entry of [...ranked.slice(0, 18), ...byValue.slice(0, 14)]) candidates.set(entry.item.instanceId, entry);
    for (const item of byRq.slice(0, 6)) {
      const entry = ranked.find(candidate => candidate.item.instanceId === item.instanceId);
      if (entry) candidates.set(entry.item.instanceId, entry);
    }

    const nextStates: TeamState[] = [];
    for (const state of states) {
      const used = new Set(state.picked.map(item => item.instanceId));
      for (const candidate of candidates.values()) {
        if (used.has(candidate.item.instanceId)) continue;
        const nextUsed = new Set(used).add(candidate.item.instanceId);
        const nextRq = state.usedRq + candidate.spec.rq;
        const reserve = cheapestReserve(byRq, nextUsed, 4 - roundIndex);
        if (nextRq + reserve > rqLimit) continue;
        nextStates.push({
          picked: [...state.picked, candidate.item],
          usedRq: nextRq,
          score: state.score + candidate.score,
        });
      }
    }

    const unique = new Map<string, TeamState>();
    for (const state of nextStates) {
      // Equivalent car sets have the same remaining options; retain their best assignment.
      const key = state.picked.map(item => item.instanceId).sort().join('|');
      const previous = unique.get(key);
      if (!previous || state.score > previous.score) unique.set(key, state);
    }
    states = [...unique.values()]
      .sort((a, b) => b.score - a.score || a.usedRq - b.usedRq)
      .slice(0, 72);
    if (states.length === 0) return [...EMPTY_TEAM];
  }

  const best = states.sort((a, b) => b.score - a.score || b.usedRq - a.usedRq)[0];
  return best?.picked.length === 5 ? best.picked.map(item => item.instanceId) : [...EMPTY_TEAM];
}
