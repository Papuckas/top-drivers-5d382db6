import * as THREE from "three";
import { type ResolvedCarDna, type TireStyle, resolveCarVisualDna } from "./carVisualDna";
import type { CarSpec } from "../../types/game";

export interface CarRig3D {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  wheels: THREE.Group[];
  frontSteerPivots: THREE.Group[];
  markerGroup?: THREE.Group;
  youSprite?: THREE.Sprite;
  dnfBeacon: THREE.Mesh;
  wheelRadius: number;
  rearWheelX: number;
  rearWheelZ: number;
  dna: ResolvedCarDna;
  setSteering: (angleRad: number) => void;
  setBoostFlash: (active: boolean) => void;
  setBraking: (braking: boolean) => void;
  setNightMode: (isNight: boolean) => void;
  dispose: () => void;
}

interface GlassSpec {
  frontBaseZ: number;
  frontBaseY: number;
  frontTopZ: number;
  frontTopY: number;
  rearTopZ: number;
  rearTopY: number;
  rearBaseZ: number;
  rearBaseY: number;
  hasBPillar: boolean;
  rearGlassInward?: number;
}

interface SculptProfile {
  topProfile: [number, number][];
  frontBottomY: number;
  rearBottomY: number;
  sillY: number;
  beltY: number;
  roofY: number;
  bevelSize: number;
  noseTaper: number;
  tailTaper: number;
  tumblehome: number;
  haunchBoost: number;
  waistPinch: number;
  roofCrown: number;
  glass?: GlassSpec;
}

function createYouBadgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 180;
  canvas.height = 92;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 180, 92);
    ctx.beginPath();
    ctx.moveTo(28, 14);
    ctx.lineTo(174, 14);
    ctx.lineTo(164, 62);
    ctx.lineTo(16, 62);
    ctx.closePath();
    ctx.fillStyle = "rgba(8, 12, 19, 0.94)";
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#38BDF8";
    ctx.stroke();

    ctx.fillStyle = "#38BDF8";
    ctx.beginPath();
    ctx.moveTo(28, 14);
    ctx.lineTo(42, 14);
    ctx.lineTo(30, 62);
    ctx.lineTo(16, 62);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#38BDF8";
    ctx.beginPath();
    ctx.moveTo(84, 64);
    ctx.lineTo(108, 64);
    ctx.lineTo(96, 82);
    ctx.closePath();
    ctx.fill();

    ctx.font = '800 32px "Barlow Condensed", "Inter", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#F8FAFC";
    ctx.fillText("TY", 102, 39);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 128, 256);
    ctx.save();
    ctx.translate(64, 128);
    ctx.scale(1, 2.05);
    const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, 56);
    grad.addColorStop(0, "rgba(0, 0, 0, 0.84)");
    grad.addColorStop(0.55, "rgba(0, 0, 0, 0.44)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTireTreadTexture(tireStyle: TireStyle): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = tireStyle === "slick" ? "#9d9d9d" : "#929292";
    ctx.fillRect(0, 0, 128, 128);
    if (tireStyle === "offroad") {
      ctx.fillStyle = "#181818";
      for (let y = 0; y < 128; y += 18) {
        ctx.fillRect(4, y, 48, 10);
        ctx.fillRect(76, y + 8, 48, 10);
        ctx.fillRect(42, y + 4, 44, 7);
      }
    } else if (tireStyle === "all_surface") {
      ctx.strokeStyle = "#222222";
      ctx.lineWidth = 6;
      for (let y = -16; y < 144; y += 18) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(64, y + 14);
        ctx.lineTo(128, y);
        ctx.stroke();
      }
    } else if (tireStyle !== "slick") {
      ctx.strokeStyle = "#2b2b2b";
      ctx.lineWidth = 4;
      for (let y = -16; y < 144; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(64, y + 12);
        ctx.lineTo(128, y);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(tireStyle === "offroad" ? 10 : 8, 1);
  return tex;
}

function createGrilleMeshTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0b0e14";
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = "#222938";
    ctx.lineWidth = 2;
    for (let i = -64; i < 128; i += 10) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 64, 64);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 64, 0);
      ctx.lineTo(i, 64);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  return tex;
}

function subdividePoly(pts: [number, number][], maxSeg = 0.28): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const [z0, y0] = pts[i];
    out.push([z0, y0]);
    if (i < pts.length - 1) {
      const [z1, y1] = pts[i + 1];
      const dist = Math.hypot(z1 - z0, y1 - y0);
      const steps = Math.floor(dist / maxSeg);
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        out.push([z0 + (z1 - z0) * t, y0 + (y1 - y0) * t]);
      }
    }
  }
  return out;
}

function ensureFenderArchClearance(
  rawTop: [number, number][],
  wheelZList: number[],
  minTopOverWheel: number,
  cutR: number,
): [number, number][] {
  const pts = subdividePoly(rawTop, 0.22);
  const guardSpan = cutR * 0.96;
  return pts.map(([z, y]) => {
    let adjustedY = y;
    for (const wz of wheelZList) {
      const dz = Math.abs(z - wz);
      if (dz < guardSpan) {
        // Smooth dome arch minimum over the wheel center so fenders cleanly wrap above cutR
        const arcRatio = Math.sqrt(Math.max(0, 1 - (dz / guardSpan) * (dz / guardSpan)));
        const reqY = minTopOverWheel - (1 - arcRatio) * 0.08;
        if (adjustedY < reqY) {
          adjustedY = reqY;
        }
      }
    }
    return [z, adjustedY];
  });
}

function appendBottomLine(shape: THREE.Shape, z0: number, y0: number, z1: number, y1: number) {
  const dist = Math.hypot(z1 - z0, y1 - y0);
  const steps = Math.max(1, Math.floor(dist / 0.28));
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    shape.lineTo(z0 + (z1 - z0) * t, y0 + (y1 - y0) * t);
  }
}

function createTireLatheGeometry(
  wheelRadius: number,
  wheelWidth: number,
  rimRadius: number,
  isOffroad: boolean,
): THREE.BufferGeometry {
  const hw = wheelWidth * 0.5;
  const shoulderW = hw * (isOffroad ? 0.94 : 0.9);
  const beadR = Math.max(rimRadius * 0.97, rimRadius - 0.01);
  const bulgeX = hw * (isOffroad ? 1.05 : 1.02);
  const midSideR = beadR + (wheelRadius - beadR) * 0.55;
  const shoulderR = wheelRadius * (isOffroad ? 0.985 : 0.978);

  const profile: THREE.Vector2[] = [
    new THREE.Vector2(beadR, -hw * 0.9),
    new THREE.Vector2(midSideR, -bulgeX),
    new THREE.Vector2(shoulderR, -shoulderW),
    new THREE.Vector2(wheelRadius, -hw * 0.56),
    new THREE.Vector2(wheelRadius * 1.002, 0),
    new THREE.Vector2(wheelRadius, hw * 0.56),
    new THREE.Vector2(shoulderR, shoulderW),
    new THREE.Vector2(midSideR, bulgeX),
    new THREE.Vector2(beadR, hw * 0.9),
  ];

  const geo = new THREE.LatheGeometry(profile, 28);
  // LatheGeometry revolves around Y; rotate Z by -90° so wheel axle is along X
  geo.rotateZ(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createRimBarrelGeometry(rimRadius: number, wheelWidth: number): THREE.BufferGeometry {
  const hw = wheelWidth * 0.5;
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(rimRadius * 0.16, -hw * 0.25),
    new THREE.Vector2(rimRadius * 0.34, hw * 0.26),
    new THREE.Vector2(rimRadius * 0.82, hw * 0.28),
    new THREE.Vector2(rimRadius * 0.92, hw * 0.88),
    new THREE.Vector2(rimRadius * 1.01, hw * 0.94),
    new THREE.Vector2(rimRadius * 1.01, hw * 0.78),
    new THREE.Vector2(rimRadius * 0.86, -hw * 0.72),
    new THREE.Vector2(rimRadius * 0.86, -hw * 0.88),
    new THREE.Vector2(rimRadius * 0.16, -hw * 0.25),
  ];
  const geo = new THREE.LatheGeometry(profile, 24);
  geo.rotateZ(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createCarModel3D(car: CarSpec, isPlayer: boolean): CarRig3D {
  const dna = resolveCarVisualDna(car);
  const { silhouette, rqTier, era, brandSign, dimensions } = dna;

  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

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

  let safeColor = car.accentColor || (isPlayer ? "#F59E0B" : "#38BDF8");
  if (!safeColor.startsWith("#")) safeColor = isPlayer ? "#F59E0B" : "#38BDF8";

  const detailCanvas = document.createElement("canvas");
  detailCanvas.width = detailCanvas.height = 128;
  const detailCtx = detailCanvas.getContext("2d");
  if (detailCtx) {
    detailCtx.fillStyle = "#bdbdbd";
    detailCtx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1600; i++) {
      const shade = 160 + ((i * 31) % 60);
      detailCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      detailCtx.fillRect((i * 37) % 128, (i * 61) % 128, 1, 1);
    }
  }
  const paintDetail = trackTex(new THREE.CanvasTexture(detailCanvas));
  paintDetail.wrapS = paintDetail.wrapT = THREE.RepeatWrapping;
  paintDetail.repeat.set(5, 5);

  const grilleTex = trackTex(createGrilleMeshTexture());

  const isBudgetPlain = rqTier === "budget" && era !== "nextgen" && !dna.isHero;
  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(safeColor),
      roughness: isBudgetPlain ? 0.34 : 0.16,
      metalness: isBudgetPlain ? 0.26 : 0.65,
      clearcoat: isBudgetPlain ? 0.55 : 1.0,
      clearcoatRoughness: isBudgetPlain ? 0.22 : 0.06,
      roughnessMap: paintDetail,
      bumpMap: paintDetail,
      bumpScale: 0.0014,
    }),
  );

  const secondaryDarkPaintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(safeColor).multiplyScalar(0.28),
      roughness: 0.22,
      metalness: 0.62,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    }),
  );

  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x11161f, roughness: 0.72, metalness: 0.22 }),
  );
  const grilleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x141923,
      roughness: 0.78,
      metalness: 0.35,
      bumpMap: grilleTex,
      bumpScale: 0.014,
    }),
  );
  const claddingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.88, metalness: 0.08 }),
  );
  const wellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x05070b,
      roughness: 0.96,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );
  const carbonMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x141c2a,
      roughness: 0.3,
      metalness: 0.5,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18,
    }),
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1728,
      roughness: 0.04,
      metalness: 0.9,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.95 }),
  );
  const skidMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa5b4, roughness: 0.42, metalness: 0.8 }),
  );
  const seatMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.85, metalness: 0.1 }),
  );
  const stripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: safeColor.toUpperCase() === "#F8FAFC" ? 0x111827 : 0xf8fafc,
      roughness: 0.26,
      metalness: 0.32,
    }),
  );
  const discMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.26, metalness: 0.88 }),
  );
  const brakeGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff5a1f,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
  );
  const caliperColor =
    rqTier === "budget"
      ? 0x475569
      : brandSign === "ferrari" || brandSign === "porsche"
        ? 0xeab308
        : isPlayer
          ? 0x38bdf8
          : 0xf43f5e;
  const caliperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: caliperColor, roughness: 0.3, metalness: 0.45 }),
  );

  const rimColor =
    dna.rimStyle === "rally_gold_white"
      ? brandSign === "jdm" || /Subaru|Clio|Williams/i.test(car.model)
        ? 0xeab308
        : 0xf1f5f9
      : dna.rimStyle === "forged_elite"
        ? 0x2c3340
        : dna.rimStyle === "beadlock"
          ? 0x1e232b
          : dna.rimStyle === "steel_classic"
            ? 0x94a3b8
            : 0xdbe3ed;
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: rimColor,
      roughness: dna.rimStyle === "steel_classic" ? 0.52 : 0.18,
      metalness: dna.rimStyle === "steel_classic" ? 0.55 : 0.9,
    }),
  );

  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: dna.tireStyle === "slick" ? 0x111318 : 0x14171d,
      roughness: dna.tireStyle === "slick" ? 0.62 : 0.88,
      metalness: 0.05,
    }),
  );
  const tread = trackTex(createTireTreadTexture(dna.tireStyle));
  tireMat.bumpMap = tread;
  tireMat.bumpScale =
    dna.tireStyle === "offroad"
      ? 0.05
      : dna.tireStyle === "all_surface"
        ? 0.026
        : dna.tireStyle === "slick"
          ? 0.002
          : 0.016;

  const headlightMat = trackMat(
    new THREE.MeshBasicMaterial({ color: era === "classic" ? 0xfde68a : 0xfef9c3 }),
  );
  const drlMat = trackMat(new THREE.MeshBasicMaterial({ color: isPlayer ? 0xe0f2fe : 0xfef3c7 }));
  const amberMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  const taillightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x991b1b }));
  const exhaustFlameMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const bodyLen = dimensions.length;
  const bodyW = dimensions.width;
  const wheelRadius = dimensions.wheelRadius;
  const wheelWidth = dimensions.wheelWidth;
  const bodyBaseY = dimensions.clearanceY;
  const hl = bodyLen * 0.5;
  const halfW = bodyW * 0.5;

  const isOpenWheel = silhouette === "open_wheel";
  const frontWheelZ = bodyLen * (dna.wheelCount === 6 ? 0.33 : 0.305);
  const rearWheelZ = dna.wheelCount === 6 ? -bodyLen * 0.365 : -bodyLen * 0.305;
  const midWheelZ = -bodyLen * 0.13;
  const wheelZList =
    dna.wheelCount === 6 ? [rearWheelZ, midWheelZ, frontWheelZ] : [rearWheelZ, frontWheelZ];

  // Radial cutout around every tire guarantees >= 5.2-7.5cm air gap around rubber
  const cutR = wheelRadius + (dna.hasOffroadKit ? 0.072 : 0.052);
  const minArchTopY = wheelRadius + cutR + 0.068;

  // Grounded contact shadow beneath car
  const shadowTex = trackTex(createContactShadowTexture());
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(bodyW * 1.44, bodyLen * 1.2)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.88,
      }),
    ),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.03, 0);
  root.add(shadowPlane);

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rotX = 0,
    rotZ = 0,
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rotX, 0, rotZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    chassisGroup.add(mesh);
    return mesh;
  };

  const addCylinder = (
    rt: number,
    rb: number,
    h: number,
    segs: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rotX = 0,
    rotZ = 0,
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rt, rb, h, segs)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rotX, 0, rotZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    chassisGroup.add(mesh);
    return mesh;
  };

  const isTallBody =
    silhouette === "hero_gwagon" ||
    silhouette === "hero_gwagon_6x6" ||
    silhouette === "hero_hummer" ||
    silhouette === "hero_defender_wrangler" ||
    silhouette === "boxy_offroad" ||
    silhouette === "crossover_suv" ||
    silhouette === "pickup_classic" ||
    silhouette === "trophy_truck";

  // Helper to evaluate smooth sculpted half-width at any (y, z) coordinate
  let activeProfile: SculptProfile | null = null;

  const evalSculptScaleX = (y: number, z: number, p: SculptProfile): number => {
    let scale = 1.0;

    // 1. Nose taper ahead of front axle
    if (z > frontWheelZ) {
      const t = THREE.MathUtils.clamp((z - frontWheelZ) / Math.max(0.25, hl - frontWheelZ), 0, 1);
      scale *= 1 - p.noseTaper * Math.pow(t, 1.65);
    }

    // 2. Tail taper behind rear axle
    if (z < rearWheelZ) {
      const t = THREE.MathUtils.clamp((rearWheelZ - z) / Math.max(0.25, hl + rearWheelZ), 0, 1);
      scale *= 1 - p.tailTaper * Math.pow(t, 1.55);
    }

    // 3. Muscular fender flares around axles
    if (p.haunchBoost > 0 && y < p.beltY + 0.14) {
      const rZone = cutR * 1.35;
      const rearDist = Math.abs(z - rearWheelZ);
      if (rearDist < rZone) {
        const w = Math.cos((rearDist / rZone) * (Math.PI / 2));
        scale += p.haunchBoost * w * w;
      }
      const frontDist = Math.abs(z - frontWheelZ);
      if (frontDist < rZone) {
        const w = Math.cos((frontDist / rZone) * (Math.PI / 2));
        scale += p.haunchBoost * 0.55 * w * w;
      }
    }

    // 4. Mid-body waist sculpt between front and rear wheel arches
    if (p.waistPinch > 0 && z > rearWheelZ + cutR * 0.9 && z < frontWheelZ - cutR * 0.9) {
      const midSpan = frontWheelZ - rearWheelZ - cutR * 1.8;
      if (midSpan > 0.25 && y < p.beltY + 0.05) {
        const u = ((z - (rearWheelZ + cutR * 0.9)) / midSpan) * Math.PI;
        scale -= p.waistPinch * Math.sin(u);
      }
    }

    // 5. Cabin tumblehome (angles A/B/C pillars inward above beltline)
    if (y > p.beltY && p.roofY > p.beltY + 0.08) {
      const t = THREE.MathUtils.clamp((y - p.beltY) / (p.roofY - p.beltY), 0, 1);
      scale *= 1 - p.tumblehome * Math.pow(t, 1.15);
    }

    return scale;
  };

  const applySculptToGeometry = (
    geo: THREE.BufferGeometry,
    p: SculptProfile,
    widthForCrown: number,
  ) => {
    const pos = geo.attributes.position;
    const hw = Math.max(0.3, widthForCrown * 0.5);
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const sx = evalSculptScaleX(vy, vz, p);
      const newX = vx * sx;
      let newY = vy;
      if (p.roofCrown > 0 && vy > p.beltY * 0.85) {
        const xn = THREE.MathUtils.clamp(Math.abs(vx) / hw, 0, 1);
        const hRatio = THREE.MathUtils.clamp(
          (vy - p.beltY * 0.85) / (p.roofY - p.beltY * 0.85),
          0,
          1,
        );
        newY += p.roofCrown * (1 - xn * xn) * (0.4 + 0.6 * hRatio);
      }
      pos.setXYZ(i, newX, newY, vz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };

  const buildFlushGlassPane = (
    z0: number,
    y0: number,
    z1: number,
    y1: number,
    pillarFrac: number,
    p: SculptProfile,
  ) => {
    const segsX = 8;
    const segsY = 4;
    const positions: number[] = [];
    const indices: number[] = [];

    const dz = z1 - z0;
    const dy = y1 - y0;
    const len = Math.max(0.05, Math.hypot(dz, dy));
    // Outward normal in ZY plane facing upward/outward
    let nz = -dy / len;
    let ny = dz / len;
    if (ny < 0) {
      nz = -nz;
      ny = -ny;
    }

    for (let iy = 0; iy <= segsY; iy++) {
      const v = iy / segsY;
      // Leave tiny painted header/cowl margins at top & bottom
      const tv = 0.04 + v * 0.92;
      const z = z0 + dz * tv;
      const y = y0 + dy * tv;
      const spanHalfW = halfW * (1 - pillarFrac) * evalSculptScaleX(y, z, p);
      for (let ix = 0; ix <= segsX; ix++) {
        const u = (ix / segsX) * 2 - 1;
        const x = u * spanHalfW;
        const xn = Math.abs(u);
        const crown = p.roofCrown * (1 - xn * xn) * 0.72;
        positions.push(x, y + ny * 0.015 + crown, z + nz * 0.015);
      }
    }

    for (let iy = 0; iy < segsY; iy++) {
      for (let ix = 0; ix < segsX; ix++) {
        const a = iy * (segsX + 1) + ix;
        const b = a + 1;
        const c = a + (segsX + 1);
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(trackGeo(geo), glassMat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    chassisGroup.add(mesh);
  };

  const buildSideWindows = (p: SculptProfile, g: GlassSpec) => {
    const winBot = p.beltY + 0.035;
    const winTop = p.roofY - 0.052;
    if (winTop <= winBot + 0.08) return;

    const zFrontBot = THREE.MathUtils.lerp(g.frontBaseZ, g.frontTopZ, 0.14) - 0.08;
    const zFrontTop = g.frontTopZ - 0.08;
    const zRearTop = g.rearTopZ + 0.08;
    const zRearBot = THREE.MathUtils.lerp(g.rearBaseZ, g.rearTopZ, 0.14) + 0.08;
    if (zFrontTop <= zRearTop + 0.18 || zFrontBot <= zRearBot + 0.25) return;

    const cols = 10;
    const rows = 3;

    for (const side of [-1, 1]) {
      const positions: number[] = [];
      const indices: number[] = [];

      for (let r = 0; r <= rows; r++) {
        const vr = r / rows;
        const y = THREE.MathUtils.lerp(winBot, winTop, vr);
        const zStart = THREE.MathUtils.lerp(zRearBot, zRearTop, vr);
        const zEnd = THREE.MathUtils.lerp(zFrontBot, zFrontTop, vr);
        for (let c = 0; c <= cols; c++) {
          const uc = c / cols;
          const z = THREE.MathUtils.lerp(zStart, zEnd, uc);
          const x = side * (halfW * evalSculptScaleX(y, z, p) + 0.008);
          positions.push(x, y, z);
        }
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const a = r * (cols + 1) + c;
          const b = a + 1;
          const d = a + (cols + 1);
          const e = d + 1;
          if (side > 0) {
            indices.push(a, d, e, a, e, b);
          } else {
            indices.push(a, e, d, a, b, e);
          }
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(trackGeo(geo), glassMat);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      chassisGroup.add(mesh);

      if (g.hasBPillar) {
        const bZ = (zFrontBot + zRearBot) * 0.5 - 0.02;
        const midY = (winBot + winTop) * 0.5;
        const tiltZ = -p.tumblehome * 0.42 * side;
        const pillarX = side * (halfW * evalSculptScaleX(midY, bZ, p) + 0.011);
        addBox(0.014, winTop - winBot + 0.02, 0.075, pillarX, midY, bZ, trimMat, 0, tiltZ);
      }
    }
  };

  const addOpenTopCockpit = (p: SculptProfile, g: GlassSpec) => {
    const cowlZ = g.frontBaseZ;
    const cowlY = g.frontBaseY;
    const deckZ = Math.min(cowlZ - 0.85, g.rearBaseZ);
    const wsTopZ = cowlZ - 0.34;
    const wsTopY = Math.min(p.roofY - 0.04, cowlY + 0.31);
    const midWsY = (cowlY + wsTopY) * 0.5;
    const midWsZ = (cowlZ + wsTopZ) * 0.5;
    const wsWidth = bodyW * 0.78 * evalSculptScaleX(cowlY, cowlZ, p);

    // Raked open-top windshield + dark A-pillar & header frame
    const wsLen = Math.hypot(cowlZ - wsTopZ, wsTopY - cowlY);
    const wsTilt = -Math.atan2(cowlZ - wsTopZ, Math.max(0.08, wsTopY - cowlY));
    addBox(wsWidth * 0.94, wsLen, 0.036, 0, midWsY + 0.01, midWsZ, glassMat, wsTilt);
    addBox(wsWidth * 0.98, 0.036, 0.05, 0, wsTopY + 0.005, wsTopZ, trimMat, wsTilt);
    for (const side of [-1, 1]) {
      addBox(
        0.042,
        wsLen + 0.02,
        0.052,
        side * (wsWidth * 0.48),
        midWsY + 0.01,
        midWsZ,
        trimMat,
        wsTilt,
      );
    }

    // Recessed dark interior cockpit tub + twin sport bucket seats + roll hoops
    const seatZ = Math.max(deckZ + 0.36, (cowlZ + deckZ) * 0.5 - 0.14);
    const hoopZ = seatZ - 0.19;
    const tubMidZ = (cowlZ + deckZ) * 0.5 - 0.04;
    const tubLen = Math.max(0.68, (cowlZ - deckZ) * 0.72);
    const cabW = bodyW * 0.66 * evalSculptScaleX(p.beltY, tubMidZ, p);
    addBox(cabW, 0.08, tubLen, 0, cowlY - 0.01, tubMidZ, wellMat);

    const seatOffset = Math.min(0.32, cabW * 0.28);
    const hoopMat =
      silhouette === "supercar_wedge" ||
      silhouette === "hypercar_aero" ||
      silhouette === "hero_huracan" ||
      silhouette === "hero_bugatti" ||
      silhouette === "gt_racer"
        ? carbonMat
        : chromeMat;

    for (const side of [-1, 1]) {
      addBox(0.32, 0.32, 0.22, side * seatOffset, cowlY + 0.13, seatZ, seatMat, -0.16);
      addCylinder(0.036, 0.036, 0.28, 10, side * seatOffset, cowlY + 0.22, hoopZ, hoopMat);
      if (
        silhouette === "hero_bugatti" ||
        silhouette === "supercar_wedge" ||
        silhouette === "hypercar_aero" ||
        silhouette === "hero_huracan"
      ) {
        // Sleek sculpted speedster buttress humps behind headrests
        addBox(0.24, 0.12, 0.44, side * seatOffset, cowlY + 0.08, hoopZ - 0.22, paintMat, -0.22);
      }
    }
  };

  const addSculptedBodyProfile = (rawProfile: SculptProfile, mat: THREE.Material = paintMat) => {
    const isCabrio = dna.isOpenTop && Boolean(rawProfile.glass);
    const p: SculptProfile =
      isCabrio && rawProfile.glass
        ? {
            ...rawProfile,
            roofCrown: 0,
            topProfile: rawProfile.topProfile.map(([z, y]): [number, number] => {
              if (
                rawProfile.glass &&
                z < rawProfile.glass.frontBaseZ - 0.02 &&
                z > rawProfile.glass.rearBaseZ + 0.02
              ) {
                const openY = THREE.MathUtils.lerp(
                  rawProfile.glass.rearBaseY,
                  rawProfile.glass.frontBaseY,
                  (z - rawProfile.glass.rearBaseZ) /
                    Math.max(0.1, rawProfile.glass.frontBaseZ - rawProfile.glass.rearBaseZ),
                );
                return [z, Math.min(y, openY + 0.01)];
              }
              return [z, y];
            }),
          }
        : rawProfile;

    activeProfile = p;
    const b = p.bevelSize;
    const safeTop = ensureFenderArchClearance(p.topProfile, wheelZList, minArchTopY + b, cutR + b);

    const sillShapeY = Math.max(bodyBaseY + b + 0.01, p.sillY + b);
    const frontBotShapeY = Math.max(bodyBaseY + b + 0.01, p.frontBottomY + b);
    const rearBotShapeY = Math.max(bodyBaseY + b + 0.01, p.rearBottomY + b);

    const shape = new THREE.Shape();
    shape.moveTo(hl, frontBotShapeY);
    for (const [z, y] of safeTop) {
      shape.lineTo(z, y);
    }
    shape.lineTo(-hl, rearBotShapeY);

    // Trace bottom from rear (-hl) to front (+hl), carving crisp semicircular wheel wells!
    let curZ = -hl;
    let curY = rearBotShapeY;
    const archCutR = cutR + b;

    const sortedWheels = [...wheelZList].sort((a, c) => a - c);
    for (const wz of sortedWheels) {
      const dy = sillShapeY - wheelRadius;
      if (dy < archCutR && dy > -archCutR) {
        const dx = Math.sqrt(archCutR * archCutR - dy * dy);
        const zEnter = Math.max(curZ + 0.04, wz - dx);
        const zExit = Math.min(hl - 0.04, wz + dx);
        if (zExit > zEnter + 0.15) {
          appendBottomLine(shape, curZ, curY, zEnter, sillShapeY);
          const thetaRear = Math.PI - Math.atan2(dy, wz - zEnter);
          const thetaFront = Math.atan2(dy, zExit - wz);
          shape.absarc(wz, wheelRadius, archCutR, thetaRear, thetaFront, true);
          curZ = zExit;
          curY = sillShapeY;
        }
      }
    }

    appendBottomLine(shape, curZ, curY, hl, frontBotShapeY);
    shape.closePath();

    const innerW = Math.max(0.36, bodyW - b * 2);
    const hullGeo = new THREE.ExtrudeGeometry(shape, {
      depth: innerW,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 4,
      curveSegments: 16,
    });
    hullGeo.translate(0, 0, -innerW * 0.5);
    hullGeo.rotateY(-Math.PI / 2);

    applySculptToGeometry(hullGeo, p, bodyW);

    const hullMesh = new THREE.Mesh(trackGeo(hullGeo), mat);
    hullMesh.castShadow = true;
    hullMesh.receiveShadow = true;
    chassisGroup.add(hullMesh);

    if (p.glass) {
      const g = p.glass;
      if (isCabrio) {
        addOpenTopCockpit(p, g);
      } else {
        buildFlushGlassPane(g.frontBaseZ, g.frontBaseY, g.frontTopZ, g.frontTopY, 0.085, p);
        if (Math.abs(g.rearTopZ - g.rearBaseZ) > 0.14) {
          buildFlushGlassPane(
            g.rearTopZ,
            g.rearTopY,
            g.rearBaseZ,
            g.rearBaseY,
            g.rearGlassInward ?? 0.095,
            p,
          );
        } else {
          // Upright rear glass (G-Wagon / Pickup cab / Hummer)
          const midZ = (g.rearTopZ + g.rearBaseZ) * 0.5;
          const midY = (g.rearTopY + g.rearBaseY) * 0.5;
          const wSpan = bodyW * 0.8 * evalSculptScaleX(midY, midZ, p);
          addBox(
            wSpan,
            Math.max(0.18, g.rearTopY - g.rearBaseY - 0.06),
            0.04,
            0,
            midY,
            midZ - 0.01,
            glassMat,
          );
        }
        buildSideWindows(p, g);
      }
    }
  };

  // Safe inner undertray + side rocker skirts strictly between axles (zero tire collision!)
  if (!isOpenWheel) {
    addBox(bodyW * 0.62, 0.075, bodyLen * 0.84, 0, bodyBaseY + 0.04, 0, trimMat);
    const skirtMat = dna.hasOffroadKit ? claddingMat : rqTier === "elite" ? carbonMat : trimMat;
    const sortedW = [...wheelZList].sort((a, c) => a - c);
    for (let i = 0; i < sortedW.length - 1; i++) {
      const spanStart = sortedW[i] + cutR + 0.05;
      const spanEnd = sortedW[i + 1] - cutR - 0.05;
      const spanLen = spanEnd - spanStart;
      if (spanLen > 0.35) {
        const midZ = (spanStart + spanEnd) * 0.5;
        for (const side of [-1, 1]) {
          addBox(0.055, 0.065, spanLen, side * (halfW - 0.015), bodyBaseY + 0.055, midZ, skirtMat);
        }
      }
    }
  }

  let noseHeight = bodyBaseY + 0.44;
  let tailHeight = bodyBaseY + 0.54;
  let roofHeight = bodyBaseY + 1.14;
  let roofZ = -0.15;
  let hoodTopY = bodyBaseY + 0.62;
  let hoodZ = hl * 0.54;

  // =========================================================================
  // 1. SCULPTED SILHOUETTE SHELLS
  // =========================================================================
  switch (silhouette) {
    case "micro_city": {
      const roofY = bodyBaseY + 1.24;
      const beltY = bodyBaseY + 0.72;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.48],
          [hl - 0.14, bodyBaseY + 0.6],
          [hl * 0.44, beltY],
          [hl * 0.14, roofY],
          [-hl * 0.74, roofY],
          [-hl + 0.08, bodyBaseY + 0.68],
          [-hl, bodyBaseY + 0.5],
        ],
        frontBottomY: bodyBaseY + 0.08,
        rearBottomY: bodyBaseY + 0.1,
        sillY: bodyBaseY + 0.06,
        beltY,
        roofY,
        bevelSize: 0.045,
        noseTaper: 0.1,
        tailTaper: 0.06,
        tumblehome: 0.16,
        haunchBoost: 0.01,
        waistPinch: 0,
        roofCrown: 0.024,
        glass: {
          frontBaseZ: hl * 0.44,
          frontBaseY: beltY,
          frontTopZ: hl * 0.14,
          frontTopY: roofY,
          rearTopZ: -hl * 0.74,
          rearTopY: roofY,
          rearBaseZ: -hl + 0.08,
          rearBaseY: bodyBaseY + 0.68,
          hasBPillar: true,
        },
      });
      noseHeight = bodyBaseY + 0.44;
      tailHeight = bodyBaseY + 0.56;
      roofHeight = roofY + 0.02;
      roofZ = -0.22;
      break;
    }

    case "compact_hatch":
    case "hot_hatch":
    case "rally_hatch": {
      const roofY = bodyBaseY + (silhouette === "compact_hatch" ? 1.18 : 1.13);
      const beltY = bodyBaseY + 0.68;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.46],
          [hl - 0.14, bodyBaseY + 0.58],
          [hl * 0.42, beltY],
          [hl * 0.06, roofY],
          [-hl * 0.72, roofY],
          [-hl + 0.08, bodyBaseY + 0.68],
          [-hl, bodyBaseY + 0.48],
        ],
        frontBottomY: bodyBaseY + 0.07,
        rearBottomY: bodyBaseY + 0.1,
        sillY: bodyBaseY + 0.05,
        beltY,
        roofY,
        bevelSize: 0.048,
        noseTaper: 0.11,
        tailTaper: 0.06,
        tumblehome: 0.18,
        haunchBoost: silhouette === "compact_hatch" ? 0.012 : 0.03,
        waistPinch: 0.01,
        roofCrown: 0.026,
        glass: {
          frontBaseZ: hl * 0.42,
          frontBaseY: beltY,
          frontTopZ: hl * 0.06,
          frontTopY: roofY,
          rearTopZ: -hl * 0.72,
          rearTopY: roofY,
          rearBaseZ: -hl + 0.08,
          rearBaseY: bodyBaseY + 0.68,
          hasBPillar: true,
        },
      });
      if (silhouette === "rally_hatch" && !dna.isOpenTop) {
        addBox(0.34, 0.085, 0.4, 0, roofY + 0.055, 0.06, trimMat);
      }
      roofHeight = roofY + 0.025;
      roofZ = -0.28;
      noseHeight = bodyBaseY + 0.42;
      tailHeight = bodyBaseY + 0.54;
      break;
    }

    case "retro_boxy_sedan":
    case "economy_sedan":
    case "sport_sedan":
    case "rally_sedan": {
      const isBoxy = silhouette === "retro_boxy_sedan";
      const beltY = bodyBaseY + (isBoxy ? 0.64 : 0.68);
      const roofY = bodyBaseY + 1.12;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.46],
          [hl - (isBoxy ? 0.07 : 0.15), bodyBaseY + 0.56],
          [hl * 0.35, beltY],
          [hl * (isBoxy ? 0.06 : 0.02), roofY],
          [-hl * 0.46, roofY],
          [-hl * (isBoxy ? 0.7 : 0.76), bodyBaseY + 0.7],
          [-hl, bodyBaseY + 0.64],
          [-hl, bodyBaseY + 0.46],
        ],
        frontBottomY: bodyBaseY + 0.07,
        rearBottomY: bodyBaseY + 0.09,
        sillY: bodyBaseY + 0.05,
        beltY,
        roofY,
        bevelSize: isBoxy ? 0.028 : 0.048,
        noseTaper: isBoxy ? 0.06 : 0.12,
        tailTaper: isBoxy ? 0.04 : 0.08,
        tumblehome: isBoxy ? 0.13 : 0.19,
        haunchBoost: silhouette === "sport_sedan" || silhouette === "rally_sedan" ? 0.028 : 0.008,
        waistPinch: silhouette === "sport_sedan" ? 0.012 : 0,
        roofCrown: isBoxy ? 0.016 : 0.026,
        glass: {
          frontBaseZ: hl * 0.35,
          frontBaseY: beltY,
          frontTopZ: hl * (isBoxy ? 0.06 : 0.02),
          frontTopY: roofY,
          rearTopZ: -hl * 0.46,
          rearTopY: roofY,
          rearBaseZ: -hl * (isBoxy ? 0.7 : 0.76),
          rearBaseY: bodyBaseY + 0.7,
          hasBPillar: true,
        },
      });
      if (silhouette === "rally_sedan" && !dna.isOpenTop) {
        addBox(0.32, 0.085, 0.38, 0, roofY + 0.055, 0.04, trimMat);
      }
      roofHeight = roofY + 0.025;
      roofZ = -0.2;
      noseHeight = bodyBaseY + 0.42;
      tailHeight = bodyBaseY + 0.54;
      break;
    }

    case "fastback_gt":
    case "hero_panamera": {
      const isSportTurismo = silhouette === "hero_panamera" && car.bodyType === "Combi";
      const beltY = bodyBaseY + 0.64;
      const roofY = bodyBaseY + 1.06;
      addSculptedBodyProfile({
        topProfile: isSportTurismo
          ? [
              [hl, bodyBaseY + 0.42],
              [hl - 0.2, bodyBaseY + 0.54],
              [hl * 0.28, beltY],
              [-0.06, roofY],
              [-hl * 0.76, roofY - 0.05],
              [-hl, bodyBaseY + 0.68],
              [-hl, bodyBaseY + 0.46],
            ]
          : [
              [hl, bodyBaseY + 0.42],
              [hl - 0.2, bodyBaseY + 0.54],
              [hl * 0.28, beltY],
              [-0.04, roofY],
              [-hl * 0.54, roofY - 0.06],
              [-hl * 0.88, bodyBaseY + 0.66],
              [-hl, bodyBaseY + 0.6],
              [-hl, bodyBaseY + 0.45],
            ],
        frontBottomY: bodyBaseY + 0.05,
        rearBottomY: bodyBaseY + 0.08,
        sillY: bodyBaseY + 0.04,
        beltY,
        roofY,
        bevelSize: 0.05,
        noseTaper: 0.14,
        tailTaper: 0.09,
        tumblehome: 0.22,
        haunchBoost: 0.045,
        waistPinch: 0.02,
        roofCrown: 0.028,
        glass: isSportTurismo
          ? {
              frontBaseZ: hl * 0.28,
              frontBaseY: beltY,
              frontTopZ: -0.06,
              frontTopY: roofY,
              rearTopZ: -hl * 0.76,
              rearTopY: roofY - 0.05,
              rearBaseZ: -hl + 0.04,
              rearBaseY: bodyBaseY + 0.68,
              hasBPillar: true,
            }
          : {
              frontBaseZ: hl * 0.28,
              frontBaseY: beltY,
              frontTopZ: -0.04,
              frontTopY: roofY,
              rearTopZ: -hl * 0.54,
              rearTopY: roofY - 0.06,
              rearBaseZ: -hl * 0.88,
              rearBaseY: bodyBaseY + 0.66,
              hasBPillar: true,
            },
      });
      roofHeight = roofY + 0.025;
      roofZ = -0.26;
      noseHeight = bodyBaseY + 0.36;
      tailHeight = bodyBaseY + 0.52;
      hoodTopY = bodyBaseY + 0.58;
      break;
    }

    case "shooting_brake":
    case "hero_ferrari_ff": {
      const beltY = bodyBaseY + 0.62;
      const roofY = bodyBaseY + 1.04;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.4],
          [hl - 0.22, bodyBaseY + 0.54],
          [hl * 0.18, beltY],
          [-0.22, roofY],
          [-hl * 0.8, roofY - 0.06],
          [-hl, bodyBaseY + 0.62],
          [-hl, bodyBaseY + 0.44],
        ],
        frontBottomY: bodyBaseY + 0.05,
        rearBottomY: bodyBaseY + 0.08,
        sillY: bodyBaseY + 0.04,
        beltY,
        roofY,
        bevelSize: 0.05,
        noseTaper: 0.15,
        tailTaper: 0.08,
        tumblehome: 0.22,
        haunchBoost: 0.042,
        waistPinch: 0.022,
        roofCrown: 0.028,
        glass: {
          frontBaseZ: hl * 0.18,
          frontBaseY: beltY,
          frontTopZ: -0.22,
          frontTopY: roofY,
          rearTopZ: -hl * 0.8,
          rearTopY: roofY - 0.06,
          rearBaseZ: -hl + 0.04,
          rearBaseY: bodyBaseY + 0.62,
          hasBPillar: false,
        },
      });
      // Sleek front-fender side gill inset strictly behind front wheel arch
      if (silhouette === "hero_ferrari_ff") {
        const gillZ = frontWheelZ - cutR - 0.24;
        for (const side of [-1, 1]) {
          addBox(
            0.022,
            0.075,
            0.36,
            side * (halfW * 0.99),
            bodyBaseY + 0.46,
            gillZ,
            carbonMat,
            0.08,
          );
        }
      }
      roofHeight = roofY + 0.025;
      roofZ = -0.58;
      noseHeight = bodyBaseY + 0.34;
      tailHeight = bodyBaseY + 0.49;
      hoodTopY = bodyBaseY + 0.56;
      hoodZ = hl * 0.45;
      break;
    }

    case "wagon_combi": {
      const beltY = bodyBaseY + 0.68;
      const roofY = bodyBaseY + 1.15;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.46],
          [hl - 0.14, bodyBaseY + 0.58],
          [hl * 0.35, beltY],
          [hl * 0.04, roofY],
          [-hl * 0.84, roofY - 0.02],
          [-hl, bodyBaseY + 0.62],
          [-hl, bodyBaseY + 0.46],
        ],
        frontBottomY: bodyBaseY + 0.07,
        rearBottomY: bodyBaseY + 0.09,
        sillY: bodyBaseY + 0.05,
        beltY,
        roofY,
        bevelSize: 0.048,
        noseTaper: 0.11,
        tailTaper: 0.05,
        tumblehome: 0.17,
        haunchBoost: 0.015,
        waistPinch: 0,
        roofCrown: 0.024,
        glass: {
          frontBaseZ: hl * 0.35,
          frontBaseY: beltY,
          frontTopZ: hl * 0.04,
          frontTopY: roofY,
          rearTopZ: -hl * 0.84,
          rearTopY: roofY - 0.02,
          rearBaseZ: -hl + 0.04,
          rearBaseY: bodyBaseY + 0.62,
          hasBPillar: true,
        },
      });
      if (!dna.isOpenTop) {
        for (const side of [-1, 1]) {
          addBox(
            0.05,
            0.055,
            bodyLen * 0.44,
            side * (halfW * 0.56),
            roofY + 0.035,
            -0.4,
            chromeMat,
          );
        }
      }
      roofHeight = roofY + 0.03;
      roofZ = -0.38;
      break;
    }

    case "hero_beetle": {
      const beltY = bodyBaseY + 0.68;
      const roofY = bodyBaseY + 1.22;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.44],
          [hl - 0.2, bodyBaseY + 0.58],
          [hl * 0.35, beltY],
          [0.12, roofY],
          [-0.48, roofY - 0.02],
          [-hl + 0.14, bodyBaseY + 0.68],
          [-hl, bodyBaseY + 0.44],
        ],
        frontBottomY: bodyBaseY + 0.08,
        rearBottomY: bodyBaseY + 0.1,
        sillY: bodyBaseY + 0.06,
        beltY,
        roofY,
        bevelSize: 0.06,
        noseTaper: 0.18,
        tailTaper: 0.16,
        tumblehome: 0.24,
        haunchBoost: 0.06,
        waistPinch: 0.03,
        roofCrown: 0.04,
        glass: {
          frontBaseZ: hl * 0.35,
          frontBaseY: beltY,
          frontTopZ: 0.12,
          frontTopY: roofY,
          rearTopZ: -0.48,
          rearTopY: roofY - 0.02,
          rearBaseZ: -hl + 0.14,
          rearBaseY: bodyBaseY + 0.68,
          hasBPillar: true,
        },
      });
      roofHeight = roofY + 0.035;
      roofZ = -0.18;
      noseHeight = bodyBaseY + 0.44;
      tailHeight = bodyBaseY + 0.48;
      break;
    }

    case "hero_911": {
      const beltY = bodyBaseY + 0.62;
      const roofY = bodyBaseY + 1.05;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.4],
          [hl - 0.2, bodyBaseY + 0.54],
          [hl * 0.26, beltY],
          [0.06, roofY],
          [-hl * 0.44, roofY - 0.07],
          [-hl * 0.85, bodyBaseY + 0.66],
          [-hl, bodyBaseY + 0.54],
          [-hl, bodyBaseY + 0.42],
        ],
        frontBottomY: bodyBaseY + 0.05,
        rearBottomY: bodyBaseY + 0.08,
        sillY: bodyBaseY + 0.04,
        beltY,
        roofY,
        bevelSize: 0.052,
        noseTaper: 0.16,
        tailTaper: 0.1,
        tumblehome: 0.24,
        haunchBoost: 0.055,
        waistPinch: 0.03,
        roofCrown: 0.032,
        glass: {
          frontBaseZ: hl * 0.26,
          frontBaseY: beltY,
          frontTopZ: 0.06,
          frontTopY: roofY,
          rearTopZ: -hl * 0.44,
          rearTopY: roofY - 0.07,
          rearBaseZ: -hl * 0.85,
          rearBaseY: bodyBaseY + 0.66,
          hasBPillar: false,
        },
      });
      // Signature Porsche sloped headlight fender barrels
      const crestY = Math.max(bodyBaseY + 0.46, minArchTopY - 0.17);
      for (const side of [-1, 1]) {
        const crest = addCylinder(
          0.135,
          0.155,
          0.86,
          14,
          side * (halfW * 0.66),
          crestY,
          hl * 0.54,
          paintMat,
          Math.PI / 2 - 0.14,
        );
        crest.castShadow = true;
      }
      addBox(bodyW * 0.54, 0.035, 0.44, 0, bodyBaseY + 0.65, -hl * 0.72, grilleMat);
      roofHeight = roofY + 0.03;
      roofZ = -0.2;
      noseHeight = bodyBaseY + 0.42;
      tailHeight = bodyBaseY + 0.51;
      break;
    }

    case "roadster": {
      const beltY = bodyBaseY + 0.62;
      const roofY = bodyBaseY + 0.92;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.4],
          [hl - 0.18, bodyBaseY + 0.54],
          [hl * 0.24, beltY],
          [-hl * 0.65, beltY + 0.02],
          [-hl, bodyBaseY + 0.54],
          [-hl, bodyBaseY + 0.42],
        ],
        frontBottomY: bodyBaseY + 0.05,
        rearBottomY: bodyBaseY + 0.08,
        sillY: bodyBaseY + 0.04,
        beltY,
        roofY,
        bevelSize: 0.048,
        noseTaper: 0.15,
        tailTaper: 0.11,
        tumblehome: 0.18,
        haunchBoost: 0.038,
        waistPinch: 0.02,
        roofCrown: 0.024,
      });
      // Sleek raked roadster windshield + frame
      addBox(bodyW * 0.78, 0.34, 0.045, 0, bodyBaseY + 0.76, 0.36, glassMat, -0.62);
      addBox(bodyW * 0.82, 0.04, 0.055, 0, bodyBaseY + 0.9, 0.26, trimMat, -0.62);
      // Recessed cockpit tub + bucket seats + twin roll hoops
      addBox(bodyW * 0.7, 0.12, 1.08, 0, bodyBaseY + 0.58, -0.22, wellMat);
      for (const side of [-1, 1]) {
        addBox(0.35, 0.34, 0.24, side * 0.32, bodyBaseY + 0.72, -0.45, seatMat, -0.15);
        addCylinder(0.042, 0.042, 0.32, 10, side * 0.32, bodyBaseY + 0.8, -0.64, chromeMat);
      }
      roofHeight = bodyBaseY + 0.92;
      roofZ = -0.4;
      noseHeight = bodyBaseY + 0.27;
      tailHeight = bodyBaseY + 0.48;
      break;
    }

    case "open_wheel": {
      // Ariel Atom / Nomad / Caterham exoskeleton + exposed outrigger wheels cleanly clear of body
      const tubW = bodyW * 0.42;
      const shape = new THREE.Shape();
      shape.moveTo(hl, bodyBaseY + 0.12);
      shape.lineTo(hl - 0.16, bodyBaseY + 0.36);
      shape.lineTo(hl * 0.22, bodyBaseY + 0.52);
      shape.lineTo(-hl * 0.55, bodyBaseY + 0.54);
      shape.lineTo(-hl, bodyBaseY + 0.44);
      shape.lineTo(-hl, bodyBaseY + 0.12);
      shape.closePath();
      const tubGeo = new THREE.ExtrudeGeometry(shape, {
        depth: tubW,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.035,
        bevelSegments: 3,
        curveSegments: 8,
      });
      tubGeo.translate(0, 0, -tubW * 0.5);
      tubGeo.rotateY(-Math.PI / 2);
      tubGeo.computeVertexNormals();
      const tubMesh = new THREE.Mesh(trackGeo(tubGeo), paintMat);
      tubMesh.castShadow = true;
      tubMesh.receiveShadow = true;
      chassisGroup.add(tubMesh);

      const armInnerX = tubW * 0.45;
      const armOuterX = halfW * 1.08 - wheelWidth * 0.5 - 0.02;
      const armLen = Math.max(0.2, armOuterX - armInnerX);
      const armCenterX = (armInnerX + armOuterX) * 0.5;

      for (const side of [-1, 1]) {
        addCylinder(
          0.034,
          0.034,
          1.4,
          8,
          side * 0.44,
          bodyBaseY + 0.46,
          -0.1,
          carbonMat,
          Math.PI / 2,
        );
        addCylinder(
          0.034,
          0.034,
          1.3,
          8,
          side * 0.42,
          bodyBaseY + 0.62,
          -0.12,
          paintMat,
          Math.PI / 2,
        );
        // Double wishbone arms stop cleanly inside wheel hub without touching tire
        addBox(armLen, 0.042, 0.065, side * armCenterX, wheelRadius, frontWheelZ, trimMat);
        addBox(armLen, 0.042, 0.065, side * armCenterX, wheelRadius, rearWheelZ, trimMat);
        addBox(0.3, 0.38, 0.22, side * 0.2, bodyBaseY + 0.58, -0.34, seatMat, -0.14);
      }
      addBox(0.7, 0.055, 0.065, 0, bodyBaseY + 1.04, -0.58, carbonMat);
      addCylinder(0.036, 0.036, 0.54, 8, -0.32, bodyBaseY + 0.78, -0.58, carbonMat);
      addCylinder(0.036, 0.036, 0.54, 8, 0.32, bodyBaseY + 0.78, -0.58, carbonMat);
      if (dna.hasOffroadKit) {
        addBox(0.72, 0.08, 0.11, 0, bodyBaseY + 1.11, -0.56, trimMat);
        addBox(0.58, 0.055, 0.045, 0, bodyBaseY + 1.11, -0.49, headlightMat);
      }
      roofHeight = bodyBaseY + 1.06;
      roofZ = -0.58;
      noseHeight = bodyBaseY + 0.28;
      tailHeight = bodyBaseY + 0.42;
      break;
    }

    case "muscle_coupe":
    case "hero_charger_daytona": {
      const isDaytona = silhouette === "hero_charger_daytona";
      const beltY = bodyBaseY + 0.66;
      const roofY = bodyBaseY + 1.07;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + (isDaytona ? 0.32 : 0.46)],
          [hl - (isDaytona ? 0.38 : 0.1), bodyBaseY + (isDaytona ? 0.48 : 0.56)],
          [hl * 0.2, beltY],
          [-0.08, roofY],
          [-hl * 0.56, roofY - 0.04],
          [-hl * 0.84, bodyBaseY + 0.68],
          [-hl, bodyBaseY + 0.64],
          [-hl, bodyBaseY + 0.46],
        ],
        frontBottomY: bodyBaseY + (isDaytona ? 0.06 : 0.08),
        rearBottomY: bodyBaseY + 0.1,
        sillY: bodyBaseY + 0.06,
        beltY,
        roofY,
        bevelSize: 0.04,
        noseTaper: isDaytona ? 0.16 : 0.08,
        tailTaper: 0.07,
        tumblehome: 0.2,
        haunchBoost: 0.04,
        waistPinch: 0.018,
        roofCrown: 0.022,
        glass: {
          frontBaseZ: hl * 0.2,
          frontBaseY: beltY,
          frontTopZ: -0.08,
          frontTopY: roofY,
          rearTopZ: -hl * 0.56,
          rearTopY: roofY - 0.04,
          rearBaseZ: -hl * 0.84,
          rearBaseY: bodyBaseY + 0.68,
          hasBPillar: false,
        },
      });
      roofHeight = roofY + 0.025;
      roofZ = -0.28;
      noseHeight = bodyBaseY + (isDaytona ? 0.3 : 0.44);
      tailHeight = bodyBaseY + 0.55;
      hoodTopY = bodyBaseY + 0.62;
      hoodZ = hl * 0.48;
      break;
    }

    case "modern_gt_coupe":
    case "jdm_coupe":
    case "hero_jdm_legend": {
      const beltY = bodyBaseY + 0.63;
      const roofY = bodyBaseY + 1.05;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.42],
          [hl - 0.2, bodyBaseY + 0.54],
          [hl * 0.26, beltY],
          [-0.06, roofY],
          [-hl * 0.5, roofY - 0.05],
          [-hl * 0.84, bodyBaseY + 0.65],
          [-hl, bodyBaseY + 0.58],
          [-hl, bodyBaseY + 0.44],
        ],
        frontBottomY: bodyBaseY + 0.05,
        rearBottomY: bodyBaseY + 0.08,
        sillY: bodyBaseY + 0.04,
        beltY,
        roofY,
        bevelSize: 0.05,
        noseTaper: 0.14,
        tailTaper: 0.09,
        tumblehome: 0.22,
        haunchBoost: 0.042,
        waistPinch: 0.02,
        roofCrown: 0.026,
        glass: {
          frontBaseZ: hl * 0.26,
          frontBaseY: beltY,
          frontTopZ: -0.06,
          frontTopY: roofY,
          rearTopZ: -hl * 0.5,
          rearTopY: roofY - 0.05,
          rearBaseZ: -hl * 0.84,
          rearBaseY: bodyBaseY + 0.65,
          hasBPillar: false,
        },
      });
      roofHeight = roofY + 0.025;
      roofZ = -0.24;
      noseHeight = bodyBaseY + 0.38;
      tailHeight = bodyBaseY + 0.51;
      break;
    }

    case "crossover_suv": {
      const beltY = bodyBaseY + 0.82;
      const roofY = bodyBaseY + 1.38;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.58],
          [hl - 0.15, bodyBaseY + 0.7],
          [hl * 0.34, beltY],
          [hl * 0.04, roofY],
          [-hl * 0.68, roofY - 0.03],
          [-hl + 0.1, bodyBaseY + 0.84],
          [-hl, bodyBaseY + 0.6],
        ],
        frontBottomY: bodyBaseY + 0.08,
        rearBottomY: bodyBaseY + 0.1,
        sillY: bodyBaseY + 0.06,
        beltY,
        roofY,
        bevelSize: 0.055,
        noseTaper: 0.11,
        tailTaper: 0.07,
        tumblehome: 0.18,
        haunchBoost: 0.03,
        waistPinch: 0,
        roofCrown: 0.028,
        glass: {
          frontBaseZ: hl * 0.34,
          frontBaseY: beltY,
          frontTopZ: hl * 0.04,
          frontTopY: roofY,
          rearTopZ: -hl * 0.68,
          rearTopY: roofY - 0.03,
          rearBaseZ: -hl + 0.1,
          rearBaseY: bodyBaseY + 0.84,
          hasBPillar: true,
        },
      });
      if (!dna.isOpenTop) {
        addBox(0.055, 0.055, bodyLen * 0.42, -halfW * 0.62, roofY + 0.035, -0.28, chromeMat);
        addBox(0.055, 0.055, bodyLen * 0.42, halfW * 0.62, roofY + 0.035, -0.28, chromeMat);
      }
      roofHeight = roofY + 0.03;
      roofZ = -0.28;
      noseHeight = bodyBaseY + 0.54;
      tailHeight = bodyBaseY + 0.72;
      break;
    }

    case "boxy_offroad":
    case "hero_defender_wrangler":
    case "hero_gwagon": {
      const isGwagon = silhouette === "hero_gwagon";
      const beltY = bodyBaseY + 0.86;
      const roofY = bodyBaseY + 1.48;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.68],
          [hl - 0.04, bodyBaseY + 0.78],
          [hl * 0.32, beltY],
          [hl * 0.22, roofY],
          [-hl * 0.9, roofY],
          [-hl, beltY - 0.08],
          [-hl, bodyBaseY + 0.58],
        ],
        frontBottomY: bodyBaseY + 0.08,
        rearBottomY: bodyBaseY + 0.1,
        sillY: bodyBaseY + 0.06,
        beltY,
        roofY,
        bevelSize: isGwagon ? 0.032 : 0.04,
        noseTaper: 0.04,
        tailTaper: 0.03,
        tumblehome: 0.09,
        haunchBoost: 0.02,
        waistPinch: 0,
        roofCrown: 0.014,
        glass: {
          frontBaseZ: hl * 0.32,
          frontBaseY: beltY,
          frontTopZ: hl * 0.22,
          frontTopY: roofY,
          rearTopZ: -hl * 0.9,
          rearTopY: roofY,
          rearBaseZ: -hl + 0.02,
          rearBaseY: beltY - 0.06,
          hasBPillar: true,
        },
      });
      if (isGwagon) {
        for (const side of [-1, 1]) {
          addBox(0.085, 0.065, 0.17, side * (halfW * 0.82), bodyBaseY + 0.89, hl * 0.72, amberMat);
          addBox(
            0.025,
            0.045,
            bodyLen * 0.82,
            side * (halfW + 0.008),
            bodyBaseY + 0.68,
            0,
            trimMat,
          );
        }
      } else {
        addBox(bodyW * 0.72, 0.16, 0.15, 0, bodyBaseY + 0.44, hl + 0.09, trimMat);
        addBox(bodyW * 0.48, 0.2, 0.07, 0, bodyBaseY + 0.62, hl + 0.1, trimMat);
      }
      // Rear-door mounted spare wheel
      addCylinder(
        wheelRadius * 0.82,
        wheelRadius * 0.82,
        0.22,
        18,
        0,
        bodyBaseY + 0.76,
        -hl - 0.11,
        tireMat,
        Math.PI / 2,
      );
      addCylinder(
        wheelRadius * 0.54,
        wheelRadius * 0.54,
        0.24,
        16,
        0,
        bodyBaseY + 0.76,
        -hl - 0.12,
        isGwagon ? paintMat : rimMat,
        Math.PI / 2,
      );
      roofHeight = roofY + 0.025;
      roofZ = -0.35;
      noseHeight = bodyBaseY + 0.62;
      tailHeight = bodyBaseY + 0.62;
      break;
    }

    case "hero_gwagon_6x6": {
      const beltY = bodyBaseY + 0.9;
      const roofY = bodyBaseY + 1.54;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.72],
          [hl - 0.04, bodyBaseY + 0.84],
          [hl * 0.36, beltY],
          [hl * 0.26, roofY],
          [-0.26, roofY],
          [-0.44, beltY + 0.02],
          [-hl, beltY],
          [-hl, bodyBaseY + 0.62],
        ],
        frontBottomY: bodyBaseY + 0.08,
        rearBottomY: bodyBaseY + 0.12,
        sillY: bodyBaseY + 0.06,
        beltY,
        roofY,
        bevelSize: 0.032,
        noseTaper: 0.04,
        tailTaper: 0.03,
        tumblehome: 0.09,
        haunchBoost: 0.025,
        waistPinch: 0,
        roofCrown: 0.014,
        glass: {
          frontBaseZ: hl * 0.36,
          frontBaseY: beltY,
          frontTopZ: hl * 0.26,
          frontTopY: roofY,
          rearTopZ: -0.26,
          rearTopY: roofY,
          rearBaseZ: -0.44,
          rearBaseY: beltY + 0.02,
          hasBPillar: true,
        },
      });
      addBox(bodyW * 0.74, 0.07, 1.65, 0, beltY + 0.02, -1.48, trimMat);
      for (const side of [-1, 1]) {
        addBox(0.085, 0.065, 0.17, side * (halfW * 0.82), bodyBaseY + 0.94, hl * 0.76, amberMat);
        addCylinder(0.042, 0.042, 0.58, 8, side * (halfW * 0.7), bodyBaseY + 1.2, -0.78, chromeMat);
      }
      addCylinder(
        0.042,
        0.042,
        bodyW * 0.72,
        8,
        0,
        bodyBaseY + 1.48,
        -0.78,
        chromeMat,
        0,
        Math.PI / 2,
      );
      roofHeight = roofY + 0.025;
      roofZ = 0.45;
      noseHeight = bodyBaseY + 0.66;
      tailHeight = bodyBaseY + 0.74;
      break;
    }

    case "hero_hummer": {
      const beltY = bodyBaseY + 0.88;
      const roofY = bodyBaseY + 1.38;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.68],
          [hl - 0.05, bodyBaseY + 0.8],
          [hl * 0.34, beltY],
          [hl * 0.24, roofY],
          [-hl * 0.88, roofY],
          [-hl, beltY - 0.06],
          [-hl, bodyBaseY + 0.58],
        ],
        frontBottomY: bodyBaseY + 0.08,
        rearBottomY: bodyBaseY + 0.1,
        sillY: bodyBaseY + 0.06,
        beltY,
        roofY,
        bevelSize: 0.032,
        noseTaper: 0.03,
        tailTaper: 0.02,
        tumblehome: 0.08,
        haunchBoost: 0.02,
        waistPinch: 0,
        roofCrown: 0.012,
        glass: {
          frontBaseZ: hl * 0.34,
          frontBaseY: beltY,
          frontTopZ: hl * 0.24,
          frontTopY: roofY,
          rearTopZ: -hl * 0.88,
          rearTopY: roofY,
          rearBaseZ: -hl + 0.02,
          rearBaseY: beltY - 0.06,
          hasBPillar: true,
        },
      });
      for (let i = -2; i <= 2; i++) {
        addBox(0.085, 0.045, 0.075, i * 0.22, roofY + 0.03, hl * 0.24, amberMat);
      }
      addBox(bodyW * 0.84, 0.18, 0.15, 0, bodyBaseY + 0.36, hl + 0.08, trimMat);
      roofHeight = roofY + 0.025;
      roofZ = -0.3;
      noseHeight = bodyBaseY + 0.64;
      tailHeight = bodyBaseY + 0.64;
      break;
    }

    case "pickup_classic":
    case "trophy_truck": {
      const isTrophy = silhouette === "trophy_truck";
      const beltY = bodyBaseY + 0.84;
      const roofY = bodyBaseY + 1.38;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.66],
          [hl - 0.06, bodyBaseY + 0.78],
          [hl * 0.36, beltY],
          [hl * 0.24, roofY],
          [-0.24, roofY],
          [-0.4, beltY + 0.02],
          [-hl, beltY],
          [-hl, bodyBaseY + 0.58],
        ],
        frontBottomY: bodyBaseY + 0.08,
        rearBottomY: bodyBaseY + 0.1,
        sillY: bodyBaseY + 0.06,
        beltY,
        roofY,
        bevelSize: 0.042,
        noseTaper: 0.06,
        tailTaper: 0.03,
        tumblehome: 0.11,
        haunchBoost: isTrophy ? 0.05 : 0.02,
        waistPinch: 0,
        roofCrown: 0.018,
        glass: {
          frontBaseZ: hl * 0.36,
          frontBaseY: beltY,
          frontTopZ: hl * 0.24,
          frontTopY: roofY,
          rearTopZ: -0.24,
          rearTopY: roofY,
          rearBaseZ: -0.4,
          rearBaseY: beltY + 0.02,
          hasBPillar: true,
        },
      });
      addBox(bodyW * 0.7, 0.06, bodyLen * 0.36, 0, beltY + 0.01, -hl * 0.54, trimMat);
      if (isTrophy) {
        for (const side of [-1, 1]) {
          addBox(0.075, 0.44, 0.075, side * (halfW * 0.74), bodyBaseY + 1.06, -0.58, carbonMat);
          addCylinder(
            wheelRadius * 0.78,
            wheelRadius * 0.78,
            0.22,
            16,
            side * 0.4,
            bodyBaseY + 0.94,
            -1.45,
            tireMat,
            0.35,
            Math.PI / 2,
          );
        }
        addBox(bodyW * 0.76, 0.075, 0.075, 0, bodyBaseY + 1.28, -0.58, carbonMat);
        for (const gx of [-0.18, 0, 0.18]) {
          addBox(0.075, 0.045, 0.055, gx, bodyBaseY + 0.7, hl + 0.025, amberMat);
        }
      } else {
        for (const side of [-1, 1]) {
          addBox(0.075, 0.42, 0.075, side * (halfW * 0.74), bodyBaseY + 1.04, -0.58, chromeMat);
        }
        addBox(bodyW * 0.76, 0.075, 0.075, 0, bodyBaseY + 1.26, -0.58, chromeMat);
      }
      roofHeight = roofY + 0.025;
      roofZ = 0.28;
      noseHeight = bodyBaseY + 0.64;
      tailHeight = bodyBaseY + 0.64;
      break;
    }

    case "hero_bugatti": {
      const beltY = bodyBaseY + 0.62;
      const roofY = bodyBaseY + 1.02;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.34],
          [hl - 0.24, bodyBaseY + 0.48],
          [hl * 0.34, beltY],
          [0.24, roofY],
          [-0.44, roofY - 0.02],
          [-hl * 0.74, bodyBaseY + 0.68],
          [-hl, bodyBaseY + 0.6],
          [-hl, bodyBaseY + 0.42],
        ],
        frontBottomY: bodyBaseY + 0.04,
        rearBottomY: bodyBaseY + 0.07,
        sillY: bodyBaseY + 0.03,
        beltY,
        roofY,
        bevelSize: 0.052,
        noseTaper: 0.16,
        tailTaper: 0.12,
        tumblehome: 0.24,
        haunchBoost: 0.05,
        waistPinch: 0.035,
        roofCrown: 0.034,
        glass: {
          frontBaseZ: hl * 0.34,
          frontBaseY: beltY,
          frontTopZ: 0.24,
          frontTopY: roofY,
          rearTopZ: -0.44,
          rearTopY: roofY - 0.02,
          rearBaseZ: -hl * 0.74,
          rearBaseY: bodyBaseY + 0.68,
          hasBPillar: false,
        },
      });
      // Signature Bugatti C-line silver/chrome side sweep tucked strictly between axles
      const cBarGeo = trackGeo(new THREE.TorusGeometry(0.34, 0.026, 8, 18, Math.PI));
      cBarGeo.rotateY(Math.PI / 2);
      for (const side of [-1, 1]) {
        const cBar = new THREE.Mesh(cBarGeo, chromeMat);
        cBar.position.set(side * (halfW * 0.96), beltY - 0.02, -0.04);
        cBar.rotation.z = side > 0 ? Math.PI * 0.04 : -Math.PI * 0.04;
        if (side < 0) cBar.scale.x = -1;
        chassisGroup.add(cBar);
      }
      // Subtle center spine fin on rear engine deck
      addBox(0.04, 0.11, 0.96, 0, bodyBaseY + 0.86, -0.82, carbonMat);
      roofHeight = roofY + 0.03;
      roofZ = -0.1;
      noseHeight = bodyBaseY + 0.36;
      tailHeight = bodyBaseY + 0.48;
      break;
    }

    case "hero_countach":
    case "hero_f40": {
      const isF40 = silhouette === "hero_f40";
      const beltY = bodyBaseY + 0.58;
      const roofY = bodyBaseY + 0.96;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.28],
          [hl - 0.32, bodyBaseY + 0.44],
          [hl * 0.36, beltY],
          [0.24, roofY],
          [-0.42, roofY - 0.02],
          [-hl * 0.78, bodyBaseY + 0.64],
          [-hl, bodyBaseY + 0.58],
          [-hl, bodyBaseY + 0.4],
        ],
        frontBottomY: bodyBaseY + 0.04,
        rearBottomY: bodyBaseY + 0.06,
        sillY: bodyBaseY + 0.03,
        beltY,
        roofY,
        bevelSize: 0.03,
        noseTaper: 0.16,
        tailTaper: 0.08,
        tumblehome: 0.23,
        haunchBoost: 0.045,
        waistPinch: 0.035,
        roofCrown: 0.02,
        glass: {
          frontBaseZ: hl * 0.36,
          frontBaseY: beltY,
          frontTopZ: 0.24,
          frontTopY: roofY,
          rearTopZ: -0.42,
          rearTopY: roofY - 0.02,
          rearBaseZ: -hl * 0.78,
          rearBaseY: bodyBaseY + 0.64,
          hasBPillar: false,
        },
      });
      // Slatted rear engine bay louvers
      for (let l = 0; l < 4; l++) {
        addBox(
          bodyW * 0.6,
          0.032,
          0.12,
          0,
          bodyBaseY + 0.66,
          -0.78 - l * 0.22,
          isF40 ? carbonMat : trimMat,
        );
      }
      // Sculpted thin side intake trim strictly between front and rear wheel cutouts (NO black door slabs!)
      const intakeSpan = Math.max(0.28, frontWheelZ - rearWheelZ - cutR * 2.2);
      const intakeZ = (frontWheelZ + rearWheelZ) * 0.5 - 0.06;
      for (const side of [-1, 1]) {
        addBox(
          0.022,
          0.065,
          intakeSpan * 0.78,
          side * (halfW * 0.96),
          bodyBaseY + 0.4,
          intakeZ,
          grilleMat,
          0.06,
        );
      }
      roofHeight = roofY + 0.025;
      roofZ = -0.1;
      noseHeight = bodyBaseY + 0.23;
      tailHeight = bodyBaseY + 0.46;
      break;
    }

    case "hero_escudo": {
      const beltY = bodyBaseY + 0.66;
      const roofY = bodyBaseY + 1.08;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.42],
          [hl - 0.18, bodyBaseY + 0.54],
          [hl * 0.35, beltY],
          [0.06, roofY],
          [-hl * 0.6, roofY - 0.04],
          [-hl + 0.1, bodyBaseY + 0.66],
          [-hl, bodyBaseY + 0.46],
        ],
        frontBottomY: bodyBaseY + 0.05,
        rearBottomY: bodyBaseY + 0.08,
        sillY: bodyBaseY + 0.04,
        beltY,
        roofY,
        bevelSize: 0.04,
        noseTaper: 0.12,
        tailTaper: 0.08,
        tumblehome: 0.2,
        haunchBoost: 0.055,
        waistPinch: 0.02,
        roofCrown: 0.022,
        glass: {
          frontBaseZ: hl * 0.35,
          frontBaseY: beltY,
          frontTopZ: 0.06,
          frontTopY: roofY,
          rearTopZ: -hl * 0.6,
          rearTopY: roofY - 0.04,
          rearBaseZ: -hl + 0.1,
          rearBaseY: bodyBaseY + 0.66,
          hasBPillar: false,
        },
      });
      addBox(bodyW + 0.32, 0.05, 0.52, 0, bodyBaseY + 0.07, hl + 0.04, carbonMat);
      roofHeight = roofY + 0.025;
      roofZ = -0.2;
      noseHeight = bodyBaseY + 0.38;
      tailHeight = bodyBaseY + 0.5;
      break;
    }

    case "supercar_wedge":
    case "hero_huracan":
    case "hypercar_aero":
    case "gt_racer":
    default: {
      const isGtr = silhouette === "gt_racer";
      const isHyper = silhouette === "hypercar_aero";
      const beltY = bodyBaseY + 0.6;
      const roofY = bodyBaseY + 0.99;
      addSculptedBodyProfile({
        topProfile: [
          [hl, bodyBaseY + 0.3],
          [hl - 0.24, bodyBaseY + 0.46],
          [hl * 0.36, beltY],
          [0.24, roofY],
          [-0.42, roofY - 0.02],
          [-hl * 0.74, bodyBaseY + 0.66],
          [-hl, bodyBaseY + 0.58],
          [-hl, bodyBaseY + 0.42],
        ],
        frontBottomY: bodyBaseY + 0.04,
        rearBottomY: bodyBaseY + 0.07,
        sillY: bodyBaseY + 0.035,
        beltY,
        roofY,
        bevelSize: silhouette === "hero_huracan" ? 0.034 : 0.046,
        noseTaper: 0.17,
        tailTaper: 0.11,
        tumblehome: 0.25,
        haunchBoost: 0.05,
        waistPinch: 0.045,
        roofCrown: 0.03,
        glass: {
          frontBaseZ: hl * 0.36,
          frontBaseY: beltY,
          frontTopZ: 0.24,
          frontTopY: roofY,
          rearTopZ: -0.42,
          rearTopY: roofY - 0.02,
          rearBaseZ: -hl * 0.74,
          rearBaseY: bodyBaseY + 0.66,
          hasBPillar: false,
        },
      });
      // Subtle sculpted door intake fin + recessed grille (strictly between wheel cutouts, never a black slab!)
      const intakeSpan = Math.max(0.26, frontWheelZ - rearWheelZ - cutR * 2.25);
      const intakeMidZ = (frontWheelZ + rearWheelZ) * 0.5 - 0.08;
      for (const side of [-1, 1]) {
        const xDoor = side * (halfW * 0.95);
        addBox(
          0.018,
          0.12,
          intakeSpan * 0.55,
          xDoor,
          bodyBaseY + 0.42,
          intakeMidZ - 0.05,
          grilleMat,
        );
        addBox(
          0.028,
          0.15,
          0.06,
          xDoor + side * 0.008,
          bodyBaseY + 0.42,
          intakeMidZ - intakeSpan * 0.26,
          paintMat,
          0.28,
        );
      }
      // Engine deck glass/louvers nestled cleanly into rear deck
      addBox(bodyW * 0.6, 0.045, 0.88, 0, bodyBaseY + 0.68, -1.16, grilleMat);
      if ((isGtr || isHyper) && !dna.isOpenTop) {
        addBox(0.24, 0.09, 0.52, 0, roofY + 0.04, -0.1, carbonMat);
      }
      roofHeight = roofY + 0.025;
      roofZ = -0.1;
      noseHeight = bodyBaseY + 0.24;
      tailHeight = bodyBaseY + 0.46;
      break;
    }
  }

  // =========================================================================
  // 2. RQ TIER AERO + RACING STRIPES + HOOD SCOOP
  // =========================================================================
  const noseWidth =
    bodyW * (activeProfile ? evalSculptScaleX(bodyBaseY + 0.1, hl, activeProfile) : 0.92);
  if (rqTier === "elite" && !dna.hasOffroadKit && !isOpenWheel && !isTallBody) {
    addBox(noseWidth + 0.12, 0.04, 0.32, 0, bodyBaseY + 0.065, hl - 0.02, carbonMat);
  } else if (rqTier === "sport" && !dna.hasOffroadKit && !isOpenWheel && !isTallBody) {
    addBox(noseWidth + 0.04, 0.032, 0.22, 0, bodyBaseY + 0.065, hl - 0.02, trimMat);
  }

  if (dna.hasHoodScoop && !isOpenWheel) {
    addBox(0.42, 0.095, 0.48, 0, hoodTopY + 0.035, hoodZ, trimMat, 0.08);
    addBox(0.32, 0.05, 0.05, 0, hoodTopY + 0.05, hoodZ + 0.22, wellMat);
  }

  if (dna.hasRacingStripes && !isOpenWheel) {
    for (const sx of [-0.14, 0.14]) {
      addBox(0.1, 0.018, 1.25, sx, hoodTopY + 0.018, hl * 0.54, stripeMat, 0.11);
      if (!dna.isOpenTop) addBox(0.1, 0.018, 0.86, sx, roofHeight + 0.012, roofZ, stripeMat);
    }
  }

  // Side mirrors anchored flush to the sculpted A-pillar width
  if (!isOpenWheel) {
    const mirrorY = isTallBody ? bodyBaseY + 0.94 : bodyBaseY + 0.72;
    const mirrorZ = 0.42;
    const mirrorAnchorX = activeProfile
      ? halfW * evalSculptScaleX(mirrorY, mirrorZ, activeProfile) + 0.04
      : halfW + 0.04;
    const mirrorMat = isBudgetPlain ? trimMat : rqTier === "elite" ? carbonMat : paintMat;
    addBox(0.14, 0.075, 0.12, -mirrorAnchorX, mirrorY, mirrorZ, mirrorMat);
    addBox(0.14, 0.075, 0.12, mirrorAnchorX, mirrorY, mirrorZ, mirrorMat);
  }

  // =========================================================================
  // 3. OFFROAD / RALLY KIT (works cleanly on Low, Medium, High!)
  // =========================================================================
  if (dna.hasOffroadKit) {
    addBox(noseWidth * 0.62, 0.065, 0.32, 0, bodyBaseY + 0.07, hl - 0.04, skidMat, 0.28);

    const podY = noseHeight + 0.06;
    addBox(0.88, 0.06, 0.11, 0, podY - 0.04, hl + 0.02, trimMat);
    const podOffsets = rqTier === "budget" ? [-0.22, 0.22] : [-0.32, -0.11, 0.11, 0.32];
    for (const px of podOffsets) {
      addCylinder(0.078, 0.078, 0.075, 12, px, podY + 0.03, hl + 0.05, headlightMat, Math.PI / 2);
    }

    if (dna.hasRoofSnorkel && !dna.isOpenTop) {
      addBox(0.28, 0.11, 0.58, 0, roofHeight + 0.055, roofZ - 0.12, claddingMat);
      addBox(0.22, 0.06, 0.05, 0, roofHeight + 0.075, roofZ + 0.17, wellMat);
    }

    if (dna.hasRoofRack && !dna.isOpenTop) {
      const rackW =
        (activeProfile ? bodyW * evalSculptScaleX(roofHeight, roofZ, activeProfile) : bodyW) * 0.72;
      addBox(rackW, 0.055, 1.22, 0, roofHeight + 0.04, roofZ, claddingMat);
      addBox(rackW * 0.82, 0.065, 0.075, 0, roofHeight + 0.085, roofZ + 0.57, headlightMat);
    }
  }

  // =========================================================================
  // 4. FRONT GRILLE & ERA/BRAND HEADLIGHTS (+Z)
  // =========================================================================
  if (!isOpenWheel) {
    if (brandSign === "bmw") {
      for (const kx of [-0.18, 0.18]) {
        addBox(0.24, 0.18, 0.07, kx, noseHeight - 0.05, hl + 0.01, grilleMat);
        addBox(0.26, 0.2, 0.045, kx, noseHeight - 0.05, hl + 0.002, chromeMat);
      }
    } else if (brandSign === "bugatti") {
      addCylinder(0.2, 0.18, 0.07, 16, 0, noseHeight - 0.04, hl + 0.01, grilleMat, Math.PI / 2);
      addCylinder(0.22, 0.2, 0.045, 16, 0, noseHeight - 0.04, hl + 0.002, chromeMat, Math.PI / 2);
    } else if (silhouette === "hero_hummer") {
      addBox(noseWidth * 0.72, 0.22, 0.07, 0, noseHeight + 0.02, hl + 0.01, chromeMat);
      for (let i = -3; i <= 3; i++) {
        addBox(0.075, 0.16, 0.08, i * 0.18, noseHeight + 0.02, hl + 0.015, grilleMat);
      }
    } else if (!dna.isElectric) {
      addBox(noseWidth * 0.56, 0.17, 0.065, 0, noseHeight - 0.07, hl + 0.008, grilleMat);
    }

    const headX = noseWidth * 0.34;
    if (
      era === "classic" ||
      silhouette === "hero_911" ||
      silhouette === "hero_beetle" ||
      silhouette === "hero_gwagon" ||
      silhouette === "hero_gwagon_6x6" ||
      silhouette === "hero_defender_wrangler" ||
      silhouette === "hero_hummer"
    ) {
      for (const side of [-1, 1]) {
        if (
          silhouette === "hero_gwagon" ||
          silhouette === "hero_gwagon_6x6" ||
          silhouette === "hero_hummer"
        ) {
          addBox(0.24, 0.2, 0.06, side * headX, noseHeight + 0.02, hl + 0.002, trimMat);
        }
        addCylinder(
          0.095,
          0.095,
          0.075,
          14,
          side * headX,
          noseHeight + 0.02,
          hl + 0.01,
          headlightMat,
          Math.PI / 2,
        );
        if (era === "classic") {
          addCylinder(
            0.078,
            0.078,
            0.075,
            14,
            side * (noseWidth * 0.21),
            noseHeight + 0.02,
            hl + 0.01,
            headlightMat,
            Math.PI / 2,
          );
        }
      }
      if (era === "classic") {
        addBox(noseWidth * 0.92, 0.065, 0.09, 0, bodyBaseY + 0.2, hl + 0.035, chromeMat);
      }
    } else if (dna.hasPopUpLook) {
      for (const side of [-1, 1]) {
        addBox(0.3, 0.08, 0.22, side * headX, noseHeight + 0.05, hl - 0.14, paintMat, -0.18);
        addBox(0.26, 0.065, 0.04, side * headX, noseHeight + 0.06, hl - 0.03, headlightMat);
      }
    } else {
      const hW = era === "nextgen" ? 0.38 : 0.33;
      const hH = era === "nextgen" ? 0.065 : 0.1;
      for (const side of [-1, 1]) {
        addBox(hW + 0.04, hH + 0.03, 0.055, side * headX, noseHeight, hl + 0.005, trimMat);
        addBox(hW, hH, 0.065, side * headX, noseHeight, hl + 0.012, headlightMat);
        if (era === "nextgen" || rqTier !== "budget") {
          addBox(hW + 0.03, 0.024, 0.07, side * headX, noseHeight - 0.048, hl + 0.016, drlMat);
        }
      }
    }
  } else {
    for (const side of [-1, 1]) {
      addCylinder(
        0.06,
        0.06,
        0.075,
        12,
        side * 0.25,
        noseHeight + 0.06,
        hl - 0.22,
        headlightMat,
        Math.PI / 2,
      );
    }
  }

  // =========================================================================
  // 5. REAR DIFFUSER, TAILLIGHTS, EXHAUSTS & WINGS (-Z)
  // =========================================================================
  const tailWidth =
    bodyW * (activeProfile ? evalSculptScaleX(tailHeight, -hl, activeProfile) : 0.94);

  if (!isOpenWheel) {
    const diffMat = rqTier === "budget" ? trimMat : carbonMat;
    addBox(tailWidth * 0.76, 0.13, 0.1, 0, bodyBaseY + 0.12, -hl - 0.008, diffMat);
    if (rqTier === "elite" || !dna.isElectric) {
      for (const fx of [-0.25, -0.09, 0.09, 0.25]) {
        addBox(0.028, 0.1, 0.13, fx, bodyBaseY + 0.11, -hl - 0.025, diffMat);
      }
    }
    if (era === "classic") {
      addBox(tailWidth * 0.9, 0.065, 0.09, 0, bodyBaseY + 0.22, -hl - 0.035, chromeMat);
    }

    const tailX = tailWidth * 0.32;
    if (dna.hasRearLightBar) {
      addBox(tailWidth * 0.88, 0.055, 0.07, 0, tailHeight, -hl - 0.015, taillightMat);
    } else if (brandSign === "ferrari" || silhouette === "hero_jdm_legend") {
      for (const rx of [-tailWidth * 0.36, -tailWidth * 0.23, tailWidth * 0.23, tailWidth * 0.36]) {
        addCylinder(0.07, 0.07, 0.07, 14, rx, tailHeight, -hl - 0.012, taillightMat, Math.PI / 2);
      }
    } else {
      addBox(0.42, 0.095, 0.07, -tailX, tailHeight, -hl - 0.012, taillightMat);
      addBox(0.42, 0.095, 0.07, tailX, tailHeight, -hl - 0.012, taillightMat);
    }
    addBox(0.44, 0.035, 0.06, 0, bodyBaseY + (isTallBody ? 1.38 : 0.72), -hl + 0.08, taillightMat);
  } else {
    addBox(0.24, 0.065, 0.055, -0.25, tailHeight, -hl - 0.01, taillightMat);
    addBox(0.24, 0.065, 0.055, 0.25, tailHeight, -hl - 0.01, taillightMat);
  }

  // Rear wings & spoilers
  const wingMat =
    dna.isHero && silhouette === "hero_f40" ? paintMat : rqTier === "budget" ? trimMat : carbonMat;
  if (dna.wingMode === "lip") {
    addBox(tailWidth * 0.84, 0.048, 0.16, 0, tailHeight + 0.16, -hl + 0.1, wingMat, -0.22);
  } else if (dna.wingMode === "hatch_roof") {
    addBox(tailWidth * 0.82, 0.065, 0.26, 0, roofHeight + 0.01, -hl + 0.22, wingMat, -0.12);
  } else if (dna.wingMode === "gt_mid") {
    addBox(tailWidth * 0.94, 0.055, 0.32, 0, tailHeight + 0.36, -hl + 0.12, wingMat);
    for (const sx of [-0.52, 0.52]) {
      addBox(0.05, 0.3, 0.15, sx, tailHeight + 0.21, -hl + 0.14, carbonMat);
    }
  } else if (dna.wingMode === "gt_swan") {
    addBox(bodyW + 0.16, 0.055, 0.42, 0, tailHeight + 0.6, -hl + 0.08, carbonMat);
    addBox(0.038, 0.2, 0.46, -(bodyW * 0.5 + 0.08), tailHeight + 0.6, -hl + 0.08, paintMat);
    addBox(0.038, 0.2, 0.46, bodyW * 0.5 + 0.08, tailHeight + 0.6, -hl + 0.08, paintMat);
    for (const sx of [-0.54, 0.54]) {
      addBox(0.055, 0.58, 0.15, sx, tailHeight + 0.31, -hl + 0.1, carbonMat);
    }
  } else if (dna.wingMode === "f40_integrated") {
    addBox(tailWidth * 0.98, 0.075, 0.36, 0, tailHeight + 0.42, -hl + 0.14, paintMat);
    for (const sx of [-tailWidth * 0.44, tailWidth * 0.44]) {
      addBox(0.1, 0.44, 0.34, sx, tailHeight + 0.2, -hl + 0.14, paintMat);
    }
  } else if (dna.wingMode === "countach_v") {
    addBox(tailWidth * 1.04, 0.055, 0.32, 0, tailHeight + 0.46, -hl + 0.14, paintMat);
    for (const sx of [-0.46, 0.46]) {
      addBox(0.065, 0.44, 0.22, sx, tailHeight + 0.22, -hl + 0.14, paintMat);
    }
  } else if (dna.wingMode === "daytona_bridge") {
    addBox(tailWidth * 0.98, 0.065, 0.32, 0, bodyBaseY + 1.38, -hl + 0.14, paintMat);
    addBox(0.055, 0.78, 0.26, -tailWidth * 0.44, bodyBaseY + 0.98, -hl + 0.14, paintMat, 0, -0.06);
    addBox(0.055, 0.78, 0.26, tailWidth * 0.44, bodyBaseY + 0.98, -hl + 0.14, paintMat, 0, 0.06);
  } else if (dna.wingMode === "escudo_twin") {
    addBox(bodyW + 0.3, 0.065, 0.42, 0, tailHeight + 0.54, -hl + 0.12, paintMat);
    addBox(bodyW + 0.22, 0.055, 0.34, 0, tailHeight + 0.84, -hl + 0.18, carbonMat);
    for (const sx of [-(bodyW * 0.5 + 0.13), bodyW * 0.5 + 0.13]) {
      addBox(0.055, 0.9, 0.48, sx, tailHeight + 0.44, -hl + 0.15, paintMat);
    }
  }

  // Exhaust tips + backfire flames
  const flameGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.52, 8));
  flameGeo.rotateX(-Math.PI / 2);
  const flameLeft = new THREE.Mesh(flameGeo, exhaustFlameMat);
  const flameRight = new THREE.Mesh(flameGeo, exhaustFlameMat);
  flameLeft.visible = false;
  flameRight.visible = false;
  chassisGroup.add(flameLeft, flameRight);

  if (dna.exhaustMode === "single") {
    addCylinder(
      0.045,
      0.045,
      0.16,
      12,
      -0.42,
      bodyBaseY + 0.14,
      -hl - 0.03,
      chromeMat,
      Math.PI / 2,
    );
    flameLeft.position.set(-0.42, bodyBaseY + 0.14, -hl - 0.32);
    flameRight.position.set(-0.42, bodyBaseY + 0.14, -hl - 0.32);
  } else if (dna.exhaustMode === "dual") {
    addCylinder(
      0.048,
      0.048,
      0.16,
      12,
      -0.44,
      bodyBaseY + 0.14,
      -hl - 0.03,
      chromeMat,
      Math.PI / 2,
    );
    addCylinder(0.048, 0.048, 0.16, 12, 0.44, bodyBaseY + 0.14, -hl - 0.03, chromeMat, Math.PI / 2);
    flameLeft.position.set(-0.44, bodyBaseY + 0.14, -hl - 0.32);
    flameRight.position.set(0.44, bodyBaseY + 0.14, -hl - 0.32);
  } else if (dna.exhaustMode === "quad") {
    for (const ex of [-0.54, -0.41, 0.41, 0.54]) {
      addCylinder(0.044, 0.044, 0.18, 12, ex, bodyBaseY + 0.14, -hl - 0.03, chromeMat, Math.PI / 2);
    }
    flameLeft.position.set(-0.47, bodyBaseY + 0.14, -hl - 0.32);
    flameRight.position.set(0.47, bodyBaseY + 0.14, -hl - 0.32);
  } else if (dna.exhaustMode === "side") {
    const sidePipeZ = dna.wheelCount === 6 ? 0.14 : -0.48;
    for (const side of [-1, 1]) {
      addCylinder(
        0.046,
        0.046,
        0.24,
        10,
        side * (halfW * 0.99),
        bodyBaseY + 0.12,
        sidePipeZ,
        chromeMat,
        Math.PI / 2,
      );
      addCylinder(
        0.046,
        0.046,
        0.24,
        10,
        side * (halfW * 0.99),
        bodyBaseY + 0.12,
        sidePipeZ - 0.14,
        chromeMat,
        Math.PI / 2,
      );
    }
    flameLeft.position.set(-halfW * 1.04, bodyBaseY + 0.12, sidePipeZ - 0.37);
    flameRight.position.set(halfW * 1.04, bodyBaseY + 0.12, sidePipeZ - 0.37);
  }

  // =========================================================================
  // 6. SCULPTED WHEELS, DISHED RIMS, FLUSH WELLS & ZERO-CLIP ARCHES
  // =========================================================================
  const rimRadius = wheelRadius * dimensions.rimRatio;
  const isOffroadTire = dna.tireStyle === "offroad" || dna.tireStyle === "all_surface";
  const tireGeo = trackGeo(
    createTireLatheGeometry(wheelRadius, wheelWidth, rimRadius, isOffroadTire),
  );
  const rimBarrelGeo = trackGeo(createRimBarrelGeometry(rimRadius, wheelWidth));
  const hubCapGeo = trackGeo(
    new THREE.CylinderGeometry(rimRadius * 0.24, rimRadius * 0.24, wheelWidth * 0.34, 14),
  );
  hubCapGeo.rotateZ(Math.PI / 2);
  const discGeo = trackGeo(
    new THREE.CylinderGeometry(rimRadius * 0.78, rimRadius * 0.78, wheelWidth * 0.16, 20),
  );
  discGeo.rotateZ(Math.PI / 2);
  const brakeGlowGeo = trackGeo(new THREE.RingGeometry(rimRadius * 0.42, rimRadius * 0.76, 20));
  brakeGlowGeo.rotateY(Math.PI / 2);

  const spokeCount =
    dna.rimStyle === "steel_classic"
      ? 4
      : dna.rimStyle === "forged_elite"
        ? 7
        : dna.rimStyle === "rally_gold_white"
          ? 6
          : 5;
  const spokeThick =
    dna.rimStyle === "forged_elite" ? 0.065 : dna.rimStyle === "steel_classic" ? 0.16 : 0.105;
  const spokeGeo = trackGeo(
    new THREE.BoxGeometry(wheelWidth * 0.2, rimRadius * 1.66, wheelRadius * spokeThick),
  );
  const beadlockGeo = trackGeo(new THREE.TorusGeometry(rimRadius * 0.94, 0.022, 8, 20));
  beadlockGeo.rotateY(Math.PI / 2);
  const caliperGeo = trackGeo(
    new THREE.BoxGeometry(wheelWidth * 0.38, rimRadius * 0.4, rimRadius * 0.3),
  );

  // Inner dark wheel-well shroud strictly outside tire radius (cutR) & inboard bulkhead
  const wellShroudGeo = trackGeo(
    new THREE.CylinderGeometry(
      cutR * 0.985,
      cutR * 0.985,
      wheelWidth * 1.18,
      20,
      1,
      true,
      0,
      Math.PI,
    ),
  );
  wellShroudGeo.rotateZ(Math.PI / 2);
  const wellBackDiscGeo = trackGeo(new THREE.CircleGeometry(cutR * 0.96, 18, 0, Math.PI));
  wellBackDiscGeo.rotateY(Math.PI / 2);

  // Outer fender lip ring sits outside cutR (never intersects tire!)
  const archTube = dna.hasOffroadKit ? 0.048 : 0.026;
  const archGeo = trackGeo(
    new THREE.TorusGeometry(cutR + archTube * 0.55, archTube, 8, 20, Math.PI),
  );
  archGeo.rotateY(Math.PI / 2);

  const calcWheelX = (wz: number): number => {
    if (isOpenWheel) return halfW * 1.08;
    const fenderScale = activeProfile ? evalSculptScaleX(wheelRadius, wz, activeProfile) : 1.0;
    const fenderHalfW = halfW * fenderScale;
    const stanceExtra = dna.hasOffroadKit ? 0.025 : 0.0;
    return fenderHalfW - wheelWidth * 0.5 - 0.012 + stanceExtra;
  };

  const wheelPositions: { pos: [number, number, number]; isFront: boolean; isRearmost: boolean }[] =
    [
      {
        pos: [-calcWheelX(frontWheelZ), wheelRadius, frontWheelZ],
        isFront: true,
        isRearmost: false,
      },
      {
        pos: [calcWheelX(frontWheelZ), wheelRadius, frontWheelZ],
        isFront: true,
        isRearmost: false,
      },
    ];
  if (dna.wheelCount === 6) {
    wheelPositions.push(
      { pos: [-calcWheelX(midWheelZ), wheelRadius, midWheelZ], isFront: false, isRearmost: false },
      { pos: [calcWheelX(midWheelZ), wheelRadius, midWheelZ], isFront: false, isRearmost: false },
    );
  }
  wheelPositions.push(
    { pos: [-calcWheelX(rearWheelZ), wheelRadius, rearWheelZ], isFront: false, isRearmost: true },
    { pos: [calcWheelX(rearWheelZ), wheelRadius, rearWheelZ], isFront: false, isRearmost: true },
  );

  const wheels: THREE.Group[] = [];
  const frontSteerPivots: THREE.Group[] = [];

  wheelPositions.forEach(({ pos: [wx, wy, wz], isFront, isRearmost }) => {
    const sideSign = wx > 0 ? 1 : -1;

    if (!isOpenWheel) {
      const well = new THREE.Mesh(wellShroudGeo, wellMat);
      well.position.set(wx - sideSign * (wheelWidth * 0.18), wy, wz);
      chassisGroup.add(well);

      // Inboard bulkhead disc placed safely inward of the tire's inner sidewall
      const backPlate = new THREE.Mesh(wellBackDiscGeo, wellMat);
      backPlate.position.set(wx - sideSign * (wheelWidth * 0.56 + 0.03), wy, wz);
      chassisGroup.add(backPlate);

      if (dna.hasOffroadKit || isTallBody || rqTier === "elite") {
        const fenderScale = activeProfile ? evalSculptScaleX(wy, wz, activeProfile) : 1.0;
        const archMat = dna.hasOffroadKit || isTallBody ? claddingMat : paintMat;
        const arch = new THREE.Mesh(archGeo, archMat);
        arch.position.set(sideSign * (halfW * fenderScale + 0.005), wy, wz);
        chassisGroup.add(arch);
      }

      if (isRearmost && dna.hasOffroadKit) {
        addBox(
          wheelWidth * 0.9,
          0.2,
          0.035,
          wx,
          Math.max(0.12, wy - wheelRadius * 0.55),
          wz - cutR - 0.04,
          claddingMat,
          0.12,
        );
      }
    }

    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, wy, wz);
    const wheelGroup = new THREE.Group();

    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;

    const rimBarrel = new THREE.Mesh(rimBarrelGeo, rimMat);
    if (sideSign < 0) rimBarrel.scale.x = -1;

    const hub = new THREE.Mesh(hubCapGeo, rimMat);
    hub.position.x = sideSign * (wheelWidth * 0.22);

    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.x = sideSign * (wheelWidth * 0.05);

    const glowRing = new THREE.Mesh(brakeGlowGeo, brakeGlowMat);
    glowRing.position.x = sideSign * (wheelWidth * 0.14);
    if (sideSign < 0) glowRing.rotation.y = -Math.PI / 2;

    const spokeOffsetX = sideSign * (wheelWidth * 0.36);
    for (let s = 0; s < spokeCount; s++) {
      const spoke = new THREE.Mesh(
        spokeGeo,
        dna.rimStyle === "forged_elite" || dna.rimStyle === "beadlock" ? rimMat : trimMat,
      );
      spoke.position.x = spokeOffsetX;
      spoke.rotation.x = (s * Math.PI) / spokeCount;
      wheelGroup.add(spoke);
    }

    if (dna.rimStyle === "beadlock") {
      const lockRing = new THREE.Mesh(beadlockGeo, skidMat);
      lockRing.position.x = sideSign * (wheelWidth * 0.48);
      wheelGroup.add(lockRing);
    }

    if (rqTier !== "budget") {
      const caliper = new THREE.Mesh(caliperGeo, caliperMat);
      caliper.position.set(sideSign * (wheelWidth * 0.12), 0.04, -rimRadius * 0.48);
      wheelGroup.add(caliper);
    }

    wheelGroup.add(tire, rimBarrel, hub, disc, glowRing);
    steerPivot.add(wheelGroup);
    root.add(steerPivot);
    wheels.push(wheelGroup);
    if (isFront) {
      frontSteerPivots.push(steerPivot);
    }
  });

  // Sharp "TY" telemetry chevron above player's car
  let markerGroup: THREE.Group | undefined;
  let youSprite: THREE.Sprite | undefined;
  if (isPlayer) {
    markerGroup = new THREE.Group();
    const topHeight = isTallBody ? 2.52 : 2.1;
    markerGroup.position.set(0, topHeight, 0);
    const youTex = trackTex(createYouBadgeTexture());
    const spriteMat = trackMat(
      new THREE.SpriteMaterial({
        map: youTex,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    youSprite = new THREE.Sprite(spriteMat);
    youSprite.position.set(0, 0.72, 0);
    youSprite.scale.set(2.4, 1.2, 1);
    youSprite.renderOrder = 20;
    markerGroup.add(youSprite);
    root.add(markerGroup);
  }

  // DNF warning diamond
  const dnfGeo = trackGeo(new THREE.OctahedronGeometry(0.45, 0));
  const dnfMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.92 }),
  );
  const dnfBeacon = new THREE.Mesh(dnfGeo, dnfMat);
  dnfBeacon.position.set(0, 2.35, 0);
  dnfBeacon.visible = false;
  root.add(dnfBeacon);

  // Nighttime headlight beams
  const beamGeo = trackGeo(new THREE.ConeGeometry(2.3, 15, 16, 1, true));
  beamGeo.translate(0, -7.5, 0);
  beamGeo.rotateX(-Math.PI / 2);
  const beamGroup = new THREE.Group();
  const beamX = noseWidth * 0.34;
  const leftBeam = new THREE.Mesh(beamGeo, beamMat);
  leftBeam.position.set(-beamX, noseHeight, hl);
  leftBeam.rotation.x = 0.08;
  const rightBeam = new THREE.Mesh(beamGeo, beamMat);
  rightBeam.position.set(beamX, noseHeight, hl);
  rightBeam.rotation.x = 0.08;
  beamGroup.add(leftBeam, rightBeam);
  beamGroup.visible = false;
  chassisGroup.add(beamGroup);

  const setSteering = (angleRad: number) => {
    const clamped = THREE.MathUtils.clamp(angleRad, -0.45, 0.45);
    for (let i = 0; i < frontSteerPivots.length; i++) {
      frontSteerPivots[i].rotation.y = clamped;
    }
  };

  const setBoostFlash = (active: boolean) => {
    if (dna.exhaustMode === "none") {
      flameLeft.visible = false;
      flameRight.visible = false;
      return;
    }
    flameLeft.visible = active;
    flameRight.visible = active;
    if (active) {
      const flick = 0.75 + Math.random() * 0.5;
      flameLeft.scale.set(1, 1, flick);
      flameRight.scale.set(1, 1, flick);
    }
  };

  const setBraking = (braking: boolean) => {
    taillightMat.color.setHex(braking ? 0xff2b2b : 0x881313);
    brakeGlowMat.opacity = braking ? 0.72 : 0.0;
  };

  const setNightMode = (isNight: boolean) => {
    beamGroup.visible = isNight;
    headlightMat.color.setHex(isNight ? 0xffffff : era === "classic" ? 0xfde68a : 0xfef9c3);
  };

  const dispose = () => {
    disposableGeos.forEach((g) => g.dispose());
    disposableMats.forEach((m) => m.dispose());
    disposableTexs.forEach((t) => t.dispose());
  };

  return {
    root,
    chassisGroup,
    wheels,
    frontSteerPivots,
    markerGroup,
    youSprite,
    dnfBeacon,
    wheelRadius,
    rearWheelX: calcWheelX(rearWheelZ),
    rearWheelZ,
    dna,
    setSteering,
    setBoostFlash,
    setBraking,
    setNightMode,
    dispose,
  };
}
