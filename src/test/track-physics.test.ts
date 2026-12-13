import { describe, expect, it } from "vitest";
import { CAR_CATALOG } from "@/game/data/cars";
import { getSpeedBumpFractions, TRACK_BY_ID } from "@/game/data/tracks";
import { simulateRound } from "@/game/engine/simulation";

const stock = { engineLvl: 0, weightLvl: 0, chassisLvl: 0 };

describe("track physics & curve speed calibration", () => {
  it("keeps Autobahn Sprint high-speed sweeping curve fast for hypercars without sudden braking", () => {
    const jesko = CAR_CATALOG.find((c) => c.model.includes("Jesko")) ?? CAR_CATALOG[0]!;
    const autobahn = TRACK_BY_ID["autobahn_sprint_dry_asphalt"]!;
    const res = simulateRound(1, autobahn, jesko, stock, jesko, stock);

    const midToCurveSamples = res.timeline.filter(
      (s) => s.playerProgress >= 0.45 && s.playerProgress <= 0.82,
    );
    const minCurveKmh = Math.min(...midToCurveSamples.map((s) => s.playerSpeedMs * 3.6));
    expect(minCurveKmh).toBeGreaterThan(330);
    expect(res.playerPeakSpeedMs * 3.6).toBeGreaterThan(390);
  });

  it("slows low cars to ~15 km/h at City Streets speed bumps and re-accelerates between them", () => {
    const lowCar =
      CAR_CATALOG.find((c) => c.groundClearance === "Low" && c.topSpeedMph > 200) ??
      CAR_CATALOG[0]!;
    const city = TRACK_BY_ID["city_streets_dry_asphalt"]!;
    const bumps = getSpeedBumpFractions(city);
    expect(bumps.length).toBe(2);

    const res = simulateRound(1, city, lowCar, stock, lowCar, stock);
    const atBump1 = res.timeline.reduce((a, b) =>
      Math.abs(b.playerProgress - bumps[0]!) < Math.abs(a.playerProgress - bumps[0]!) ? b : a,
    );
    const betweenBumps = res.timeline.reduce((a, b) =>
      Math.abs(b.playerProgress - (bumps[0]! + bumps[1]!) / 2) <
      Math.abs(a.playerProgress - (bumps[0]! + bumps[1]!) / 2)
        ? b
        : a,
    );
    const atBump2 = res.timeline.reduce((a, b) =>
      Math.abs(b.playerProgress - bumps[1]!) < Math.abs(a.playerProgress - bumps[1]!) ? b : a,
    );

    expect(atBump1.playerSpeedMs * 3.6).toBeLessThanOrEqual(22);
    expect(atBump2.playerSpeedMs * 3.6).toBeLessThanOrEqual(22);
    expect(betweenBumps.playerSpeedMs * 3.6).toBeGreaterThan(80);
  });

  it("makes Karting Circuit ~90% technical indoor cornering focused on handling while keeping Twisty Road outdoor balance", () => {
    const karting = TRACK_BY_ID["karting_circuit_dry_asphalt"]!;
    expect(karting.weightHandling).toBeGreaterThanOrEqual(0.88);
    expect(karting.weightSpeed).toBeLessThanOrEqual(0.12);
    expect(karting.sectors.some((s) => s.kind === "straight")).toBe(false);

    const twisty = TRACK_BY_ID["twisty_road_dry_asphalt"]!;
    expect(twisty.weightHandling).toBe(0.66);
    expect(twisty.weightSpeed).toBe(0.34);
  });
});
