import { describe, expect, it } from "vitest";
import { TRACK_BY_ID, TRACK_CATALOG } from "@/game/data/tracks";
import { checkOffroadHillClimbDnf } from "@/game/engine/simulation";
import { CAR_BY_ID, CAR_CATALOG } from "@/game/data/cars";
import {
  generateThematicSeriesRaces,
  interpretSeriesKeyword,
  randomizeTracksForRequirements,
} from "@/game/engine/trackRandomizer";

describe("admin track randomizer for thematic requirements", () => {
  it("chooses only offroad/loose-surface tracks when Off-Road tyres are required", () => {
    const res = randomizeTracksForRequirements(TRACK_CATALOG, { tyreType: "Off-Road" });
    expect(res.trackIds).toHaveLength(5);
    for (const id of res.trackIds) {
      const track = TRACK_BY_ID[id];
      expect(track).toBeDefined();
      expect(["Gravel", "Mud", "Snow", "Ice"]).toContain(track.surface);
    }
  });

  it("chooses clearance-utilizing tracks when High ground clearance is required", () => {
    const res = randomizeTracksForRequirements(TRACK_CATALOG, { groundClearance: "High" });
    expect(res.trackIds).toHaveLength(5);
    for (const id of res.trackIds) {
      const track = TRACK_BY_ID[id];
      const usesClearance =
        track.hasSpeedBumps ||
        track.isSteepClimb ||
        track.isDeepTerrain ||
        track.category === "Offroad" ||
        ["Gravel", "Mud", "Snow"].includes(track.surface) ||
        track.sectors.some((s) => ["bump", "climb", "offroad"].includes(s.kind));
      expect(usesClearance).toBe(true);
    }
  });

  it("chooses clearance-utilizing tracks safe for Medium RWD cars without offroad hill climb DNF traps", () => {
    const res = randomizeTracksForRequirements(TRACK_CATALOG, {
      groundClearance: "Medium",
      driveType: "RWD",
    });
    expect(res.trackIds).toHaveLength(5);
    for (const id of res.trackIds) {
      const track = TRACK_BY_ID[id];
      const dnfCheck = checkOffroadHillClimbDnf(
        { id: "test", driveType: "RWD", tyreType: "Standard", groundClearance: "Medium" },
        track,
      );
      expect(dnfCheck.dnf).toBe(false);
    }
  });

  it("chooses asphalt tracks for Slick tyres", () => {
    const res = randomizeTracksForRequirements(TRACK_CATALOG, { tyreType: "Slick" });
    expect(res.trackIds).toHaveLength(5);
    for (const id of res.trackIds) {
      const track = TRACK_BY_ID[id];
      expect(["Dry Asphalt", "Wet Asphalt"]).toContain(track.surface);
    }
  });
  it("supports combined Off-Road + All-Surface tyre requirements without dry highway traps", () => {
    const res = randomizeTracksForRequirements(TRACK_CATALOG, {
      tyreTypes: ["Off-Road", "All-Surface"],
    });
    expect(res.trackIds).toHaveLength(5);
    for (const id of res.trackIds) {
      const track = TRACK_BY_ID[id]!;
      expect(["Dry Asphalt"]).not.toContain(track.surface);
    }
  });

  it("interprets Finland Overpass, American Dream, and American Offroad themes accurately", () => {
    const fin = randomizeTracksForRequirements(
      TRACK_CATALOG,
      undefined,
      Math.random,
      "Finland Overpass",
    );
    expect(fin.trackIds).not.toContain("desert_highway_dry_asphalt");
    expect(fin.trackIds).not.toContain("tokyo_loop_dry_asphalt");

    const usaSeries = generateThematicSeriesRaces(TRACK_CATALOG, CAR_CATALOG, {
      raceCount: 4,
      keyword: "American Offroad",
      playerRequirements: { tyreTypes: ["Off-Road", "All-Surface"] },
      rqLimitStart: 250,
      rqLimitEnd: 350,
      aiBudgetStart: 325,
      aiBudgetEnd: 325,
    });
    expect(usaSeries.races).toHaveLength(4);
    for (const race of usaSeries.races) {
      expect(race.trackIds).toHaveLength(5);
      expect(race.aiCarIds).toHaveLength(5);
      const sum = race.aiCarIds.reduce((s, id) => s + (CAR_BY_ID[id]?.rq ?? 0), 0);
      expect(sum).toBeGreaterThanOrEqual(305);
      expect(sum).toBeLessThanOrEqual(325);
      expect(race.aiCarIds.every((id) => (CAR_BY_ID[id]?.rq ?? 0) <= 100)).toBe(true);
      expect(race.aiCarIds.every((id) => CAR_BY_ID[id]?.country === "USA")).toBe(true);
    }

    expect(interpretSeriesKeyword("American Dream")?.suggestedCountries).toEqual(["USA"]);
  });
});
