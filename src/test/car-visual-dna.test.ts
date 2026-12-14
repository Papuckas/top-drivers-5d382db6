import { describe, expect, it } from "vitest";
import { BASE_CAR_CATALOG } from "@/game/data/cars";
import { createCarModel3D } from "@/game/engine/race3d/carModels";
import { resolveCarVisualDna } from "@/game/engine/race3d/carVisualDna";
import type { CarSpec } from "@/game/types/game";

function makeCustomCar(overrides: Partial<CarSpec>): CarSpec {
  return {
    id: "custom_test_car",
    make: "Test",
    model: "Model",
    year: 2022,
    rq: 50,
    rarity: "Super Rare",
    topSpeedMph: 155,
    accel0to60: 5.2,
    handling: 82,
    mra: 75,
    weightLbs: 3200,
    ola: 1.0,
    driveType: "RWD",
    tyreType: "Performance",
    groundClearance: "Medium",
    hasAbs: true,
    hasTc: true,
    country: "GER",
    bodyType: "Sedan",
    tags: [],
    accentColor: "#3B82F6",
    ...overrides,
  };
}

describe("3D Car Visual DNA & Hero models", () => {
  it("clearly differentiates a budget RQ20 sedan from a high-RQ Porsche Panamera", () => {
    const budgetSedan = makeCustomCar({
      make: "Škoda",
      model: "Fabia Sedan 1.4",
      year: 2004,
      rq: 20,
      bodyType: "Sedan",
    });
    const panamera = BASE_CAR_CATALOG.find((c) => c.id === "b5_porsche_panamera_turbo_s")!;
    expect(panamera).toBeDefined();

    const budgetDna = resolveCarVisualDna(budgetSedan);
    const panameraDna = resolveCarVisualDna(panamera);

    expect(budgetDna.silhouette).toBe("economy_sedan");
    expect(budgetDna.rqTier).toBe("budget");
    expect(budgetDna.exhaustMode).toBe("single");
    expect(budgetDna.wingMode).toBe("none");

    expect(panameraDna.silhouette).toBe("hero_panamera");
    expect(panameraDna.rqTier).toBe("elite");
    expect(panameraDna.exhaustMode).toBe("quad");
    expect(panameraDna.hasRearLightBar).toBe(true);
    expect(panameraDna.dimensions.width).toBeGreaterThan(budgetDna.dimensions.width);
    expect(panameraDna.dimensions.rimRatio).toBeGreaterThan(budgetDna.dimensions.rimRatio);
  });

  it("activates offroad kit on Low/Medium rally cars without requiring High clearance, and ignores All-Surface alone", () => {
    const sterratoLow = makeCustomCar({
      make: "Lamborghini",
      model: "Huracán Sterrato",
      year: 2024,
      rq: 78,
      bodyType: "Rally",
      tyreType: "All-Surface",
      groundClearance: "Medium",
      tags: ["Rally", "V10"],
    });
    const sterratoDna = resolveCarVisualDna(sterratoLow);
    expect(sterratoDna.silhouette).toBe("hero_huracan");
    expect(sterratoDna.hasOffroadKit).toBe(true);
    expect(sterratoDna.hasRoofSnorkel).toBe(true);

    const lowOffroadPorsche = makeCustomCar({
      make: "Porsche",
      model: "911 Carrera Off-Road",
      year: 2020,
      rq: 72,
      bodyType: "Coupe",
      tyreType: "Off-Road",
      groundClearance: "Low",
      tags: ["Off-Road"],
    });
    const lowPorscheDna = resolveCarVisualDna(lowOffroadPorsche);
    expect(lowPorscheDna.silhouette).toBe("hero_911");
    expect(lowPorscheDna.hasOffroadKit).toBe(true);
    expect(lowPorscheDna.dimensions.clearanceY).toBeLessThan(0.18);
    expect(lowPorscheDna.dimensions.wheelRadius).toBeLessThanOrEqual(0.35);

    const streetAllSurface = makeCustomCar({
      make: "Audi",
      model: "A4 Allroad 2.0 TDI",
      year: 2019,
      rq: 34,
      bodyType: "Combi",
      tyreType: "All-Surface",
      groundClearance: "Medium",
      tags: ["4x4", "Euro"],
    });
    const allroadDna = resolveCarVisualDna(streetAllSurface);
    expect(allroadDna.hasOffroadKit).toBe(false);
    expect(allroadDna.tireStyle).toBe("all_surface");
  });

  it("handles Ferrari FF, custom Ferrari FF Off-Road, Raptor Rally, G-Wagon 6x6, EVs, and open-wheelers", () => {
    const ferrariFf = BASE_CAR_CATALOG.find((c) => c.id === "b5_ferrari_ff_660")!;
    expect(ferrariFf).toBeDefined();
    expect(resolveCarVisualDna(ferrariFf).silhouette).toBe("hero_ferrari_ff");
    expect(resolveCarVisualDna(ferrariFf).hasOffroadKit).toBe(false);

    const customFfOffroad = makeCustomCar({
      make: "Ferrari",
      model: "FF Off-Road Safari",
      year: 2016,
      rq: 75,
      bodyType: "Combi",
      tyreType: "Off-Road",
      groundClearance: "Medium",
      tags: ["Off-Road", "V12"],
    });
    const ffOffDna = resolveCarVisualDna(customFfOffroad);
    expect(ffOffDna.silhouette).toBe("hero_ferrari_ff");
    expect(ffOffDna.hasOffroadKit).toBe(true);

    const rallyRaptor = makeCustomCar({
      make: "Ford",
      model: "F-150 Raptor Rally Raid",
      year: 2023,
      rq: 68,
      bodyType: "Rally",
      tyreType: "Off-Road",
      groundClearance: "High",
      tags: ["Rally", "Off-Road"],
    });
    const raptorDna = resolveCarVisualDna(rallyRaptor);
    expect(raptorDna.silhouette).toBe("trophy_truck");
    expect(raptorDna.hasOffroadKit).toBe(true);

    const g6x6 = BASE_CAR_CATALOG.find((c) => /6x6/i.test(c.model))!;
    expect(g6x6).toBeDefined();
    const g6x6Dna = resolveCarVisualDna(g6x6);
    expect(g6x6Dna.silhouette).toBe("hero_gwagon_6x6");
    expect(g6x6Dna.wheelCount).toBe(6);

    const tesla = makeCustomCar({
      make: "Tesla",
      model: "Model S Plaid",
      year: 2022,
      rq: 90,
      bodyType: "Sedan",
      tags: ["EV"],
    });
    expect(resolveCarVisualDna(tesla).isElectric).toBe(true);
    expect(resolveCarVisualDna(tesla).exhaustMode).toBe("none");
  });

  it("respects explicit visualPreset override from Admin UI", () => {
    const customCar = makeCustomCar({
      make: "Custom",
      model: "My Special Build",
      visualPreset: "hero_gwagon_6x6",
    });
    const dna = resolveCarVisualDna(customCar);
    expect(dna.silhouette).toBe("hero_gwagon_6x6");
    expect(dna.wheelCount).toBe(6);
  });

  it("builds valid 3D meshes for all catalog cars without errors", () => {
    expect(BASE_CAR_CATALOG.length).toBeGreaterThanOrEqual(1470);
    // Test DNA resolution across the entire 1,474+ car catalog
    const silhouettesSeen = new Set<string>();
    for (const car of BASE_CAR_CATALOG) {
      const dna = resolveCarVisualDna(car);
      silhouettesSeen.add(dna.silhouette);
      expect(dna.dimensions.length).toBeGreaterThan(2.5);
      expect(dna.dimensions.width).toBeGreaterThan(1.4);
      expect(dna.dimensions.wheelRadius).toBeGreaterThan(0.2);
    }
    expect(silhouettesSeen.size).toBeGreaterThanOrEqual(25);

    // Build real Three.js rigs for one representative car of each seen silhouette
    const builtSeen = new Set<string>();
    for (const car of BASE_CAR_CATALOG) {
      const dna = resolveCarVisualDna(car);
      if (builtSeen.has(dna.silhouette)) continue;
      builtSeen.add(dna.silhouette);
      const rig = createCarModel3D(car, true);
      expect(rig.wheels.length).toBe(dna.wheelCount);
      expect(rig.frontSteerPivots.length).toBe(2);
      rig.setSteering(0.2);
      rig.setBraking(true);
      rig.setBoostFlash?.(true);
      rig.setNightMode(true);
      rig.dispose();
    }
  });

  it("has zero wheel-to-body clipping and grounded tires across all silhouettes", async () => {
    const THREE = await import("three");
    const { CAR_VISUAL_PRESET_OPTIONS } = await import("@/game/engine/race3d/carVisualDna");
    const presets = CAR_VISUAL_PRESET_OPTIONS.filter((o) => o.id !== "auto");
    const violations: string[] = [];

    for (const preset of presets) {
      for (const clearance of ["Low", "Medium", "High"] as const) {
        const testCar = makeCustomCar({
          make: preset.id === "hero_911" ? "Porsche" : "Test",
          model: preset.labelSk,
          groundClearance: clearance,
          tyreType:
            preset.id.includes("gwagon") || preset.id.includes("truck")
              ? "Off-Road"
              : "Performance",
          visualPreset: preset.id,
        });
        const rig = createCarModel3D(testCar, false);
        rig.root.updateMatrixWorld(true);

        const wheelZones: { cx: number; cy: number; cz: number; r: number; hw: number }[] = [];
        for (const wg of rig.wheels) {
          const box = new THREE.Box3().setFromObject(wg);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          const r = size.y * 0.5;
          const hw = size.x * 0.5;
          wheelZones.push({ cx: center.x, cy: center.y, cz: center.z, r, hw });
          if (box.min.y < -0.02 || box.min.y > 0.03) {
            violations.push(`${preset.id}(${clearance}) tire minY=${box.min.y.toFixed(3)}`);
          }
        }

        const v = new THREE.Vector3();
        rig.chassisGroup.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          if (!obj.visible || (obj.parent && !obj.parent.visible)) return;
          const geo = obj.geometry;
          if (!geo || !geo.attributes.position) return;
          const pos = geo.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
            if (v.y < -0.01) {
              violations.push(`${preset.id}(${clearance}) chassis vertex y=${v.y.toFixed(3)}`);
              break;
            }
            for (const w of wheelZones) {
              if (Math.abs(v.x - w.cx) < w.hw * 0.94) {
                const radial = Math.hypot(v.z - w.cz, v.y - w.cy);
                if (radial < w.r * 0.94) {
                  const key = `${preset.id}(${clearance}) r=${radial.toFixed(2)} y=${v.y.toFixed(2)} z=${v.z.toFixed(2)} x=${v.x.toFixed(2)}`;
                  if (!violations.some((m) => m.startsWith(`${preset.id}(${clearance})`))) {
                    violations.push(key);
                  }
                  break;
                }
              }
            }
          }
        });

        rig.dispose();
      }
    }

    expect(violations).toEqual([]);
  });

  it("renders open-top cabrios and roadsters without a roof regardless of bodyType or Hero preset", async () => {
    const THREE = await import("three");
    const cabrio911 = BASE_CAR_CATALOG.find((c) => c.id === "porsche_911_turbo_s_992_cab")!;
    const coupe911 = BASE_CAR_CATALOG.find((c) => c.id === "b5_porsche_718_spyder_base")!;
    const mistral = BASE_CAR_CATALOG.find((c) => c.id === "bugatti_mistral")!;
    const ferrari812 = BASE_CAR_CATALOG.find((c) => c.id === "b5_ferrari_812_gts")!;
    expect(cabrio911).toBeDefined();
    expect(mistral).toBeDefined();
    expect(ferrari812).toBeDefined();

    expect(resolveCarVisualDna(cabrio911).silhouette).toBe("hero_911");
    expect(resolveCarVisualDna(cabrio911).isOpenTop).toBe(true);
    expect(resolveCarVisualDna(coupe911).isOpenTop).toBe(false);
    expect(resolveCarVisualDna(mistral).silhouette).toBe("hero_bugatti");
    expect(resolveCarVisualDna(mistral).isOpenTop).toBe(true);
    expect(resolveCarVisualDna(ferrari812).isOpenTop).toBe(true);

    const customHatchCabrio = makeCustomCar({
      make: "Volkswagen",
      model: "Golf GTI",
      bodyType: "Hatchback",
      tags: ["Cabrio"],
    });
    const customSedanRoadster = makeCustomCar({
      make: "BMW",
      model: "330i",
      bodyType: "Sedan",
      tags: ["Roadster"],
    });
    expect(resolveCarVisualDna(customHatchCabrio).isOpenTop).toBe(true);
    expect(resolveCarVisualDna(customSedanRoadster).isOpenTop).toBe(true);

    // Verify open-top 911 is visibly lower (no closed roof!) and builds cleanly
    const getVisibleMaxY = (group: InstanceType<typeof THREE.Group>) => {
      group.updateMatrixWorld(true);
      let maxY = -Infinity;
      const b = new THREE.Box3();
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.visible && (!obj.parent || obj.parent.visible)) {
          b.setFromObject(obj);
          if (b.max.y > maxY) maxY = b.max.y;
        }
      });
      return maxY;
    };
    const rigCabrio = createCarModel3D(cabrio911, false);
    const rigCoupe = createCarModel3D(coupe911, false);
    expect(getVisibleMaxY(rigCabrio.chassisGroup)).toBeLessThan(
      getVisibleMaxY(rigCoupe.chassisGroup),
    );
    rigCabrio.dispose();
    rigCoupe.dispose();

    for (const c of [mistral, ferrari812, customHatchCabrio, customSedanRoadster]) {
      const rig = createCarModel3D(c, false);
      expect(rig.wheels.length).toBe(4);
      rig.dispose();
    }
  });
});
