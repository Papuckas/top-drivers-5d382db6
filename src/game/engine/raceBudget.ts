import type { CarSpec, Track } from "../types/game";

export const MAX_AUTO_AI_CAR_RQ = 100;
export const DEFAULT_AI_BUDGET_TOLERANCE_RQ = 20;

export interface RandomizeAiOptions {
  random?: () => number;
  maxSingleRq?: number;
  toleranceRq?: number;
  preferredTracks?: Track[];
}

export const rqPerCar = (limit: number): number => Math.floor(limit / 5);

export interface LiveRqBudget {
  limit: number;
  usedRq: number;
  remainingRq: number;
  filledSlots: number;
  emptySlots: number;
  livePerCar: number;
  averageUsedPerCar: number;
  isOverLimit: boolean;
}

export function computeLiveRqBudget(
  limit: number,
  assignedRqs: Array<number | null | undefined>,
  totalSlots = 5,
): LiveRqBudget {
  const safeLimit = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 0;
  let usedRq = 0;
  let filledSlots = 0;
  for (let i = 0; i < totalSlots; i++) {
    const rq = assignedRqs[i];
    if (typeof rq === "number" && Number.isFinite(rq)) {
      usedRq += rq;
      filledSlots++;
    }
  }
  const emptySlots = Math.max(0, totalSlots - filledSlots);
  const remainingRq = safeLimit - usedRq;
  const livePerCar =
    emptySlots > 0
      ? Math.max(0, Math.floor(remainingRq / emptySlots))
      : Math.round(usedRq / Math.max(1, filledSlots));
  const averageUsedPerCar =
    filledSlots > 0 ? Math.round(usedRq / filledSlots) : rqPerCar(safeLimit);

  return {
    limit: safeLimit,
    usedRq,
    remainingRq,
    filledSlots,
    emptySlots,
    livePerCar,
    averageUsedPerCar,
    isOverLimit: remainingRq < 0,
  };
}

export function isLooseSurfaceTrack(track?: Track): boolean {
  if (!track) return false;
  return ["Gravel", "Mud", "Snow", "Ice"].includes(track.surface) || track.category === "Offroad";
}

function isSurfaceAppropriate(car: CarSpec, track?: Track): boolean {
  if (!track) return true;
  if (isLooseSurfaceTrack(track)) {
    const goodTyre = car.tyreType === "Off-Road" || car.tyreType === "All-Surface";
    if (!goodTyre) return false;
    if (track.isSteepClimb && car.groundClearance === "Low") return false;
    if (
      track.isSteepClimb &&
      car.groundClearance === "Medium" &&
      car.driveType !== "4WD" &&
      car.tyreType !== "Off-Road"
    ) {
      return false;
    }
    return true;
  }
  if (track.surface === "Wet Asphalt") {
    if (car.tyreType === "Slick") return false;
    if (track.hasSpeedBumps && car.groundClearance === "Low") return false;
    return true;
  }
  if (track.hasSpeedBumps && car.groundClearance === "Low") return false;
  return car.tyreType !== "Off-Road";
}

function scoreCarTrackFit(car: CarSpec, track?: Track): number {
  if (!track) return 0;
  let score = 0;
  const veryLoose = ["Snow", "Ice", "Mud"].includes(track.surface);
  const loose = isLooseSurfaceTrack(track);

  if (veryLoose) {
    if (car.tyreType === "Off-Road") score += 120;
    else if (car.tyreType === "All-Surface") score += 92;
    else if (car.tyreType === "Standard") score -= 45;
    else if (car.tyreType === "Performance") score -= 180;
    else if (car.tyreType === "Slick") score -= 260;
    if (car.driveType === "4WD") score += 24;
  } else if (loose) {
    if (car.tyreType === "Off-Road") score += 105;
    else if (car.tyreType === "All-Surface") score += 95;
    else if (car.tyreType === "Standard") score -= 25;
    else if (car.tyreType === "Performance") score -= 160;
    else if (car.tyreType === "Slick") score -= 240;
    if (car.driveType === "4WD") score += 18;
  } else if (track.surface === "Wet Asphalt") {
    if (car.tyreType === "Standard") score += 65;
    else if (car.tyreType === "All-Surface") score += 45;
    else if (car.tyreType === "Performance") score += car.driveType === "4WD" ? 25 : 5;
    else if (car.tyreType === "Off-Road") score -= 30;
    else if (car.tyreType === "Slick") score -= 150;
    if (car.driveType === "4WD") score += 15;
  } else {
    if (car.tyreType === "Slick") score += 48;
    else if (car.tyreType === "Performance") score += 44;
    else if (car.tyreType === "Standard") score += 12;
    else if (car.tyreType === "All-Surface") score -= 18;
    else if (car.tyreType === "Off-Road") score -= 65;
  }

  if (track.isSteepClimb && loose) {
    if (car.groundClearance === "Low") score -= 280;
    else if (
      car.groundClearance === "Medium" &&
      car.driveType !== "4WD" &&
      car.tyreType !== "Off-Road"
    ) {
      score -= 280;
    } else if (car.groundClearance === "High") {
      score += 22;
    }
  }
  if ((track.hasSpeedBumps || track.isDeepTerrain) && car.groundClearance === "Low") {
    score -= 120;
  }
  if (track.category === "Drag") {
    score += car.topSpeedMph * 0.08 + car.mra * 0.14 - car.accel0to60 * 1.4;
  } else if (track.category === "Twisty") {
    score += car.handling * 0.35 - (car.weightLbs / 1000) * 3;
  }
  return score;
}

function assignBestTrackOrder(cars: CarSpec[], tracks?: Track[]): CarSpec[] {
  if (!tracks || tracks.length !== 5 || cars.length !== 5) return cars;
  let bestPerm = cars;
  let bestScore = -Infinity;
  const used = [false, false, false, false, false];
  const current: CarSpec[] = new Array(5);

  const dfs = (slot: number, accScore: number) => {
    if (slot === 5) {
      if (accScore > bestScore) {
        bestScore = accScore;
        bestPerm = [...current];
      }
      return;
    }
    for (let i = 0; i < 5; i++) {
      if (used[i]) continue;
      used[i] = true;
      current[slot] = cars[i]!;
      dfs(slot + 1, accScore + scoreCarTrackFit(cars[i]!, tracks[slot]));
      used[i] = false;
    }
  };
  dfs(0, 0);
  return bestPerm;
}

function minMaxReserve(sortedBand: CarSpec[], count: number, excludeId: string): [number, number] {
  if (count <= 0) return [0, 0];
  let minSum = 0;
  let maxSum = 0;
  let picked = 0;
  for (let i = 0; i < sortedBand.length && picked < count; i++) {
    if (sortedBand[i]!.id === excludeId) continue;
    minSum += sortedBand[i]!.rq;
    picked++;
  }
  if (picked < count) return [Infinity, -Infinity];
  picked = 0;
  for (let i = sortedBand.length - 1; i >= 0 && picked < count; i--) {
    if (sortedBand[i]!.id === excludeId) continue;
    maxSum += sortedBand[i]!.rq;
    picked++;
  }
  return [minSum, maxSum];
}

function buildBalancedSquad(
  poolAsc: CarSpec[],
  targetFloor: number,
  targetCeiling: number,
  idealSum: number,
  random: () => number,
  preferredTracks?: Track[],
): CarSpec[] | null {
  const idealAvg = idealSum / 5;
  const spreads = [10, 16, 24, 38, 65, 200];

  const looseTrackCount = preferredTracks
    ? preferredTracks.filter((t) => isLooseSurfaceTrack(t)).length
    : 0;
  const poolLooseCapable = poolAsc.filter(
    (c) => c.tyreType === "Off-Road" || c.tyreType === "All-Surface",
  ).length;
  const requiredLooseInBand = Math.min(looseTrackCount, poolLooseCapable);

  for (const spread of spreads) {
    const bandAsc = poolAsc.filter((car) => Math.abs(car.rq - idealAvg) <= spread);
    if (bandAsc.length < 5) continue;

    // If tracks include offroad/snow/gravel, ensure the candidate RQ window actually contains enough Off-Road/All-Surface cars
    if (requiredLooseInBand > 0 && spread < 65) {
      const bandLooseCapable = bandAsc.filter(
        (c) => c.tyreType === "Off-Road" || c.tyreType === "All-Surface",
      ).length;
      if (bandLooseCapable < requiredLooseInBand) continue;
    }

    const bandMin = bandAsc.slice(0, 5).reduce((s, c) => s + c.rq, 0);
    const bandMax = bandAsc.slice(-5).reduce((s, c) => s + c.rq, 0);
    if (bandMin > targetCeiling || bandMax < targetFloor) continue;

    let remaining = [...bandAsc];
    const picked: CarSpec[] = [];
    let currentSum = 0;
    let ok = true;

    for (let slot = 0; slot < 5; slot++) {
      const remSlots = 5 - slot;
      const otherCount = remSlots - 1;
      const desiredCarRq = (idealSum - currentSum) / remSlots;
      const track = preferredTracks?.[slot];

      const feasible = remaining.filter((car) => {
        const [minRes, maxRes] = minMaxReserve(remaining, otherCount, car.id);
        return (
          currentSum + car.rq + minRes <= targetCeiling &&
          currentSum + car.rq + maxRes >= targetFloor
        );
      });

      if (feasible.length === 0) {
        ok = false;
        break;
      }

      const appropriate = track ? feasible.filter((c) => isSurfaceAppropriate(c, track)) : [];
      const pickSource = appropriate.length > 0 ? appropriate : feasible;

      const ranked = pickSource
        .map((car) => {
          const rqDist = Math.abs(car.rq - desiredCarRq);
          const fit = scoreCarTrackFit(car, track);
          return { car, score: fit * 2.0 - rqDist * 1.5 };
        })
        .sort((a, b) => b.score - a.score);

      const sliceSize = Math.max(1, Math.min(ranked.length, Math.ceil(ranked.length * 0.4), 10));
      const topChoices = ranked.slice(0, sliceSize);
      const chosen =
        topChoices[Math.min(topChoices.length - 1, Math.floor(random() * topChoices.length))]!.car;

      picked.push(chosen);
      currentSum += chosen.rq;
      remaining = remaining.filter((c) => c.id !== chosen.id);
    }

    if (ok && picked.length === 5) {
      return picked;
    }
  }
  return null;
}

/**
 * Selects 5 distinct AI cars under `budget` using balanced RQs tightly around `[budget - 20, budget]`,
 * matching track surface/tyre requirements, and excluding >100 RQ cars unless `maxSingleRq` is raised.
 */
export function randomizeAiTeam(
  catalog: CarSpec[],
  budget: number,
  randomOrOptions: (() => number) | RandomizeAiOptions = Math.random,
): string[] {
  if (!Number.isFinite(budget) || budget < 0) throw new Error("Neplatný RQ rozpočet.");

  const opts: RandomizeAiOptions =
    typeof randomOrOptions === "function" ? { random: randomOrOptions } : randomOrOptions;
  const random = opts.random ?? Math.random;
  const maxSingleRq = opts.maxSingleRq ?? MAX_AUTO_AI_CAR_RQ;
  const toleranceRq = opts.toleranceRq ?? DEFAULT_AI_BUDGET_TOLERANCE_RQ;
  const preferredTracks = opts.preferredTracks;

  const poolAsc = catalog
    .filter((car) => car.rq <= maxSingleRq)
    .sort((a, b) => a.rq - b.rq || a.id.localeCompare(b.id));

  const budgetInt = Math.floor(budget);
  const minSum = poolAsc.slice(0, 5).reduce((s, car) => s + car.rq, 0);
  if (poolAsc.length < 5 || minSum > budgetInt) {
    throw new Error("RQ rozpočet alebo filter nestačí na päť áut.");
  }

  const maxAchievable = poolAsc.slice(-5).reduce((s, car) => s + car.rq, 0);
  const targetCeiling = Math.min(budgetInt, maxAchievable);
  const targetFloor = Math.max(minSum, targetCeiling - toleranceRq);
  const idealSum = Math.round(targetCeiling - Math.min(6, (targetCeiling - targetFloor) * 0.25));

  let squad = buildBalancedSquad(
    poolAsc,
    targetFloor,
    targetCeiling,
    idealSum,
    random,
    preferredTracks,
  );

  if (!squad) {
    const picked: CarSpec[] = [];
    const remaining = [...poolAsc];
    let remBudget = targetCeiling;
    for (let slot = 0; slot < 5; slot++) {
      const remSlots = 5 - slot;
      const track = preferredTracks?.[slot];
      const affordable = remaining.filter((car) => {
        const [minRes] = minMaxReserve(remaining, remSlots - 1, car.id);
        return car.rq + minRes <= remBudget;
      });
      const appropriate = track ? affordable.filter((c) => isSurfaceAppropriate(c, track)) : [];
      const src = appropriate.length > 0 ? appropriate : affordable;
      const avgRem = remBudget / remSlots;
      src.sort((a, b) => Math.abs(a.rq - avgRem) - Math.abs(b.rq - avgRem));
      const top = src.slice(0, Math.max(1, Math.min(8, src.length)));
      const car = top[Math.min(top.length - 1, Math.floor(random() * top.length))];
      if (!car) throw new Error("RQ rozpočet nestačí na päť áut.");
      picked.push(car);
      remBudget -= car.rq;
      const idx = remaining.findIndex((c) => c.id === car.id);
      if (idx >= 0) remaining.splice(idx, 1);
    }
    squad = picked;
  }

  squad = assignBestTrackOrder(squad, preferredTracks);

  const squadPenalty = (items: CarSpec[]): number => {
    const sum = items.reduce((s, c) => s + c.rq, 0);
    if (sum > targetCeiling) return 1e9;
    const rqs = items.map((c) => c.rq);
    const spread = Math.max(...rqs) - Math.min(...rqs);
    const underFloor = Math.max(0, targetFloor - sum);
    const distFromIdeal = Math.abs(sum - idealSum);
    const fitScore = preferredTracks
      ? items.reduce((s, c, i) => s + scoreCarTrackFit(c, preferredTracks[i]), 0)
      : 0;
    return underFloor * 400 + spread * spread * 1.1 + distFromIdeal * 4 - fitScore * 1.8;
  };

  const avgTarget = idealSum / 5;
  const polishPool = poolAsc.filter((c) => Math.abs(c.rq - avgTarget) <= 32);
  const candidatesForPolish = polishPool.length >= 15 ? polishPool : poolAsc;

  let currentScore = squadPenalty(squad);
  const usedIds = new Set(squad.map((c) => c.id));
  for (let pass = 0; pass < 12; pass++) {
    let improved = false;
    for (let slot = 0; slot < 5; slot++) {
      const prev = squad[slot]!;
      let bestCandidate: CarSpec | null = null;
      let bestScore = currentScore;
      for (const candidate of candidatesForPolish) {
        if (usedIds.has(candidate.id)) continue;
        squad[slot] = candidate;
        const sc = squadPenalty(squad);
        if (sc + 1e-6 < bestScore) {
          bestScore = sc;
          bestCandidate = candidate;
        }
      }
      squad[slot] = prev;
      if (bestCandidate) {
        usedIds.delete(prev.id);
        usedIds.add(bestCandidate.id);
        squad[slot] = bestCandidate;
        currentScore = bestScore;
        improved = true;
      }
    }
    if (!improved) break;
  }

  const ordered = assignBestTrackOrder(squad, preferredTracks);
  return ordered.map((car) => car.id);
}
