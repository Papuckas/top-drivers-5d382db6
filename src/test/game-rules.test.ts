import { describe, expect, it } from "vitest";
import { checkOffroadHillClimbDnf } from "@/game/engine/simulation";
import { generateRandomRaceScenario } from "@/game/engine/randomizer";
import { CAR_BY_ID } from "@/game/data/cars";

const snowClimb = { id: "t", isSteepClimb: true, surface: "Snow" as const };
const car = (
  driveType: "FWD" | "RWD" | "4WD",
  tyreType: "Performance" | "Standard" | "Off-Road" | "All-Surface",
  groundClearance: "Low" | "Medium" | "High",
) => ({ id: "c", driveType, tyreType, groundClearance });

describe("off-road hill climb", () => {
  it("low cars never finish, even 4x4 on off-road tyres", () => {
    expect(checkOffroadHillClimbDnf(car("4WD", "Off-Road", "Low"), snowClimb).dnf).toBe(true);
  });
  it("RWD performance-tyre car does not finish", () => {
    expect(
      checkOffroadHillClimbDnf(car("RWD", "Performance", "High"), {
        ...snowClimb,
        surface: "Gravel",
      }).dnf,
    ).toBe(true);
  });
  it("FWD standard-tyre car does not finish", () => {
    expect(
      checkOffroadHillClimbDnf(car("FWD", "Standard", "High"), { ...snowClimb, surface: "Mud" })
        .dnf,
    ).toBe(true);
  });
  it("medium cars finish with 4x4 or Off-Road tyres", () => {
    expect(checkOffroadHillClimbDnf(car("FWD", "Off-Road", "Medium"), snowClimb).dnf).toBe(false);
    expect(checkOffroadHillClimbDnf(car("RWD", "Off-Road", "Medium"), snowClimb).dnf).toBe(false);
    expect(checkOffroadHillClimbDnf(car("FWD", "Standard", "Medium"), snowClimb).dnf).toBe(true);
    expect(checkOffroadHillClimbDnf(car("4WD", "Standard", "Medium"), snowClimb).dnf).toBe(false);
  });
  it("high FWD/RWD on off-road tyres finish", () => {
    expect(checkOffroadHillClimbDnf(car("RWD", "Off-Road", "High"), snowClimb).dnf).toBe(false);
  });
  it("asphalt hill climbs are not affected", () => {
    expect(
      checkOffroadHillClimbDnf(car("RWD", "Performance", "Low"), {
        ...snowClimb,
        surface: "Dry Asphalt",
      }).dnf,
    ).toBe(false);
  });
});

describe("easy random race", () => {
  it("AI cars never exceed RQ 50, even for a strong garage", () => {
    const strong = Object.values(CAR_BY_ID)
      .sort((a, b) => b.rq - a.rq)
      .slice(0, 5)
      .map((c, i) => ({
        instanceId: `x${i}`,
        carId: c.id,
        engineLvl: 0,
        weightLvl: 0,
        chassisLvl: 0,
        acquiredAt: 0,
      }));
    for (let n = 0; n < 50; n++) {
      const s = generateRandomRaceScenario("Easy", strong, 500);
      for (const r of s.rounds) expect(CAR_BY_ID[r.aiCarId]!.rq).toBeLessThanOrEqual(50);
    }
  });
});
