import { describe, expect, it } from "vitest";
import { BASE_CAR_CATALOG } from "@/game/data/cars";
import { BATCH7_CAR_CATALOG } from "@/game/data/carsCatalogBatch7";
import type { RarityTier } from "@/game/types/game";

const RARITY_RQ_RANGES: Record<RarityTier, [number, number]> = {
  Common: [10, 19],
  Uncommon: [20, 29],
  Rare: [30, 39],
  "Super Rare": [40, 49],
  "Ultra Rare": [50, 69],
  Epic: [70, 89],
  Legendary: [90, 120],
};

describe("Standard-tyre expansion pack (Batch 7)", () => {
  it("contains zero duplicate IDs and zero make+model+year collisions with existing catalog", () => {
    const ids = new Set<string>();
    for (const car of BASE_CAR_CATALOG) {
      expect(ids.has(car.id)).toBe(false);
      ids.add(car.id);
    }

    const batch7Ids = new Set(BATCH7_CAR_CATALOG.map((car) => car.id));
    const existingSignatures = new Set(
      BASE_CAR_CATALOG.filter((car) => !batch7Ids.has(car.id)).map(
        (car) => `${car.make.toLowerCase().trim()}|${car.model.toLowerCase().trim()}|${car.year}`,
      ),
    );
    const batch7Signatures = new Set<string>();
    for (const car of BATCH7_CAR_CATALOG) {
      const sig = `${car.make.toLowerCase().trim()}|${car.model.toLowerCase().trim()}|${car.year}`;
      expect(existingSignatures.has(sig)).toBe(false);
      expect(batch7Signatures.has(sig)).toBe(false);
      batch7Signatures.add(sig);
    }
  });

  it("populates Standard tyres across every rarity tier including Legendary and Epic", () => {
    const stdByRarity: Record<RarityTier, number> = {
      Common: 0,
      Uncommon: 0,
      Rare: 0,
      "Super Rare": 0,
      "Ultra Rare": 0,
      Epic: 0,
      Legendary: 0,
    };
    for (const car of BASE_CAR_CATALOG) {
      if (car.tyreType === "Standard") {
        stdByRarity[car.rarity]++;
      }
    }

    expect(BATCH7_CAR_CATALOG.length).toBe(54);
    expect(stdByRarity.Legendary).toBeGreaterThanOrEqual(6);
    expect(stdByRarity.Epic).toBeGreaterThanOrEqual(10);
    expect(stdByRarity["Ultra Rare"]).toBeGreaterThanOrEqual(15);
    expect(stdByRarity["Super Rare"]).toBeGreaterThanOrEqual(15);
    expect(stdByRarity.Rare).toBeGreaterThanOrEqual(25);
  });

  it("assigns valid RQ ranges matching each car rarity in Batch 7", () => {
    for (const car of BATCH7_CAR_CATALOG) {
      const [minRq, maxRq] = RARITY_RQ_RANGES[car.rarity];
      expect(car.rq).toBeGreaterThanOrEqual(minRq);
      expect(car.rq).toBeLessThanOrEqual(maxRq);
      expect(car.tyreType).toBe("Standard");
    }
  });
});
