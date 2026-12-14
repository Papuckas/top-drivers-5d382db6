import * as THREE from "three";
import type { CarSpec } from "../../types/game";
import { type ResolvedCarDna, type TireStyle, resolveCarVisualDna } from "./carVisualDna";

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
  setBoostFlash?: (active: boolean) => void;
  setBraking: (braking: boolean) => void;
  setNightMode: (isNight: boolean) => void;
  dispose: () => void;
}

function createYouBadgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath();
    ctx.moveTo(28, 14);
    ctx.lineTo(176, 14);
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
    ctx.fillStyle = tireStyle === "slick" ? "#a0a0a0" : "#969696";
    ctx.fillRect(0, 0, 128, 128);
    if (tireStyle === "offroad") {
      ctx.fillStyle = "#181818";
      for (let y = 0; y < 128; y += 18) {
        ctx.fillRect(4, y, 48, 10);
        ctx.fillRect(76, y + 8, 48, 10);
        ctx.fillRect(42, y + 4, 44, 7);
      }
    } else if (tireStyle === "all_surface") {
      ctx.strokeStyle = "#242424";
      ctx.lineWidth = 6;
      for (let y = -16; y < 144; y += 18) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(64, y + 14);
        ctx.lineTo(128, y);
        ctx.stroke();
      }
    } else if (tireStyle !== "slick") {
      ctx.strokeStyle = "#2a2a2a";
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

function createSculptedBodyGeometry(
  profilePoints: [number, number][],
  width: number,
  bevelSize = 0.06,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(profilePoints[0][0], profilePoints[0][1]);
  for (let i = 1; i < profilePoints.length; i++) {
    shape.lineTo(profilePoints[i][0], profilePoints[i][1]);
  }
  shape.closePath();
  const innerW = Math.max(0.36, width - bevelSize * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geo.translate(0, 0, -innerW * 0.5);
  geo.rotateY(-Math.PI / 2);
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
    detailCtx.fillStyle = "#b8b8b8";
    detailCtx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1800; i++) {
      const shade = 155 + ((i * 31) % 65);
      detailCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      detailCtx.fillRect((i * 37) % 128, (i * 61) % 128, 1, 1);
    }
  }
  const paintDetail = trackTex(new THREE.CanvasTexture(detailCanvas));
  paintDetail.wrapS = paintDetail.wrapT = THREE.RepeatWrapping;
  paintDetail.repeat.set(5, 5);

  const isBudgetPlain = rqTier === "budget" && era !== "nextgen" && !dna.isHero;
  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(safeColor),
      roughness: isBudgetPlain ? 0.34 : 0.18,
      metalness: isBudgetPlain ? 0.28 : 0.66,
      clearcoat: isBudgetPlain ? 0.55 : 1.0,
      clearcoatRoughness: isBudgetPlain ? 0.22 : 0.08,
      roughnessMap: paintDetail,
      bumpMap: paintDetail,
      bumpScale: 0.0018,
    }),
  );

  const secondaryDarkPaintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(safeColor).multiplyScalar(0.32),
      roughness: 0.26,
      metalness: 0.6,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    }),
  );

  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x11161f, roughness: 0.74, metalness: 0.2 }),
  );
  const claddingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.88, metalness: 0.08 }),
  );
  const wellMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: 0.95, metalness: 0.05 }),
  );
  const carbonMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x131b29,
      roughness: 0.34,
      metalness: 0.48,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    }),
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0a1626,
      roughness: 0.06,
      metalness: 0.88,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.94 }),
  );
  const skidMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa5b4, roughness: 0.45, metalness: 0.78 }),
  );
  const seatMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.85, metalness: 0.1 }),
  );
  const stripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: safeColor.toUpperCase() === "#F8FAFC" ? 0x111827 : 0xf8fafc,
      roughness: 0.28,
      metalness: 0.3,
    }),
  );
  const discMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.88 }),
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
    new THREE.MeshStandardMaterial({ color: caliperColor, roughness: 0.32, metalness: 0.45 }),
  );

  const rimColor =
    dna.rimStyle === "rally_gold_white"
      ? brandSign === "jdm" || /Subaru|Clio|Williams/i.test(car.model)
        ? 0xeab308
        : 0xf1f5f9
      : dna.rimStyle === "forged_elite"
        ? 0x262c36
        : dna.rimStyle === "beadlock"
          ? 0x1e232b
          : dna.rimStyle === "steel_classic"
            ? 0x94a3b8
            : 0xdbe3ed;
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: rimColor,
      roughness: dna.rimStyle === "steel_classic" ? 0.55 : 0.2,
      metalness: dna.rimStyle === "steel_classic" ? 0.55 : 0.88,
    }),
  );

  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: dna.tireStyle === "slick" ? 0x111318 : 0x14171d,
      roughness: dna.tireStyle === "slick" ? 0.65 : 0.9,
      metalness: 0.05,
    }),
  );
  const tread = trackTex(createTireTreadTexture(dna.tireStyle));
  tireMat.bumpMap = tread;
  tireMat.bumpScale =
    dna.tireStyle === "offroad"
      ? 0.052
      : dna.tireStyle === "all_surface"
        ? 0.028
        : dna.tireStyle === "slick"
          ? 0.002
          : 0.018;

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

  // Grounded contact shadow beneath car
  const shadowTex = trackTex(createContactShadowTexture());
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(bodyW * 1.44, bodyLen * 1.22)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.9,
      }),
    ),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.032, 0);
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

  const addSculptedHull = (
    pts: [number, number][],
    width: number,
    bevel = 0.06,
    mat: THREE.Material = paintMat,
  ) => {
    const hull = new THREE.Mesh(trackGeo(createSculptedBodyGeometry(pts, width, bevel)), mat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    chassisGroup.add(hull);
    return hull;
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

  // Aero undertray + side skirts (skipped on exposed open_wheel)
  if (silhouette !== "open_wheel") {
    addBox(bodyW * 0.96, 0.1, bodyLen * 0.95, 0, bodyBaseY + 0.05, 0, trimMat);
    const skirtMat = dna.hasOffroadKit ? claddingMat : rqTier === "elite" ? carbonMat : trimMat;
    for (const side of [-1, 1]) {
      addBox(
        0.05,
        0.08,
        bodyLen * 0.52,
        side * (bodyW * 0.5 + 0.01),
        bodyBaseY + 0.08,
        0,
        skirtMat,
      );
      if (!isTallBody && rqTier !== "budget") {
        addBox(0.014, 0.34, 0.018, side * (bodyW * 0.5 + 0.02), bodyBaseY + 0.44, -0.2, trimMat);
      }
    }
  }

  // Track where headlight/taillight/roof sit so front/rear DNA modules align accurately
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
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.14],
          [hl - 0.12, bodyBaseY + 0.58],
          [hl * 0.45, bodyBaseY + 0.72],
          [hl * 0.14, bodyBaseY + 1.24],
          [-hl * 0.78, bodyBaseY + 1.24],
          [-hl + 0.08, bodyBaseY + 0.66],
          [-hl, bodyBaseY + 0.16],
        ],
        bodyW,
        0.07,
      );
      addBox(bodyW * 0.87, 0.38, bodyLen * 0.48, 0, bodyBaseY + 0.98, -0.22, glassMat);
      noseHeight = bodyBaseY + 0.46;
      tailHeight = bodyBaseY + 0.58;
      roofHeight = bodyBaseY + 1.26;
      roofZ = -0.25;
      break;
    }

    case "compact_hatch":
    case "hot_hatch":
    case "rally_hatch": {
      const roofTop = silhouette === "compact_hatch" ? 1.18 : 1.13;
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.14],
          [hl - 0.12, bodyBaseY + 0.54],
          [hl * 0.42, bodyBaseY + 0.68],
          [hl * 0.08, bodyBaseY + roofTop],
          [-hl * 0.74, bodyBaseY + roofTop],
          [-hl + 0.08, bodyBaseY + 0.64],
          [-hl, bodyBaseY + 0.16],
        ],
        bodyW,
        0.06,
      );
      addBox(bodyW * 0.88, 0.36, bodyLen * 0.5, 0, bodyBaseY + roofTop - 0.24, -0.32, glassMat);
      addBox(bodyW * 0.9, 0.38, 0.09, 0, bodyBaseY + roofTop - 0.24, -0.32, trimMat);
      if (silhouette === "rally_hatch") {
        addBox(0.4, 0.1, 0.44, 0, bodyBaseY + roofTop + 0.05, 0.08, trimMat); // roof scoop
      }
      roofHeight = bodyBaseY + roofTop + 0.02;
      roofZ = -0.3;
      noseHeight = bodyBaseY + 0.42;
      tailHeight = bodyBaseY + 0.54;
      break;
    }

    case "retro_boxy_sedan":
    case "economy_sedan":
    case "sport_sedan":
    case "rally_sedan": {
      const isBoxy = silhouette === "retro_boxy_sedan";
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.14],
          [hl - (isBoxy ? 0.05 : 0.12), bodyBaseY + 0.54],
          [hl * 0.35, bodyBaseY + (isBoxy ? 0.62 : 0.68)],
          [hl * (isBoxy ? 0.06 : 0.02), bodyBaseY + 1.12],
          [-hl * 0.48, bodyBaseY + 1.12],
          [-hl * (isBoxy ? 0.72 : 0.76), bodyBaseY + 0.7],
          [-hl, bodyBaseY + 0.66],
          [-hl, bodyBaseY + 0.16],
        ],
        bodyW,
        isBoxy ? 0.025 : 0.06,
      );
      addBox(bodyW * 0.88, 0.35, bodyLen * 0.43, 0, bodyBaseY + 0.9, -0.18, glassMat);
      addBox(bodyW * 0.9, 0.37, 0.09, 0, bodyBaseY + 0.9, -0.2, trimMat);
      if (silhouette === "rally_sedan") {
        addBox(0.38, 0.1, 0.42, 0, bodyBaseY + 1.16, 0.05, trimMat);
      }
      roofHeight = bodyBaseY + 1.13;
      roofZ = -0.2;
      noseHeight = bodyBaseY + 0.42;
      tailHeight = bodyBaseY + 0.54;
      break;
    }

    case "fastback_gt":
    case "hero_panamera": {
      const isSportTurismo = silhouette === "hero_panamera" && car.bodyType === "Combi";
      addSculptedHull(
        isSportTurismo
          ? [
              [hl, bodyBaseY + 0.11],
              [hl - 0.18, bodyBaseY + 0.46],
              [hl * 0.28, bodyBaseY + 0.62],
              [-0.06, bodyBaseY + 1.03],
              [-hl * 0.76, bodyBaseY + 0.98],
              [-hl, bodyBaseY + 0.64],
              [-hl, bodyBaseY + 0.14],
            ]
          : [
              [hl, bodyBaseY + 0.11],
              [hl - 0.18, bodyBaseY + 0.45],
              [hl * 0.28, bodyBaseY + 0.6],
              [-0.04, bodyBaseY + 1.01],
              [-hl * 0.56, bodyBaseY + 0.94],
              [-hl * 0.88, bodyBaseY + 0.64],
              [-hl, bodyBaseY + 0.6],
              [-hl, bodyBaseY + 0.14],
            ],
        bodyW,
        0.065,
      );
      addBox(bodyW * 0.85, 0.28, bodyLen * 0.44, 0, bodyBaseY + 0.8, -0.22, glassMat);
      // Wide rear Panamera haunches
      for (const side of [-1, 1]) {
        addBox(0.1, 0.26, 1.35, side * (bodyW * 0.48), bodyBaseY + 0.44, -hl * 0.46, paintMat);
      }
      roofHeight = bodyBaseY + 1.02;
      roofZ = -0.26;
      noseHeight = bodyBaseY + 0.36;
      tailHeight = bodyBaseY + 0.5;
      hoodTopY = bodyBaseY + 0.55;
      break;
    }

    case "shooting_brake":
    case "hero_ferrari_ff": {
      // Long V12 hood, cabin set far back, sleek tapered shooting-brake rear hatch
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.11],
          [hl - 0.22, bodyBaseY + 0.44],
          [hl * 0.18, bodyBaseY + 0.58],
          [-0.22, bodyBaseY + 0.98],
          [-hl * 0.8, bodyBaseY + 0.92],
          [-hl, bodyBaseY + 0.58],
          [-hl, bodyBaseY + 0.14],
        ],
        bodyW,
        0.06,
      );
      addBox(bodyW * 0.84, 0.28, bodyLen * 0.4, 0, bodyBaseY + 0.77, -0.62, glassMat);
      // Side fender gill accents (Ferrari FF / GTC4Lusso signature)
      for (const side of [-1, 1]) {
        addBox(
          0.04,
          0.14,
          0.54,
          side * (bodyW * 0.5 + 0.01),
          bodyBaseY + 0.43,
          hl * 0.22,
          carbonMat,
        );
      }
      roofHeight = bodyBaseY + 0.98;
      roofZ = -0.58;
      noseHeight = bodyBaseY + 0.34;
      tailHeight = bodyBaseY + 0.48;
      hoodTopY = bodyBaseY + 0.52;
      hoodZ = hl * 0.45;
      break;
    }

    case "wagon_combi": {
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.14],
          [hl - 0.1, bodyBaseY + 0.54],
          [hl * 0.35, bodyBaseY + 0.68],
          [hl * 0.04, bodyBaseY + 1.14],
          [-hl * 0.86, bodyBaseY + 1.12],
          [-hl, bodyBaseY + 0.58],
          [-hl, bodyBaseY + 0.16],
        ],
        bodyW,
        0.06,
      );
      addBox(bodyW * 0.88, 0.35, bodyLen * 0.54, 0, bodyBaseY + 0.9, -0.35, glassMat);
      addBox(0.06, 0.07, bodyLen * 0.48, -bodyW * 0.34, bodyBaseY + 1.18, -0.42, chromeMat);
      addBox(0.06, 0.07, bodyLen * 0.48, bodyW * 0.34, bodyBaseY + 1.18, -0.42, chromeMat);
      roofHeight = bodyBaseY + 1.15;
      roofZ = -0.38;
      break;
    }

    case "hero_beetle": {
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.18],
          [hl - 0.18, bodyBaseY + 0.52],
          [hl * 0.35, bodyBaseY + 0.72],
          [0.12, bodyBaseY + 1.24],
          [-0.48, bodyBaseY + 1.22],
          [-hl + 0.14, bodyBaseY + 0.68],
          [-hl, bodyBaseY + 0.2],
        ],
        bodyW * 0.92,
        0.09,
      );
      addBox(bodyW * 0.78, 0.34, bodyLen * 0.42, 0, bodyBaseY + 0.96, -0.15, glassMat);
      // Iconic curved running boards & outboard fender pods
      for (const side of [-1, 1]) {
        addBox(0.12, 0.08, bodyLen * 0.42, side * (bodyW * 0.48), bodyBaseY + 0.14, 0, trimMat);
        addCylinder(
          0.24,
          0.24,
          0.18,
          12,
          side * (bodyW * 0.43),
          bodyBaseY + 0.42,
          hl * 0.62,
          paintMat,
          0,
          Math.PI / 2,
        );
      }
      roofHeight = bodyBaseY + 1.25;
      roofZ = -0.18;
      noseHeight = bodyBaseY + 0.44;
      tailHeight = bodyBaseY + 0.48;
      break;
    }

    case "hero_911": {
      // Iconic sloped 911 hood flanked by raised frog-eye fenders & teardrop fastback rear
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.11],
          [hl - 0.2, bodyBaseY + 0.44],
          [hl * 0.28, bodyBaseY + 0.58],
          [0.08, bodyBaseY + 1.02],
          [-hl * 0.46, bodyBaseY + 0.96],
          [-hl * 0.85, bodyBaseY + 0.64],
          [-hl, bodyBaseY + 0.54],
          [-hl, bodyBaseY + 0.14],
        ],
        bodyW,
        0.07,
      );
      // Raised front fender crests
      for (const side of [-1, 1]) {
        addBox(
          0.32,
          0.16,
          1.15,
          side * (bodyW * 0.34),
          bodyBaseY + 0.48,
          hl * 0.54,
          paintMat,
          0.14,
        );
      }
      addBox(bodyW * 0.82, 0.28, bodyLen * 0.42, 0, bodyBaseY + 0.8, -0.18, glassMat);
      // Rear engine deck vents
      addBox(bodyW * 0.62, 0.06, 0.55, 0, bodyBaseY + 0.64, -hl * 0.72, trimMat);
      roofHeight = bodyBaseY + 1.03;
      roofZ = -0.2;
      noseHeight = bodyBaseY + 0.42;
      tailHeight = bodyBaseY + 0.5;
      break;
    }

    case "roadster": {
      // Open-top cockpit: NO roof! Seats + twin roll hoops + low raked windshield
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.12],
          [hl - 0.18, bodyBaseY + 0.46],
          [hl * 0.24, bodyBaseY + 0.6],
          [-hl * 0.65, bodyBaseY + 0.62],
          [-hl, bodyBaseY + 0.56],
          [-hl, bodyBaseY + 0.14],
        ],
        bodyW,
        0.06,
      );
      // Raked windshield
      addBox(bodyW * 0.84, 0.34, 0.08, 0, bodyBaseY + 0.74, 0.36, glassMat, -0.58);
      // Dark interior cockpit + 2 bucket seats + roll hoops
      addBox(bodyW * 0.78, 0.14, 1.18, 0, bodyBaseY + 0.56, -0.22, wellMat);
      for (const side of [-1, 1]) {
        addBox(0.38, 0.34, 0.26, side * 0.34, bodyBaseY + 0.72, -0.45, seatMat, -0.15);
        addCylinder(0.045, 0.045, 0.32, 10, side * 0.34, bodyBaseY + 0.8, -0.64, chromeMat);
      }
      roofHeight = bodyBaseY + 0.92;
      roofZ = -0.4;
      noseHeight = bodyBaseY + 0.36;
      tailHeight = bodyBaseY + 0.48;
      break;
    }

    case "open_wheel": {
      // Ariel Atom / Nomad / Caterham exoskeleton + exposed outrigger wheels
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.14],
          [hl - 0.14, bodyBaseY + 0.36],
          [hl * 0.22, bodyBaseY + 0.52],
          [-hl * 0.55, bodyBaseY + 0.54],
          [-hl, bodyBaseY + 0.44],
          [-hl, bodyBaseY + 0.14],
        ],
        bodyW * 0.46,
        0.04,
      );
      // Tubular side cage rails + seats + roll bar hoop
      for (const side of [-1, 1]) {
        addCylinder(
          0.035,
          0.035,
          1.45,
          8,
          side * 0.46,
          bodyBaseY + 0.46,
          -0.1,
          carbonMat,
          Math.PI / 2,
        );
        addCylinder(
          0.035,
          0.035,
          1.35,
          8,
          side * 0.44,
          bodyBaseY + 0.62,
          -0.12,
          paintMat,
          Math.PI / 2,
        );
        // Suspension wishbone arms reaching to exposed wheels
        addBox(
          bodyW * 0.46,
          0.045,
          0.07,
          side * (bodyW * 0.26),
          bodyBaseY + 0.24,
          bodyLen * 0.31,
          trimMat,
        );
        addBox(
          bodyW * 0.46,
          0.045,
          0.07,
          side * (bodyW * 0.26),
          bodyBaseY + 0.24,
          -bodyLen * 0.31,
          trimMat,
        );
        addBox(0.32, 0.38, 0.24, side * 0.22, bodyBaseY + 0.58, -0.34, seatMat, -0.14);
      }
      // Tall roll hoop behind seats
      addBox(0.74, 0.06, 0.07, 0, bodyBaseY + 1.04, -0.58, carbonMat);
      addCylinder(0.038, 0.038, 0.54, 8, -0.34, bodyBaseY + 0.78, -0.58, carbonMat);
      addCylinder(0.038, 0.038, 0.54, 8, 0.34, bodyBaseY + 0.78, -0.58, carbonMat);
      if (dna.hasOffroadKit) {
        addBox(0.76, 0.09, 0.12, 0, bodyBaseY + 1.11, -0.56, trimMat);
        addBox(0.62, 0.06, 0.05, 0, bodyBaseY + 1.11, -0.49, headlightMat);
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
      addSculptedHull(
        [
          [hl, bodyBaseY + (isDaytona ? 0.12 : 0.16)],
          [hl - (isDaytona ? 0.36 : 0.08), bodyBaseY + (isDaytona ? 0.42 : 0.54)],
          [hl * 0.2, bodyBaseY + 0.66],
          [-0.08, bodyBaseY + 1.06],
          [-hl * 0.56, bodyBaseY + 1.02],
          [-hl * 0.84, bodyBaseY + 0.68],
          [-hl, bodyBaseY + 0.65],
          [-hl, bodyBaseY + 0.16],
        ],
        bodyW,
        0.045,
      );
      addBox(bodyW * 0.85, 0.3, bodyLen * 0.38, 0, bodyBaseY + 0.83, -0.28, glassMat);
      roofHeight = bodyBaseY + 1.07;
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
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.12],
          [hl - 0.18, bodyBaseY + 0.48],
          [hl * 0.26, bodyBaseY + 0.62],
          [-0.06, bodyBaseY + 1.03],
          [-hl * 0.5, bodyBaseY + 0.98],
          [-hl * 0.84, bodyBaseY + 0.65],
          [-hl, bodyBaseY + 0.61],
          [-hl, bodyBaseY + 0.14],
        ],
        bodyW,
        0.06,
      );
      addBox(bodyW * 0.84, 0.3, bodyLen * 0.4, 0, bodyBaseY + 0.8, -0.24, glassMat);
      roofHeight = bodyBaseY + 1.04;
      roofZ = -0.24;
      noseHeight = bodyBaseY + 0.38;
      tailHeight = bodyBaseY + 0.51;
      break;
    }

    case "crossover_suv": {
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.16],
          [hl - 0.15, bodyBaseY + 0.68],
          [hl * 0.34, bodyBaseY + 0.82],
          [hl * 0.04, bodyBaseY + 1.38],
          [-hl * 0.66, bodyBaseY + 1.35],
          [-hl + 0.1, bodyBaseY + 0.84],
          [-hl, bodyBaseY + 0.18],
        ],
        bodyW,
        0.065,
      );
      addBox(bodyW * 0.88, 0.38, bodyLen * 0.48, 0, bodyBaseY + 1.1, -0.24, glassMat);
      addBox(0.06, 0.06, bodyLen * 0.44, -bodyW * 0.34, bodyBaseY + 1.4, -0.28, chromeMat);
      addBox(0.06, 0.06, bodyLen * 0.44, bodyW * 0.34, bodyBaseY + 1.4, -0.28, chromeMat);
      roofHeight = bodyBaseY + 1.41;
      roofZ = -0.28;
      noseHeight = bodyBaseY + 0.54;
      tailHeight = bodyBaseY + 0.72;
      break;
    }

    case "boxy_offroad":
    case "hero_defender_wrangler":
    case "hero_gwagon": {
      const isGwagon = silhouette === "hero_gwagon";
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.16],
          [hl - 0.03, bodyBaseY + 0.76],
          [hl * 0.32, bodyBaseY + 0.86],
          [hl * 0.22, bodyBaseY + 1.48],
          [-hl * 0.9, bodyBaseY + 1.48],
          [-hl, bodyBaseY + 0.76],
          [-hl, bodyBaseY + 0.18],
        ],
        bodyW,
        isGwagon ? 0.03 : 0.04,
      );
      addBox(bodyW * 0.9, 0.44, bodyLen * 0.56, 0, bodyBaseY + 1.17, -0.35, glassMat);
      // Iconic G-Wagon hood fender turn-signal pods
      if (isGwagon) {
        for (const side of [-1, 1]) {
          addBox(0.09, 0.07, 0.18, side * (bodyW * 0.42), bodyBaseY + 0.89, hl * 0.72, amberMat);
          // Protective side rub strip
          addBox(
            0.03,
            0.05,
            bodyLen * 0.84,
            side * (bodyW * 0.5 + 0.01),
            bodyBaseY + 0.58,
            0,
            trimMat,
          );
        }
      } else {
        // Front rugged bull-bar bumper on Defender / Wrangler
        addBox(bodyW * 0.76, 0.18, 0.16, 0, bodyBaseY + 0.44, hl + 0.1, trimMat);
        addBox(bodyW * 0.52, 0.22, 0.08, 0, bodyBaseY + 0.62, hl + 0.11, trimMat);
      }
      // Rear-door mounted spare wheel!
      addCylinder(
        wheelRadius * 0.84,
        wheelRadius * 0.84,
        0.24,
        16,
        0,
        bodyBaseY + 0.76,
        -hl - 0.12,
        tireMat,
        Math.PI / 2,
      );
      addCylinder(
        wheelRadius * 0.55,
        wheelRadius * 0.55,
        0.26,
        14,
        0,
        bodyBaseY + 0.76,
        -hl - 0.13,
        isGwagon ? paintMat : rimMat,
        Math.PI / 2,
      );
      roofHeight = bodyBaseY + 1.5;
      roofZ = -0.35;
      noseHeight = bodyBaseY + 0.62;
      tailHeight = bodyBaseY + 0.62;
      break;
    }

    case "hero_gwagon_6x6": {
      // Stretched G-Class double-cab + open rear pickup bed + 3 axles!
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.18],
          [hl - 0.03, bodyBaseY + 0.82],
          [hl * 0.38, bodyBaseY + 0.92],
          [hl * 0.28, bodyBaseY + 1.54],
          [-0.28, bodyBaseY + 1.54],
          [-0.44, bodyBaseY + 0.94],
          [-hl, bodyBaseY + 0.92],
          [-hl, bodyBaseY + 0.2],
        ],
        bodyW,
        0.03,
      );
      addBox(bodyW * 0.9, 0.44, 1.9, 0, bodyBaseY + 1.22, 0.45, glassMat);
      addBox(bodyW * 0.74, 0.08, 1.65, 0, bodyBaseY + 0.93, -1.48, trimMat); // bed liner
      for (const side of [-1, 1]) {
        addBox(0.09, 0.07, 0.18, side * (bodyW * 0.42), bodyBaseY + 0.95, hl * 0.76, amberMat);
        // Roll cage bars over rear pickup bed
        addCylinder(
          0.045,
          0.045,
          0.58,
          8,
          side * (bodyW * 0.36),
          bodyBaseY + 1.2,
          -0.78,
          chromeMat,
        );
      }
      addCylinder(
        0.045,
        0.045,
        bodyW * 0.74,
        8,
        0,
        bodyBaseY + 1.48,
        -0.78,
        chromeMat,
        0,
        Math.PI / 2,
      );
      roofHeight = bodyBaseY + 1.56;
      roofZ = 0.45;
      noseHeight = bodyBaseY + 0.66;
      tailHeight = bodyBaseY + 0.74;
      break;
    }

    case "hero_hummer": {
      // Ultra-wide squared armored military Hummer stance
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.18],
          [hl - 0.04, bodyBaseY + 0.78],
          [hl * 0.34, bodyBaseY + 0.88],
          [hl * 0.24, bodyBaseY + 1.38],
          [-hl * 0.88, bodyBaseY + 1.38],
          [-hl, bodyBaseY + 0.8],
          [-hl, bodyBaseY + 0.2],
        ],
        bodyW,
        0.03,
      );
      // Narrow aggressive gun-slit glasshouse
      addBox(bodyW * 0.91, 0.32, bodyLen * 0.55, 0, bodyBaseY + 1.14, -0.3, glassMat);
      // 5 amber roof clearance marker lights
      for (let i = -2; i <= 2; i++) {
        addBox(0.09, 0.05, 0.08, i * 0.22, bodyBaseY + 1.41, hl * 0.24, amberMat);
      }
      // Heavy front winch bumper
      addBox(bodyW * 0.88, 0.2, 0.16, 0, bodyBaseY + 0.36, hl + 0.09, trimMat);
      roofHeight = bodyBaseY + 1.42;
      roofZ = -0.3;
      noseHeight = bodyBaseY + 0.64;
      tailHeight = bodyBaseY + 0.64;
      break;
    }

    case "pickup_classic":
    case "trophy_truck": {
      const isTrophy = silhouette === "trophy_truck";
      addBox(bodyW, 0.66, bodyLen * 0.56, 0, bodyBaseY + 0.52, hl * 0.42, paintMat);
      addBox(bodyW * 0.88, 0.52, bodyLen * 0.32, 0, bodyBaseY + 1.08, 0.34, glassMat);
      addBox(bodyW * 0.89, 0.09, bodyLen * 0.3, 0, bodyBaseY + 1.36, 0.28, paintMat);
      addBox(bodyW, 0.26, bodyLen * 0.42, 0, bodyBaseY + 0.31, -hl * 0.54, paintMat);
      addBox(0.15, 0.42, bodyLen * 0.42, -bodyW * 0.44, bodyBaseY + 0.62, -hl * 0.54, paintMat);
      addBox(0.15, 0.42, bodyLen * 0.42, bodyW * 0.44, bodyBaseY + 0.62, -hl * 0.54, paintMat);
      addBox(bodyW, 0.42, 0.14, 0, bodyBaseY + 0.62, -hl + 0.08, paintMat);
      addBox(bodyW * 0.72, 0.06, bodyLen * 0.38, 0, bodyBaseY + 0.45, -hl * 0.54, trimMat);
      if (isTrophy) {
        // Baja chase rack + angled dual spare tires in pickup bed!
        for (const side of [-1, 1]) {
          addBox(0.08, 0.48, 0.08, side * (bodyW * 0.38), bodyBaseY + 1.02, -0.58, carbonMat);
          addCylinder(
            wheelRadius * 0.82,
            wheelRadius * 0.82,
            0.24,
            14,
            side * 0.4,
            bodyBaseY + 0.82,
            -1.45,
            tireMat,
            0.35,
            Math.PI / 2,
          );
        }
        addBox(bodyW * 0.78, 0.08, 0.08, 0, bodyBaseY + 1.26, -0.58, carbonMat);
        // Raptor amber grille markers
        for (const gx of [-0.18, 0, 0.18]) {
          addBox(0.08, 0.05, 0.06, gx, bodyBaseY + 0.7, hl + 0.03, amberMat);
        }
      } else {
        for (const side of [-1, 1]) {
          addBox(0.08, 0.46, 0.08, side * (bodyW * 0.38), bodyBaseY + 1.0, -0.58, chromeMat);
        }
        addBox(bodyW * 0.78, 0.08, 0.08, 0, bodyBaseY + 1.24, -0.58, chromeMat);
      }
      roofHeight = bodyBaseY + 1.4;
      roofZ = 0.28;
      noseHeight = bodyBaseY + 0.64;
      tailHeight = bodyBaseY + 0.64;
      break;
    }

    case "hero_bugatti": {
      // Contrast two-tone Chiron/Veyron + signature side C-line sweep + rear fin
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.1],
          [hl - 0.24, bodyBaseY + 0.38],
          [hl * 0.34, bodyBaseY + 0.54],
          [0.28, bodyBaseY + 0.89],
          [-0.44, bodyBaseY + 0.88],
          [-hl * 0.74, bodyBaseY + 0.6],
          [-hl, bodyBaseY + 0.56],
          [-hl, bodyBaseY + 0.12],
        ],
        bodyW,
        0.06,
      );
      addBox(bodyW * 0.8, 0.28, 1.65, 0, bodyBaseY + 0.69, 0.08, glassMat);
      // Darker rear section + Bugatti side C-arch
      addBox(bodyW * 0.99, 0.42, 1.55, 0, bodyBaseY + 0.38, -hl * 0.44, secondaryDarkPaintMat);
      for (const side of [-1, 1]) {
        addCylinder(
          0.42,
          0.42,
          0.06,
          16,
          side * (bodyW * 0.505),
          bodyBaseY + 0.48,
          -0.08,
          chromeMat,
          0,
          Math.PI / 2,
        );
      }
      // Central spine fin
      addBox(0.05, 0.14, 1.1, 0, bodyBaseY + 0.82, -0.82, carbonMat);
      roofHeight = bodyBaseY + 0.9;
      roofZ = -0.1;
      noseHeight = bodyBaseY + 0.34;
      tailHeight = bodyBaseY + 0.46;
      break;
    }

    case "hero_countach":
    case "hero_f40": {
      const isF40 = silhouette === "hero_f40";
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.09],
          [hl - 0.32, bodyBaseY + 0.32],
          [hl * 0.36, bodyBaseY + 0.48],
          [0.24, bodyBaseY + 0.82],
          [-0.42, bodyBaseY + 0.82],
          [-hl * 0.78, bodyBaseY + 0.58],
          [-hl, bodyBaseY + 0.56],
          [-hl, bodyBaseY + 0.12],
        ],
        bodyW,
        0.025,
      );
      addBox(bodyW * 0.78, 0.26, 1.5, 0, bodyBaseY + 0.64, 0.06, glassMat);
      // Slatted rear engine bay louvers
      for (let l = 0; l < 4; l++) {
        addBox(
          bodyW * 0.64,
          0.04,
          0.14,
          0,
          bodyBaseY + 0.62,
          -0.75 - l * 0.24,
          isF40 ? carbonMat : trimMat,
        );
      }
      for (const side of [-1, 1]) {
        addBox(0.1, 0.22, 0.92, side * (bodyW * 0.5), bodyBaseY + 0.34, -0.35, trimMat);
      }
      roofHeight = bodyBaseY + 0.84;
      roofZ = -0.1;
      noseHeight = bodyBaseY + 0.26;
      tailHeight = bodyBaseY + 0.44;
      break;
    }

    case "hero_escudo": {
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.11],
          [hl - 0.16, bodyBaseY + 0.44],
          [hl * 0.35, bodyBaseY + 0.62],
          [0.06, bodyBaseY + 1.06],
          [-hl * 0.6, bodyBaseY + 1.02],
          [-hl + 0.1, bodyBaseY + 0.64],
          [-hl, bodyBaseY + 0.16],
        ],
        bodyW,
        0.04,
      );
      // Colossal Pikes Peak front splitter + canards
      addBox(bodyW + 0.38, 0.06, 0.62, 0, bodyBaseY + 0.09, hl + 0.06, carbonMat);
      addBox(bodyW * 0.84, 0.3, 1.65, 0, bodyBaseY + 0.83, -0.2, glassMat);
      roofHeight = bodyBaseY + 1.08;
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
      addSculptedHull(
        [
          [hl, bodyBaseY + 0.1],
          [hl - 0.24, bodyBaseY + 0.35],
          [hl * 0.36, bodyBaseY + 0.5],
          [0.28, bodyBaseY + 0.84],
          [-0.42, bodyBaseY + 0.84],
          [-hl * 0.74, bodyBaseY + 0.56],
          [-hl, bodyBaseY + 0.52],
          [-hl, bodyBaseY + 0.12],
        ],
        bodyW,
        silhouette === "hero_huracan" ? 0.03 : 0.05,
      );
      addBox(bodyW * 0.76, 0.27, 1.6, 0, bodyBaseY + 0.65, 0.08, glassMat);
      for (const side of [-1, 1]) {
        addBox(0.11, 0.24, 1.1, side * (bodyW * 0.51), bodyBaseY + 0.34, -0.35, carbonMat);
      }
      // Engine deck glass/louvers
      addBox(bodyW * 0.68, 0.07, 1.0, 0, bodyBaseY + 0.61, -1.2, carbonMat);
      if (isGtr || isHyper) {
        addBox(0.28, 0.11, 0.58, 0, bodyBaseY + 0.88, -0.1, carbonMat); // roof aero scoop
      }
      roofHeight = bodyBaseY + 0.86;
      roofZ = -0.1;
      noseHeight = bodyBaseY + 0.3;
      tailHeight = bodyBaseY + 0.44;
      break;
    }
  }

  // =========================================================================
  // 2. RQ TIER AERO + RACING STRIPES + HOOD SCOOP
  // =========================================================================
  if (rqTier === "elite" && !dna.hasOffroadKit && silhouette !== "open_wheel" && !isTallBody) {
    addBox(bodyW + 0.16, 0.045, 0.38, 0, bodyBaseY + 0.08, hl - 0.02, carbonMat);
  } else if (
    rqTier === "sport" &&
    !dna.hasOffroadKit &&
    silhouette !== "open_wheel" &&
    !isTallBody
  ) {
    addBox(bodyW + 0.06, 0.035, 0.24, 0, bodyBaseY + 0.08, hl - 0.02, trimMat);
  }

  if (dna.hasHoodScoop && silhouette !== "open_wheel") {
    addBox(0.46, 0.11, 0.52, 0, hoodTopY + 0.04, hoodZ, trimMat, 0.08);
    addBox(0.34, 0.06, 0.06, 0, hoodTopY + 0.06, hoodZ + 0.25, wellMat);
  }

  if (dna.hasRacingStripes && silhouette !== "open_wheel") {
    for (const sx of [-0.14, 0.14]) {
      addBox(0.11, 0.02, 1.35, sx, hoodTopY + 0.02, hl * 0.54, stripeMat, 0.11);
      addBox(0.11, 0.02, 0.92, sx, roofHeight + 0.01, roofZ, stripeMat);
    }
  }

  // Side mirrors
  if (silhouette !== "open_wheel") {
    const mirrorY = isTallBody ? bodyBaseY + 0.94 : bodyBaseY + 0.69;
    const mirrorMat = isBudgetPlain ? trimMat : rqTier === "elite" ? carbonMat : paintMat;
    addBox(0.16, 0.09, 0.14, -bodyW * 0.53, mirrorY, 0.42, mirrorMat);
    addBox(0.16, 0.09, 0.14, bodyW * 0.53, mirrorY, 0.42, mirrorMat);
  }

  // =========================================================================
  // 3. OFFROAD / RALLY KIT (works cleanly on Low, Medium, High!)
  // =========================================================================
  if (dna.hasOffroadKit) {
    // Brushed aluminum skid plate beneath front bumper
    addBox(bodyW * 0.62, 0.07, 0.36, 0, bodyBaseY + 0.09, hl - 0.04, skidMat, 0.28);

    // Front rally LED light pods
    const podY = noseHeight + 0.08;
    addBox(0.92, 0.07, 0.12, 0, podY - 0.05, hl + 0.04, trimMat);
    const podOffsets = rqTier === "budget" ? [-0.22, 0.22] : [-0.34, -0.11, 0.11, 0.34];
    for (const px of podOffsets) {
      addCylinder(0.085, 0.085, 0.08, 10, px, podY + 0.03, hl + 0.07, headlightMat, Math.PI / 2);
    }

    // Roof air snorkel (Huracán Sterrato / Rally Supercars)
    if (dna.hasRoofSnorkel) {
      addBox(0.32, 0.13, 0.64, 0, roofHeight + 0.06, roofZ - 0.12, claddingMat);
      addBox(0.24, 0.07, 0.06, 0, roofHeight + 0.08, roofZ + 0.2, wellMat);
    }

    // Roof expedition rack + LED light bar (911 Dakar / G-Wagon / SUVs)
    if (dna.hasRoofRack) {
      addBox(bodyW * 0.68, 0.06, 1.28, 0, roofHeight + 0.04, roofZ, claddingMat);
      addBox(bodyW * 0.56, 0.07, 0.08, 0, roofHeight + 0.09, roofZ + 0.6, headlightMat);
    }
  }

  // =========================================================================
  // 4. FRONT GRILLE & ERA/BRAND HEADLIGHTS (+Z)
  // =========================================================================
  if (silhouette !== "open_wheel") {
    if (brandSign === "bmw") {
      // Iconic twin kidney grilles
      for (const kx of [-0.19, 0.19]) {
        addBox(0.26, 0.2, 0.09, kx, noseHeight - 0.06, hl + 0.015, trimMat);
        addBox(0.28, 0.22, 0.06, kx, noseHeight - 0.06, hl + 0.005, chromeMat);
      }
    } else if (brandSign === "bugatti") {
      // Signature Bugatti horseshoe grille
      addCylinder(0.22, 0.2, 0.09, 14, 0, noseHeight - 0.04, hl + 0.015, wellMat, Math.PI / 2);
      addCylinder(0.24, 0.22, 0.06, 14, 0, noseHeight - 0.04, hl + 0.005, chromeMat, Math.PI / 2);
    } else if (silhouette === "hero_hummer") {
      // 7-slot military grille
      addBox(bodyW * 0.72, 0.24, 0.08, 0, noseHeight + 0.03, hl + 0.01, chromeMat);
      for (let i = -3; i <= 3; i++) {
        addBox(0.08, 0.18, 0.09, i * 0.19, noseHeight + 0.03, hl + 0.018, wellMat);
      }
    } else if (!dna.isElectric) {
      addBox(bodyW * 0.54, 0.19, 0.08, 0, noseHeight - 0.08, hl + 0.01, trimMat);
    }

    // Headlights by Era + Hero model
    if (
      era === "classic" ||
      silhouette === "hero_911" ||
      silhouette === "hero_beetle" ||
      silhouette === "hero_gwagon" ||
      silhouette === "hero_gwagon_6x6" ||
      silhouette === "hero_defender_wrangler"
    ) {
      for (const side of [-1, 1]) {
        addCylinder(
          0.115,
          0.115,
          0.08,
          14,
          side * (bodyW * 0.34),
          noseHeight + 0.02,
          hl + 0.01,
          headlightMat,
          Math.PI / 2,
        );
        if (era === "classic") {
          addCylinder(
            0.085,
            0.085,
            0.08,
            12,
            side * (bodyW * 0.21),
            noseHeight + 0.02,
            hl + 0.01,
            headlightMat,
            Math.PI / 2,
          );
        }
      }
      if (era === "classic") {
        addBox(bodyW * 0.92, 0.07, 0.1, 0, bodyBaseY + 0.22, hl + 0.04, chromeMat);
      }
    } else if (dna.hasPopUpLook) {
      for (const side of [-1, 1]) {
        addBox(
          0.32,
          0.09,
          0.24,
          side * (bodyW * 0.32),
          noseHeight + 0.06,
          hl - 0.14,
          paintMat,
          -0.18,
        );
        addBox(0.28, 0.07, 0.04, side * (bodyW * 0.32), noseHeight + 0.07, hl - 0.03, headlightMat);
      }
    } else {
      const hW = era === "nextgen" ? 0.42 : 0.36;
      const hH = era === "nextgen" ? 0.07 : 0.11;
      for (const side of [-1, 1]) {
        addBox(hW, hH, 0.08, side * (bodyW * 0.34), noseHeight, hl + 0.015, headlightMat);
        if (era === "nextgen" || rqTier !== "budget") {
          addBox(
            hW + 0.04,
            0.028,
            0.085,
            side * (bodyW * 0.34),
            noseHeight - 0.055,
            hl + 0.02,
            drlMat,
          );
        }
      }
    }
  } else {
    // Open-wheel nose headlights
    for (const side of [-1, 1]) {
      addCylinder(
        0.065,
        0.065,
        0.08,
        10,
        side * 0.26,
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
  if (silhouette !== "open_wheel") {
    const diffMat = rqTier === "budget" ? trimMat : carbonMat;
    addBox(bodyW * 0.76, 0.14, 0.12, 0, bodyBaseY + 0.14, -hl - 0.01, diffMat);
    if (rqTier === "elite" || !dna.isElectric) {
      for (const fx of [-0.26, -0.1, 0.1, 0.26]) {
        addBox(0.03, 0.11, 0.15, fx, bodyBaseY + 0.13, -hl - 0.03, diffMat);
      }
    }
    if (era === "classic") {
      addBox(bodyW * 0.9, 0.07, 0.1, 0, bodyBaseY + 0.24, -hl - 0.04, chromeMat);
    }

    // Taillights (full-width LED bar, Ferrari 4 round lights, or twin lenses)
    if (dna.hasRearLightBar) {
      addBox(bodyW * 0.88, 0.06, 0.085, 0, tailHeight, -hl - 0.02, taillightMat);
    } else if (brandSign === "ferrari" || silhouette === "hero_jdm_legend") {
      for (const rx of [-bodyW * 0.36, -bodyW * 0.24, bodyW * 0.24, bodyW * 0.36]) {
        addCylinder(0.075, 0.075, 0.08, 12, rx, tailHeight, -hl - 0.015, taillightMat, Math.PI / 2);
      }
    } else {
      addBox(0.46, 0.1, 0.08, -bodyW * 0.31, tailHeight, -hl - 0.015, taillightMat);
      addBox(0.46, 0.1, 0.08, bodyW * 0.31, tailHeight, -hl - 0.015, taillightMat);
    }
    addBox(0.46, 0.04, 0.07, 0, bodyBaseY + (isTallBody ? 1.38 : 0.72), -hl + 0.08, taillightMat);
  } else {
    addBox(0.24, 0.07, 0.06, -0.26, tailHeight, -hl - 0.01, taillightMat);
    addBox(0.24, 0.07, 0.06, 0.26, tailHeight, -hl - 0.01, taillightMat);
  }

  // Rear wings & spoilers
  const wingMat =
    dna.isHero && silhouette === "hero_f40" ? paintMat : rqTier === "budget" ? trimMat : carbonMat;
  if (dna.wingMode === "lip") {
    addBox(bodyW * 0.86, 0.055, 0.18, 0, tailHeight + 0.18, -hl + 0.1, wingMat, -0.22);
  } else if (dna.wingMode === "hatch_roof") {
    addBox(bodyW * 0.88, 0.07, 0.28, 0, roofHeight + 0.02, -hl + 0.22, wingMat, -0.12);
  } else if (dna.wingMode === "gt_mid") {
    addBox(bodyW * 0.96, 0.06, 0.34, 0, tailHeight + 0.4, -hl + 0.12, wingMat);
    for (const sx of [-0.54, 0.54]) {
      addBox(0.055, 0.32, 0.16, sx, tailHeight + 0.23, -hl + 0.14, carbonMat);
    }
  } else if (dna.wingMode === "gt_swan") {
    addBox(bodyW + 0.2, 0.06, 0.44, 0, tailHeight + 0.64, -hl + 0.08, carbonMat);
    addBox(0.04, 0.22, 0.48, -(bodyW * 0.5 + 0.1), tailHeight + 0.64, -hl + 0.08, paintMat);
    addBox(0.04, 0.22, 0.48, bodyW * 0.5 + 0.1, tailHeight + 0.64, -hl + 0.08, paintMat);
    for (const sx of [-0.56, 0.56]) {
      addBox(0.06, 0.62, 0.16, sx, tailHeight + 0.33, -hl + 0.1, carbonMat);
    }
  } else if (dna.wingMode === "f40_integrated") {
    addBox(bodyW * 0.98, 0.08, 0.38, 0, tailHeight + 0.44, -hl + 0.14, paintMat);
    for (const sx of [-bodyW * 0.44, bodyW * 0.44]) {
      addBox(0.11, 0.46, 0.36, sx, tailHeight + 0.22, -hl + 0.14, paintMat);
    }
  } else if (dna.wingMode === "countach_v") {
    addBox(bodyW * 1.04, 0.06, 0.34, 0, tailHeight + 0.48, -hl + 0.14, paintMat);
    for (const sx of [-0.48, 0.48]) {
      addBox(0.07, 0.46, 0.24, sx, tailHeight + 0.24, -hl + 0.14, paintMat);
    }
  } else if (dna.wingMode === "daytona_bridge") {
    // Towering 1969 Charger Daytona / Superbird aero wing!
    addBox(bodyW * 0.98, 0.07, 0.34, 0, bodyBaseY + 1.42, -hl + 0.14, paintMat);
    addBox(0.06, 0.82, 0.28, -bodyW * 0.44, bodyBaseY + 1.0, -hl + 0.14, paintMat, 0, -0.06);
    addBox(0.06, 0.82, 0.28, bodyW * 0.44, bodyBaseY + 1.0, -hl + 0.14, paintMat, 0, 0.06);
  } else if (dna.wingMode === "escudo_twin") {
    // Suzuki Escudo Pikes Peak colossal twin-deck wing!
    addBox(bodyW + 0.36, 0.07, 0.46, 0, tailHeight + 0.56, -hl + 0.12, paintMat);
    addBox(bodyW + 0.28, 0.06, 0.36, 0, tailHeight + 0.88, -hl + 0.18, carbonMat);
    for (const sx of [-(bodyW * 0.5 + 0.15), bodyW * 0.5 + 0.15]) {
      addBox(0.06, 0.94, 0.52, sx, tailHeight + 0.46, -hl + 0.15, paintMat);
    }
  }

  // Exhaust tips + backfire flames
  const flameGeo = trackGeo(new THREE.ConeGeometry(0.085, 0.55, 8));
  flameGeo.rotateX(-Math.PI / 2);
  const flameLeft = new THREE.Mesh(flameGeo, exhaustFlameMat);
  const flameRight = new THREE.Mesh(flameGeo, exhaustFlameMat);
  flameLeft.visible = false;
  flameRight.visible = false;
  chassisGroup.add(flameLeft, flameRight);

  if (dna.exhaustMode === "single") {
    addBox(0.09, 0.09, 0.18, -0.44, bodyBaseY + 0.16, -hl - 0.04, chromeMat);
    flameLeft.position.set(-0.44, bodyBaseY + 0.16, -hl - 0.34);
    flameRight.position.set(-0.44, bodyBaseY + 0.16, -hl - 0.34);
  } else if (dna.exhaustMode === "dual") {
    addBox(0.1, 0.1, 0.18, -0.46, bodyBaseY + 0.16, -hl - 0.04, chromeMat);
    addBox(0.1, 0.1, 0.18, 0.46, bodyBaseY + 0.16, -hl - 0.04, chromeMat);
    flameLeft.position.set(-0.46, bodyBaseY + 0.16, -hl - 0.34);
    flameRight.position.set(0.46, bodyBaseY + 0.16, -hl - 0.34);
  } else if (dna.exhaustMode === "quad") {
    for (const ex of [-0.56, -0.42, 0.42, 0.56]) {
      addBox(0.09, 0.09, 0.2, ex, bodyBaseY + 0.16, -hl - 0.04, chromeMat);
    }
    flameLeft.position.set(-0.49, bodyBaseY + 0.16, -hl - 0.34);
    flameRight.position.set(0.49, bodyBaseY + 0.16, -hl - 0.34);
  } else if (dna.exhaustMode === "side") {
    // G-Wagon dual side-exit pipes!
    for (const side of [-1, 1]) {
      addCylinder(
        0.05,
        0.05,
        0.26,
        8,
        side * (bodyW * 0.52),
        bodyBaseY + 0.14,
        -0.48,
        chromeMat,
        Math.PI / 2,
      );
      addCylinder(
        0.05,
        0.05,
        0.26,
        8,
        side * (bodyW * 0.52),
        bodyBaseY + 0.14,
        -0.62,
        chromeMat,
        Math.PI / 2,
      );
    }
    flameLeft.position.set(-bodyW * 0.54, bodyBaseY + 0.14, -0.85);
    flameRight.position.set(bodyW * 0.54, bodyBaseY + 0.14, -0.85);
  }

  // =========================================================================
  // 6. MULTI-PART WHEELS, RIMS, ARCH FLARES & 6x6 AXLE SUPPORT
  // =========================================================================
  const rimRadius = wheelRadius * dimensions.rimRatio;
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 24));
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = trackGeo(new THREE.CylinderGeometry(rimRadius, rimRadius, wheelWidth + 0.016, 20));
  rimGeo.rotateZ(Math.PI / 2);
  const discGeo = trackGeo(
    new THREE.CylinderGeometry(rimRadius * 0.82, rimRadius * 0.82, wheelWidth * 0.4, 20),
  );
  discGeo.rotateZ(Math.PI / 2);
  const brakeGlowGeo = trackGeo(new THREE.RingGeometry(rimRadius * 0.45, rimRadius * 0.8, 20));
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
    dna.rimStyle === "forged_elite" ? 0.08 : dna.rimStyle === "steel_classic" ? 0.18 : 0.12;
  const spokeGeo = trackGeo(
    new THREE.BoxGeometry(wheelWidth + 0.032, rimRadius * 1.8, wheelRadius * spokeThick),
  );
  const beadlockGeo = trackGeo(new THREE.TorusGeometry(rimRadius * 0.94, 0.025, 6, 16));
  beadlockGeo.rotateY(Math.PI / 2);

  const caliperGeo = trackGeo(
    new THREE.BoxGeometry(wheelWidth * 0.55, wheelRadius * 0.34, wheelRadius * 0.28),
  );
  const archThickness = dna.hasOffroadKit ? 0.08 : 0.045;
  const archGeo = trackGeo(
    new THREE.TorusGeometry(
      wheelRadius + (dna.hasOffroadKit ? 0.095 : 0.07),
      archThickness,
      8,
      14,
      Math.PI,
    ),
  );
  archGeo.rotateY(Math.PI / 2);
  const wellGeo = trackGeo(
    new THREE.CylinderGeometry(
      wheelRadius + 0.06,
      wheelRadius + 0.06,
      wheelWidth * 1.2,
      14,
      1,
      false,
      0,
      Math.PI,
    ),
  );
  wellGeo.rotateZ(Math.PI / 2);

  const isOpenWheel = silhouette === "open_wheel";
  const wheelOffsetX = isOpenWheel
    ? bodyW * 0.52
    : rqTier === "budget" && !dna.isHero
      ? bodyW * 0.46 - wheelWidth * 0.16
      : bodyW * 0.5 - wheelWidth * 0.15;

  const frontWheelZ = bodyLen * (dna.wheelCount === 6 ? 0.34 : 0.31);
  const rearWheelZ = dna.wheelCount === 6 ? -bodyLen * 0.38 : -bodyLen * 0.31;

  const wheelPositions: { pos: [number, number, number]; isFront: boolean; isRearmost: boolean }[] =
    [
      { pos: [-wheelOffsetX, wheelRadius, frontWheelZ], isFront: true, isRearmost: false },
      { pos: [wheelOffsetX, wheelRadius, frontWheelZ], isFront: true, isRearmost: false },
    ];
  if (dna.wheelCount === 6) {
    const midZ = -bodyLen * 0.13;
    wheelPositions.push(
      { pos: [-wheelOffsetX, wheelRadius, midZ], isFront: false, isRearmost: false },
      { pos: [wheelOffsetX, wheelRadius, midZ], isFront: false, isRearmost: false },
    );
  }
  wheelPositions.push(
    { pos: [-wheelOffsetX, wheelRadius, rearWheelZ], isFront: false, isRearmost: true },
    { pos: [wheelOffsetX, wheelRadius, rearWheelZ], isFront: false, isRearmost: true },
  );

  const wheels: THREE.Group[] = [];
  const frontSteerPivots: THREE.Group[] = [];

  wheelPositions.forEach(({ pos: [wx, wy, wz], isFront, isRearmost }) => {
    if (!isOpenWheel) {
      const well = new THREE.Mesh(wellGeo, wellMat);
      well.position.set(wx * 0.94, wy + 0.02, wz);
      chassisGroup.add(well);

      const archMat = dna.hasOffroadKit || isTallBody ? claddingMat : paintMat;
      const arch = new THREE.Mesh(archGeo, archMat);
      arch.position.set(
        wx + (wx > 0 ? 0.04 : -0.04),
        wy + (car.groundClearance === "Low" ? 0.02 : 0),
        wz,
      );
      chassisGroup.add(arch);

      // Mudflaps behind rear wheels on Rally / Offroad kit
      if (isRearmost && dna.hasOffroadKit) {
        addBox(
          wheelWidth * 0.95,
          0.24,
          0.04,
          wx,
          wy - 0.12,
          wz - wheelRadius - 0.05,
          claddingMat,
          0.12,
        );
      }
    }

    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, wy, wz);
    const wheelGroup = new THREE.Group();

    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    const disc = new THREE.Mesh(discGeo, discMat);
    const glowRingL = new THREE.Mesh(brakeGlowGeo, brakeGlowMat);
    glowRingL.position.x = wx > 0 ? wheelWidth * 0.25 : -wheelWidth * 0.25;
    const glowRingR = new THREE.Mesh(brakeGlowGeo, brakeGlowMat);
    glowRingR.position.x = -glowRingL.position.x;
    glowRingR.rotation.y = Math.PI;

    for (let s = 0; s < spokeCount; s++) {
      const spoke = new THREE.Mesh(
        spokeGeo,
        dna.rimStyle === "forged_elite" || dna.rimStyle === "beadlock" ? rimMat : trimMat,
      );
      spoke.rotation.x = (s * Math.PI) / spokeCount;
      wheelGroup.add(spoke);
    }

    if (dna.rimStyle === "beadlock") {
      const lockRing = new THREE.Mesh(beadlockGeo, skidMat);
      lockRing.position.x = wx > 0 ? wheelWidth * 0.51 : -wheelWidth * 0.51;
      wheelGroup.add(lockRing);
    }

    if (rqTier !== "budget") {
      const caliper = new THREE.Mesh(caliperGeo, caliperMat);
      caliper.position.set(wx > 0 ? -0.02 : 0.02, 0.04, -wheelRadius * 0.24);
      wheelGroup.add(caliper);
    }

    wheelGroup.add(tire, rim, disc, glowRingL, glowRingR);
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
  beamGeo.rotateX(Math.PI / 2);
  const beamGroup = new THREE.Group();
  const leftBeam = new THREE.Mesh(beamGeo, beamMat);
  leftBeam.position.set(-bodyW * 0.31, noseHeight, hl);
  leftBeam.rotation.x = 0.08;
  const rightBeam = new THREE.Mesh(beamGeo, beamMat);
  rightBeam.position.set(bodyW * 0.31, noseHeight, hl);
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
    rearWheelX: wheelOffsetX,
    rearWheelZ,
    dna,
    setSteering,
    setBoostFlash,
    setBraking,
    setNightMode,
    dispose,
  };
}
