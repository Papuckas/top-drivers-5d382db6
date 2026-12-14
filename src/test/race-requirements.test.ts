import { describe, expect, it } from "vitest";
import { CAR_BY_ID, CAR_CATALOG } from "@/game/data/cars";
import {
  matchesRaceRequirements,
  normalizeRaceRequirements,
  summarizeRaceRequirements,
  toggleRequirementOption,
  validateRaceRequirements,
} from "@/game/engine/raceRequirements";
import { validateSeries } from "@/game/data/raceSeries";

describe("thematic race requirements", () => {
  it("accepts only cars matching every configured condition", () => {
    const car = CAR_BY_ID["fiat_panda_4x4"];
    expect(car).toBeDefined();
    const requirements = {
      driveType: "4WD",
      tyreType: "All-Surface",
      groundClearance: "High",
      minYear: 1990,
      maxYear: 1999,
    } as const;
    expect(matchesRaceRequirements(car, requirements)).toBe(true);
    expect(matchesRaceRequirements(car, { ...requirements, driveType: "FWD" })).toBe(false);
    expect(matchesRaceRequirements(car, { ...requirements, maxYear: 1985 })).toBe(false);
    expect(matchesRaceRequirements(car, { ...requirements, tyreType: "Off-Road" })).toBe(false);
  });

  it("summarizes active conditions for the race and garage", () => {
    expect(
      summarizeRaceRequirements({
        driveType: "4WD",
        tyreType: "Off-Road",
        groundClearance: "Medium",
      }),
    ).toBe("Pohon: 4x4 · Pneu: Off-Road · Svetlá výška: Medium");
    expect(summarizeRaceRequirements({})).toBe("");
  });

  it("persists valid requirements and rejects an impossible year interval", () => {
    const race = {
      id: "race",
      title: "Race",
      rqLimit: 250,
      aiBudget: 200,
      cashReward: 5000,
      trackIds: Array(5).fill("fast_circuit_dry_asphalt"),
      aiCarIds: Array(5).fill("honda_civic_eg"),
    };
    expect(() =>
      validateSeries({
        id: "series",
        title: "Series",
        races: [{ ...race, requirements: { driveType: "4WD", minYear: 1990, maxYear: 1999 } }],
      }),
    ).not.toThrow();
    expect(() =>
      validateSeries({
        id: "series",
        title: "Series",
        races: [{ ...race, requirements: { minYear: 2000, maxYear: 1990 } }],
      }),
    ).toThrow("podmienky");
    expect(validateRaceRequirements({ maxWeightKg: 0 })).toBe(false);
  });
  it("supports multi-select conditions such as Off-Road + All-Surface tyres and multiple countries", () => {
    const offroadCar = CAR_CATALOG.find((c) => c.tyreType === "Off-Road" && c.country === "USA")!;
    const allSurfCar = CAR_CATALOG.find(
      (c) => c.tyreType === "All-Surface" && c.country === "GER",
    )!;
    const slickCar = CAR_CATALOG.find((c) => c.tyreType === "Slick" && c.country === "USA")!;
    expect(offroadCar).toBeDefined();
    expect(allSurfCar).toBeDefined();

    let req = toggleRequirementOption(undefined, "tyreTypes", "Off-Road");
    req = toggleRequirementOption(req, "tyreTypes", "All-Surface");
    req = toggleRequirementOption(req, "countries", "USA");
    req = toggleRequirementOption(req, "countries", "GER");

    expect(validateRaceRequirements(req)).toBe(true);
    expect(matchesRaceRequirements(offroadCar, req)).toBe(true);
    expect(matchesRaceRequirements(allSurfCar, req)).toBe(true);
    expect(matchesRaceRequirements(slickCar, req)).toBe(false);
    expect(summarizeRaceRequirements(req)).toBe(
      "Pneu: Off-Road / All-Surface · Krajina: USA / GER",
    );
    expect(normalizeRaceRequirements({ tyreTypes: ["Slick"] })).toEqual({ tyreType: "Slick" });
  });
});
