import { describe, expect, it } from "vitest";
import { CAR_BY_ID, CAR_CATALOG } from "@/game/data/cars";
import { computeLiveRqBudget, randomizeAiTeam, rqPerCar } from "@/game/engine/raceBudget";
import { getCampaignStages } from "@/game/data/campaign";
import { validateSeries } from "@/game/data/raceSeries";
import { getCampaignAiTuning } from "@/game/data/campaignExpansion";
import { TRACK_BY_ID } from "@/game/data/tracks";
import { simulateRound } from "@/game/engine/simulation";

describe("race budgets", () => {
  it.each([
    [175, 35],
    [194, 38],
    [230, 46],
    [571, 114],
  ])("rounds %i / 5 down to %i", (limit, average) => expect(rqPerCar(limit)).toBe(average));
  it("keeps five randomized opponents within the total entered RQ budget", () => {
    for (const budget of [100, 175, 200, 250, 400]) {
      for (let index = 0; index < 20; index++) {
        const ids = randomizeAiTeam(CAR_CATALOG, budget);
        expect(ids).toHaveLength(5);
        expect(new Set(ids).size).toBe(5);
        expect(ids.reduce((sum, id) => sum + (CAR_BY_ID[id]?.rq ?? 0), 0)).toBeLessThanOrEqual(
          budget,
        );
      }
    }
  });
  it("rejects budgets that cannot fit five cars instead of exceeding the budget", () =>
    expect(() => randomizeAiTeam(CAR_CATALOG, 1)).toThrow());
  it("caps the final five campaign stages at 65, 66, 68, 70 and 72 RQ", () => {
    for (const stage of getCampaignStages().filter((stage) => stage.stageNumber >= 11)) {
      const cap = [65, 66, 68, 70, 72][stage.stageNumber - 11];
      expect(
        Math.max(...stage.aiCarIds.map((id) => CAR_BY_ID[id]?.rq ?? Infinity)),
      ).toBeLessThanOrEqual(cap);
    }
  });
  it("gives every all-offroad campaign stage one stock Slick opponent that can be beaten", () => {
    const offroadStages = getCampaignStages().filter((stage) =>
      stage.trackIds.every(
        (id) => !["Dry Asphalt", "Wet Asphalt"].includes(TRACK_BY_ID[id]?.surface ?? ""),
      ),
    );
    expect(offroadStages.length).toBeGreaterThan(0);
    const raptor = CAR_BY_ID["ford_f150_raptor"];
    for (const stage of offroadStages) {
      const weakIndex = stage.trackIds.findIndex(
        (trackId, index) =>
          ["Mud", "Snow", "Ice"].includes(TRACK_BY_ID[trackId]?.surface ?? "") &&
          CAR_BY_ID[stage.aiCarIds[index]]?.tyreType === "Slick",
      );
      expect(weakIndex, stage.id).toBeGreaterThanOrEqual(0);
      const weakId = stage.aiCarIds[weakIndex];
      expect(getCampaignAiTuning(stage.stageNumber, stage.trackIds[weakIndex], weakId)).toEqual({
        engineLvl: 0,
        weightLvl: 0,
        chassisLvl: 0,
      });
      const result = simulateRound(
        weakIndex + 1,
        TRACK_BY_ID[stage.trackIds[weakIndex]],
        raptor,
        { engineLvl: 0, weightLvl: 0, chassisLvl: 0 },
        CAR_BY_ID[weakId],
        { engineLvl: 0, weightLvl: 0, chassisLvl: 0 },
      );
      expect(result.winner, stage.id).toBe("player");
    }
  });
  it("rejects manually edited opponents exceeding the AI team budget", () => {
    const ids = randomizeAiTeam(CAR_CATALOG, 400, () => 0.99);
    expect(() =>
      validateSeries({
        id: "test",
        title: "Test",
        races: [
          {
            id: "race",
            title: "Race",
            rqLimit: 250,
            aiBudget: 50,
            cashReward: 5000,
            trackIds: Array(5).fill("fast_circuit_dry_asphalt"),
            aiCarIds: ids,
          },
        ],
      }),
    ).toThrow("RQ rozpočet");
  });
  it("never picks cars over 100 RQ automatically and keeps teams tightly balanced near budget (-20..0)", () => {
    for (const budget of [175, 250, 325, 400, 500]) {
      for (let i = 0; i < 10; i++) {
        const ids = randomizeAiTeam(CAR_CATALOG, budget);
        const rqs = ids.map((id) => CAR_BY_ID[id]?.rq ?? 0);
        const sum = rqs.reduce((a, b) => a + b, 0);
        expect(Math.max(...rqs)).toBeLessThanOrEqual(100);
        expect(sum).toBeLessThanOrEqual(budget);
        expect(sum).toBeGreaterThanOrEqual(budget - 20);
        expect(Math.max(...rqs) - Math.min(...rqs)).toBeLessThanOrEqual(20);
      }
    }
  });
  it("assigns Off-Road/All-Surface AI cars onto offroad tracks instead of Performance/Slick cars", () => {
    const mixedTracks = [
      TRACK_BY_ID["motocross_track_mud"]!,
      TRACK_BY_ID["twisty_road_snow"]!,
      TRACK_BY_ID["fast_circuit_dry_asphalt"]!,
      TRACK_BY_ID["city_streets_wet_asphalt"]!,
      TRACK_BY_ID["1_4_mile_drag_dry_asphalt"]!,
    ];
    for (const budget of [220, 280, 325, 400]) {
      for (let i = 0; i < 6; i++) {
        const ids = randomizeAiTeam(CAR_CATALOG, budget, { preferredTracks: mixedTracks });
        const sum = ids.reduce((s, id) => s + (CAR_BY_ID[id]?.rq ?? 0), 0);
        expect(sum).toBeGreaterThanOrEqual(budget - 20);
        expect(sum).toBeLessThanOrEqual(budget);
        // Slots 0 and 1 are loose/offroad tracks -> must NOT get Performance or Slick tyres
        expect(["Off-Road", "All-Surface"]).toContain(CAR_BY_ID[ids[0]!]?.tyreType);
        expect(["Off-Road", "All-Surface"]).toContain(CAR_BY_ID[ids[1]!]?.tyreType);
      }
    }
  });

  it("computes live RQ per remaining slot dynamically as cars are assigned", () => {
    expect(computeLiveRqBudget(250, [null, null, null, null, null])).toMatchObject({
      usedRq: 0,
      remainingRq: 250,
      filledSlots: 0,
      emptySlots: 5,
      livePerCar: 50,
      isOverLimit: false,
    });

    expect(computeLiveRqBudget(250, [90, 60, null, null, null])).toMatchObject({
      usedRq: 150,
      remainingRq: 100,
      filledSlots: 2,
      emptySlots: 3,
      livePerCar: 33,
      averageUsedPerCar: 75,
      isOverLimit: false,
    });

    expect(computeLiveRqBudget(250, [60, 50, 45, 45, 40])).toMatchObject({
      usedRq: 240,
      remainingRq: 10,
      filledSlots: 5,
      emptySlots: 0,
      livePerCar: 48,
      isOverLimit: false,
    });

    expect(computeLiveRqBudget(200, [80, 70, 65, null, null])).toMatchObject({
      usedRq: 215,
      remainingRq: -15,
      livePerCar: 0,
      isOverLimit: true,
    });
  });
});
