import { describe, expect, it } from "vitest";
import { CARD_PACKS, PACK_BY_ID, rollPackCards } from "@/game/data/campaign";
import { BASE_CAR_CATALOG, RARITY_ORDER } from "@/game/data/cars";
import { validateSeries } from "@/game/data/raceSeries";
import type { RaceSeries } from "@/game/data/raceSeries";
import { matchesRaceRequirements } from "@/game/engine/raceRequirements";
import { resolveRecommendedPackForSeries } from "@/game/engine/recommendedPack";
import type { CarSpec, RarityTier } from "@/game/types/game";

function makeSyntheticCatalog(): CarSpec[] {
  const rqRanges: Record<RarityTier, [number, number]> = {
    Common: [10, 19],
    Uncommon: [20, 29],
    Rare: [30, 39],
    "Super Rare": [40, 49],
    "Ultra Rare": [50, 64],
    Epic: [65, 79],
    Legendary: [80, 99],
  };

  const cars: CarSpec[] = [];
  const template = BASE_CAR_CATALOG[0]!;

  // 25 general non-Standard cars per rarity so K1..K3 almost always pull non-themed cars
  for (const rarity of RARITY_ORDER) {
    const [minRq, maxRq] = rqRanges[rarity];
    for (let i = 0; i < 25; i++) {
      const rq = minRq + (i % (maxRq - minRq + 1));
      cars.push({
        ...template,
        id: `perf_${rarity}_${i}`,
        make: "TestPerf",
        model: `${rarity} ${i}`,
        rarity,
        rq,
        tyreType: "Performance",
      });
    }
    // 3 Standard cars per rarity so K4 / K5 themed slot always has distinct matches
    for (let j = 0; j < 3; j++) {
      const rq = minRq + Math.min(maxRq - minRq, j + 2);
      cars.push({
        ...template,
        id: `std_${rarity}_${j}`,
        make: "TestStd",
        model: `${rarity} ${j}`,
        rarity,
        rq,
        tyreType: "Standard",
      });
    }
  }
  return cars;
}

describe("Shop packs & themed series recommendations", () => {
  it("defines valid 100%-normalized drop odds and 60/40 K4/K5 themed weights", () => {
    expect(CARD_PACKS.length).toBeGreaterThanOrEqual(19);

    for (const pack of CARD_PACKS) {
      const oddsSum = Object.values(pack.odds).reduce((s, v) => s + (v ?? 0), 0);
      expect(oddsSum).toBeCloseTo(100, 1);

      if (pack.slotOdds) {
        expect(pack.slotOdds).toHaveLength(pack.cardCount);
        for (const slot of pack.slotOdds) {
          const slotSum = Object.values(slot).reduce((s, v) => s + (v ?? 0), 0);
          expect(slotSum).toBeCloseTo(100, 1);
        }
      }

      if (pack.poolFilter) {
        expect(pack.themedSlotWeights).toEqual({ 3: 60, 4: 40 });
      }
    }
  });

  it("guarantees at least one themed card on K4 or K5 (60/40) while other slots roll generally", () => {
    const themedPacks = CARD_PACKS.filter((p) => Boolean(p.poolFilter));
    expect(themedPacks.length).toBeGreaterThanOrEqual(14);

    for (const pack of themedPacks) {
      const rolled = rollPackCards(pack.id, BASE_CAR_CATALOG);
      expect(rolled).toHaveLength(pack.cardCount);
      expect(new Set(rolled.map((c) => c.id)).size).toBe(pack.cardCount);
      // rollPackCards returns rarest-first: index 0 = K5, index 1 = K4
      const topTwo = rolled.slice(0, 2);
      expect(topTwo.some((car) => matchesRaceRequirements(car, pack.poolFilter))).toBe(true);
    }

    // Statistical check on synthetic catalog: 60% K4 / 40% K5 for standard_tires
    const catalog = makeSyntheticCatalog();
    let k4Only = 0;
    let k5Only = 0;
    let generalK1toK3Hits = 0;
    const trials = 400;

    for (let i = 0; i < trials; i++) {
      const rolled = rollPackCards("standard_tires", catalog);
      const isK5Std = rolled[0]!.tyreType === "Standard";
      const isK4Std = rolled[1]!.tyreType === "Standard";
      expect(isK5Std || isK4Std).toBe(true);
      if (isK4Std && !isK5Std) k4Only++;
      if (isK5Std && !isK4Std) k5Only++;
      for (const lowCard of rolled.slice(2)) {
        if (lowCard.tyreType === "Standard") generalK1toK3Hits++;
      }
    }

    const exclusiveTotal = k4Only + k5Only;
    const k4Share = k4Only / Math.max(1, exclusiveTotal);
    expect(k4Share).toBeGreaterThan(0.48);
    expect(k4Share).toBeLessThan(0.72);
    // K1..K3 draw from general catalog (~10.7% natural Standard ratio), nowhere near 100%
    expect(generalK1toK3Hits / (trials * 3)).toBeLessThan(0.25);
  });

  it("resolves manual admin pack override and auto-detects Wet / Offroad / Region series", () => {
    const makeRace = (
      id: string,
      trackIds: string[],
      req?: RaceSeries["races"][number]["requirements"],
    ) => ({
      id,
      title: "Etapa 1",
      rqLimit: 250,
      aiBudget: 240,
      cashReward: 4000,
      trackIds,
      aiCarIds: Array(5).fill("fiat_panda_4x4"),
      requirements: req,
    });

    const wetSeries: RaceSeries = {
      id: "wet_week",
      title: "Wet Week",
      races: [makeRace("r1", Array(5).fill("1_4_mile_drag_wet_asphalt"))],
    };
    expect(resolveRecommendedPackForSeries(wetSeries)?.pack.id).toBe("standard_tires");

    const offroadSeries: RaceSeries = {
      id: "offroad_madness",
      title: "Offroad Madness",
      races: [makeRace("r2", Array(5).fill("1_4_mile_drag_snow"))],
    };
    expect(resolveRecommendedPackForSeries(offroadSeries)?.pack.id).toBe("offroad_tires");

    const euSeries: RaceSeries = {
      id: "eu_tour",
      title: "Europe Run",
      races: [
        makeRace("r3", Array(5).fill("1_4_mile_drag_dry_asphalt"), { countries: ["GER", "ITA"] }),
      ],
    };
    expect(resolveRecommendedPackForSeries(euSeries)?.pack.id).toBe("region_europe");

    const featherSeries: RaceSeries = {
      id: "feather_cup",
      title: "Mušia váha",
      races: [makeRace("r4", Array(5).fill("1_4_mile_drag_dry_asphalt"), { maxWeightKg: 1100 })],
    };
    expect(resolveRecommendedPackForSeries(featherSeries)?.pack.id).toBe("featherweight");

    const manualSeries: RaceSeries = {
      ...wetSeries,
      recommendedPackId: "awd_4x4",
    };
    const resolvedManual = resolveRecommendedPackForSeries(manualSeries);
    expect(resolvedManual?.isManual).toBe(true);
    expect(resolvedManual?.pack.id).toBe(PACK_BY_ID["awd_4x4"]!.id);

    expect(() => validateSeries({ ...wetSeries, recommendedPackId: "invalid_pack" })).toThrow();
    expect(() => validateSeries(manualSeries)).not.toThrow();
  });
});
