import { PACK_BY_ID } from "../data/campaign";
import type { RaceSeries } from "../data/raceSeries";
import { TRACK_BY_ID } from "../data/tracks";
import type { CardPack } from "../types/game";
import { getRequirementLists } from "./raceRequirements";

export interface RecommendedPackResult {
  pack: CardPack;
  reason: string;
  isManual: boolean;
}

/**
 * Resolves the best shop pack to recommend for a thematic series.
 * Honours an explicit Admin selection (series.recommendedPackId) first,
 * otherwise inspects race requirements, track surfaces, and series title.
 */
export function resolveRecommendedPackForSeries(series: RaceSeries): RecommendedPackResult | null {
  const manualId =
    series.recommendedPackId ?? series.races.find((r) => r.recommendedPackId)?.recommendedPackId;
  if (manualId && PACK_BY_ID[manualId]) {
    const pack = PACK_BY_ID[manualId]!;
    return {
      pack,
      reason: pack.filterLabel ? `Odporúčaný balíček · ${pack.filterLabel}` : "Odporúčaný balíček",
      isManual: true,
    };
  }

  const title = series.title.toLowerCase();
  const races = series.races ?? [];

  let wetTracks = 0;
  let looseTracks = 0;
  let cityTracks = 0;
  let dryCircuitTracks = 0;
  let totalTracks = 0;

  let reqStandard = 0;
  let reqOffroad = 0;
  let reqCityClearance = 0;
  let reqSlickOrLow = 0;
  let req4wd = 0;
  let reqRwd = 0;
  let reqFeather = 0;
  let reqUsa = 0;
  let reqUk = 0;
  let reqEurope = 0;
  let reqAsia = 0;
  let reqOldschool = 0;
  let req2000s = 0;
  let reqModern = 0;

  const EU_COUNTRIES = new Set(["GER", "ITA", "FRA", "GBR", "SWE", "CZE"]);

  for (const race of races) {
    for (const tid of race.trackIds) {
      const track = TRACK_BY_ID[tid];
      if (!track) continue;
      totalTracks++;
      if (tid.startsWith("city_streets")) cityTracks++;
      if (track.surface === "Wet Asphalt") wetTracks++;
      else if (["Gravel", "Mud", "Snow", "Ice"].includes(track.surface)) looseTracks++;
      else dryCircuitTracks++;
    }

    const lists = getRequirementLists(race.requirements);
    if (lists.tyreTypes.includes("Standard")) reqStandard++;
    if (lists.tyreTypes.includes("Off-Road") || lists.tyreTypes.includes("All-Surface"))
      reqOffroad++;
    if (
      lists.groundClearances.length > 0 &&
      !lists.groundClearances.includes("Low") &&
      (lists.groundClearances.includes("Medium") || lists.groundClearances.includes("High"))
    ) {
      reqCityClearance++;
    }
    if (lists.tyreTypes.includes("Slick") || lists.groundClearances.includes("Low"))
      reqSlickOrLow++;
    if (lists.driveTypes.includes("4WD")) req4wd++;
    if (lists.driveTypes.includes("RWD") && !lists.driveTypes.includes("4WD")) reqRwd++;
    if (
      typeof race.requirements?.maxWeightKg === "number" &&
      race.requirements.maxWeightKg <= 1300
    ) {
      reqFeather++;
    }
    if (lists.countries.includes("USA")) reqUsa++;
    if (lists.countries.includes("GBR") && lists.countries.length === 1) reqUk++;
    if (lists.countries.some((c) => EU_COUNTRIES.has(c)) && !lists.countries.includes("USA")) {
      reqEurope++;
    }
    if (lists.countries.some((c) => c === "JPN" || c === "KOR")) reqAsia++;
    if (typeof race.requirements?.maxYear === "number" && race.requirements.maxYear <= 1999) {
      reqOldschool++;
    }
    if (
      typeof race.requirements?.minYear === "number" &&
      race.requirements.minYear >= 2000 &&
      typeof race.requirements?.maxYear === "number" &&
      race.requirements.maxYear <= 2009
    ) {
      req2000s++;
    }
    if (typeof race.requirements?.minYear === "number" && race.requirements.minYear >= 2020) {
      reqModern++;
    }
  }

  const pick = (id: string, reason: string): RecommendedPackResult | null => {
    const pack = PACK_BY_ID[id];
    return pack ? { pack, reason, isManual: false } : null;
  };

  if (
    reqStandard > 0 ||
    /\b(wet|rain|mokro|d[aá][zž][dď])\b/i.test(title) ||
    (totalTracks > 0 && wetTracks / totalTracks >= 0.45)
  ) {
    return pick("standard_tires", "Ideálny na mokré trate a Standard pneu");
  }
  if (
    reqOffroad > 0 ||
    /\b(offroad|off-road|rally|sneh|blato|snow|mud|gravel|ice|finland)\b/i.test(title) ||
    (totalTracks > 0 && looseTracks / totalTracks >= 0.4)
  ) {
    return pick("offroad_tires", "Špecialisti na sneh, blato a štrk");
  }
  if (
    reqCityClearance > 0 ||
    /\b(city|mesto|mestsk[yý]|urban)\b/i.test(title) ||
    (totalTracks > 0 && cityTracks / totalTracks >= 0.5)
  ) {
    return pick("city_high", "Autá so strednou/vysokou svetlou výškou do mesta");
  }
  if (reqFeather > 0 || /\b(feather|lightweight|mu[sš]ia|slalom|kart)\b/i.test(title)) {
    return pick("featherweight", "Ultraľahké autá na technické a slalomové trate");
  }
  if (reqUsa > 0 || /\b(usa|american|muscle)\b/i.test(title)) {
    return pick("region_usa", "Americké autá do série");
  }
  if (reqUk > 0 || /\b(uk|britain|british|gbr)\b/i.test(title)) {
    return pick("region_uk", "Britské autá do série");
  }
  if (reqAsia > 0 || /\b(asia|japan|jdm|korea)\b/i.test(title)) {
    return pick("region_asia", "Japonské a kórejské autá do série");
  }
  if (reqEurope > 0 || /\b(europe|eur[oó]pa|euro)\b/i.test(title)) {
    return pick("region_europe", "Európske autá do série");
  }
  if (req4wd > 0 || /\b(4x4|4wd|awd|quattro)\b/i.test(title)) {
    return pick("awd_4x4", "Pohon 4×4 pre maximálnu trakciu");
  }
  if (reqRwd > 0 || /\b(rwd|drift|zadn[yý])\b/i.test(title)) {
    return pick("rwd_purist", "Zadný náhon (RWD) pre čistokrvnú jazdu");
  }
  if (req2000s > 0 || /\b(2000s|00s|millennium)\b/i.test(title)) {
    return pick("millennium_2000s", "Špeciál z éry rokov 2000–2009");
  }
  if (reqOldschool > 0 || /\b(classic|retro|70s|80s|90s|oldschool)\b/i.test(title)) {
    return pick("oldschool_classics", "Klasické autá do roku 1999");
  }
  if (reqModern > 0 || /\b(modern|hyper|ev|electric|2020)\b/i.test(title)) {
    return pick("modern_hyper", "Moderné hyperšporty a EV");
  }
  if (
    reqSlickOrLow > 0 ||
    /\b(autobahn|track|circuit|slick|speed|okruh|le mans)\b/i.test(title) ||
    (totalTracks > 0 && dryCircuitTracks / totalTracks >= 0.85)
  ) {
    return pick("track_slick", "Okruhové a vysokorýchlostné autá");
  }

  return pick("ceramic", "Univerzálny balíček pre posilnenie garáže");
}
