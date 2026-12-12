import * as THREE from "three";
import { roadEnvelope } from "./terrainClearance";
import { getSpeedBumpFractions } from "../../data/tracks";
import { SurfaceType, Track, TrackArchetype } from "../../types/game";

export type TimeOfDay = "day" | "sunset" | "night";

export interface TimeOfDayLighting {
  skyHex: number;
  fogHex: number;
  sunHex: number;
  sunIntensity: number;
  sunElevation: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  envIntensity: number;
  exposure: number;
}

export function getTimeOfDayLighting(mode: TimeOfDay, surface: SurfaceType): TimeOfDayLighting {
  const isWetOrSnow = surface === "Wet Asphalt" || surface === "Snow" || surface === "Ice";

  if (mode === "sunset") {
    return {
      skyHex: isWetOrSnow ? 0x5c4f70 : 0xc97b5d,
      fogHex: isWetOrSnow ? 0x564866 : 0xbd7154,
      sunHex: 0xffb36b,
      sunIntensity: 2.15,
      sunElevation: 26,
      hemiSkyHex: 0xfdba74,
      hemiGroundHex: 0x334155,
      hemiIntensity: 1.0,
      envIntensity: 0.92,
      exposure: 1.08,
    };
  }

  if (mode === "night") {
    return {
      skyHex: 0x080f1d,
      fogHex: 0x0a1324,
      sunHex: 0x93c5fd,
      sunIntensity: 0.95,
      sunElevation: 65,
      hemiSkyHex: 0x3b5998,
      hemiGroundHex: 0x111827,
      hemiIntensity: 0.72,
      envIntensity: 0.58,
      exposure: 1.0,
    };
  }

  return {
    skyHex: isWetOrSnow ? 0x9cb3c9 : 0x7bc2f0,
    fogHex: isWetOrSnow ? 0xa3b8cc : 0x9ad0f5,
    sunHex: 0xfff8eb,
    sunIntensity: 2.7,
    sunElevation: 95,
    hemiSkyHex: 0xe0f2fe,
    hemiGroundHex: 0x475569,
    hemiIntensity: 1.28,
    envIntensity: 1.18,
    exposure: 1.12,
  };
}

export interface TrackSample {
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  normal: THREE.Vector3;
  side: THREE.Vector3;
  signedCurvature: number;
}

export interface WeatherSystem {
  points: THREE.Points;
  kind: "rain" | "snow" | "dust";
  velocities: Float32Array;
  update: (dt: number, anchorX: number, anchorZ: number) => void;
}

export interface BuiltTrack3D {
  group: THREE.Group;
  samples: TrackSample[];
  closed: boolean;
  totalLength: number;
  skyColor: THREE.Color;
  fogColor: THREE.Color;
  overviewCenter: THREE.Vector3;
  overviewRadius: number;
  weather: WeatherSystem | null;
  playerLaneOffset: number;
  aiLaneOffset: number;
  isIndoor: boolean;
  isHighway: boolean;
  sampleAtProgress: (
    progress: number,
    laneOffset: number,
    outPos: THREE.Vector3,
    outQuat: THREE.Quaternion,
    outForward?: THREE.Vector3,
  ) => void;
  getCurvatureAtProgress: (progress: number) => number;
  stampTireMark: (pos: THREE.Vector3, quat: THREE.Quaternion, lengthScale?: number) => void;
  clearTireMarks: () => void;
  emitWheelSpray: (pos: THREE.Vector3, backDir: THREE.Vector3) => void;
  updateEffects: (dt: number) => void;
  setTimeOfDay: (mode: TimeOfDay) => void;
  dispose: () => void;
}

interface SurfacePalette3D {
  roadColor: number;
  roadRoughness: number;
  roadMetalness: number;
  shoulderColor: number;
  terrainColor: number;
  skyColor: number;
  stripeColor: string;
  tireMarkColor: number;
  tireMarkOpacity: number;
  sprayColor: number;
}

const SURFACE_PALETTES: Record<SurfaceType, SurfacePalette3D> = {
  "Dry Asphalt": {
    roadColor: 0x353e4e,
    roadRoughness: 0.76,
    roadMetalness: 0.06,
    shoulderColor: 0xd9480f,
    terrainColor: 0x3f6b38,
    skyColor: 0x7bc2f0,
    stripeColor: "#F1F5F9",
    tireMarkColor: 0x0f172a,
    tireMarkOpacity: 0.74,
    sprayColor: 0x94a3b8,
  },
  "Wet Asphalt": {
    roadColor: 0x243245,
    roadRoughness: 0.18,
    roadMetalness: 0.28,
    shoulderColor: 0x38bdf8,
    terrainColor: 0x2c4a38,
    skyColor: 0x9cb3c9,
    stripeColor: "#7DD3FC",
    tireMarkColor: 0x08101c,
    tireMarkOpacity: 0.58,
    sprayColor: 0xbae6fd,
  },
  Gravel: {
    roadColor: 0x8b6e55,
    roadRoughness: 0.92,
    roadMetalness: 0.02,
    shoulderColor: 0xb08f6e,
    terrainColor: 0x62613f,
    skyColor: 0x7bc2f0,
    stripeColor: "#FDE68A",
    tireMarkColor: 0x463424,
    tireMarkOpacity: 0.76,
    sprayColor: 0xd6b88d,
  },
  Mud: {
    roadColor: 0x57402c,
    roadRoughness: 0.65,
    roadMetalness: 0.08,
    shoulderColor: 0x485d2a,
    terrainColor: 0x364721,
    skyColor: 0x8aa8bd,
    stripeColor: "#BEF264",
    tireMarkColor: 0x26180e,
    tireMarkOpacity: 0.86,
    sprayColor: 0x6d4c31,
  },
  Snow: {
    roadColor: 0xe2e8f0,
    roadRoughness: 0.76,
    roadMetalness: 0.04,
    shoulderColor: 0x94a3b8,
    terrainColor: 0xf1f5f9,
    skyColor: 0xa3b8cc,
    stripeColor: "#475569",
    tireMarkColor: 0x7c90a6,
    tireMarkOpacity: 0.78,
    sprayColor: 0xf8fafc,
  },
  Ice: {
    roadColor: 0x7dd3fc,
    roadRoughness: 0.14,
    roadMetalness: 0.18,
    shoulderColor: 0xe0f2fe,
    terrainColor: 0xcbeaf7,
    skyColor: 0xa3b8cc,
    stripeColor: "#FFFFFF",
    tireMarkColor: 0xe0f2fe,
    tireMarkOpacity: 0.68,
    sprayColor: 0xe0f2fe,
  },
};

function getArchetypeControlPoints(archetype: TrackArchetype): {
  points: THREE.Vector3[];
  closed: boolean;
} {
  switch (archetype) {
    case "1/4 Mile Drag":
      return {
        closed: false,
        points: [
          new THREE.Vector3(0, 0.08, -75),
          new THREE.Vector3(0, 0.08, -25),
          new THREE.Vector3(0, 0.08, 25),
          new THREE.Vector3(0, 0.08, 75),
        ],
      };
    case "1/2 Mile Drag":
      return {
        closed: false,
        points: [
          new THREE.Vector3(0, 0.08, -100),
          new THREE.Vector3(0, 0.08, -33),
          new THREE.Vector3(0, 0.08, 33),
          new THREE.Vector3(0, 0.08, 100),
        ],
      };
    case "1 Mile Drag":
      return {
        closed: false,
        points: [
          new THREE.Vector3(0, 0.08, -135),
          new THREE.Vector3(0, 0.08, -45),
          new THREE.Vector3(0, 0.08, 45),
          new THREE.Vector3(0, 0.08, 135),
        ],
      };
    case "Autobahn Sprint":
      return {
        closed: false,
        points: [
          [-44, 0.25, -205],
          [-42, 0.55, -100],
          [-30, 1.0, 5],
          [4, 1.35, 102],
          [36, 0.85, 205],
        ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      };
    case "Nordic Circle":
      return {
        closed: true,
        points: [
          [-72, 0.3, 52],
          [14, 0.4, 64],
          [76, 0.7, 28],
          [62, 0.5, -42],
          [8, 0.9, -60],
          [-24, 0.6, -16],
          [-72, 0.3, -42],
          [-90, 0.4, 8],
        ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      };
    case "Alpine Pass":
      return {
        closed: false,
        points: [
          [-105, 0.3, 66],
          [-56, 5, 46],
          [-68, 9, -2],
          [-22, 14, -40],
          [28, 18, -16],
          [-8, 22, 20],
          [48, 18, 52],
          [94, 8, 12],
          [112, 2, -50],
        ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      };
    case "Desert Highway":
      return {
        closed: false,
        points: [
          [-20, 0.2, -210],
          [-12, 0.55, -105],
          [0, 0.75, 0],
          [14, 0.55, 105],
          [24, 0.25, 210],
        ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      };
    case "Test Bowl":
      return {
        closed: true,
        points: [
          new THREE.Vector3(-42, 0.2, -55),
          new THREE.Vector3(42, 0.2, -55),
          new THREE.Vector3(74, 1.5, 0),
          new THREE.Vector3(42, 0.2, 55),
          new THREE.Vector3(-42, 0.2, 55),
          new THREE.Vector3(-74, 1.5, 0),
        ],
      };
    case "Slalom Test":
      return {
        closed: false,
        points: [
          new THREE.Vector3(0, 0.08, -86),
          new THREE.Vector3(0, 0.08, -28),
          new THREE.Vector3(0, 0.08, 28),
          new THREE.Vector3(0, 0.08, 86),
        ],
      };
    case "G-Force Test":
      return {
        closed: false,
        points: [
          new THREE.Vector3(-82, 0.08, 50),
          new THREE.Vector3(-28, 0.08, 50),
          new THREE.Vector3(24, 0.08, 36),
          new THREE.Vector3(44, 0.08, 0),
          new THREE.Vector3(14, 0.08, -44),
          new THREE.Vector3(-28, 0.08, -34),
          new THREE.Vector3(-22, 0.08, 16),
          new THREE.Vector3(32, 0.08, 46),
          new THREE.Vector3(88, 0.08, 46),
        ],
      };
    case "Karting Circuit":
      return {
        closed: true,
        points: [
          new THREE.Vector3(-56, 0.08, 46),
          new THREE.Vector3(16, 0.08, 48),
          new THREE.Vector3(58, 0.08, 36),
          new THREE.Vector3(64, 0.08, -12),
          new THREE.Vector3(32, 0.08, -44),
          new THREE.Vector3(8, 0.08, -6),
          new THREE.Vector3(-24, 0.08, -48),
          new THREE.Vector3(-60, 0.08, -22),
        ],
      };
    case "Twisty Road":
      // 90% technical indoor hall layout with tight 180° hairpins and S-chicanes (min 26u corridor spacing)
      return {
        closed: false,
        points: [
          new THREE.Vector3(-64, 0.08, 42),
          new THREE.Vector3(-34, 0.08, 42),
          new THREE.Vector3(-10, 0.08, 40),
          new THREE.Vector3(2, 0.08, 28),
          new THREE.Vector3(-12, 0.08, 14),
          new THREE.Vector3(-48, 0.08, 14),
          new THREE.Vector3(-62, 0.08, 0),
          new THREE.Vector3(-46, 0.08, -14),
          new THREE.Vector3(4, 0.08, -14),
          new THREE.Vector3(18, 0.08, -28),
          new THREE.Vector3(-8, 0.08, -44),
          new THREE.Vector3(28, 0.08, -44),
          new THREE.Vector3(52, 0.08, -26),
          new THREE.Vector3(34, 0.08, -2),
          new THREE.Vector3(60, 0.08, 14),
          new THREE.Vector3(38, 0.08, 36),
          new THREE.Vector3(64, 0.08, 48),
        ],
      };
    case "Fast Circuit":
      return {
        closed: true,
        points: [
          new THREE.Vector3(-68, 0.1, 52),
          new THREE.Vector3(54, 0.1, 52),
          new THREE.Vector3(78, 0.3, 4),
          new THREE.Vector3(42, 0.2, -48),
          new THREE.Vector3(-4, 0.2, -24),
          new THREE.Vector3(-54, 0.2, -46),
          new THREE.Vector3(-82, 0.1, 8),
        ],
      };
    case "Tokyo Loop":
      // Open point-to-point Wangan expressway stage (starts downtown, ends across bay viaduct!)
      return {
        closed: false,
        points: [
          new THREE.Vector3(-105, 3.6, 56),
          new THREE.Vector3(-42, 3.6, 54),
          new THREE.Vector3(18, 4.4, 34),
          new THREE.Vector3(48, 4.6, -18),
          new THREE.Vector3(12, 4.0, -56),
          new THREE.Vector3(-46, 3.8, -42),
          new THREE.Vector3(-92, 3.6, -72),
        ],
      };
    case "Forest Road":
      return {
        closed: false,
        points: [
          new THREE.Vector3(-88, 0.2, -44),
          new THREE.Vector3(-36, 1.0, -48),
          new THREE.Vector3(-4, 1.9, 2),
          new THREE.Vector3(-40, 1.5, 48),
          new THREE.Vector3(26, 2.4, 54),
          new THREE.Vector3(58, 1.3, -14),
          new THREE.Vector3(92, 0.6, -30),
        ],
      };
    case "City Streets":
      // Rebuilt urban street circuit: long opening boulevard -> narrow side streets w/ retarders -> park straight -> alley corner -> finish boulevard
      return {
        closed: false,
        points: [
          new THREE.Vector3(-120, 0.08, 66),
          new THREE.Vector3(-55, 0.08, 66),
          new THREE.Vector3(12, 0.08, 66),
          new THREE.Vector3(34, 0.08, 56),
          new THREE.Vector3(38, 0.08, 22),
          new THREE.Vector3(38, 0.08, -14),
          new THREE.Vector3(48, 0.08, -36),
          new THREE.Vector3(90, 0.08, -36),
          new THREE.Vector3(132, 0.08, -36),
          new THREE.Vector3(150, 0.08, -26),
          new THREE.Vector3(154, 0.08, 10),
          new THREE.Vector3(170, 0.08, 32),
          new THREE.Vector3(215, 0.08, 36),
        ],
      };
    case "Hill Climb":
      return {
        closed: false,
        points: [
          new THREE.Vector3(0, 0.2, -96),
          new THREE.Vector3(0, 11.4, -32),
          new THREE.Vector3(0, 23.0, 32),
          new THREE.Vector3(0, 34.5, 96),
        ],
      };
    case "Motocross Track":
    default:
      return {
        closed: true,
        points: [
          new THREE.Vector3(-64, 0.2, 42),
          new THREE.Vector3(-8, 2.5, 52),
          new THREE.Vector3(58, 0.4, 38),
          new THREE.Vector3(64, 2.7, -18),
          new THREE.Vector3(14, 0.5, -48),
          new THREE.Vector3(-22, 2.2, -8),
          new THREE.Vector3(-62, 0.6, -34),
        ],
      };
  }
}

function drawSkyGradient(canvas: HTMLCanvasElement, mode: TimeOfDay, surface: SurfaceType) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const isWetOrSnow = surface === "Wet Asphalt" || surface === "Snow" || surface === "Ice";

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (mode === "night") {
    grad.addColorStop(0, "#02050c");
    grad.addColorStop(0.45, "#071020");
    grad.addColorStop(0.85, "#0f1c35");
    grad.addColorStop(1, "#172744");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle moon glow
    const moonGrad = ctx.createRadialGradient(w * 0.72, h * 0.34, 4, w * 0.72, h * 0.34, 68);
    moonGrad.addColorStop(0, "rgba(226, 232, 240, 0.85)");
    moonGrad.addColorStop(0.18, "rgba(147, 197, 253, 0.28)");
    moonGrad.addColorStop(1, "rgba(147, 197, 253, 0)");
    ctx.fillStyle = moonGrad;
    ctx.fillRect(0, 0, w, h);

    // Stars
    for (let i = 0; i < 190; i++) {
      const sx = (i * 197 + 31) % w;
      const sy = (i * 113 + 17) % Math.floor(h * 0.62);
      const sz = i % 7 === 0 ? 2 : 1;
      ctx.fillStyle = i % 3 === 0 ? "rgba(248, 250, 252, 0.85)" : "rgba(191, 219, 254, 0.55)";
      ctx.fillRect(sx, sy, sz, sz);
    }
  } else if (mode === "sunset") {
    grad.addColorStop(0, "#111827");
    grad.addColorStop(0.32, "#4c2a4f");
    grad.addColorStop(0.64, "#c2594b");
    grad.addColorStop(0.88, "#f59e0b");
    grad.addColorStop(1, "#fde68a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const sunGrad = ctx.createRadialGradient(w * 0.25, h * 0.68, 6, w * 0.25, h * 0.68, 120);
    sunGrad.addColorStop(0, "rgba(255, 251, 235, 0.95)");
    sunGrad.addColorStop(0.25, "rgba(251, 191, 36, 0.45)");
    sunGrad.addColorStop(1, "rgba(251, 146, 60, 0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);
  } else {
    grad.addColorStop(0, isWetOrSnow ? "#47627d" : "#1d4ed8");
    grad.addColorStop(0.45, isWetOrSnow ? "#7693ad" : "#4b93eb");
    grad.addColorStop(0.82, isWetOrSnow ? "#aebfcd" : "#9dd4fa");
    grad.addColorStop(1, isWetOrSnow ? "#c5d3de" : "#d9efff");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Solar bloom
    const daySun = ctx.createRadialGradient(w * 0.65, h * 0.3, 4, w * 0.65, h * 0.3, 96);
    daySun.addColorStop(0, "rgba(255, 253, 240, 0.85)");
    daySun.addColorStop(0.28, "rgba(254, 249, 195, 0.28)");
    daySun.addColorStop(1, "rgba(254, 249, 195, 0)");
    ctx.fillStyle = daySun;
    ctx.fillRect(0, 0, w, h);

    // Layered high-altitude clouds
    ctx.fillStyle = isWetOrSnow ? "rgba(226, 232, 240, 0.28)" : "rgba(255, 255, 255, 0.22)";
    for (let i = 0; i < 16; i++) {
      const cx = ((i * 93) % (w - 40)) + 20;
      const cy = Math.floor(h * (0.26 + (i % 4) * 0.065));
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46 + (i % 3) * 18, 9 + (i % 2) * 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function createRoadStripeTexture(stripeColor: string, surface: SurfaceType): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#dcdcdc";
    ctx.fillRect(0, 0, 256, 256);

    const isPaved = surface === "Dry Asphalt" || surface === "Wet Asphalt";
    if (isPaved) {
      // Subtle twin rubbered racing grooves on each lane
      const grooveGradL = ctx.createLinearGradient(34, 0, 98, 0);
      grooveGradL.addColorStop(0, "rgba(15, 23, 42, 0)");
      grooveGradL.addColorStop(0.5, "rgba(15, 23, 42, 0.14)");
      grooveGradL.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = grooveGradL;
      ctx.fillRect(34, 0, 64, 256);

      const grooveGradR = ctx.createLinearGradient(158, 0, 222, 0);
      grooveGradR.addColorStop(0, "rgba(15, 23, 42, 0)");
      grooveGradR.addColorStop(0.5, "rgba(15, 23, 42, 0.14)");
      grooveGradR.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = grooveGradR;
      ctx.fillRect(158, 0, 64, 256);
    }

    ctx.fillStyle = isPaved ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.09)";
    for (let i = 0; i < 620; i++) {
      const gx = (i * 73) % 256;
      const gy = (i * 139) % 256;
      ctx.fillRect(gx, gy, 2, 2);
    }

    if (surface === "Wet Asphalt" || surface === "Ice") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      ctx.fillRect(46, 0, 48, 256);
      ctx.fillRect(162, 0, 48, 256);
    }

    if (isPaved) {
      ctx.fillStyle = stripeColor;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(8, 0, 7, 256);
      ctx.fillRect(241, 0, 7, 256);
      ctx.globalAlpha = 0.9;
      ctx.fillRect(125, 16, 6, 96);
      ctx.fillRect(125, 144, 6, 96);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createCheckeredTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const cell = 16;
    for (let y = 0; y < 64; y += cell) {
      for (let x = 0; x < 256; x += cell) {
        const dark = (x / cell + y / cell) % 2 === 0;
        ctx.fillStyle = dark ? "#0F172A" : "#F8FAFC";
        ctx.fillRect(x, y, cell, cell);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Local, deterministic detail maps: no network fetches or per-frame texture work.
function createSurfaceDetailTexture(surface: SurfaceType, terrain: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const random = mulberry32(surface.length * 7919 + (terrain ? 97 : 31));
  if (ctx) {
    ctx.fillStyle = "#b9b9b9";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
      const shade = Math.floor(110 + random() * 130);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      const grain = surface === "Gravel" ? 1 + random() * 3 : 1 + random() * 1.5;
      ctx.fillRect(random() * 256, random() * 256, grain, grain);
    }
    if (!terrain && (surface === "Mud" || surface === "Snow" || surface === "Gravel")) {
      ctx.strokeStyle = "#737373";
      ctx.lineWidth = surface === "Mud" ? 6 : 3;
      for (const x of [44, 78, 178, 212]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        for (let y = 0; y <= 256; y += 8) ctx.lineTo(x + Math.sin(y * 0.08) * 1.5, y);
        ctx.stroke();
      }
    }
    if (surface === "Ice") {
      ctx.strokeStyle = "#eeeeee";
      ctx.lineWidth = 1;
      for (let i = 0; i < 14; i++) {
        const x = random() * 256;
        const y = random() * 256;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 20, y + 35);
        ctx.lineTo(x + 12, y + 65);
        ctx.stroke();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(terrain ? 55 : 1, terrain ? 55 : 1);
  texture.anisotropy = 4;
  return texture;
}

function createBillboardTexture(title: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 256, 10);
    ctx.fillRect(0, 86, 256, 10);
    ctx.font = '800 32px "Inter", "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#F8FAFC";
    ctx.fillText(title, 128, 48);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createDistanceBoardTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(0, 0, 128, 96);
    ctx.fillStyle = "#DC2626";
    ctx.fillRect(0, 0, 128, 14);
    ctx.fillRect(0, 82, 128, 14);
    ctx.font = '800 42px "Barlow Condensed", "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#0F172A";
    ctx.fillText(label, 64, 50);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createHighwayRoadTexture(stripeColor: string, surface: SurfaceType): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#d8dce0";
    ctx.fillRect(0, 0, 256, 256);
    const isWet = surface === "Wet Asphalt";
    // Subtle dark rubber grooves on each of the 4 lanes
    for (const cx of [50, 102, 154, 206]) {
      const g = ctx.createLinearGradient(cx - 18, 0, cx + 18, 0);
      g.addColorStop(0, "rgba(15, 23, 42, 0)");
      g.addColorStop(0.5, isWet ? "rgba(15, 23, 42, 0.16)" : "rgba(15, 23, 42, 0.12)");
      g.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - 18, 0, 36, 256);
    }
    ctx.fillStyle = "rgba(255,255,255,0.045)";
    for (let i = 0; i < 650; i++) {
      ctx.fillRect((i * 73) % 256, (i * 139) % 256, 2, 2);
    }
    if (isWet) {
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      for (const cx of [50, 102, 154, 206]) ctx.fillRect(cx - 12, 0, 24, 256);
    }
    // Outer solid emergency shoulder lines
    ctx.fillStyle = stripeColor;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(24, 0, 5, 256);
    ctx.fillRect(227, 0, 5, 256);
    // 3 dashed white dividers -> 4 full lanes
    ctx.globalAlpha = 0.88;
    for (const lx of [75, 126, 177]) {
      ctx.fillRect(lx, 14, 4, 88);
      ctx.fillRect(lx, 142, 4, 88);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createSidewalkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#9aa3ad";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#76808c";
    ctx.lineWidth = 2;
    for (let y = 0; y <= 128; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
    for (let row = 0; row < 4; row++) {
      const offset = row % 2 === 0 ? 0 : 16;
      for (let x = offset; x < 128; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, row * 32);
        ctx.lineTo(x, (row + 1) * 32);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createSpeedBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(0, 0, 256, 32);
    ctx.fillStyle = "#111827";
    for (let x = -32; x < 288; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 16, 0);
      ctx.lineTo(x + 32, 32);
      ctx.lineTo(x + 16, 32);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createHighwaySignTexture(
  topLine: string,
  subLine: string,
  bgHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.font = '800 38px "Inter", "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(topLine, 256, 52);
    ctx.font = '700 26px "Inter", "Segoe UI", sans-serif';
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(subLine, 256, 94);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createIndoorFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#202733";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 254, 254);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 256);
    ctx.moveTo(0, 128);
    ctx.lineTo(256, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 18);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function extendLinearSamples(
  samples: TrackSample[],
  preMeters: number,
  postMeters: number,
  stepMeters = 6,
): TrackSample[] {
  if (samples.length < 2) return samples;
  const out: TrackSample[] = [];
  const first = samples[0];
  const preCount = Math.floor(preMeters / stepMeters);
  for (let i = preCount; i >= 1; i--) {
    out.push({
      position: first.position.clone().addScaledVector(first.tangent, -i * stepMeters),
      tangent: first.tangent.clone(),
      normal: first.normal.clone(),
      side: first.side.clone(),
      signedCurvature: 0,
    });
  }
  for (const s of samples) out.push(s);
  const last = samples[samples.length - 1];
  const postCount = Math.floor(postMeters / stepMeters);
  for (let i = 1; i <= postCount; i++) {
    out.push({
      position: last.position.clone().addScaledVector(last.tangent, i * stepMeters),
      tangent: last.tangent.clone(),
      normal: last.normal.clone(),
      side: last.side.clone(),
      signedCurvature: 0,
    });
  }
  return out;
}

function createRibbonGeometry(
  samples: TrackSample[],
  closed: boolean,
  halfWidth: number,
  yOffset: number,
  uvRepeatPerMeter = 0.09,
): THREE.BufferGeometry {
  const count = samples.length;
  const vertCount = count * 2;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = new Uint32Array((count - 1) * 6);

  let accumDist = 0;
  for (let i = 0; i < count; i++) {
    const s = samples[i];
    if (i > 0) accumDist += s.position.distanceTo(samples[i - 1].position);

    const lx = s.position.x + s.side.x * halfWidth;
    const ly = s.position.y + yOffset + s.side.y * halfWidth;
    const lz = s.position.z + s.side.z * halfWidth;

    const rx = s.position.x - s.side.x * halfWidth;
    const ry = s.position.y + yOffset - s.side.y * halfWidth;
    const rz = s.position.z - s.side.z * halfWidth;

    const vIdx = i * 2;
    positions[vIdx * 3] = rx;
    positions[vIdx * 3 + 1] = ry;
    positions[vIdx * 3 + 2] = rz;
    positions[(vIdx + 1) * 3] = lx;
    positions[(vIdx + 1) * 3 + 1] = ly;
    positions[(vIdx + 1) * 3 + 2] = lz;

    normals[vIdx * 3] = s.normal.x;
    normals[vIdx * 3 + 1] = s.normal.y;
    normals[vIdx * 3 + 2] = s.normal.z;
    normals[(vIdx + 1) * 3] = s.normal.x;
    normals[(vIdx + 1) * 3 + 1] = s.normal.y;
    normals[(vIdx + 1) * 3 + 2] = s.normal.z;

    const vCoord = accumDist * uvRepeatPerMeter;
    uvs[vIdx * 2] = 0;
    uvs[vIdx * 2 + 1] = vCoord;
    uvs[(vIdx + 1) * 2] = 1;
    uvs[(vIdx + 1) * 2 + 1] = vCoord;

    if (i < count - 1) {
      const a = vIdx;
      const b = vIdx + 1;
      const c = vIdx + 2;
      const d = vIdx + 3;
      const tri = i * 6;
      indices[tri] = a;
      indices[tri + 1] = c;
      indices[tri + 2] = b;
      indices[tri + 3] = b;
      indices[tri + 4] = c;
      indices[tri + 5] = d;
    }
  }

  void closed;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  return geo;
}

function createShoulderGeometry(
  samples: TrackSample[],
  innerHalfWidth: number,
  outerHalfWidth: number,
  sideSign: 1 | -1,
  yOffset: number,
): THREE.BufferGeometry {
  const count = samples.length;
  const positions = new Float32Array(count * 2 * 3);
  const normals = new Float32Array(count * 2 * 3);
  const uvs = new Float32Array(count * 4);
  const indices = new Uint32Array((count - 1) * 6);

  for (let i = 0; i < count; i++) {
    const s = samples[i];
    const pInnerX = s.position.x + s.side.x * innerHalfWidth * sideSign;
    const pInnerY = s.position.y + yOffset;
    const pInnerZ = s.position.z + s.side.z * innerHalfWidth * sideSign;

    const pOuterX = s.position.x + s.side.x * outerHalfWidth * sideSign;
    const pOuterY = s.position.y + yOffset + 0.05;
    const pOuterZ = s.position.z + s.side.z * outerHalfWidth * sideSign;

    const v = i * 2;
    const along = i * 0.5;
    uvs[v * 2] = 0;
    uvs[v * 2 + 1] = along;
    uvs[(v + 1) * 2] = 1;
    uvs[(v + 1) * 2 + 1] = along;
    if (sideSign > 0) {
      positions[v * 3] = pInnerX;
      positions[v * 3 + 1] = pInnerY;
      positions[v * 3 + 2] = pInnerZ;
      positions[(v + 1) * 3] = pOuterX;
      positions[(v + 1) * 3 + 1] = pOuterY;
      positions[(v + 1) * 3 + 2] = pOuterZ;
    } else {
      positions[v * 3] = pOuterX;
      positions[v * 3 + 1] = pOuterY;
      positions[v * 3 + 2] = pOuterZ;
      positions[(v + 1) * 3] = pInnerX;
      positions[(v + 1) * 3 + 1] = pInnerY;
      positions[(v + 1) * 3 + 2] = pInnerZ;
    }

    normals[v * 3] = 0;
    normals[v * 3 + 1] = 1;
    normals[v * 3 + 2] = 0;
    normals[(v + 1) * 3] = 0;
    normals[(v + 1) * 3 + 1] = 1;
    normals[(v + 1) * 3 + 2] = 0;

    if (i < count - 1) {
      const a = v;
      const b = v + 1;
      const c = v + 2;
      const d = v + 3;
      const tri = i * 6;
      indices[tri] = a;
      indices[tri + 1] = c;
      indices[tri + 2] = b;
      indices[tri + 3] = b;
      indices[tri + 4] = c;
      indices[tri + 5] = d;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  return geo;
}

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildTrack3D(track: Track): BuiltTrack3D {
  const group = new THREE.Group();
  const palette = SURFACE_PALETTES[track.surface];

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTexs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTexs.push(t);
    return t;
  };

  const { points, closed } = getArchetypeControlPoints(track.archetype);
  const curve = new THREE.CatmullRomCurve3(
    points,
    closed,
    track.archetype === "City Streets" ? "centripetal" : "catmullrom",
    track.archetype === "City Streets" ? 0.25 : 0.5,
  );

  const sampleCount = 340;
  const spacedPts = curve.getSpacedPoints(sampleCount - 1);
  const samples: TrackSample[] = [];
  const worldUp = new THREE.Vector3(0, 1, 0);

  let totalLength = 0;
  for (let i = 0; i < spacedPts.length; i++) {
    const pos = spacedPts[i].clone();
    if (i > 0) totalLength += pos.distanceTo(spacedPts[i - 1]);

    const prev =
      spacedPts[closed ? (i - 1 + spacedPts.length) % spacedPts.length : Math.max(0, i - 1)];
    const next =
      spacedPts[closed ? (i + 1) % spacedPts.length : Math.min(spacedPts.length - 1, i + 1)];
    const tangent = new THREE.Vector3().subVectors(next, prev).normalize();

    const side = new THREE.Vector3().crossVectors(worldUp, tangent);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    else side.normalize();

    const normal = new THREE.Vector3().crossVectors(tangent, side).normalize();
    if (normal.y < 0) normal.negate();

    samples.push({ position: pos, tangent, normal, side, signedCurvature: 0 });
  }

  const segLen = totalLength / Math.max(1, samples.length - 1);
  const _dT = new THREE.Vector3();
  for (let i = 0; i < samples.length; i++) {
    const prevIdx = closed ? (i - 2 + samples.length) % samples.length : Math.max(0, i - 2);
    const nextIdx = closed ? (i + 2) % samples.length : Math.min(samples.length - 1, i + 2);
    const span = closed ? 4 * segLen : Math.max(1, nextIdx - prevIdx) * segLen;
    _dT.subVectors(samples[nextIdx].tangent, samples[prevIdx].tangent);
    samples[i].signedCurvature = _dT.dot(samples[i].side) / Math.max(0.25, span);
  }

  const bbox = new THREE.Box3();
  samples.forEach((s) => bbox.expandByPoint(s.position));
  const overviewCenter = new THREE.Vector3();
  bbox.getCenter(overviewCenter);
  const sizeVec = new THREE.Vector3();
  bbox.getSize(sizeVec);
  const overviewRadius = Math.max(sizeVec.x, sizeVec.z) * 0.55;

  // 0. Procedural Sky Dome (updated with TimeOfDay)
  const isHighway = track.archetype === "Autobahn Sprint" || track.archetype === "Desert Highway";
  const isCity = track.archetype === "City Streets";
  const isIndoor = track.archetype === "Twisty Road";
  const visualSamples = isHighway
    ? extendLinearSamples(samples, 280, 340, 6)
    : isCity
      ? extendLinearSamples(samples, 80, 95, 5)
      : samples;
  const visualPts = visualSamples.map((s) => s.position);

  // 0. Procedural Sky Dome (skipped inside indoor arena)
  const skyCanvas = document.createElement("canvas");
  skyCanvas.width = 512;
  skyCanvas.height = 256;
  drawSkyGradient(skyCanvas, "day", track.surface);
  const skyTex = trackTex(new THREE.CanvasTexture(skyCanvas));
  skyTex.colorSpace = THREE.SRGBColorSpace;
  if (!isIndoor) {
    const skyDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(isHighway ? 590 : 390, 24, 16)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: skyTex,
          side: THREE.BackSide,
          fog: false,
        }),
      ),
    );
    skyDome.position.copy(overviewCenter);
    group.add(skyDome);
  }

  // 1. Extended Terrain Floor
  const terrainSpan = isHighway ? 1180 : isCity ? 760 : 660;
  const terrainSegs = isHighway ? 130 : 120;
  const terrainGeo = trackGeo(
    new THREE.PlaneGeometry(terrainSpan, terrainSpan, terrainSegs, terrainSegs),
  );
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const wx = vx + overviewCenter.x;
    const wz = vz + overviewCenter.z;
    const {
      distance: dist,
      nearestY,
      ceiling,
    } = roadEnvelope(wx, wz, visualPts, (isHighway ? 22 : 8.2) + Math.SQRT2 * 5.5);
    const blend = Math.min(1, Math.max(0, (dist - (isHighway ? 24 : 12)) / 30));
    let hill =
      Math.sin(wx * 0.035) * Math.cos(wz * 0.035) * 2.4 + Math.sin(wx * 0.08 + wz * 0.06) * 0.9;
    if (track.archetype === "Hill Climb") {
      const zSlope = Math.max(0, (wz + 96) * 0.178);
      const ridgeBoost = Math.min(18, Math.max(0, Math.abs(wx) - 8) * 0.32);
      const baseSlopeY = zSlope + ridgeBoost;
      posAttr.setY(i, Math.min(baseSlopeY + hill * 0.45 * blend - 0.18, ceiling - 0.8));
      continue;
    } else if (
      track.archetype === "Tokyo Loop" ||
      track.archetype === "Slalom Test" ||
      isCity ||
      isIndoor
    ) {
      hill = 0;
    }
    const baseTerrainY =
      track.archetype === "Tokyo Loop" || track.archetype === "Slalom Test" || isCity || isIndoor
        ? -0.15
        : nearestY - 0.14;
    posAttr.setY(
      i,
      Math.min(baseTerrainY * (1 - blend * 0.65) + hill * blend - 0.16, ceiling - 0.8),
    );
  }
  terrainGeo.computeVertexNormals();
  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isIndoor
        ? 0x1e2532
        : track.archetype === "Tokyo Loop"
          ? 0x89908c
          : isCity
            ? 0x5c6470
            : track.archetype === "Desert Highway"
              ? 0xb88655
              : palette.terrainColor,
      map: isIndoor
        ? trackTex(createIndoorFloorTexture())
        : trackTex(
            createSurfaceDetailTexture(
              track.archetype === "Desert Highway" ? "Gravel" : track.surface,
              true,
            ),
          ),
      roughness: isIndoor ? 0.55 : 0.94,
      metalness: isIndoor ? 0.14 : 0.02,
    }),
  );
  if (!isIndoor) {
    terrainMat.bumpMap = terrainMat.map;
    terrainMat.bumpScale = track.surface === "Snow" ? 0.12 : 0.28;
  }
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.name = "race-terrain";
  terrainMesh.position.set(overviewCenter.x, 0, overviewCenter.z);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Distant Mountain Ridge Silhouettes on horizon (outdoor rural tracks only)
  if (!isIndoor && !isCity) {
    const mountainGeo = trackGeo(new THREE.ConeGeometry(28, 34, 9, 4));
    const mountainPositions = mountainGeo.getAttribute("position");
    for (let i = 0; i < mountainPositions.count; i++) {
      const x = mountainPositions.getX(i);
      const y = mountainPositions.getY(i);
      const z = mountainPositions.getZ(i);
      const ripple = 1 + Math.sin(x * 0.3 + z * 0.19) * 0.13;
      mountainPositions.setXYZ(
        i,
        x * ripple,
        y + Math.sin(x * 0.2) * Math.cos(z * 0.3) * 2,
        z * ripple,
      );
    }
    mountainGeo.computeVertexNormals();
    const mountainMat = trackMat(
      new THREE.MeshStandardMaterial({
        color:
          track.surface === "Snow" || track.surface === "Ice"
            ? 0xcbd5e1
            : track.archetype === "Desert Highway"
              ? 0xa46442
              : 0x72877b,
        map: terrainMat.map,
        roughness: 0.95,
        metalness: 0.02,
      }),
    );
    const mtnCount = 26;
    const mountains = new THREE.InstancedMesh(mountainGeo, mountainMat, mtnCount);
    const mDummy = new THREE.Object3D();
    for (let i = 0; i < mtnCount; i++) {
      const angle = (i / mtnCount) * Math.PI * 2;
      const rad = (isHighway ? 390 : 215) + (i % 3) * 24;
      const scaleY = 0.8 + ((i * 7) % 5) * 0.35;
      const scaleXZ = 1.0 + ((i * 3) % 4) * 0.25;
      mDummy.position.set(
        overviewCenter.x + Math.cos(angle) * rad,
        14 * scaleY - 4,
        overviewCenter.z + Math.sin(angle) * rad,
      );
      mDummy.rotation.set(0, angle, 0);
      mDummy.scale.set(scaleXZ, scaleY, scaleXZ);
      mDummy.updateMatrix();
      mountains.setMatrixAt(i, mDummy.matrix);
    }
    mountains.instanceMatrix.needsUpdate = true;
    mountains.computeBoundingSphere();
    group.add(mountains);
  }

  // 2. Road Ribbon + Kerbs / Sidewalks / Highway Carriageways
  const roadHalfWidth = isHighway
    ? 9.8
    : track.archetype === "Slalom Test"
      ? 7.2
      : isIndoor
        ? 4.6
        : isCity
          ? 5.0
          : 5.2;
  const roadTex = isHighway
    ? trackTex(createHighwayRoadTexture(palette.stripeColor, track.surface))
    : trackTex(createRoadStripeTexture(palette.stripeColor, track.surface));
  const roadGeo = trackGeo(createRibbonGeometry(visualSamples, closed, roadHalfWidth, 0.08));
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.roadColor,
      map: roadTex,
      bumpMap: trackTex(createSurfaceDetailTexture(track.surface, false)),
      bumpScale: track.surface === "Mud" ? 0.09 : track.surface === "Gravel" ? 0.055 : 0.012,
      roughness: palette.roadRoughness,
      metalness: palette.roadMetalness,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.name = "race-road";
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  const kerbCanvas = document.createElement("canvas");
  kerbCanvas.width = 32;
  kerbCanvas.height = 64;
  const kerbContext = kerbCanvas.getContext("2d");
  if (kerbContext) {
    kerbContext.fillStyle = "#d8dce0";
    kerbContext.fillRect(0, 0, 32, 64);
    kerbContext.fillStyle = "#bd4037";
    kerbContext.fillRect(0, 0, 32, 32);
  }
  const kerbTexture = trackTex(new THREE.CanvasTexture(kerbCanvas));
  kerbTexture.colorSpace = THREE.SRGBColorSpace;
  kerbTexture.wrapT = THREE.RepeatWrapping;
  kerbTexture.anisotropy = 4;
  const paved = track.surface === "Dry Asphalt" || track.surface === "Wet Asphalt";
  const shoulderMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isCity ? 0x64748b : isHighway ? 0x475569 : paved ? 0xffffff : palette.shoulderColor,
      map:
        isCity || isHighway
          ? trackTex(createSurfaceDetailTexture("Dry Asphalt", false))
          : paved
            ? kerbTexture
            : trackTex(createSurfaceDetailTexture(track.surface, false)),
      roughness: 0.84,
      metalness: 0.05,
    }),
  );
  if (!isCity) {
    const leftShoulder = new THREE.Mesh(
      trackGeo(
        createShoulderGeometry(
          visualSamples,
          roadHalfWidth,
          roadHalfWidth + (isHighway ? 0.65 : 0.95),
          1,
          0.06,
        ),
      ),
      shoulderMat,
    );
    leftShoulder.receiveShadow = true;
    const rightShoulder = new THREE.Mesh(
      trackGeo(
        createShoulderGeometry(
          visualSamples,
          roadHalfWidth,
          roadHalfWidth + (isHighway ? 0.65 : 0.95),
          -1,
          0.06,
        ),
      ),
      shoulderMat,
    );
    rightShoulder.receiveShadow = true;
    group.add(leftShoulder, rightShoulder);
  }

  // Highway Divided Dual-Carriageway, Concrete Median Jersey Barrier & Guardrails
  if (isHighway) {
    const railMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.42, metalness: 0.62 }),
    );
    const jerseyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85, metalness: 0.05 }),
    );
    const outerRailL = new THREE.Mesh(
      trackGeo(
        createShoulderGeometry(visualSamples, roadHalfWidth + 0.55, roadHalfWidth + 0.85, 1, 0.72),
      ),
      railMat,
    );
    const medianBarrier = new THREE.Mesh(
      trackGeo(
        createShoulderGeometry(visualSamples, roadHalfWidth + 0.75, roadHalfWidth + 1.55, -1, 0.92),
      ),
      jerseyMat,
    );
    // Parallel oncoming 2-lane highway carriageway across the concrete median
    const oppSamples = visualSamples.map((s) => ({
      ...s,
      position: s.position.clone().addScaledVector(s.side, -16.4),
    }));
    const oppRoadTex = trackTex(createRoadStripeTexture(palette.stripeColor, track.surface));
    const oppRoadGeo = trackGeo(createRibbonGeometry(oppSamples, false, 4.4, 0.08));
    const oppRoadMesh = new THREE.Mesh(
      oppRoadGeo,
      trackMat(
        new THREE.MeshStandardMaterial({
          color: palette.roadColor,
          map: oppRoadTex,
          roughness: palette.roadRoughness,
          metalness: palette.roadMetalness,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      ),
    );
    oppRoadMesh.receiveShadow = true;
    const oppOuterRail = new THREE.Mesh(
      trackGeo(createShoulderGeometry(oppSamples, 4.5, 4.82, -1, 0.72)),
      railMat,
    );
    group.add(outerRailL, medianBarrier, oppRoadMesh, oppOuterRail);
  }

  // City Streets: Raised Granite Curbs & Paved Sidewalks + Cross-Streets at 90° Intersections
  if (isCity) {
    const curbMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.82, metalness: 0.05 }),
    );
    const sidewalkTex = trackTex(createSidewalkTexture());
    const sidewalkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        map: sidewalkTex,
        roughness: 0.86,
        metalness: 0.04,
      }),
    );
    const curbL = new THREE.Mesh(
      trackGeo(createShoulderGeometry(visualSamples, roadHalfWidth, roadHalfWidth + 0.35, 1, 0.16)),
      curbMat,
    );
    const curbR = new THREE.Mesh(
      trackGeo(
        createShoulderGeometry(visualSamples, roadHalfWidth, roadHalfWidth + 0.35, -1, 0.16),
      ),
      curbMat,
    );
    const swL = new THREE.Mesh(
      trackGeo(
        createShoulderGeometry(visualSamples, roadHalfWidth + 0.35, roadHalfWidth + 4.1, 1, 0.15),
      ),
      sidewalkMat,
    );
    const swR = new THREE.Mesh(
      trackGeo(
        createShoulderGeometry(visualSamples, roadHalfWidth + 0.35, roadHalfWidth + 4.1, -1, 0.15),
      ),
      sidewalkMat,
    );
    swL.receiveShadow = true;
    swR.receiveShadow = true;
    group.add(curbL, curbR, swL, swR);
  }

  // Elevated viaduct deck, guardrails & pillars on Tokyo Loop
  if (track.archetype === "Tokyo Loop") {
    const pillarGeo = trackGeo(new THREE.BoxGeometry(2.3, 4.4, 2.3));
    const deckUnderGeo = trackGeo(
      createRibbonGeometry(samples, closed, roadHalfWidth + 1.05, -0.34),
    );
    const concreteMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.12 }),
    );
    const deckUnderMesh = new THREE.Mesh(deckUnderGeo, concreteMat);
    group.add(deckUnderMesh);
    const railLeftGeo = trackGeo(
      createShoulderGeometry(samples, roadHalfWidth + 0.8, roadHalfWidth + 1.05, 1, 0.55),
    );
    const railRightGeo = trackGeo(
      createShoulderGeometry(samples, roadHalfWidth + 0.8, roadHalfWidth + 1.05, -1, 0.55),
    );
    const railMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.55 }),
    );
    group.add(new THREE.Mesh(railLeftGeo, railMat), new THREE.Mesh(railRightGeo, railMat));
    const pillarCount = 22;
    const pillars = new THREE.InstancedMesh(pillarGeo, concreteMat, pillarCount);
    const m = new THREE.Matrix4();
    for (let i = 0; i < pillarCount; i++) {
      const s = samples[Math.floor((i / pillarCount) * (samples.length - 1))];
      m.makeTranslation(s.position.x, s.position.y * 0.5 - 0.1, s.position.z);
      pillars.setMatrixAt(i, m);
    }
    pillars.instanceMatrix.needsUpdate = true;
    pillars.computeBoundingSphere();
    group.add(pillars);
  }

  // 3. Start Gantry (+ Drag Christmas Tree) & Finish Arch (Highways use clean asphalt strips + overhead highway signs instead of drag gantries!)
  const checkerTex = trackTex(createCheckeredTexture());
  const finishMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: checkerTex,
      roughness: 0.55,
      metalness: 0.1,
    }),
  );
  const gantryMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.68 }),
  );
  const startLightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x10b981 }));
  const amberTreeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  const finishBannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: checkerTex,
      roughness: 0.35,
      metalness: 0.15,
    }),
  );
  const timingTex = trackTex(createBillboardTexture("TOP DRIVERS · FIA", "#F59E0B"));
  const timingBannerMat = trackMat(
    new THREE.MeshStandardMaterial({ map: timingTex, roughness: 0.35, metalness: 0.15 }),
  );
  const redPodMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  const placeGate = (sampleIdx: number, isFinish: boolean) => {
    const s = samples[sampleIdx];
    const gate = new THREE.Group();
    gate.position.copy(s.position);
    const basis = new THREE.Matrix4().makeBasis(s.side, s.normal, s.tangent);
    gate.quaternion.setFromRotationMatrix(basis);
    const stripGeo = trackGeo(new THREE.BoxGeometry(roadHalfWidth * 2, 0.06, 2.0));
    const strip = new THREE.Mesh(stripGeo, finishMat);
    strip.position.y = 0.11;
    gate.add(strip);
    if (isHighway) {
      // Subtle pavement start/finish strip only on highways so road looks endless
      group.add(gate);
      return;
    }
    const postGeo = trackGeo(new THREE.BoxGeometry(0.42, 5.8, 0.42));
    const leftPost = new THREE.Mesh(postGeo, gantryMat);
    leftPost.position.set(roadHalfWidth + 0.78, 2.9, 0);
    const rightPost = new THREE.Mesh(postGeo, gantryMat);
    rightPost.position.set(-(roadHalfWidth + 0.78), 2.9, 0);
    const beamGeo = trackGeo(new THREE.BoxGeometry((roadHalfWidth + 1.1) * 2, 1.15, 0.68));
    const beam = new THREE.Mesh(beamGeo, isFinish ? finishBannerMat : timingBannerMat);
    beam.position.set(0, 5.45, 0);
    gate.add(leftPost, rightPost, beam);
    if (!isFinish) {
      const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.44, 0.74)), gantryMat);
      housing.position.set(0, 4.75, 0);
      gate.add(housing);
      const podGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.78, 10));
      podGeo.rotateX(Math.PI / 2);
      for (let p = 0; p < 5; p++) {
        const pod = new THREE.Mesh(podGeo, p >= 3 ? startLightMat : redPodMat);
        pod.position.set(-1.4 + p * 0.7, 4.75, 0);
        gate.add(pod);
      }
      if (track.category === "Drag") {
        const treePost = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.24, 2.6, 0.24)),
          gantryMat,
        );
        treePost.position.set(0, 1.3, 4.2);
        const bulbA = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), amberTreeMat);
        bulbA.position.set(0, 2.1, 4.2);
        const bulbB = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.18, 10, 8)),
          startLightMat,
        );
        bulbB.position.set(0, 1.65, 4.2);
        gate.add(treePost, bulbA, bulbB);
      }
    }
    group.add(gate);
  };
  if (track.archetype === "Slalom Test") {
    const startIdx = Math.max(2, Math.floor((6 / 172) * (samples.length - 1)));
    placeGate(startIdx, true);
  } else {
    placeGate(2, false);
    if (!closed) {
      placeGate(samples.length - 4, true);
    }
  }

  // 4. Speed Bumps (synchronized with simulation.ts retarder locations)
  if (track.hasSpeedBumps) {
    const bumpTex = trackTex(createSpeedBumpTexture());
    const bumpMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isCity ? 0xffffff : 0xf59e0b,
        map: isCity ? bumpTex : null,
        roughness: 0.48,
        metalness: 0.12,
      }),
    );
    const bumpGeo = trackGeo(
      new THREE.BoxGeometry(roadHalfWidth * 1.92, 0.24, isCity ? 1.15 : 0.75),
    );
    const bumpFracs = getSpeedBumpFractions(track);
    const signPostMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 }),
    );
    const signBoardTex = trackTex(createDistanceBoardTexture("15 KM/H"));
    const signBoardMat = trackMat(
      new THREE.MeshStandardMaterial({ map: signBoardTex, roughness: 0.4 }),
    );
    bumpFracs.forEach((f) => {
      const idx = Math.floor(Math.max(0.02, Math.min(0.98, f)) * (samples.length - 1));
      const s = samples[idx];
      const bump = new THREE.Mesh(bumpGeo, bumpMat);
      bump.position.copy(s.position).addScaledVector(s.normal, 0.16);
      const basis = new THREE.Matrix4().makeBasis(s.side, s.normal, s.tangent);
      bump.quaternion.setFromRotationMatrix(basis);
      group.add(bump);
      if (isCity) {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 2.3, 6)),
          signPostMat,
        );
        const sign = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.95, 0.72, 0.08)),
          signBoardMat,
        );
        const sx = s.position.x + s.side.x * (roadHalfWidth + 0.85);
        const sz = s.position.z + s.side.z * (roadHalfWidth + 0.85);
        post.position.set(sx, s.position.y + 1.15, sz);
        sign.position.set(sx, s.position.y + 2.2, sz);
        sign.quaternion.setFromRotationMatrix(basis);
        group.add(post, sign);
      }
    });
  }

  // 5. Slalom Cones (6 cones per lane: Player +3.5, Opponent -3.5; out & back through same cones + handbrake U-turn box)
  if (track.archetype === "Slalom Test") {
    const coneGeo = trackGeo(new THREE.ConeGeometry(0.42, 1.25, 12));
    const coneMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42, metalness: 0.05 }),
    );
    const collarGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.31, 0.24, 12));
    const collarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));
    const coneZPositions = [-52, -32, -12, 8, 28, 48];
    const laneCenters = [3.5, -3.5];
    const totalCones = coneZPositions.length * laneCenters.length;
    const cones = new THREE.InstancedMesh(coneGeo, coneMat, totalCones);
    const collars = new THREE.InstancedMesh(collarGeo, collarMat, totalCones);
    const m = new THREE.Matrix4();
    const tmpQuat = new THREE.Quaternion();
    let idx = 0;

    for (const laneCenter of laneCenters) {
      for (const coneZ of coneZPositions) {
        tmpQuat.identity();
        m.compose(
          new THREE.Vector3(laneCenter, 0.08 + 0.64, coneZ),
          tmpQuat,
          new THREE.Vector3(1, 1, 1),
        );
        cones.setMatrixAt(idx, m);
        m.compose(
          new THREE.Vector3(laneCenter, 0.08 + 0.7, coneZ),
          tmpQuat,
          new THREE.Vector3(1, 1, 1),
        );
        collars.setMatrixAt(idx, m);
        idx++;
      }
    }
    cones.instanceMatrix.needsUpdate = true;
    collars.instanceMatrix.needsUpdate = true;
    cones.computeBoundingSphere();
    collars.computeBoundingSphere();
    group.add(cones, collars);

    // Painted handbrake turnaround box & skidpad arcs at far end (z = +64 .. +76)
    const turnLineMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    const turnStopLine = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(roadHalfWidth * 1.9, 0.04, 0.6)),
      turnLineMat,
    );
    turnStopLine.position.set(0, 0.105, 62);
    const turnEndLine = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(roadHalfWidth * 1.9, 0.04, 0.6)),
      turnLineMat,
    );
    turnEndLine.position.set(0, 0.105, 76);
    group.add(turnStopLine, turnEndLine);

    const ringGeo = trackGeo(new THREE.RingGeometry(1.5, 2.0, 24, 1, 0, Math.PI));
    for (const laneCenter of laneCenters) {
      const arc = new THREE.Mesh(ringGeo, turnLineMat);
      arc.rotation.x = -Math.PI / 2;
      arc.position.set(laneCenter, 0.108, 69);
      group.add(arc);
    }
  }

  // 6. Rich Environment Scenery (Buildings, Pit Garages, Control Tower, Light Poles, Billboards, Trees)
  const rand = mulberry32(track.id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 17));

  const isAirport = track.archetype === "Slalom Test";
  const isUrban = track.archetype === "City Streets" || track.archetype === "Tokyo Loop";
  const isCircuitOrDrag =
    track.category === "Drag" ||
    track.category === "Circuit" ||
    track.archetype === "Karting Circuit" ||
    track.archetype === "Test Bowl" ||
    track.archetype === "G-Force Test";

  // Lamp bulb material dynamically brightens at sunset/night
  const streetLampMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const windowGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: track.archetype === "Tokyo Loop" ? 0x38bdf8 : 0xfde68a,
    }),
  );

  if (isAirport) {
    // Airport Runway Apron, Markings, Control Tower, Aircraft Hangar & Windsock
    const tarmacMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.85, metalness: 0.05 }),
    );
    const tarmacApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(108, 0.14, 212)), tarmacMat);
    tarmacApron.position.set(0, 0.01, 0);
    tarmacApron.receiveShadow = true;
    group.add(tarmacApron);

    const stripeWhiteMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
    // Runway centerline dashes & threshold piano keys
    for (let d = -82; d <= 86; d += 12) {
      const dash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.03, 5.4)), stripeWhiteMat);
      dash.position.set(0, 0.095, d);
      group.add(dash);
    }
    for (let k = -26; k <= 26; k += 4.2) {
      const key = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.03, 8.5)), stripeWhiteMat);
      key.position.set(k, 0.09, -92);
      group.add(key);
    }

    const metalWallMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 }),
    );
    const hangarRoofMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.45 }),
    );
    const accentAmberMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }),
    );

    // Airport Control Tower
    const towerBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.5, 19, 7.5)), metalWallMat);
    towerBase.position.set(-28, 9.5, 12);
    towerBase.castShadow = true;
    const towerCab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(11.5, 3.6, 11.5)),
      windowGlowMat,
    );
    towerCab.position.set(-28, 20.4, 12);
    const towerRoof = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(12.8, 0.8, 12.8)),
      accentAmberMat,
    );
    towerRoof.position.set(-28, 22.6, 12);
    const antenna = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.12, 0.18, 6.5, 6)),
      metalWallMat,
    );
    antenna.position.set(-28, 26, 12);
    group.add(towerBase, towerCab, towerRoof, antenna);

    // Wide Aircraft Hangar
    const hangarBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 10, 38)), metalWallMat);
    hangarBody.position.set(40, 5, -18);
    hangarBody.castShadow = true;
    const hangarArch = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(12, 12, 38, 16, 1, false, 0, Math.PI)),
      hangarRoofMat,
    );
    hangarArch.rotation.z = Math.PI / 2;
    hangarArch.rotation.y = Math.PI / 2;
    hangarArch.position.set(40, 10, -18);
    group.add(hangarBody, hangarArch);

    // Windsock mast
    const sockMast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.15, 0.2, 8.5, 8)),
      metalWallMat,
    );
    sockMast.position.set(-22, 4.25, -42);
    const sockCone = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.55, 2.8, 10)),
      accentAmberMat,
    );
    sockCone.rotation.z = -Math.PI / 2.2;
    sockCone.position.set(-20.6, 8.1, -42);
    group.add(sockMast, sockCone);
  } else if (isCity) {
    // REBUILT CITY STREETS: Dense Street-Front Buildings, Sidewalk Trees, Green City Park, Fountain, Crosswalks & Traffic Lights!
    const bldgGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const facadeCanvas = document.createElement("canvas");
    facadeCanvas.width = 128;
    facadeCanvas.height = 256;
    const fCtx = facadeCanvas.getContext("2d");
    if (fCtx) {
      fCtx.fillStyle = "#cbd5e1";
      fCtx.fillRect(0, 0, 128, 256);
      for (let row = 0; row < 16; row++) {
        for (let col = 0; col < 8; col++) {
          fCtx.fillStyle =
            row >= 14 ? "#fef3c7" : (row * 7 + col * 3) % 5 === 0 ? "#fde68a" : "#334155";
          fCtx.fillRect(col * 16 + 3, row * 16 + 3, 10, 11);
        }
      }
    }
    const facadeTex = trackTex(new THREE.CanvasTexture(facadeCanvas));
    facadeTex.colorSpace = THREE.SRGBColorSpace;
    facadeTex.anisotropy = 4;
    const bldgMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: facadeTex,
        roughness: 0.58,
        metalness: 0.22,
      }),
    );
    const awningMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65, metalness: 0.1 }),
    );
    const bldgCount = 136;
    const buildings = new THREE.InstancedMesh(bldgGeo, bldgMat, bldgCount);
    const roofCaps = new THREE.InstancedMesh(bldgGeo, windowGlowMat, bldgCount);
    const shopAwnings = new THREE.InstancedMesh(bldgGeo, awningMat, bldgCount);
    const dummy = new THREE.Object3D();
    let placed = 0;
    const paletteHues = [0x9ca3af, 0xb8a38c, 0xa87c65, 0x8697a8, 0x94a3b8, 0xc7bba9, 0x718096];

    // Cross-streets & zebra crosswalks at the 90-degree intersections
    const crossMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: palette.roadColor,
        roughness: palette.roadRoughness,
        metalness: palette.roadMetalness,
      }),
    );
    const zebraMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf1f5f9 }));
    const signalPoleMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 }),
    );
    const redSigMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    const greenSigMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x10b981 }));
    [0.24, 0.51, 0.76].forEach((f, idx) => {
      const s = samples[Math.floor(f * (samples.length - 1))];
      const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 0.06, 9.2)), crossMat);
      cross.position.set(s.position.x, 0.055, s.position.z);
      const yaw = Math.atan2(s.tangent.x, s.tangent.z);
      cross.rotation.y = yaw;
      cross.receiveShadow = true;
      group.add(cross);
      // Zebra crosswalk stripes across main road
      for (let z = -3.6; z <= 3.6; z += 1.2) {
        const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.02, 2.2)), zebraMat);
        stripe.position.copy(s.position).addScaledVector(s.side, z).addScaledVector(s.tangent, 5.2);
        stripe.position.y = 0.095;
        stripe.rotation.y = yaw;
        group.add(stripe);
      }
      // Traffic signal mast at corner
      const mastGroup = new THREE.Group();
      mastGroup.position
        .copy(s.position)
        .addScaledVector(s.side, roadHalfWidth + 1.2)
        .addScaledVector(s.tangent, -5.0);
      mastGroup.rotation.y = yaw;
      const post = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 5.2, 6)),
        signalPoleMat,
      );
      post.position.y = 2.6;
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.14, 0.14)), signalPoleMat);
      arm.position.set(-1.5, 5.0, 0);
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 1.05, 0.36)), signalPoleMat);
      box.position.set(-2.6, 4.7, 0);
      const lightBulb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.13, 8, 8)),
        idx === 1 ? greenSigMat : redSigMat,
      );
      lightBulb.position.set(-2.6, idx === 1 ? 4.4 : 5.0, -0.18);
      mastGroup.add(post, arm, box, lightBulb);
      group.add(mastGroup);
    });

    // Green City Park beside Phase 3 straight (x: 52..128, z: -48..-96)
    const parkGrassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b8c3e, roughness: 0.92 }),
    );
    const parkPathMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.85 }),
    );
    const waterMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.25 }),
    );
    const parkLawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(74, 0.18, 44)), parkGrassMat);
    parkLawn.position.set(90, 0.04, -67);
    parkLawn.receiveShadow = true;
    const parkPath1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(70, 0.21, 3.2)), parkPathMat);
    parkPath1.position.set(90, 0.05, -67);
    const parkPath2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.21, 40)), parkPathMat);
    parkPath2.position.set(90, 0.05, -67);
    const fountainRim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.2, 5.5, 0.75, 20)),
      parkPathMat,
    );
    fountainRim.position.set(90, 0.38, -67);
    const fountainWater = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.5, 4.5, 0.6, 20)),
      waterMat,
    );
    fountainWater.position.set(90, 0.52, -67);
    group.add(parkLawn, parkPath1, parkPath2, fountainRim, fountainWater);

    // Leafy Deciduous City & Park Trees (sidewalk tree planters + green park canopy)
    const cityTreeCount = 54;
    const treeTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 2.2, 6));
    const treeTrunkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.9 }),
    );
    const crownGeo = trackGeo(new THREE.IcosahedronGeometry(1.45, 1));
    const crownMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, flatShading: true }),
    );
    const cTrunks = new THREE.InstancedMesh(treeTrunkGeo, treeTrunkMat, cityTreeCount);
    const cCrowns = new THREE.InstancedMesh(crownGeo, crownMat, cityTreeCount);
    let tIdx = 0;
    for (let i = 0; i < cityTreeCount; i++) {
      let tx = 0;
      let tz = 0;
      if (i < 22) {
        tx = 58 + ((i * 19) % 64);
        tz = -50 - ((i * 11) % 34);
        if (Math.hypot(tx - 90, tz + 67) < 7.5) tx += 10;
      } else {
        const s = visualSamples[Math.floor(((i - 22) / 32) * (visualSamples.length - 1))];
        const sideSign = i % 2 === 0 ? 1 : -1;
        tx = s.position.x + s.side.x * sideSign * (roadHalfWidth + 2.9);
        tz = s.position.z + s.side.z * sideSign * (roadHalfWidth + 2.9);
      }
      const sc = 0.85 + (i % 4) * 0.14;
      dummy.position.set(tx, 1.1 * sc, tz);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      cTrunks.setMatrixAt(tIdx, dummy.matrix);
      dummy.position.set(tx, 2.8 * sc, tz);
      dummy.scale.set(sc * 1.1, sc * 0.95, sc * 1.1);
      dummy.updateMatrix();
      cCrowns.setMatrixAt(tIdx, dummy.matrix);
      cCrowns.setColorAt(
        tIdx,
        new THREE.Color(track.surface === "Snow" ? 0x94b8ab : 0x3b8c3f).offsetHSL(
          (rand() - 0.5) * 0.04,
          0,
          (rand() - 0.5) * 0.12,
        ),
      );
      tIdx++;
    }
    cTrunks.count = tIdx;
    cCrowns.count = tIdx;
    cTrunks.instanceMatrix.needsUpdate = true;
    cCrowns.instanceMatrix.needsUpdate = true;
    if (cCrowns.instanceColor) cCrowns.instanceColor.needsUpdate = true;
    cTrunks.computeBoundingSphere();
    cCrowns.computeBoundingSphere();
    cCrowns.castShadow = true;
    group.add(cTrunks, cCrowns);

    // Street-front buildings right behind the sidewalks + background city skyline blocks
    const isClearCitySpot = (bx: number, bz: number, minDist: number) => {
      if (bx > 50 && bx < 130 && bz < -42 && bz > -92) return false; // keep City Park clear
      for (let s = 0; s < visualSamples.length; s += 2) {
        const sp = visualSamples[s].position;
        if ((bx - sp.x) ** 2 + (bz - sp.z) ** 2 < minDist * minDist) return false;
      }
      return true;
    };
    for (let sIdx = 4; sIdx < visualSamples.length - 4 && placed < bldgCount; sIdx += 5) {
      const s = visualSamples[sIdx];
      for (const sideSign of [1, -1] as const) {
        if (placed >= bldgCount) break;
        const bw = 9 + rand() * 5;
        const bd = 8 + rand() * 5;
        const bh = 10 + rand() * 18;
        const lat = roadHalfWidth + 4.4 + bd * 0.52;
        const bx = s.position.x + s.side.x * sideSign * lat;
        const bz = s.position.z + s.side.z * sideSign * lat;
        if (!isClearCitySpot(bx, bz, roadHalfWidth + 4.2 + Math.max(bw, bd) * 0.35)) continue;
        const yaw = Math.atan2(s.tangent.x, s.tangent.z);
        dummy.position.set(bx, bh * 0.5, bz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(bd, bh, bw);
        dummy.updateMatrix();
        buildings.setMatrixAt(placed, dummy.matrix);
        buildings.setColorAt(placed, new THREE.Color(paletteHues[placed % paletteHues.length]));
        dummy.position.set(bx, bh - 0.35, bz);
        dummy.scale.set(bd + 0.3, 0.55, bw + 0.3);
        dummy.updateMatrix();
        roofCaps.setMatrixAt(placed, dummy.matrix);
        dummy.position.set(
          bx - s.side.x * sideSign * (bd * 0.45),
          3.4,
          bz - s.side.z * sideSign * (bd * 0.45),
        );
        dummy.scale.set(1.2, 0.35, bw * 0.78);
        dummy.updateMatrix();
        shopAwnings.setMatrixAt(placed, dummy.matrix);
        placed++;
      }
    }
    // Background city towers
    let bgAttempts = 0;
    while (placed < bldgCount && bgAttempts < 420) {
      bgAttempts++;
      const ref = visualSamples[Math.floor(rand() * visualSamples.length)];
      const sideSign = rand() > 0.5 ? 1 : -1;
      const bw = 11 + rand() * 9;
      const bd = 11 + rand() * 9;
      const bh = 22 + rand() * 34;
      const lat = 28 + rand() * 55;
      const bx = ref.position.x + ref.side.x * sideSign * lat;
      const bz = ref.position.z + ref.side.z * sideSign * lat;
      if (!isClearCitySpot(bx, bz, 22)) continue;
      dummy.position.set(bx, bh * 0.5, bz);
      dummy.rotation.set(0, rand() * 0.4, 0);
      dummy.scale.set(bw, bh, bd);
      dummy.updateMatrix();
      buildings.setMatrixAt(placed, dummy.matrix);
      buildings.setColorAt(placed, new THREE.Color(paletteHues[placed % paletteHues.length]));
      dummy.position.set(bx, bh - 0.45, bz);
      dummy.scale.set(bw + 0.25, 0.7, bd + 0.25);
      dummy.updateMatrix();
      roofCaps.setMatrixAt(placed, dummy.matrix);
      dummy.position.set(bx, 0.1, bz);
      dummy.scale.set(0.01, 0.01, 0.01);
      dummy.updateMatrix();
      shopAwnings.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    buildings.count = placed;
    roofCaps.count = placed;
    shopAwnings.count = placed;
    buildings.instanceMatrix.needsUpdate = true;
    if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
    roofCaps.instanceMatrix.needsUpdate = true;
    shopAwnings.instanceMatrix.needsUpdate = true;
    buildings.computeBoundingSphere();
    roofCaps.computeBoundingSphere();
    shopAwnings.computeBoundingSphere();
    buildings.castShadow = true;
    buildings.receiveShadow = true;
    group.add(buildings, roofCaps, shopAwnings);
  } else if (isIndoor) {
    // INDOOR MOTORSPORT HALL for Twisty Road (open overhead center so ceiling view sees everything cleanly!)
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.35 }),
    );
    const stripeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.2 }),
    );
    const steelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.75 }),
    );
    const hallHalfX = 88;
    const hallHalfZ = 66;
    const wallH = 19;
    // 4 Perimeter Walls
    const wallSpecs: [number, number, number, number][] = [
      [0, -hallHalfZ, hallHalfX * 2, 1.6],
      [0, hallHalfZ, hallHalfX * 2, 1.6],
      [-hallHalfX, 0, 1.6, hallHalfZ * 2],
      [hallHalfX, 0, 1.6, hallHalfZ * 2],
    ];
    wallSpecs.forEach(([wx, wz, sx, sz]) => {
      const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sx, wallH, sz)), wallMat);
      wall.position.set(wx, wallH * 0.5, wz);
      wall.receiveShadow = true;
      const band = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(sx + 0.2, 0.7, sz + 0.2)),
        stripeMat,
      );
      band.position.set(wx, 3.2, wz);
      group.add(wall, band);
    });
    // Structural steel wall columns + cantilevered perimeter roof-edge trusses + arena floodlights (never occluding center!)
    const colGeo = trackGeo(new THREE.BoxGeometry(1.4, wallH, 1.8));
    const trussGeo = trackGeo(new THREE.BoxGeometry(1.0, 1.1, 10));
    const lightPodGeo = trackGeo(new THREE.BoxGeometry(1.6, 0.35, 0.8));
    for (let x = -72; x <= 72; x += 24) {
      for (const zSign of [1, -1] as const) {
        const col = new THREE.Mesh(colGeo, steelMat);
        col.position.set(x, wallH * 0.5, zSign * (hallHalfZ - 0.8));
        const truss = new THREE.Mesh(trussGeo, steelMat);
        truss.position.set(x, wallH - 1.0, zSign * (hallHalfZ - 5.2));
        const lamp = new THREE.Mesh(lightPodGeo, streetLampMat);
        lamp.position.set(x, wallH - 1.6, zSign * (hallHalfZ - 8.5));
        group.add(col, truss, lamp);
      }
    }
    // Red-white indoor safety barrier blocks & black tire stacks along tight turns
    const barrierGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.88, 0.65));
    const barrierMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }),
    );
    const tireGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 12));
    const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 }));
    const bCount = 96;
    const barriers = new THREE.InstancedMesh(barrierGeo, barrierMat, bCount);
    const tires = new THREE.InstancedMesh(tireGeo, tireMat, 48);
    const dummy = new THREE.Object3D();
    let bPlaced = 0;
    let tPlaced = 0;
    for (let i = 4; i < samples.length - 4; i += 4) {
      const s = samples[i];
      if (bPlaced < bCount && Math.abs(s.signedCurvature) > 0.015) {
        const outerSign = s.signedCurvature > 0 ? -1 : 1;
        const bx = s.position.x + s.side.x * outerSign * (roadHalfWidth + 1.35);
        const bz = s.position.z + s.side.z * outerSign * (roadHalfWidth + 1.35);
        dummy.position.set(bx, 0.44, bz);
        dummy.rotation.set(0, Math.atan2(s.tangent.x, s.tangent.z) + Math.PI / 2, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        barriers.setMatrixAt(bPlaced, dummy.matrix);
        barriers.setColorAt(bPlaced, new THREE.Color(bPlaced % 2 === 0 ? 0xdc2626 : 0xf8fafc));
        bPlaced++;
        if (tPlaced < 48 && i % 8 === 0) {
          dummy.position.set(
            s.position.x - s.side.x * outerSign * (roadHalfWidth + 1.25),
            0.45,
            s.position.z - s.side.z * outerSign * (roadHalfWidth + 1.25),
          );
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          tires.setMatrixAt(tPlaced, dummy.matrix);
          tPlaced++;
        }
      }
    }
    barriers.count = bPlaced;
    tires.count = tPlaced;
    barriers.instanceMatrix.needsUpdate = true;
    if (barriers.instanceColor) barriers.instanceColor.needsUpdate = true;
    tires.instanceMatrix.needsUpdate = true;
    barriers.computeBoundingSphere();
    tires.computeBoundingSphere();
    group.add(barriers, tires);
  } else if (isUrban) {
    // Tokyo Loop Urban Skyline
    const bldgGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const bldgMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x84939d, roughness: 0.5, metalness: 0.38 }),
    );
    const facadeCanvas = document.createElement("canvas");
    facadeCanvas.width = 128;
    facadeCanvas.height = 256;
    const facadeCtx = facadeCanvas.getContext("2d");
    if (facadeCtx) {
      facadeCtx.fillStyle = "#8b9299";
      facadeCtx.fillRect(0, 0, 128, 256);
      for (let row = 0; row < 16; row++)
        for (let col = 0; col < 8; col++) {
          facadeCtx.fillStyle = (row * 7 + col * 3) % 5 === 0 ? "#ead7a0" : "#384b58";
          facadeCtx.fillRect(col * 16 + 3, row * 16 + 3, 10, 11);
        }
    }
    const facadeTexture = trackTex(new THREE.CanvasTexture(facadeCanvas));
    facadeTexture.colorSpace = THREE.SRGBColorSpace;
    facadeTexture.anisotropy = 4;
    bldgMat.map = facadeTexture;
    const bldgCount = 64;
    const buildings = new THREE.InstancedMesh(bldgGeo, bldgMat, bldgCount);
    const roofStrips = new THREE.InstancedMesh(bldgGeo, windowGlowMat, bldgCount);
    const midStrips = new THREE.InstancedMesh(bldgGeo, windowGlowMat, bldgCount);
    const dummy = new THREE.Object3D();
    let placed = 0;
    let attempts = 0;
    while (placed < bldgCount && attempts < 600) {
      attempts++;
      const angle = rand() * Math.PI * 2;
      const radius = 65 + rand() * 130;
      const bx = overviewCenter.x + Math.cos(angle) * radius;
      const bz = overviewCenter.z + Math.sin(angle) * radius;
      const bw = 7 + rand() * 10;
      const bd = 7 + rand() * 10;
      let tooClose = false;
      for (let s = 0; s < samples.length; s += 4) {
        const sp = samples[s].position;
        if ((bx - sp.x) ** 2 + (bz - sp.z) ** 2 < 65 * 65) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      const bh = 22 + rand() * 44;
      dummy.position.set(bx, bh * 0.5, bz);
      dummy.rotation.set(0, rand() * 0.4, 0);
      dummy.scale.set(bw, bh, bd);
      dummy.updateMatrix();
      buildings.setMatrixAt(placed, dummy.matrix);
      buildings.setColorAt(
        placed,
        new THREE.Color().setHSL(0.52 + rand() * 0.08, 0.08 + rand() * 0.08, 0.65 + rand() * 0.25),
      );
      dummy.position.set(bx, bh - 0.55, bz);
      dummy.scale.set(bw + 0.18, 0.55, bd + 0.18);
      dummy.updateMatrix();
      roofStrips.setMatrixAt(placed, dummy.matrix);
      dummy.position.set(bx, bh * 0.56, bz);
      dummy.scale.set(bw + 0.14, 0.38, bd + 0.14);
      dummy.updateMatrix();
      midStrips.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    buildings.count = placed;
    roofStrips.count = placed;
    midStrips.count = placed;
    buildings.instanceMatrix.needsUpdate = true;
    if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
    roofStrips.instanceMatrix.needsUpdate = true;
    midStrips.instanceMatrix.needsUpdate = true;
    buildings.computeBoundingSphere();
    roofStrips.computeBoundingSphere();
    midStrips.computeBoundingSphere();
    buildings.castShadow = true;
    buildings.receiveShadow = true;
    group.add(buildings, roofStrips, midStrips);
  } else {
    // Two-tier Alpine Pine Trees + Trackside Boulders + Highway / Desert landmarks
    const treeCount =
      track.archetype === "Desert Highway"
        ? 0
        : track.archetype === "Forest Road" || track.archetype === "Nordic Circle"
          ? 125
          : track.archetype === "Hill Climb" || track.archetype === "Alpine Pass"
            ? 95
            : track.archetype === "Motocross Track"
              ? 60
              : track.archetype === "Autobahn Sprint"
                ? 88
                : 52;
    if (treeCount > 0) {
      const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.38, 2.4, 6));
      const trunkMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x452c1e, roughness: 0.9 }),
      );
      const foliageGeo = trackGeo(new THREE.ConeGeometry(1.85, 4.6, 7));
      const foliageTopGeo = trackGeo(new THREE.ConeGeometry(1.3, 3.6, 7));
      const foliageColor =
        track.surface === "Snow" || track.surface === "Ice" ? 0x4a6f69 : 0x1e5631;
      const foliageMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true }),
      );
      const snowy = track.surface === "Snow" || track.surface === "Ice";
      const snowCaps = new THREE.InstancedMesh(
        trackGeo(new THREE.ConeGeometry(1.3, 1.6, 7)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 })),
        treeCount,
      );
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
      const conesLower = new THREE.InstancedMesh(foliageGeo, foliageMat, treeCount);
      const conesUpper = new THREE.InstancedMesh(foliageTopGeo, foliageMat, treeCount);
      const dummy = new THREE.Object3D();
      let placed = 0;
      let attempts = 0;
      while (placed < treeCount && attempts < 850) {
        attempts++;
        const refSample = visualSamples[Math.floor(rand() * visualSamples.length)];
        const sideSign = rand() > 0.5 ? 1 : -1;
        const lateral = (35 + rand() * 38) * sideSign;
        const tx = refSample.position.x + refSample.side.x * lateral + (rand() - 0.5) * 10;
        const tz = refSample.position.z + refSample.side.z * lateral + (rand() - 0.5) * 10;
        let tooClose = false;
        for (let s = 0; s < visualSamples.length; s += 3) {
          const sp = visualSamples[s].position;
          if ((tx - sp.x) ** 2 + (tz - sp.z) ** 2 < (isHighway ? 30 : 32) ** 2) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;
        const scale = 0.85 + rand() * 0.65;
        const baseY = refSample.position.y - 0.1;
        dummy.position.set(tx, baseY + 1.2 * scale, tz);
        dummy.rotation.set(0, rand() * Math.PI * 2, 0);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        trunks.setMatrixAt(placed, dummy.matrix);
        dummy.position.set(tx, baseY + 3.6 * scale, tz);
        dummy.updateMatrix();
        conesLower.setMatrixAt(placed, dummy.matrix);
        dummy.position.set(tx, baseY + 5.7 * scale, tz);
        dummy.updateMatrix();
        conesUpper.setMatrixAt(placed, dummy.matrix);
        const tint = new THREE.Color(foliageColor).offsetHSL(
          (rand() - 0.5) * 0.05,
          (rand() - 0.5) * 0.12,
          (rand() - 0.5) * 0.12,
        );
        conesLower.setColorAt(placed, tint);
        conesUpper.setColorAt(placed, tint.clone().offsetHSL(0, 0, 0.04));
        if (snowy) {
          dummy.position.set(tx, baseY + 6.9 * scale, tz);
          dummy.scale.set(scale * 0.62, scale * 0.42, scale * 0.62);
          dummy.updateMatrix();
          snowCaps.setMatrixAt(placed, dummy.matrix);
        }
        placed++;
      }
      snowCaps.count = snowy ? placed : 0;
      snowCaps.instanceMatrix.needsUpdate = true;
      snowCaps.computeBoundingSphere();
      if (snowy) group.add(snowCaps);
      if (conesLower.instanceColor) conesLower.instanceColor.needsUpdate = true;
      if (conesUpper.instanceColor) conesUpper.instanceColor.needsUpdate = true;
      trunks.count = placed;
      conesLower.count = placed;
      conesUpper.count = placed;
      trunks.instanceMatrix.needsUpdate = true;
      conesLower.instanceMatrix.needsUpdate = true;
      conesUpper.instanceMatrix.needsUpdate = true;
      trunks.computeBoundingSphere();
      conesLower.computeBoundingSphere();
      conesUpper.computeBoundingSphere();
      conesLower.castShadow = true;
      conesUpper.castShadow = true;
      group.add(trunks, conesLower, conesUpper);
    }

    // Highway Infrastructure: Overhead Gantry Signs, Overpass Bridges, Leitpfosten, Wind Turbines / Desert Mesas
    if (isHighway) {
      const signTex = trackTex(
        createHighwaySignTexture(
          track.archetype === "Autobahn Sprint"
            ? "A9  MÜNCHEN  ·  NÜRNBERG"
            : "I-15  LAS VEGAS  ·  MOJAVE",
          track.archetype === "Autobahn Sprint"
            ? "RICHTGESCHWINDIGKEIT  ∞"
            : "DESERT EXPRESSWAY  ·  4 LANES",
          track.archetype === "Autobahn Sprint" ? "#0f4c9a" : "#14532d",
        ),
      );
      const signMat = trackMat(
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35, metalness: 0.1 }),
      );
      const bridgeConcreteMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, metalness: 0.08 }),
      );
      [0.2, 0.56, 0.84].forEach((frac) => {
        const s = samples[Math.floor(frac * (samples.length - 1))];
        const gantry = new THREE.Group();
        gantry.position.copy(s.position);
        gantry.quaternion.setFromRotationMatrix(
          new THREE.Matrix4().makeBasis(s.side, worldUp, s.tangent),
        );
        const postGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.25, 7.6, 8));
        const pL = new THREE.Mesh(postGeo, gantryMat);
        pL.position.set(roadHalfWidth + 1.1, 3.8, 0);
        const pR = new THREE.Mesh(postGeo, gantryMat);
        pR.position.set(-(roadHalfWidth + 1.1), 3.8, 0);
        const truss = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry((roadHalfWidth + 1.2) * 2, 0.55, 0.55)),
          gantryMat,
        );
        truss.position.set(0, 7.4, 0);
        const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.5, 2.8, 0.24)), signMat);
        board.position.set(1.8, 7.3, 0.32);
        gantry.add(pL, pR, truss, board);
        group.add(gantry);
      });
      // Concrete Highway Overpass Bridges
      [0.37, 0.72].forEach((frac) => {
        const s = samples[Math.floor(frac * (samples.length - 1))];
        const bridge = new THREE.Group();
        bridge.position.copy(s.position).addScaledVector(s.side, -5.5);
        bridge.quaternion.setFromRotationMatrix(
          new THREE.Matrix4().makeBasis(s.side, worldUp, s.tangent),
        );
        const deck = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(58, 1.4, 7.5)),
          bridgeConcreteMat,
        );
        deck.position.set(0, 8.2, 0);
        deck.castShadow = true;
        const pierL = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.4, 8.2, 5.2)),
          bridgeConcreteMat,
        );
        pierL.position.set(22, 4.1, 0);
        const pierR = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.4, 8.2, 5.2)),
          bridgeConcreteMat,
        );
        pierR.position.set(-22, 4.1, 0);
        const pierMid = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.9, 8.2, 4.6)),
          bridgeConcreteMat,
        );
        pierMid.position.set(-5.6, 4.1, 0);
        bridge.add(deck, pierL, pierR, pierMid);
        group.add(bridge);
      });
      // German Autobahn Wind Turbines vs US Desert Mesas & Cacti
      const dummy = new THREE.Object3D();
      if (track.archetype === "Autobahn Sprint") {
        const turbMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.15 }),
        );
        for (let w = 0; w < 6; w++) {
          const ref = visualSamples[Math.floor(((w + 0.5) / 6) * (visualSamples.length - 1))];
          const sideSign = w % 2 === 0 ? 1 : -1;
          const wx = ref.position.x + ref.side.x * sideSign * (55 + (w % 3) * 18);
          const wz = ref.position.z + ref.side.z * sideSign * (55 + (w % 3) * 18);
          const tower = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.65, 1.35, 34, 10)),
            turbMat,
          );
          tower.position.set(wx, 17, wz);
          const hub = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 1.6, 3.2)), turbMat);
          hub.position.set(wx, 34.2, wz);
          group.add(tower, hub);
          for (let b = 0; b < 3; b++) {
            const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 13, 0.22)), turbMat);
            const ang = (b * Math.PI * 2) / 3 + w * 0.4;
            blade.position.set(wx + Math.sin(ang) * 6.5, 34.2 + Math.cos(ang) * 6.5, wz + 1.5);
            blade.rotation.z = -ang;
            group.add(blade);
          }
        }
      } else {
        // Red Sandstone Desert Mesas + Saguaro Cacti
        const mesaMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x9c5533, roughness: 0.94 }),
        );
        const mesas = new THREE.InstancedMesh(
          trackGeo(new THREE.CylinderGeometry(11, 17, 16, 7)),
          mesaMat,
          14,
        );
        for (let mIdx = 0; mIdx < 14; mIdx++) {
          const ref = visualSamples[Math.floor(((mIdx + 0.5) / 14) * (visualSamples.length - 1))];
          const sideSign = mIdx % 2 === 0 ? 1 : -1;
          const lat = (68 + (mIdx % 4) * 26) * sideSign;
          const sc = 0.8 + (mIdx % 3) * 0.45;
          dummy.position.set(
            ref.position.x + ref.side.x * lat,
            7 * sc,
            ref.position.z + ref.side.z * lat,
          );
          dummy.rotation.set(0, mIdx * 0.9, 0);
          dummy.scale.set(sc * 1.25, sc, sc * 0.9);
          dummy.updateMatrix();
          mesas.setMatrixAt(mIdx, dummy.matrix);
        }
        mesas.instanceMatrix.needsUpdate = true;
        mesas.computeBoundingSphere();
        group.add(mesas);
        const cactusMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x3f7a44, roughness: 0.85 }),
        );
        const cacti = new THREE.InstancedMesh(
          trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 4.4, 7)),
          cactusMat,
          48,
        );
        for (let cIdx = 0; cIdx < 48; cIdx++) {
          const ref = visualSamples[Math.floor((cIdx / 48) * (visualSamples.length - 1))];
          const sideSign = cIdx % 2 === 0 ? 1 : -1;
          const lat = sideSign > 0 ? 18 + (cIdx % 5) * 7 : -(26 + (cIdx % 5) * 7);
          const sc = 0.75 + (cIdx % 4) * 0.22;
          dummy.position.set(
            ref.position.x + ref.side.x * lat,
            2.2 * sc,
            ref.position.z + ref.side.z * lat,
          );
          dummy.rotation.set(0, cIdx, 0);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          cacti.setMatrixAt(cIdx, dummy.matrix);
        }
        cacti.instanceMatrix.needsUpdate = true;
        cacti.computeBoundingSphere();
        group.add(cacti);
      }
    }

    // Offroad / Mountain Boulders
    if (
      track.category === "Offroad" ||
      track.archetype === "Forest Road" ||
      track.archetype === "Alpine Pass" ||
      track.archetype === "Desert Highway" ||
      track.archetype === "Nordic Circle"
    ) {
      const rockGeo = trackGeo(new THREE.DodecahedronGeometry(1.4, 0));
      const rockMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: track.archetype === "Desert Highway" ? 0x9a6040 : 0x64748b,
          roughness: 0.92,
          metalness: 0.05,
        }),
      );
      const rockCount = 34;
      const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
      const dummy = new THREE.Object3D();
      let rPlaced = 0;
      let rAttempts = 0;
      while (rPlaced < rockCount && rAttempts < 240) {
        rAttempts++;
        const refSample = visualSamples[Math.floor(rand() * visualSamples.length)];
        const sideSign = rand() > 0.5 ? 1 : -1;
        const lat =
          (isHighway ? (sideSign > 0 ? 14 : 26) + rand() * 24 : 9.5 + rand() * 24) * sideSign;
        const rx = refSample.position.x + refSample.side.x * lat;
        const rz = refSample.position.z + refSample.side.z * lat;
        let close = false;
        for (let s = 0; s < visualSamples.length; s += 8) {
          const sp = visualSamples[s].position;
          if ((rx - sp.x) ** 2 + (rz - sp.z) ** 2 < (isHighway ? 13 : 8.5) ** 2) {
            close = true;
            break;
          }
        }
        if (close) continue;
        const rs = 0.65 + rand() * 1.1;
        dummy.position.set(rx, refSample.position.y + 0.35 * rs, rz);
        dummy.rotation.set(rand(), rand(), rand());
        dummy.scale.set(rs * 1.2, rs * 0.75, rs);
        dummy.updateMatrix();
        rocks.setMatrixAt(rPlaced, dummy.matrix);
        rPlaced++;
      }
      rocks.count = rPlaced;
      rocks.instanceMatrix.needsUpdate = true;
      rocks.computeBoundingSphere();
      group.add(rocks);
    }
  }

  // Trackside Streetlights / Highway Median Lamps / Circuit Floodlights
  if (isCity || isUrban || isCircuitOrDrag || isHighway) {
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, isHighway ? 8.2 : 6.2, 6));
    const poleMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.65 }),
    );
    const armGeo = trackGeo(new THREE.BoxGeometry(isHighway ? 2.6 : 1.8, 0.14, 0.18));
    const bulbGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.16, 0.32));
    const poleCount = isHighway ? 30 : isCity ? 36 : 16;
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, poleCount);
    const arms = new THREE.InstancedMesh(armGeo, poleMat, poleCount);
    const bulbs = new THREE.InstancedMesh(bulbGeo, streetLampMat, poleCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < poleCount; i++) {
      const f = 0.03 + (i / poleCount) * 0.94;
      const s = visualSamples[Math.floor(f * (visualSamples.length - 1))];
      const sideSign = isHighway ? -1 : i % 2 === 0 ? 1 : -1;
      const latDist = isHighway ? roadHalfWidth + 1.15 : roadHalfWidth + 1.8;
      const px = s.position.x + s.side.x * sideSign * latDist;
      const pz = s.position.z + s.side.z * sideSign * latDist;
      const py = s.position.y;
      const poleH = isHighway ? 8.2 : 6.2;
      const yaw = Math.atan2(s.side.x, s.side.z) + (sideSign > 0 ? Math.PI : 0);
      dummy.position.set(px, py + poleH * 0.5, pz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);
      dummy.position.set(
        px - (isHighway ? 0 : s.side.x * sideSign * 0.75),
        py + poleH - 0.1,
        pz - (isHighway ? 0 : s.side.z * sideSign * 0.75),
      );
      dummy.rotation.set(0, Math.atan2(s.tangent.x, s.tangent.z), 0);
      dummy.updateMatrix();
      arms.setMatrixAt(i, dummy.matrix);
      dummy.position.set(
        px - (isHighway ? 0 : s.side.x * sideSign * 1.15),
        py + poleH - 0.25,
        pz - (isHighway ? 0 : s.side.z * sideSign * 1.15),
      );
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
    }
    poles.instanceMatrix.needsUpdate = true;
    arms.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    poles.computeBoundingSphere();
    arms.computeBoundingSphere();
    bulbs.computeBoundingSphere();
    group.add(poles, arms, bulbs);
  }

  // Pit Lane Garages, Race Control Tower & Tiered Grandstands on Circuits & Drag Strips
  if (isCircuitOrDrag && !isHighway) {
    const standMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.25 }),
    );
    const tierMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75, metalness: 0.15 }),
    );
    const roofMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.28 }),
    );
    const garageDoorMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.4 }),
    );

    const standGeo = trackGeo(new THREE.BoxGeometry(18, 2.2, 6.2));
    const tier1Geo = trackGeo(new THREE.BoxGeometry(17.6, 1.4, 4.4));
    const tier2Geo = trackGeo(new THREE.BoxGeometry(17.6, 1.4, 2.4));
    const roofGeo = trackGeo(new THREE.BoxGeometry(18.6, 0.45, 7.2));

    const standIdxs = [
      Math.floor(samples.length * 0.09),
      Math.floor(samples.length * 0.22),
      Math.floor(samples.length * 0.82),
    ];
    standIdxs.forEach((idx, i) => {
      const s = samples[idx];
      const stand = new THREE.Group();
      const sideSign = i % 2 === 0 ? 1 : -1;
      stand.position.copy(s.position).addScaledVector(s.side, sideSign * (roadHalfWidth + 8.5));
      const basis = new THREE.Matrix4().makeBasis(s.side, worldUp, s.tangent);
      stand.quaternion.setFromRotationMatrix(basis);
      if (sideSign < 0) stand.rotateY(Math.PI);
      stand.rotateY(Math.PI / 2);

      const base = new THREE.Mesh(standGeo, standMat);
      base.position.y = 1.1;
      const t1 = new THREE.Mesh(tier1Geo, tierMat);
      t1.position.set(0, 2.8, 0.7);
      const t2 = new THREE.Mesh(tier2Geo, tierMat);
      t2.position.set(0, 4.1, 1.6);
      const canopy = new THREE.Mesh(roofGeo, roofMat);
      canopy.position.y = 5.4;
      stand.add(base, t1, t2, canopy);
      group.add(stand);
    });

    // Race Control Tower + Pit Garage Complex opposite the start straight
    const towerSample = samples[Math.floor(samples.length * 0.05)];
    const complex = new THREE.Group();
    complex.position
      .copy(towerSample.position)
      .addScaledVector(towerSample.side, -(roadHalfWidth + 11.5));
    const cBasis = new THREE.Matrix4().makeBasis(towerSample.side, worldUp, towerSample.tangent);
    complex.quaternion.setFromRotationMatrix(cBasis);

    const pitBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8, 3.8, 22)), standMat);
    pitBox.position.set(0, 1.9, 0);
    pitBox.castShadow = true;
    complex.add(pitBox);

    // 4 Pit Garage shutter doors facing track
    for (let g = 0; g < 4; g++) {
      const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 2.6, 3.8)), garageDoorMat);
      door.position.set(4.05, 1.3, -7.5 + g * 5);
      complex.add(door);
    }

    // Tall Race Control Tower
    const towerCore = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 12, 5.5)), standMat);
    towerCore.position.set(-1.5, 6.0, -14);
    towerCore.castShadow = true;
    const towerDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 2.2, 7.2)), windowGlowMat);
    towerDeck.position.set(-1.5, 11.2, -14);
    const towerCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 0.5, 7.8)), roofMat);
    towerCap.position.set(-1.5, 12.5, -14);
    complex.add(towerCore, towerDeck, towerCap);
    group.add(complex);
  }

  // Sponsor Billboards along track
  const billboardTex = trackTex(createBillboardTexture("TOP DRIVERS", "#F59E0B"));
  const billboardMat = trackMat(
    new THREE.MeshStandardMaterial({ map: billboardTex, roughness: 0.45, metalness: 0.1 }),
  );
  const boardGeo = trackGeo(new THREE.BoxGeometry(7.2, 2.6, 0.3));
  const boardPostGeo = trackGeo(new THREE.BoxGeometry(0.25, 2.8, 0.25));
  const boardPostMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }),
  );

  [0.16, 0.48, 0.78].forEach((frac, i) => {
    const s = samples[Math.floor(frac * (samples.length - 1))];
    const sideSign = i % 2 === 0 ? -1 : 1;
    const bGroup = new THREE.Group();
    bGroup.position.copy(s.position).addScaledVector(s.side, sideSign * (roadHalfWidth + 4.4));
    const basis = new THREE.Matrix4().makeBasis(s.side, worldUp, s.tangent);
    bGroup.quaternion.setFromRotationMatrix(basis);
    bGroup.rotateY(sideSign > 0 ? -Math.PI / 2.6 : Math.PI / 2.6);

    const p1 = new THREE.Mesh(boardPostGeo, boardPostMat);
    p1.position.set(-2.4, 1.4, 0);
    const p2 = new THREE.Mesh(boardPostGeo, boardPostMat);
    p2.position.set(2.4, 1.4, 0);
    const panel = new THREE.Mesh(boardGeo, billboardMat);
    panel.position.set(0, 2.7, 0);
    bGroup.add(p1, p2, panel);
    group.add(bGroup);
  });
  // Trackside Braking / Distance Marker Boards
  if (isCircuitOrDrag || track.archetype === "Twisty Road" || track.archetype === "Tokyo Loop") {
    const markerSpecs: [number, string][] =
      track.category === "Drag"
        ? [
            [0.25, "100M"],
            [0.5, "200M"],
            [0.75, "300M"],
          ]
        : [
            [0.32, "150M"],
            [0.64, "100M"],
            [0.88, "50M"],
          ];
    const mBoardGeo = trackGeo(new THREE.BoxGeometry(1.5, 1.1, 0.14));
    const mPostGeo = trackGeo(new THREE.BoxGeometry(0.12, 1.3, 0.12));
    markerSpecs.forEach(([frac, label], idx) => {
      const s = samples[Math.floor(frac * (samples.length - 1))];
      const sideSign = idx % 2 === 0 ? 1 : -1;
      const mTex = trackTex(createDistanceBoardTexture(label));
      const mMat = trackMat(new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.45 }));
      const mGroup = new THREE.Group();
      mGroup.position.copy(s.position).addScaledVector(s.side, sideSign * (roadHalfWidth + 1.85));
      const basis = new THREE.Matrix4().makeBasis(s.side, worldUp, s.tangent);
      mGroup.quaternion.setFromRotationMatrix(basis);
      const post = new THREE.Mesh(mPostGeo, boardPostMat);
      post.position.set(0, 0.65, 0);
      const board = new THREE.Mesh(mBoardGeo, mMat);
      board.position.set(0, 1.45, 0);
      mGroup.add(post, board);
      group.add(mGroup);
    });
  }

  // 7. Dynamic Weather Particles
  let weather: WeatherSystem | null = null;
  if (
    track.surface === "Wet Asphalt" ||
    track.surface === "Snow" ||
    track.surface === "Gravel" ||
    track.surface === "Mud"
  ) {
    const kind: WeatherSystem["kind"] =
      track.surface === "Wet Asphalt" ? "rain" : track.surface === "Snow" ? "snow" : "dust";

    const pCount = 160;
    const pPos = new Float32Array(pCount * 3);
    const velocities = new Float32Array(pCount);

    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (rand() - 0.5) * 90;
      pPos[i * 3 + 1] = 1 + rand() * 24;
      pPos[i * 3 + 2] = (rand() - 0.5) * 90;
      velocities[i] =
        kind === "rain" ? 24 + rand() * 10 : kind === "snow" ? 4 + rand() * 3 : 1.5 + rand() * 1.5;
    }

    const pGeo = trackGeo(new THREE.BufferGeometry());
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const pMat = trackMat(
      new THREE.PointsMaterial({
        color: kind === "rain" ? 0x7dd3fc : kind === "snow" ? 0xf8fafc : 0xd6b88d,
        size: kind === "rain" ? 0.32 : kind === "snow" ? 0.45 : 0.4,
        transparent: true,
        opacity: kind === "dust" ? 0.4 : 0.72,
        depthWrite: false,
      }),
    );
    const pointsMesh = new THREE.Points(pGeo, pMat);
    group.add(pointsMesh);

    weather = {
      points: pointsMesh,
      kind,
      velocities,
      update: (dt: number, anchorX: number, anchorZ: number) => {
        pointsMesh.position.set(anchorX, 0, anchorZ);
        const attr = pGeo.attributes.position as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < pCount; i++) {
          const idx = i * 3 + 1;
          if (kind === "dust") {
            arr[idx] += velocities[i] * dt * 0.4;
            if (arr[idx] > 7) arr[idx] = 0.2;
          } else {
            arr[idx] -= velocities[i] * dt;
            if (arr[idx] < 0.2) arr[idx] = 24;
          }
        }
        attr.needsUpdate = true;
      },
    };
  }

  // 8. Tire Track / Skidmark Ring Buffer
  const MAX_TIRE_MARKS = 520;
  const markGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.025, 1.0));
  const markMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: palette.tireMarkColor,
      transparent: true,
      opacity: palette.tireMarkOpacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const tireMarkMesh = new THREE.InstancedMesh(markGeo, markMat, MAX_TIRE_MARKS);
  tireMarkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tireMarkMesh.count = 0;
  tireMarkMesh.frustumCulled = false;
  group.add(tireMarkMesh);

  let markCursor = 0;
  let markTotalPlaced = 0;
  const _markMatrix = new THREE.Matrix4();
  const _markScale = new THREE.Vector3(1, 1, 1);

  const stampTireMark = (pos: THREE.Vector3, quat: THREE.Quaternion, lengthScale = 1.0) => {
    _markScale.set(1, 1, Math.max(0.45, Math.min(2.6, lengthScale)));
    _markMatrix.compose(pos, quat, _markScale);
    tireMarkMesh.setMatrixAt(markCursor, _markMatrix);
    markCursor = (markCursor + 1) % MAX_TIRE_MARKS;
    if (markTotalPlaced < MAX_TIRE_MARKS) {
      markTotalPlaced++;
      tireMarkMesh.count = markTotalPlaced;
    }
    tireMarkMesh.instanceMatrix.needsUpdate = true;
  };

  const clearTireMarks = () => {
    markCursor = 0;
    markTotalPlaced = 0;
    tireMarkMesh.count = 0;
    tireMarkMesh.instanceMatrix.needsUpdate = true;
  };

  // 9. Rear Wheel Spray Pool
  const MAX_SPRAY = 96;
  const sprayPositions = new Float32Array(MAX_SPRAY * 3);
  const sprayVels = new Float32Array(MAX_SPRAY * 3);
  const sprayAges = new Float32Array(MAX_SPRAY);
  for (let i = 0; i < MAX_SPRAY; i++) {
    sprayAges[i] = 99;
    sprayPositions[i * 3 + 1] = -999;
  }
  const sprayGeo = trackGeo(new THREE.BufferGeometry());
  sprayGeo.setAttribute("position", new THREE.BufferAttribute(sprayPositions, 3));
  const sprayMat = trackMat(
    new THREE.PointsMaterial({
      color: palette.sprayColor,
      size: track.surface === "Mud" || track.surface === "Snow" ? 0.58 : 0.44,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
  sprayPoints.frustumCulled = false;
  group.add(sprayPoints);

  let sprayCursor = 0;
  const emitWheelSpray = (pos: THREE.Vector3, backDir: THREE.Vector3) => {
    const idx = sprayCursor;
    sprayCursor = (sprayCursor + 1) % MAX_SPRAY;
    sprayPositions[idx * 3] = pos.x + (Math.random() - 0.5) * 0.25;
    sprayPositions[idx * 3 + 1] = pos.y + 0.16;
    sprayPositions[idx * 3 + 2] = pos.z + (Math.random() - 0.5) * 0.25;

    sprayVels[idx * 3] = backDir.x * (2.5 + Math.random() * 2.5) + (Math.random() - 0.5) * 1.4;
    sprayVels[idx * 3 + 1] = 1.6 + Math.random() * 2.1;
    sprayVels[idx * 3 + 2] = backDir.z * (2.5 + Math.random() * 2.5) + (Math.random() - 0.5) * 1.4;
    sprayAges[idx] = 0;
  };

  const updateEffects = (dt: number) => {
    let dirty = false;
    for (let i = 0; i < MAX_SPRAY; i++) {
      if (sprayAges[i] > 0.65) {
        if (sprayPositions[i * 3 + 1] > -500) {
          sprayPositions[i * 3 + 1] = -999;
          dirty = true;
        }
        continue;
      }
      sprayAges[i] += dt;
      sprayVels[i * 3 + 1] -= 9.5 * dt;
      sprayPositions[i * 3] += sprayVels[i * 3] * dt;
      sprayPositions[i * 3 + 1] += sprayVels[i * 3 + 1] * dt;
      sprayPositions[i * 3 + 2] += sprayVels[i * 3 + 2] * dt;
      dirty = true;
    }
    if (dirty) {
      (sprayGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  };

  const setTimeOfDay = (mode: TimeOfDay) => {
    drawSkyGradient(skyCanvas, mode, track.surface);
    skyTex.needsUpdate = true;
    streetLampMat.color.setHex(
      mode === "night" ? 0xfef9c3 : mode === "sunset" ? 0xfdba74 : 0xcbd5e1,
    );
    windowGlowMat.color.setHex(
      mode === "night"
        ? track.archetype === "Tokyo Loop"
          ? 0x38bdf8
          : 0xfef08a
        : mode === "sunset"
          ? 0xfdba74
          : 0x94a3b8,
    );
  };

  // Zero-allocation spline sampler
  const _basis = new THREE.Matrix4();
  const sampleAtProgress = (
    progress: number,
    laneOffset: number,
    outPos: THREE.Vector3,
    outQuat: THREE.Quaternion,
    outForward?: THREE.Vector3,
  ) => {
    const clamped = Math.max(0, Math.min(1, progress));
    const fIdx = clamped * (samples.length - 1);
    const idx = Math.floor(fIdx);
    const nextIdx = Math.min(samples.length - 1, idx + 1);
    const frac = fIdx - idx;

    const a = samples[idx];
    const b = samples[nextIdx];

    outPos.lerpVectors(a.position, b.position, frac);

    const tx = a.tangent.x + (b.tangent.x - a.tangent.x) * frac;
    const ty = a.tangent.y + (b.tangent.y - a.tangent.y) * frac;
    const tz = a.tangent.z + (b.tangent.z - a.tangent.z) * frac;
    const tLen = Math.hypot(tx, ty, tz) || 1;

    const nx = a.normal.x + (b.normal.x - a.normal.x) * frac;
    const ny = a.normal.y + (b.normal.y - a.normal.y) * frac;
    const nz = a.normal.z + (b.normal.z - a.normal.z) * frac;
    const nLen = Math.hypot(nx, ny, nz) || 1;

    const sx = a.side.x + (b.side.x - a.side.x) * frac;
    const sy = a.side.y + (b.side.y - a.side.y) * frac;
    const sz = a.side.z + (b.side.z - a.side.z) * frac;
    const sLen = Math.hypot(sx, sy, sz) || 1;

    outPos.x += (sx / sLen) * laneOffset;
    outPos.y += (sy / sLen) * laneOffset + 0.08;
    outPos.z += (sz / sLen) * laneOffset;

    const te = _basis.elements;
    te[0] = sx / sLen;
    te[1] = sy / sLen;
    te[2] = sz / sLen;
    te[3] = 0;
    te[4] = nx / nLen;
    te[5] = ny / nLen;
    te[6] = nz / nLen;
    te[7] = 0;
    te[8] = tx / tLen;
    te[9] = ty / tLen;
    te[10] = tz / tLen;
    te[11] = 0;
    te[12] = 0;
    te[13] = 0;
    te[14] = 0;
    te[15] = 1;

    outQuat.setFromRotationMatrix(_basis);
    if (outForward) {
      outForward.set(tx / tLen, ty / tLen, tz / tLen);
    }
  };

  const getCurvatureAtProgress = (progress: number): number => {
    const clamped = Math.max(0, Math.min(1, progress));
    const fIdx = clamped * (samples.length - 1);
    const idx = Math.floor(fIdx);
    const nextIdx = Math.min(samples.length - 1, idx + 1);
    const frac = fIdx - idx;
    const a = samples[idx].signedCurvature;
    const b = samples[nextIdx].signedCurvature;
    return a + (b - a) * frac;
  };

  const dispose = () => {
    disposableGeos.forEach((g) => g.dispose());
    disposableMats.forEach((m) => m.dispose());
    disposableTexs.forEach((t) => t.dispose());
  };

  return {
    group,
    samples,
    closed,
    totalLength: track.archetype === "Slalom Test" ? 312 : totalLength,
    skyColor: new THREE.Color(palette.skyColor),
    fogColor: new THREE.Color(palette.skyColor),
    overviewCenter,
    overviewRadius,
    weather,
    playerLaneOffset: isHighway ? 5.75 : isIndoor ? 1.85 : 2.2,
    aiLaneOffset: isHighway ? -1.92 : isIndoor ? -1.85 : -2.2,
    isIndoor,
    isHighway,
    sampleAtProgress,
    getCurvatureAtProgress,
    stampTireMark,
    clearTireMarks,
    emitWheelSpray,
    updateEffects,
    setTimeOfDay,
    dispose,
  };
}
