import * as THREE from "three";
import { BodyType, GroundClearance } from "../../types/game";

export interface CarRig3D {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  wheels: THREE.Group[];
  frontSteerPivots?: THREE.Group[];
  markerGroup?: THREE.Group;
  dotMesh?: THREE.Mesh;
  haloMesh?: THREE.Mesh;
  youSprite?: THREE.Sprite;
  dnfBeacon?: THREE.Mesh;
  wheelRadius: number;
  rearWheelX: number;
  rearWheelZ: number;
  setSteering?: (angleRad: number) => void;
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

    // Sharp angled FIA-style telemetry tag (no bubbly pill)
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

    // Left cyan telemetry bar
    ctx.fillStyle = "#38BDF8";
    ctx.beginPath();
    ctx.moveTo(28, 14);
    ctx.lineTo(42, 14);
    ctx.lineTo(30, 62);
    ctx.lineTo(16, 62);
    ctx.closePath();
    ctx.fill();

    // Downward pointer chevron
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

function getClearanceOffset(clearance: GroundClearance, bodyType: BodyType): number {
  const baseByType =
    bodyType === "SUV" || bodyType === "Pickup"
      ? 0.42
      : bodyType === "Rally"
        ? 0.34
        : bodyType === "Supercar" || bodyType === "Track"
          ? 0.16
          : 0.24;

  if (clearance === "High") return Math.max(baseByType, 0.44);
  if (clearance === "Low") return Math.min(baseByType, 0.17);
  return baseByType;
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

  const innerW = Math.max(0.4, width - bevelSize * 2);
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

export function createCarModel3D(
  bodyType: BodyType,
  accentColorHex: string,
  groundClearance: GroundClearance,
  isPlayer: boolean,
): CarRig3D {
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

  let safeColor = accentColorHex || (isPlayer ? "#F59E0B" : "#38BDF8");
  if (!safeColor.startsWith("#")) safeColor = isPlayer ? "#F59E0B" : "#38BDF8";

  // Metallic flake clearcoat automotive paint
  const detailCanvas = document.createElement("canvas");
  detailCanvas.width = detailCanvas.height = 128;
  const detailCtx = detailCanvas.getContext("2d");
  if (detailCtx) {
    detailCtx.fillStyle = "#b8b8b8";
    detailCtx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 2000; i++) {
      const shade = 155 + ((i * 31) % 65);
      detailCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      detailCtx.fillRect((i * 37) % 128, (i * 61) % 128, 1, 1);
    }
  }
  const paintDetail = trackTex(new THREE.CanvasTexture(detailCanvas));
  paintDetail.wrapS = paintDetail.wrapT = THREE.RepeatWrapping;
  paintDetail.repeat.set(5, 5);

  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(safeColor),
      roughness: 0.2,
      metalness: 0.62,
      clearcoat: 1.0,
      clearcoatRoughness: 0.09,
      roughnessMap: paintDetail,
      bumpMap: paintDetail,
      bumpScale: 0.0018,
    }),
  );

  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x11161f,
      roughness: 0.72,
      metalness: 0.22,
    }),
  );

  const wellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x05070b,
      roughness: 0.95,
      metalness: 0.05,
    }),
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
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.16,
      metalness: 0.94,
    }),
  );

  const discMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.28,
      metalness: 0.88,
    }),
  );

  const brakeGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff5a1f,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
  );

  const caliperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isPlayer ? 0x38bdf8 : 0xf43f5e,
      roughness: 0.32,
      metalness: 0.45,
    }),
  );

  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x14171d,
      roughness: 0.88,
      metalness: 0.05,
    }),
  );
  const treadCanvas = document.createElement("canvas");
  treadCanvas.width = treadCanvas.height = 128;
  const treadCtx = treadCanvas.getContext("2d");
  if (treadCtx) {
    treadCtx.fillStyle = "#969696";
    treadCtx.fillRect(0, 0, 128, 128);
    treadCtx.strokeStyle = "#2a2a2a";
    treadCtx.lineWidth = 4;
    for (let y = -16; y < 144; y += 16) {
      treadCtx.beginPath();
      treadCtx.moveTo(0, y);
      treadCtx.lineTo(64, y + 12);
      treadCtx.lineTo(128, y);
      treadCtx.stroke();
    }
  }
  const tread = trackTex(new THREE.CanvasTexture(treadCanvas));
  tread.wrapS = tread.wrapT = THREE.RepeatWrapping;
  tread.repeat.set(8, 1);
  tireMat.bumpMap = tread;
  tireMat.bumpScale = 0.02;

  const headlightMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
    }),
  );

  const drlMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: isPlayer ? 0xe0f2fe : 0xfef3c7,
    }),
  );

  const taillightMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x991b1b,
    }),
  );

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

  const isLarge = bodyType === "SUV" || bodyType === "Pickup";
  const isWideLow = bodyType === "Supercar" || bodyType === "Track";

  const bodyLen =
    bodyType === "Hatchback"
      ? 3.92
      : bodyType === "Pickup"
        ? 4.82
        : bodyType === "SUV" || bodyType === "Combi"
          ? 4.5
          : bodyType === "Supercar" || bodyType === "Track"
            ? 4.46
            : 4.4;

  const bodyW = isWideLow ? 2.08 : isLarge ? 2.04 : 1.92;
  const wheelRadius = isLarge ? 0.43 : bodyType === "Rally" ? 0.36 : 0.34;
  const wheelWidth = isWideLow ? 0.34 : isLarge ? 0.31 : 0.25;
  const clearance = getClearanceOffset(groundClearance, bodyType);
  const bodyBaseY = clearance;

  // Grounded radial contact shadow beneath car
  const shadowTex = trackTex(createContactShadowTexture());
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(bodyW * 1.42, bodyLen * 1.2)),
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

  const addSculptedHull = (pts: [number, number][], width: number, bevel = 0.06) => {
    const hull = new THREE.Mesh(trackGeo(createSculptedBodyGeometry(pts, width, bevel)), paintMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    chassisGroup.add(hull);
    return hull;
  };

  // Dark aero undertray + side rocker skirts + door seam accents
  addBox(bodyW * 0.98, 0.12, bodyLen * 0.97, 0, bodyBaseY + 0.06, 0, trimMat);
  for (const side of [-1, 1]) {
    addBox(0.05, 0.08, bodyLen * 0.56, side * (bodyW * 0.5 + 0.01), bodyBaseY + 0.09, 0, carbonMat);
    addBox(0.012, 0.36, 0.018, side * (bodyW * 0.5 + 0.02), bodyBaseY + 0.44, -0.22, trimMat);
    addBox(0.025, 0.032, 0.18, side * (bodyW * 0.5 + 0.026), bodyBaseY + 0.61, -0.46, chromeMat);
  }

  // Sculpted lower + upper silhouette per BodyType
  const hl = bodyLen * 0.5;
  if (bodyType === "Hatchback") {
    addSculptedHull(
      [
        [hl, bodyBaseY + 0.14],
        [hl - 0.12, bodyBaseY + 0.56],
        [hl * 0.44, bodyBaseY + 0.7],
        [hl * 0.1, bodyBaseY + 1.16],
        [-hl * 0.72, bodyBaseY + 1.16],
        [-hl + 0.08, bodyBaseY + 0.64],
        [-hl, bodyBaseY + 0.16],
      ],
      bodyW,
      0.06,
    );
    addBox(bodyW * 0.89, 0.36, 1.98, 0, bodyBaseY + 0.92, -0.34, glassMat);
    addBox(bodyW * 0.91, 0.38, 0.09, 0, bodyBaseY + 0.92, -0.34, trimMat); // B-pillar
    addBox(bodyW * 0.88, 0.07, 0.28, 0, bodyBaseY + 1.2, -hl + 0.24, carbonMat);
  } else if (bodyType === "Sedan") {
    addSculptedHull(
      [
        [hl, bodyBaseY + 0.14],
        [hl - 0.1, bodyBaseY + 0.54],
        [hl * 0.36, bodyBaseY + 0.68],
        [hl * 0.04, bodyBaseY + 1.12],
        [-hl * 0.48, bodyBaseY + 1.12],
        [-hl * 0.74, bodyBaseY + 0.72],
        [-hl, bodyBaseY + 0.66],
        [-hl, bodyBaseY + 0.16],
      ],
      bodyW,
      0.06,
    );
    addBox(bodyW * 0.88, 0.35, 1.85, 0, bodyBaseY + 0.89, -0.18, glassMat);
    addBox(bodyW * 0.9, 0.37, 0.09, 0, bodyBaseY + 0.89, -0.2, trimMat);
    addBox(bodyW * 0.86, 0.05, 0.16, 0, bodyBaseY + 0.7, -hl + 0.1, carbonMat);
  } else if (bodyType === "Combi") {
    addSculptedHull(
      [
        [hl, bodyBaseY + 0.14],
        [hl - 0.1, bodyBaseY + 0.54],
        [hl * 0.36, bodyBaseY + 0.68],
        [hl * 0.04, bodyBaseY + 1.14],
        [-hl * 0.86, bodyBaseY + 1.12],
        [-hl, bodyBaseY + 0.58],
        [-hl, bodyBaseY + 0.16],
      ],
      bodyW,
      0.06,
    );
    addBox(bodyW * 0.88, 0.36, 2.55, 0, bodyBaseY + 0.91, -0.58, glassMat);
    addBox(bodyW * 0.9, 0.38, 0.09, 0, bodyBaseY + 0.91, -0.25, trimMat);
    addBox(0.06, 0.07, 2.15, -bodyW * 0.36, bodyBaseY + 1.21, -0.58, chromeMat);
    addBox(0.06, 0.07, 2.15, bodyW * 0.36, bodyBaseY + 1.21, -0.58, chromeMat);
  } else if (bodyType === "SUV") {
    addBox(bodyW + 0.08, 0.24, bodyLen * 0.96, 0, bodyBaseY + 0.16, 0, trimMat);
    addSculptedHull(
      [
        [hl, bodyBaseY + 0.2],
        [hl - 0.08, bodyBaseY + 0.74],
        [hl * 0.38, bodyBaseY + 0.84],
        [hl * 0.12, bodyBaseY + 1.44],
        [-hl * 0.84, bodyBaseY + 1.44],
        [-hl, bodyBaseY + 0.76],
        [-hl, bodyBaseY + 0.2],
      ],
      bodyW,
      0.07,
    );
    addBox(bodyW * 0.89, 0.44, 2.48, 0, bodyBaseY + 1.15, -0.42, glassMat);
    addBox(bodyW * 0.91, 0.46, 0.1, 0, bodyBaseY + 1.15, -0.2, trimMat);
    addBox(0.07, 0.08, 2.05, -bodyW * 0.36, bodyBaseY + 1.52, -0.45, chromeMat);
    addBox(0.07, 0.08, 2.05, bodyW * 0.36, bodyBaseY + 1.52, -0.45, chromeMat);
    addBox(bodyW * 0.65, 0.16, 0.1, 0, bodyBaseY + 0.18, hl + 0.02, chromeMat, -0.25);
  } else if (bodyType === "Coupe") {
    addSculptedHull(
      [
        [hl, bodyBaseY + 0.12],
        [hl - 0.16, bodyBaseY + 0.48],
        [hl * 0.28, bodyBaseY + 0.62],
        [-0.08, bodyBaseY + 1.04],
        [-hl * 0.48, bodyBaseY + 1.0],
        [-hl * 0.82, bodyBaseY + 0.66],
        [-hl, bodyBaseY + 0.62],
        [-hl, bodyBaseY + 0.14],
      ],
      bodyW,
      0.06,
    );
    addBox(bodyW * 0.85, 0.31, 1.72, 0, bodyBaseY + 0.81, -0.24, glassMat);
    addBox(bodyW * 0.9, 0.07, 0.22, 0, bodyBaseY + 0.68, -hl + 0.14, carbonMat, -0.25);
    addBox(bodyW + 0.08, 0.04, 0.26, 0, bodyBaseY + 0.08, hl - 0.03, carbonMat);
  } else if (bodyType === "Supercar") {
    addSculptedHull(
      [
        [hl, bodyBaseY + 0.1],
        [hl - 0.24, bodyBaseY + 0.36],
        [hl * 0.38, bodyBaseY + 0.52],
        [0.32, bodyBaseY + 0.86],
        [-0.44, bodyBaseY + 0.85],
        [-hl * 0.72, bodyBaseY + 0.58],
        [-hl, bodyBaseY + 0.54],
        [-hl, bodyBaseY + 0.12],
      ],
      bodyW,
      0.05,
    );
    addBox(bodyW + 0.14, 0.05, 0.38, 0, bodyBaseY + 0.08, hl - 0.04, carbonMat);
    addBox(bodyW * 0.78, 0.28, 1.65, 0, bodyBaseY + 0.66, 0.1, glassMat);
    addBox(0.11, 0.26, 1.15, -bodyW * 0.51, bodyBaseY + 0.34, -0.35, carbonMat);
    addBox(0.11, 0.26, 1.15, bodyW * 0.51, bodyBaseY + 0.34, -0.35, carbonMat);
    // Engine deck louvers + carbon rear wing
    addBox(bodyW * 0.7, 0.08, 1.05, 0, bodyBaseY + 0.62, -1.25, carbonMat);
    addBox(bodyW * 0.98, 0.06, 0.36, 0, bodyBaseY + 0.86, -hl + 0.12, carbonMat);
    addBox(0.06, 0.28, 0.16, -0.58, bodyBaseY + 0.68, -hl + 0.15, carbonMat);
    addBox(0.06, 0.28, 0.16, 0.58, bodyBaseY + 0.68, -hl + 0.15, carbonMat);
  } else if (bodyType === "Rally") {
    addSculptedHull(
      [
        [hl, bodyBaseY + 0.14],
        [hl - 0.12, bodyBaseY + 0.56],
        [hl * 0.38, bodyBaseY + 0.7],
        [hl * 0.06, bodyBaseY + 1.14],
        [-hl * 0.65, bodyBaseY + 1.14],
        [-hl + 0.1, bodyBaseY + 0.68],
        [-hl, bodyBaseY + 0.16],
      ],
      bodyW,
      0.06,
    );
    addBox(bodyW * 0.87, 0.35, 1.92, 0, bodyBaseY + 0.91, -0.22, glassMat);
    addBox(0.38, 0.11, 0.48, 0, bodyBaseY + 1.22, 0.1, trimMat);
    addBox(bodyW * 0.96, 0.07, 0.36, 0, bodyBaseY + 1.16, -hl + 0.14, paintMat);
    addBox(0.07, 0.45, 0.22, -bodyW * 0.38, bodyBaseY + 0.92, -hl + 0.14, paintMat);
    addBox(0.07, 0.45, 0.22, bodyW * 0.38, bodyBaseY + 0.92, -hl + 0.14, paintMat);
    addBox(0.96, 0.14, 0.18, 0, bodyBaseY + 0.66, hl - 0.16, trimMat);
    addBox(0.18, 0.11, 0.06, -0.32, bodyBaseY + 0.66, hl - 0.07, headlightMat);
    addBox(0.18, 0.11, 0.06, -0.1, bodyBaseY + 0.66, hl - 0.07, headlightMat);
    addBox(0.18, 0.11, 0.06, 0.1, bodyBaseY + 0.66, hl - 0.07, headlightMat);
    addBox(0.18, 0.11, 0.06, 0.32, bodyBaseY + 0.66, hl - 0.07, headlightMat);
  } else if (bodyType === "Pickup") {
    addBox(bodyW, 0.64, 2.75, 0, bodyBaseY + 0.5, 0.96, paintMat);
    addBox(bodyW * 0.88, 0.54, 1.56, 0, bodyBaseY + 1.08, 0.36, glassMat);
    addBox(bodyW * 0.89, 0.09, 1.42, 0, bodyBaseY + 1.38, 0.31, paintMat);
    addBox(bodyW, 0.24, 1.98, 0, bodyBaseY + 0.3, -1.36, paintMat);
    addBox(0.14, 0.42, 1.98, -bodyW * 0.44, bodyBaseY + 0.6, -1.36, paintMat);
    addBox(0.14, 0.42, 1.98, bodyW * 0.44, bodyBaseY + 0.6, -1.36, paintMat);
    addBox(bodyW, 0.42, 0.14, 0, bodyBaseY + 0.6, -2.28, paintMat);
    addBox(bodyW * 0.72, 0.06, 1.78, 0, bodyBaseY + 0.44, -1.33, trimMat);
    addBox(0.08, 0.46, 0.08, -bodyW * 0.38, bodyBaseY + 1.0, -0.58, chromeMat);
    addBox(0.08, 0.46, 0.08, bodyW * 0.38, bodyBaseY + 1.0, -0.58, chromeMat);
    addBox(bodyW * 0.78, 0.08, 0.08, 0, bodyBaseY + 1.24, -0.58, chromeMat);
  } else {
    // 'Track' endurance prototype / GT3 racer
    addSculptedHull(
      [
        [hl, bodyBaseY + 0.1],
        [hl - 0.2, bodyBaseY + 0.36],
        [hl * 0.34, bodyBaseY + 0.5],
        [0.24, bodyBaseY + 0.84],
        [-0.4, bodyBaseY + 0.84],
        [-hl * 0.78, bodyBaseY + 0.56],
        [-hl, bodyBaseY + 0.52],
        [-hl, bodyBaseY + 0.12],
      ],
      bodyW,
      0.05,
    );
    addBox(bodyW + 0.22, 0.06, 0.5, 0, bodyBaseY + 0.09, hl - 0.01, carbonMat);
    addBox(bodyW * 0.76, 0.28, 1.54, 0, bodyBaseY + 0.64, 0.08, glassMat);
    // Roof aero intake + swan-neck GT rear wing + endplates
    addBox(0.28, 0.11, 0.58, 0, bodyBaseY + 0.88, -0.1, carbonMat);
    addBox(bodyW + 0.2, 0.06, 0.44, 0, bodyBaseY + 1.12, -hl + 0.08, carbonMat);
    addBox(0.04, 0.22, 0.48, -(bodyW * 0.5 + 0.1), bodyBaseY + 1.12, -hl + 0.08, paintMat);
    addBox(0.04, 0.22, 0.48, bodyW * 0.5 + 0.1, bodyBaseY + 1.12, -hl + 0.08, paintMat);
    addBox(0.06, 0.64, 0.16, -0.58, bodyBaseY + 0.78, -hl + 0.1, carbonMat);
    addBox(0.06, 0.64, 0.16, 0.58, bodyBaseY + 0.78, -hl + 0.1, carbonMat);
  }

  // Side mirrors
  const mirrorY = isLarge ? bodyBaseY + 0.92 : bodyBaseY + 0.7;
  addBox(0.16, 0.09, 0.14, -bodyW * 0.53, mirrorY, 0.45, paintMat);
  addBox(0.16, 0.09, 0.14, bodyW * 0.53, mirrorY, 0.45, paintMat);

  // Front grille + aggressive intake + LED DRL signature + Xenon headlights (+Z)
  addBox(bodyW * 0.56, 0.2, 0.08, 0, bodyBaseY + 0.27, hl + 0.01, trimMat);
  addBox(0.4, 0.11, 0.08, -bodyW * 0.34, bodyBaseY + 0.38, hl + 0.015, headlightMat);
  addBox(0.4, 0.11, 0.08, bodyW * 0.34, bodyBaseY + 0.38, hl + 0.015, headlightMat);
  addBox(0.42, 0.03, 0.085, -bodyW * 0.34, bodyBaseY + 0.33, hl + 0.02, drlMat);
  addBox(0.42, 0.03, 0.085, bodyW * 0.34, bodyBaseY + 0.33, hl + 0.02, drlMat);

  // Rear diffuser fins, dual chrome exhausts & LED light blades (-Z)
  addBox(bodyW * 0.76, 0.14, 0.12, 0, bodyBaseY + 0.15, -hl - 0.01, carbonMat);
  for (const fx of [-0.26, -0.1, 0.1, 0.26]) {
    addBox(0.03, 0.12, 0.16, fx, bodyBaseY + 0.13, -hl - 0.03, carbonMat);
  }
  addBox(0.1, 0.1, 0.18, -0.46, bodyBaseY + 0.17, -hl - 0.04, chromeMat);
  addBox(0.1, 0.1, 0.18, 0.46, bodyBaseY + 0.17, -hl - 0.04, chromeMat);
  addBox(0.48, 0.1, 0.08, -bodyW * 0.31, bodyBaseY + 0.44, -hl - 0.015, taillightMat);
  addBox(0.48, 0.1, 0.08, bodyW * 0.31, bodyBaseY + 0.44, -hl - 0.015, taillightMat);
  addBox(0.5, 0.045, 0.07, 0, bodyBaseY + (isLarge ? 1.42 : 0.72), -hl + 0.09, taillightMat);

  // Exhaust boost backfire cones
  const flameGeo = trackGeo(new THREE.ConeGeometry(0.085, 0.55, 8));
  flameGeo.rotateX(-Math.PI / 2);
  const flameLeft = new THREE.Mesh(flameGeo, exhaustFlameMat);
  flameLeft.position.set(-0.46, bodyBaseY + 0.17, -hl - 0.34);
  const flameRight = new THREE.Mesh(flameGeo, exhaustFlameMat);
  flameRight.position.set(0.46, bodyBaseY + 0.17, -hl - 0.34);
  flameLeft.visible = false;
  flameRight.visible = false;
  chassisGroup.add(flameLeft, flameRight);

  // 4 sculpted wheel arch flares + deep wheel wells + rotating multi-part wheels
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 24));
  wheelGeo.rotateZ(Math.PI / 2);

  const rimGeo = trackGeo(
    new THREE.CylinderGeometry(wheelRadius * 0.64, wheelRadius * 0.64, wheelWidth + 0.015, 20),
  );
  rimGeo.rotateZ(Math.PI / 2);

  const discGeo = trackGeo(
    new THREE.CylinderGeometry(wheelRadius * 0.54, wheelRadius * 0.54, wheelWidth * 0.42, 20),
  );
  discGeo.rotateZ(Math.PI / 2);

  const brakeGlowGeo = trackGeo(new THREE.RingGeometry(wheelRadius * 0.33, wheelRadius * 0.53, 20));
  brakeGlowGeo.rotateY(Math.PI / 2);

  const spokeGeo = trackGeo(
    new THREE.BoxGeometry(wheelWidth + 0.032, wheelRadius * 1.14, wheelRadius * 0.12),
  );
  const caliperGeo = trackGeo(
    new THREE.BoxGeometry(wheelWidth * 0.58, wheelRadius * 0.34, wheelRadius * 0.28),
  );

  const archGeo = trackGeo(new THREE.TorusGeometry(wheelRadius + 0.075, 0.045, 8, 14, Math.PI));
  archGeo.rotateY(Math.PI / 2);

  const wellGeo = trackGeo(
    new THREE.CylinderGeometry(wheelRadius + 0.06, wheelRadius + 0.06, wheelWidth * 1.2, 14),
  );
  wellGeo.rotateZ(Math.PI / 2);

  const wheelOffsetX = bodyW * 0.49 - wheelWidth * 0.16;
  const frontWheelZ = bodyLen * 0.31;
  const rearWheelZ = -bodyLen * 0.31;

  const wheelPositions: { pos: [number, number, number]; isFront: boolean }[] = [
    { pos: [-wheelOffsetX, wheelRadius, frontWheelZ], isFront: true },
    { pos: [wheelOffsetX, wheelRadius, frontWheelZ], isFront: true },
    { pos: [-wheelOffsetX, wheelRadius, rearWheelZ], isFront: false },
    { pos: [wheelOffsetX, wheelRadius, rearWheelZ], isFront: false },
  ];

  const wheels: THREE.Group[] = [];
  const frontSteerPivots: THREE.Group[] = [];

  wheelPositions.forEach(({ pos: [wx, wy, wz], isFront }) => {
    // Recessed wheel well + fender flare fixed to chassis
    const well = new THREE.Mesh(wellGeo, wellMat);
    well.position.set(wx * 0.94, wy + 0.02, wz);
    chassisGroup.add(well);

    const arch = new THREE.Mesh(archGeo, isLarge ? trimMat : paintMat);
    arch.position.set(wx + (wx > 0 ? 0.04 : -0.04), wy, wz);
    chassisGroup.add(arch);

    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, wy, wz);

    const wheelGroup = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;

    const rim = new THREE.Mesh(rimGeo, chromeMat);
    const disc = new THREE.Mesh(discGeo, discMat);
    const glowRingL = new THREE.Mesh(brakeGlowGeo, brakeGlowMat);
    glowRingL.position.x = wx > 0 ? wheelWidth * 0.25 : -wheelWidth * 0.25;
    const glowRingR = new THREE.Mesh(brakeGlowGeo, brakeGlowMat);
    glowRingR.position.x = -glowRingL.position.x;
    glowRingR.rotation.y = Math.PI;

    // 5-spoke star layout
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(spokeGeo, trimMat);
      spoke.rotation.x = (s * Math.PI) / 5;
      wheelGroup.add(spoke);
    }

    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(wx > 0 ? -0.02 : 0.02, 0.04, -wheelRadius * 0.24);

    wheelGroup.add(tire, rim, disc, glowRingL, glowRingR, caliper);
    steerPivot.add(wheelGroup);
    root.add(steerPivot);
    wheels.push(wheelGroup);
    if (isFront) {
      frontSteerPivots.push(steerPivot);
    }
  });

  // Clean, sharp "TY" telemetry chevron above player's car (no bulky glowing orb)
  let markerGroup: THREE.Group | undefined;
  let youSprite: THREE.Sprite | undefined;
  if (isPlayer) {
    markerGroup = new THREE.Group();
    const topHeight = bodyType === "SUV" || bodyType === "Pickup" ? 2.48 : 2.1;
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
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.92,
    }),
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
  leftBeam.position.set(-bodyW * 0.31, bodyBaseY + 0.36, hl);
  leftBeam.rotation.x = 0.08;
  const rightBeam = new THREE.Mesh(beamGeo, beamMat);
  rightBeam.position.set(bodyW * 0.31, bodyBaseY + 0.36, hl);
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
    headlightMat.color.setHex(isNight ? 0xffffff : 0xfef9c3);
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
    setSteering,
    setBoostFlash,
    setBraking,
    setNightMode,
    dispose,
  };
}