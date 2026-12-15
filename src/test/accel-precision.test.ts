import { describe, expect, it } from "vitest";
import { CAR_CATALOG, computeEffectiveCarStats, formatAccel0to100 } from "@/game/data/cars";

function parseAccelAndStore(raw: string): number {
  const sec100 = Number(raw.trim().replace(",", "."));
  return Number((sec100 / 1.038).toFixed(3));
}

describe("2-decimal acceleration precision (0-100 km/h)", () => {
  it("preserves exact 5,52 and 3.85 values across storage, stats, and formatting", () => {
    const base = CAR_CATALOG[0]!;

    const storedComma = parseAccelAndStore("5,52");
    const statsComma = computeEffectiveCarStats({ ...base, accel0to60: storedComma });
    expect(formatAccel0to100(statsComma.accel0to60)).toBe("5.52s");

    const storedDot = parseAccelAndStore("3.85");
    const statsDot = computeEffectiveCarStats({ ...base, accel0to60: storedDot });
    expect(formatAccel0to100(statsDot.accel0to60)).toBe("3.85s");
  });

  it("never drifts across all 0.01s steps from 1.70s to 15.00s", () => {
    const base = CAR_CATALOG[0]!;
    for (let cents = 170; cents <= 1500; cents++) {
      const target = (cents / 100).toFixed(2);
      const stored = parseAccelAndStore(target);
      const stats = computeEffectiveCarStats({ ...base, accel0to60: stored });
      expect(formatAccel0to100(stats.accel0to60)).toBe(`${target}s`);
    }
  });
});
