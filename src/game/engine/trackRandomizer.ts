import type {
  CarSpec,
  CountryCode,
  DriveType,
  GroundClearance,
  RaceRequirements,
  SurfaceType,
  Track,
  TyreType,
} from "../types/game";
import type { ThematicRace } from "../data/raceSeries";
import { randomizeAiTeam } from "./raceBudget";
import {
  getRequirementLists,
  hasRaceRequirements,
  matchesRaceRequirements,
  summarizeRaceRequirements,
} from "./raceRequirements";

const LOOSE_SURFACES: SurfaceType[] = ["Gravel", "Mud", "Snow", "Ice"];
const ASPHALT_SURFACES: SurfaceType[] = ["Dry Asphalt", "Wet Asphalt"];

function trackUsesClearance(track: Track): boolean {
  return (
    track.hasSpeedBumps ||
    track.isSteepClimb ||
    track.isDeepTerrain ||
    track.category === "Offroad" ||
    track.surface === "Gravel" ||
    track.surface === "Mud" ||
    track.surface === "Snow" ||
    track.sectors.some((s) => s.kind === "bump" || s.kind === "climb" || s.kind === "offroad")
  );
}

function isOffroadClimbTrack(track: Track): boolean {
  return LOOSE_SURFACES.includes(track.surface) && track.isSteepClimb;
}

function scoreTyreOnTrack(track: Track, tyre: TyreType, lowClearanceOnly: boolean): number {
  if (tyre === "Off-Road") {
    if (!LOOSE_SURFACES.includes(track.surface)) return 0;
    let s = 4;
    if (track.category === "Offroad") s += 5;
    if (track.isDeepTerrain) s += 3;
    if (track.surface === "Mud" || track.surface === "Gravel") s += 2;
    return s;
  }
  if (tyre === "All-Surface") {
    if (LOOSE_SURFACES.includes(track.surface) || track.surface === "Wet Asphalt") {
      let s = 4;
      if (track.category === "Offroad" || track.hasSpeedBumps) s += 2;
      return s;
    }
    if (track.hasSpeedBumps || track.isSteepClimb) return 4;
    return 0;
  }
  if (tyre === "Standard") {
    if (track.isDeepTerrain || isOffroadClimbTrack(track)) return 0;
    if (track.surface === "Wet Asphalt") return 5;
    if (track.surface === "Dry Asphalt" || track.category === "City") return 2;
    if (track.surface === "Gravel" || track.surface === "Snow") return 1;
    return 0;
  }
  if (tyre === "Performance") {
    if (!ASPHALT_SURFACES.includes(track.surface) || track.isDeepTerrain) return 0;
    return track.surface === "Dry Asphalt" ? 4 : 2;
  }
  // Slick
  if (!ASPHALT_SURFACES.includes(track.surface)) return 0;
  if (track.isDeepTerrain || track.isSteepClimb) return 0;
  if (lowClearanceOnly && track.hasSpeedBumps) return 0;
  let s = track.surface === "Dry Asphalt" ? 6 : 1;
  if (track.category === "Circuit" || track.category === "Drag" || track.category === "Twisty") {
    s += 2;
  }
  return s;
}

function scoreClearanceOnTrack(
  track: Track,
  clearance: GroundClearance,
  hasNon4WdDrive: boolean,
  allowsOffRoadTyre: boolean,
): number {
  if (clearance === "High") {
    if (!trackUsesClearance(track)) return 0;
    let s = 3;
    if (track.hasSpeedBumps || track.isSteepClimb || track.isDeepTerrain) s += 4;
    if (track.category === "Offroad" || track.category === "City") s += 3;
    return s;
  }
  if (clearance === "Medium") {
    if (!trackUsesClearance(track)) return 0;
    if (hasNon4WdDrive && !allowsOffRoadTyre && isOffroadClimbTrack(track)) {
      return 0;
    }
    let s = 3;
    if (
      track.hasSpeedBumps ||
      track.sectors.some((sec) => sec.kind === "bump" || sec.kind === "climb")
    ) {
      s += 4;
    }
    if (
      track.category === "City" ||
      track.archetype === "Alpine Pass" ||
      track.archetype === "Forest Road"
    ) {
      s += 2;
    }
    return s;
  }
  // Low
  if (track.hasSpeedBumps || track.isDeepTerrain || isOffroadClimbTrack(track)) return 0;
  let s = ASPHALT_SURFACES.includes(track.surface) ? 3 : 1;
  if (track.category === "Circuit" || track.category === "Drag" || track.category === "Twisty") {
    s += 2;
  }
  return s;
}

export interface KeywordThemeProfile {
  labelSk: string;
  tags: string[];
  suggestedCountries: CountryCode[];
  suggestedTyres: TyreType[];
  suggestedDrives: DriveType[];
  scoreTrack: (track: Track) => number;
}

function normalizeKeywordText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function interpretSeriesKeyword(keyword?: string): KeywordThemeProfile | null {
  const norm = normalizeKeywordText(keyword ?? "");
  if (!norm) return null;

  const hasNordic =
    /\b(fin|finsko|finland|suomi|nordic|scand|swed|sved|norw|norsk|arctic|arkt|lapp|helsinki|oslo|stockholm)/.test(
      norm,
    );
  const hasSnowWinter =
    /\b(snow|sneh|zim|winter|ice|lad|frost|mraz|snieh)/.test(norm) ||
    /\b(fin|finsko|finland|nordic|arctic|arkt|lapp)/.test(norm);
  const hasOverpassCity =
    /\b(overpass|city|mesto|mestsk|street|ulic|urban|downtown|night|noc|nocn)/.test(norm);
  const hasUsa =
    /\b(americ|usa|us|muscle|nascar|texas|miami|vegas|detroit|cali|route ?66|dream)/.test(norm);
  const hasOffroad =
    /\b(offroad|off-road|rally|dakar|baja|mud|blat|gravel|sotolin|dirt|safari|trail|motocross|cross)/.test(
      norm,
    );
  const hasDesert = /\b(desert|sahara|pust|dune|duny|canyon|piesok|sand)/.test(norm);
  const hasJapan = /\b(japan|japon|tokyo|toki|jdm|touge|osaka|drift|wangan)/.test(norm);
  const hasGermany =
    /\b(german|nemeck|deutsch|autobahn|nurburg|berlin|munich|porsche|bmw|audi|mercedes)/.test(norm);
  const hasAlpine = /\b(alpin|alpy|mountain|hor|kopec|hill|tatr|dolomit|vrch|pass)/.test(norm);
  const hasUk = /\b(uk|brit|england|anglick|london|goodwood|scot)/.test(norm);
  const hasWetRain = /\b(rain|dazd|wet|mokro|mokr)/.test(norm);
  const hasItaly = /\b(ital|taliansk|monza|imola|ferrari|lambo|alfa|maserati)/.test(norm);
  const hasDrag = /\b(drag|sprint|rovink|vmax|quarter|mile|1\/4|1\/2)/.test(norm);
  const hasCircuit = /\b(circuit|okruh|track|gt|cup|formula|f1|endurance)/.test(norm);
  const hasCzech = /\b(czech|cesk|skoda|slovak|slovensk|brno|most)/.test(norm);

  const tags: string[] = [];
  const suggestedCountries: CountryCode[] = [];
  const suggestedTyres: TyreType[] = [];
  const suggestedDrives: DriveType[] = [];

  if (hasNordic) {
    tags.push("Sever / Nordic");
    suggestedCountries.push("SWE");
  }
  if (hasSnowWinter) {
    tags.push("Sneh & Ľad");
    suggestedTyres.push("Off-Road", "All-Surface");
    suggestedDrives.push("4WD");
  }
  if (hasOverpassCity) tags.push("Mesto & Nadjazdy");
  if (hasUsa) {
    tags.push("USA");
    suggestedCountries.push("USA");
  }
  if (hasOffroad) {
    tags.push("Off-Road & Rally");
    suggestedTyres.push("Off-Road", "All-Surface");
    suggestedDrives.push("4WD");
  }
  if (hasDesert) tags.push("Púšť / Sahara");
  if (hasJapan) {
    tags.push("Japonsko / JDM");
    suggestedCountries.push("JPN");
  }
  if (hasGermany) {
    tags.push("Nemecko / Autobahn");
    suggestedCountries.push("GER");
  }
  if (hasAlpine) tags.push("Hory & Alpy");
  if (hasUk) {
    tags.push("Británia");
    suggestedCountries.push("GBR");
  }
  if (hasWetRain) {
    tags.push("Mokrý asfalt");
    suggestedTyres.push("Standard", "All-Surface");
  }
  if (hasItaly) {
    tags.push("Taliansko / GT");
    suggestedCountries.push("ITA");
  }
  if (hasCzech) {
    tags.push("Česko / Slovensko");
    suggestedCountries.push("CZE");
  }
  if (hasDrag) tags.push("Drag & Šprint");
  if (hasCircuit) tags.push("Okruhy");

  if (tags.length === 0) return null;

  const scoreTrack = (track: Track): number => {
    let mult = 1;

    // Hard geographical exclusions so desert never shows up in Finland, etc.
    if (hasNordic || hasSnowWinter) {
      if (track.archetype === "Desert Highway") return 0;
      if (!hasJapan && track.archetype === "Tokyo Loop") return 0;
      if (!hasGermany && track.archetype === "Autobahn Sprint") return 0;
      if (track.surface === "Snow" || track.surface === "Ice") mult += 4.2;
      else if (track.surface === "Wet Asphalt") mult += 2.2;
      else if (track.surface === "Gravel" || track.surface === "Mud") mult += 1.4;
      else if (track.surface === "Dry Asphalt") {
        mult *= hasOverpassCity || hasCircuit ? 0.85 : 0.25;
      }
      if (track.archetype === "Nordic Circle") mult += 4.0;
      if (track.archetype === "Twisty Road" && track.surface === "Snow") mult += 3.5;
      if (track.archetype === "Forest Road" && LOOSE_SURFACES.includes(track.surface)) mult += 2.5;
      if (track.archetype === "Fast Circuit") mult += 2.2;
    }

    if (hasOverpassCity) {
      if (track.archetype === "City Streets") mult += 4.5;
      if (track.archetype === "Fast Circuit") mult += 1.8;
      if (track.archetype === "1/4 Mile Drag" || track.archetype === "1/2 Mile Drag") mult += 1.4;
      if (hasJapan && track.archetype === "Tokyo Loop") mult += 4.5;
      if (hasNordic && track.archetype === "City Streets" && track.surface === "Snow") mult += 4.0;
    }

    if (hasUsa) {
      if (track.archetype === "Tokyo Loop" || track.archetype === "Autobahn Sprint") return 0;
      if (!hasSnowWinter && track.archetype === "Nordic Circle") return 0;
      if (track.category === "Drag") mult += 3.2;
      if (track.archetype === "Hill Climb") mult += 2.4;
      if (track.archetype === "City Streets") mult += 1.8;
      if (track.archetype === "Desert Highway" && !hasSnowWinter) mult += 2.2;
      if (track.archetype === "Test Bowl") mult += 2.0;
    }

    if (hasOffroad) {
      if (
        ASPHALT_SURFACES.includes(track.surface) &&
        track.archetype !== "Hill Climb" &&
        track.archetype !== "Forest Road"
      ) {
        return 0;
      }
      if (track.archetype === "Motocross Track") mult += 5.0;
      if (track.archetype === "Hill Climb") mult += 4.0;
      if (track.archetype === "Forest Road") mult += 3.0;
      if (track.archetype === "Twisty Road" && LOOSE_SURFACES.includes(track.surface)) mult += 2.8;
      if (LOOSE_SURFACES.includes(track.surface)) mult += 2.5;
    }

    if (hasDesert) {
      if (track.surface === "Snow" || track.surface === "Ice") return 0;
      if (track.archetype === "Nordic Circle" || track.archetype === "Tokyo Loop") return 0;
      if (track.archetype === "Desert Highway") mult += 5.0;
      if (track.surface === "Gravel") mult += 3.0;
      if (track.category === "Drag" && track.surface === "Dry Asphalt") mult += 2.2;
      if (track.archetype === "Motocross Track" && track.surface === "Gravel") mult += 2.5;
    }

    if (hasJapan) {
      if (track.archetype === "Nordic Circle" || track.archetype === "Desert Highway") return 0;
      if (track.archetype === "Tokyo Loop") mult += 5.0;
      if (track.archetype === "Twisty Road" || track.archetype === "Karting Circuit") mult += 2.6;
      if (track.archetype === "Slalom Test" || track.archetype === "City Streets") mult += 2.2;
      if (track.archetype === "Fast Circuit") mult += 1.8;
    }

    if (hasGermany) {
      if (track.archetype === "Desert Highway" || track.archetype === "Tokyo Loop") return 0;
      if (!hasSnowWinter && track.archetype === "Nordic Circle") return 0;
      if (track.archetype === "Autobahn Sprint") mult += 5.0;
      if (track.archetype === "Fast Circuit" || track.archetype === "1 Mile Drag") mult += 3.0;
      if (track.archetype === "Twisty Road" || track.archetype === "Alpine Pass") mult += 2.0;
    }

    if (hasAlpine) {
      if (track.archetype === "Desert Highway" || track.archetype === "Tokyo Loop") return 0;
      if (track.archetype === "Alpine Pass") mult += 5.0;
      if (track.archetype === "Hill Climb") mult += 3.5;
      if (track.archetype === "Twisty Road" || track.archetype === "Forest Road") mult += 2.5;
    }

    if (hasUk || hasWetRain) {
      if (track.archetype === "Desert Highway") return 0;
      if (track.surface === "Wet Asphalt") mult += 4.2;
      if (track.archetype === "Forest Road" || track.archetype === "City Streets") mult += 2.2;
      if (track.archetype === "Twisty Road" || track.archetype === "Fast Circuit") mult += 1.8;
    }

    if (hasItaly) {
      if (
        track.archetype === "Desert Highway" ||
        track.archetype === "Nordic Circle" ||
        track.archetype === "Motocross Track"
      ) {
        return 0;
      }
      if (track.archetype === "Fast Circuit" || track.archetype === "Test Bowl") mult += 3.5;
      if (track.archetype === "Alpine Pass" || track.archetype === "Twisty Road") mult += 2.8;
      if (track.archetype === "G-Force Test") mult += 2.0;
    }

    if (hasDrag) {
      if (track.category === "Drag") mult += 4.8;
      else mult *= 0.3;
    }

    if (hasCircuit) {
      if (track.category === "Circuit") mult += 3.8;
      if (track.archetype === "G-Force Test" || track.archetype === "Karting Circuit") mult += 2.6;
      if (track.archetype === "Twisty Road") mult += 2.2;
    }

    if (hasCzech) {
      if (track.archetype === "Desert Highway" || track.archetype === "Tokyo Loop") return 0;
      if (
        track.archetype === "Twisty Road" ||
        track.archetype === "Forest Road" ||
        track.archetype === "Hill Climb" ||
        track.archetype === "Fast Circuit"
      ) {
        mult += 2.5;
      }
    }

    return mult;
  };

  return {
    labelSk: tags.join(" · "),
    tags,
    suggestedCountries: [...new Set(suggestedCountries)],
    suggestedTyres: [...new Set(suggestedTyres)],
    suggestedDrives: [...new Set(suggestedDrives)],
    scoreTrack,
  };
}

function scoreTrackForRequirements(
  track: Track,
  req?: RaceRequirements,
  keywordProfile?: KeywordThemeProfile | null,
): number {
  let score = 1;
  const lists = getRequirementLists(req);

  const requiresOffRoadOnly =
    lists.tyreTypes.length > 0 && lists.tyreTypes.every((t) => t === "Off-Road");
  const includesOffRoad = lists.tyreTypes.includes("Off-Road");

  if (lists.tyreTypes.length > 0) {
    if (includesOffRoad && track.surface === "Dry Asphalt") return 0;
    const lowOnly = lists.groundClearances.length === 1 && lists.groundClearances[0] === "Low";
    const tyreScores = lists.tyreTypes.map((tyre) => scoreTyreOnTrack(track, tyre, lowOnly));
    const bestTyre = Math.max(...tyreScores);
    if (bestTyre <= 0) return 0;
    const fitCount = tyreScores.filter((v) => v > 0).length;
    score += bestTyre + (fitCount > 1 ? 1.5 : 0);
  }

  if (lists.groundClearances.length > 0) {
    const hasNon4Wd = lists.driveTypes.length === 0 || lists.driveTypes.some((d) => d !== "4WD");
    const clearanceScores = lists.groundClearances.map((c) =>
      scoreClearanceOnTrack(track, c, hasNon4Wd, requiresOffRoadOnly),
    );
    const bestClearance = Math.max(...clearanceScores);
    if (bestClearance <= 0) return 0;
    score += bestClearance;
  }

  if (lists.driveTypes.length > 0) {
    const onlyFwdOrRwd = lists.driveTypes.every((d) => d === "FWD" || d === "RWD");
    if (onlyFwdOrRwd && !requiresOffRoadOnly && isOffroadClimbTrack(track)) return 0;
    if (
      lists.driveTypes.includes("4WD") &&
      !(lists.tyreTypes.length > 0 && lists.tyreTypes.every((t) => t === "Slick"))
    ) {
      if (track.surface === "Wet Asphalt" || LOOSE_SURFACES.includes(track.surface)) score += 3;
      if (track.isSteepClimb || track.category === "Offroad") score += 2;
    }
    if (onlyFwdOrRwd && track.surface === "Ice" && !requiresOffRoadOnly) {
      score = Math.max(1, score - 2);
    }
  }

  if (lists.bodyTypes.length > 0) {
    const wantsOffroadBody = lists.bodyTypes.some(
      (b) => b === "SUV" || b === "Pickup" || b === "Rally",
    );
    const wantsTrackBody = lists.bodyTypes.some((b) => b === "Supercar" || b === "Track");
    if (wantsOffroadBody && (trackUsesClearance(track) || LOOSE_SURFACES.includes(track.surface))) {
      score += 3;
    }
    if (wantsTrackBody && ASPHALT_SURFACES.includes(track.surface) && !track.hasSpeedBumps) {
      score += 3;
    }
  }

  if (typeof req?.maxWeightKg === "number" && req.maxWeightKg <= 1150) {
    if (track.category === "Twisty" || track.weightHandling >= 0.6) score += 3;
  }

  if (lists.countries.includes("JPN") && track.archetype === "Tokyo Loop") score += 3;
  if (
    lists.countries.includes("GER") &&
    (track.archetype === "Autobahn Sprint" || track.category === "Circuit")
  ) {
    score += 2;
  }
  if (
    lists.countries.includes("SWE") &&
    track.archetype === "Nordic Circle" &&
    !lists.tyreTypes.every((t) => t === "Slick")
  ) {
    score += 3;
  }
  if (lists.countries.includes("USA") && (track.category === "Drag" || track.category === "City")) {
    score += 2;
  }

  if (keywordProfile) {
    const kwFactor = keywordProfile.scoreTrack(track);
    if (kwFactor <= 0) return 0;
    score *= kwFactor;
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
  random: () => number = Math.random,
  keyword?: string,
): { trackIds: string[]; summary: string } {
  if (tracks.length === 0) {
    throw new Error("Katalóg tratí je prázdny.");
  }

  const keywordProfile = interpretSeriesKeyword(keyword);
  const scored = tracks
    .map((track) => ({
      track,
      weight: scoreTrackForRequirements(track, requirements, keywordProfile),
    }))
    .filter((entry) => entry.weight > 0);

  let pool = scored;
  if (pool.length === 0 && keywordProfile) {
    // Relax keyword while preserving strict requirements safety
    pool = tracks
      .map((track) => ({ track, weight: scoreTrackForRequirements(track, requirements, null) }))
      .filter((entry) => entry.weight > 0);
  }
  const lists = getRequirementLists(requirements);
  if (pool.length === 0 && lists.groundClearances.length > 0) {
    pool = tracks
      .map((track) => ({
        track,
        weight: scoreTrackForRequirements(
          track,
          { groundClearances: lists.groundClearances },
          null,
        ),
      }))
      .filter((entry) => entry.weight > 0);
  }
  if (pool.length === 0 && lists.tyreTypes.length > 0) {
    pool = tracks
      .map((track) => ({
        track,
        weight: scoreTrackForRequirements(track, { tyreTypes: lists.tyreTypes }, null),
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
    const weights = source.map((entry) => {
      const sameArchetype = chosen.some((c) => c.archetype === entry.track.archetype);
      const sameCategory = chosen.filter((c) => c.category === entry.track.category).length;
      const diversity = (sameArchetype ? 0.45 : 1) * (sameCategory >= 2 ? 0.6 : 1);
      return Math.max(0.1, entry.weight * diversity);
    });
    const pickedIdx = pickWeightedIndex(weights, random);
    const picked = source[pickedIdx]!;
    chosen.push(picked.track);
    if (remaining.length > 0) {
      remaining.splice(pickedIdx, 1);
    }
  }

  const reqSummary = summarizeRaceRequirements(requirements);
  const parts: string[] = [];
  if (keywordProfile) parts.push(`téma: ${keywordProfile.labelSk}`);
  if (reqSummary) parts.push(reqSummary);

  return {
    trackIds: chosen.map((t) => t.id),
    summary:
      parts.length > 0
        ? `Vygenerovaných 5 tratí (${parts.join(" · ")}).`
        : "Vygenerovaných 5 náhodných tratí.",
  };
}

function buildDescriptiveRaceTitle(
  index: number,
  total: number,
  tracks: Track[],
  keyword?: string,
): string {
  const counts: Record<string, number> = {};
  for (const t of tracks) {
    counts[t.archetype] = (counts[t.archetype] ?? 0) + 1;
  }
  const hasSnow = tracks.filter((t) => t.surface === "Snow" || t.surface === "Ice").length >= 2;
  const hasWet = tracks.filter((t) => t.surface === "Wet Asphalt").length >= 2;
  const hasGravelMud =
    tracks.filter((t) => t.surface === "Gravel" || t.surface === "Mud").length >= 2;

  let label = "Zmiešaná etapa";
  const dragCount = tracks.filter((t) => t.category === "Drag").length;
  const twistyCount = tracks.filter((t) => t.category === "Twisty").length;
  const offroadCount = tracks.filter((t) => t.category === "Offroad").length;
  const cityCount = tracks.filter(
    (t) => t.category === "City" || t.archetype === "Tokyo Loop",
  ).length;

  if (index === total - 1 && total >= 3) {
    label = hasSnow ? "Ľadové finále" : hasGravelMud ? "Off-Road finále" : "Veľké finále";
  } else if (counts["Nordic Circle"]) {
    label = "Nordic Circle";
  } else if (counts["Tokyo Loop"]) {
    label = hasWet ? "Nočné Tokyo v daždi" : "Tokyo Express";
  } else if (counts["Autobahn Sprint"]) {
    label = "Autobahn Šprint";
  } else if (counts["Desert Highway"]) {
    label = "Púštna diaľnica";
  } else if (counts["Alpine Pass"]) {
    label = hasSnow ? "Zasnežené Alpy" : "Alpský priesmyk";
  } else if (cityCount >= 1) {
    label = hasSnow ? "Zasnežené mesto" : hasWet ? "Mestský dážď" : "Mestský okruh";
  } else if (offroadCount >= 2) {
    label = counts["Motocross Track"] ? "Motocross & Terén" : "Horské stúpanie";
  } else if (dragCount >= 3) {
    label = "Šprinty & Rýchlosť";
  } else if (twistyCount >= 3) {
    label = hasSnow ? "Zákruty v snehu" : "Technické zákruty";
  } else if (hasSnow) {
    label = "Zimný rýchly okruh";
  } else if (hasGravelMud) {
    label = "Šotolinová rally";
  } else if (hasWet) {
    label = "Mokrý asfalt";
  }

  const prefix = keyword?.trim();
  if (prefix && index === 0) {
    return `${prefix} · ${label}`;
  }
  return `Kolo ${index + 1}: ${label}`;
}

export interface GenerateSeriesOptions {
  raceCount: number;
  keyword?: string;
  playerRequirements?: RaceRequirements;
  aiFilterRequirements?: RaceRequirements;
  rqLimitStart: number;
  rqLimitEnd: number;
  aiBudgetStart: number;
  aiBudgetEnd: number;
  cashRewardStart?: number;
  cashRewardStep?: number;
  random?: () => number;
}

export function generateThematicSeriesRaces(
  tracks: Track[],
  catalog: CarSpec[],
  options: GenerateSeriesOptions,
): { races: ThematicRace[]; note: string } {
  const count = Math.max(1, Math.min(15, Math.round(options.raceCount)));
  const random = options.random ?? Math.random;
  const keywordProfile = interpretSeriesKeyword(options.keyword);

  // Determine AI selection filter: explicit AI filter -> fallback to player requirements -> keyword country hints
  const effectiveAiReq: RaceRequirements | undefined = hasRaceRequirements(
    options.aiFilterRequirements,
  )
    ? options.aiFilterRequirements
    : hasRaceRequirements(options.playerRequirements)
      ? options.playerRequirements
      : undefined;

  const trackById = Object.fromEntries(tracks.map((t) => [t.id, t]));
  const races: ThematicRace[] = [];
  let fallbackUsed = false;

  for (let i = 0; i < count; i++) {
    const ratio = count <= 1 ? 0.5 : i / (count - 1);
    const rqLimit = Math.max(
      50,
      Math.round(options.rqLimitStart + (options.rqLimitEnd - options.rqLimitStart) * ratio),
    );
    const aiBudget = Math.max(
      50,
      Math.round(options.aiBudgetStart + (options.aiBudgetEnd - options.aiBudgetStart) * ratio),
    );
    const cashReward = (options.cashRewardStart ?? 3500) + i * (options.cashRewardStep ?? 1250);

    const trackRes = randomizeTracksForRequirements(
      tracks,
      options.playerRequirements,
      random,
      options.keyword,
    );
    const pickedTracks = trackRes.trackIds.map((id) => trackById[id]).filter(Boolean);

    // Filter AI pool by explicit/player conditions, then soft-prefer keyword countries if enough cars fit
    let aiPool = effectiveAiReq
      ? catalog.filter((car) => matchesRaceRequirements(car, effectiveAiReq))
      : catalog;

    if (
      !hasRaceRequirements(options.aiFilterRequirements) &&
      keywordProfile &&
      keywordProfile.suggestedCountries.length > 0
    ) {
      const countrySubset = aiPool.filter((car) =>
        keywordProfile.suggestedCountries.includes(car.country),
      );
      if (countrySubset.filter((c) => c.rq <= 100).length >= 8) {
        aiPool = countrySubset;
      }
    }

    let aiCarIds: string[];
    try {
      aiCarIds = randomizeAiTeam(aiPool, aiBudget, {
        random,
        preferredTracks: pickedTracks,
      });
    } catch {
      fallbackUsed = true;
      const widenedPool = hasRaceRequirements(options.playerRequirements)
        ? catalog.filter((car) => matchesRaceRequirements(car, options.playerRequirements))
        : catalog;
      try {
        aiCarIds = randomizeAiTeam(widenedPool.length >= 5 ? widenedPool : catalog, aiBudget, {
          random,
          preferredTracks: pickedTracks,
        });
      } catch {
        aiCarIds = randomizeAiTeam(catalog, aiBudget, {
          random,
          preferredTracks: pickedTracks,
        });
      }
    }

    races.push({
      id: crypto.randomUUID(),
      title: buildDescriptiveRaceTitle(i, count, pickedTracks, options.keyword),
      rqLimit,
      aiBudget,
      cashReward,
      trackIds: trackRes.trackIds,
      aiCarIds,
      requirements: options.playerRequirements ? { ...options.playerRequirements } : undefined,
    });
  }

  const parts: string[] = [`Vygenerovaných ${count} závodov`];
  if (keywordProfile) parts.push(`téma: ${keywordProfile.labelSk}`);
  if (fallbackUsed) parts.push("niektorí AI súperi doplnení mimo prísneho filtra kvôli rozpočtu");

  return {
    races,
    note: `${parts.join(" · ")}.`,
  };
}
