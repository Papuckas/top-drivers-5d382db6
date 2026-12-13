import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  Camera,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  FastForward,
  Gauge,
  Moon,
  Play,
  RotateCcw,
  SkipForward,
  Sun,
  Sunset,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatAccel0to100, formatSpeed, RARITY_COLORS } from "../data/cars";
import { getSpeedBumpFractions, SURFACE_LABELS_SK } from "../data/tracks";
import { soundEngine } from "../engine/audio";
import { CarRig3D, createCarModel3D } from "../engine/race3d/carModels";
import {
  BuiltTrack3D,
  buildTrack3D,
  getTimeOfDayLighting,
  TimeOfDay,
} from "../engine/race3d/trackBuilder";
import { PlayerSettings, RoundSimulationResult } from "../types/game";
import { CarIllustration } from "./CarIllustration";

type CameraMode = "chase" | "tv" | "top" | "overview";

interface TelemetrySnapshot {
  playerSpeedKmh: number;
  aiSpeedKmh: number;
  playerG: number;
  playerLatG: number;
  aiG: number;
  aiLatG: number;
  absActive: boolean;
  espActive: boolean;
  aiAbsActive: boolean;
  aiEspActive: boolean;
  playerBraking: boolean;
  playerFinished: boolean;
  aiFinished: boolean;
  tallyFactor: number;
}

interface RaceCanvasProps {
  round: RoundSimulationResult;
  settings: PlayerSettings;
  autoPlay: boolean;
  onRoundComplete?: () => void;
  onTallyUpdate?: (roundNumber: number, playerPts: number, aiPts: number) => void;
}
const CLEARANCE_SHORT: Record<string, string> = {
  Low: "LOW",
  Medium: "MED",
  High: "HIGH",
};
const CAMERA_MODES: { id: CameraMode; label: string; icon: React.ReactNode }[] = [
  { id: "chase", label: "Za autom", icon: <Video className="w-3.5 h-3.5" /> },
  { id: "tv", label: "TV Kamera", icon: <Camera className="w-3.5 h-3.5" /> },
  { id: "top", label: "Zhora", icon: <Eye className="w-3.5 h-3.5" /> },
  { id: "overview", label: "Celá mapa", icon: <Compass className="w-3.5 h-3.5" /> },
];

const TIME_MODES: { id: TimeOfDay; label: string; icon: React.ReactNode }[] = [
  { id: "day", label: "Deň", icon: <Sun className="w-3.5 h-3.5" /> },
  { id: "sunset", label: "Západ", icon: <Sunset className="w-3.5 h-3.5" /> },
  { id: "night", label: "Noc", icon: <Moon className="w-3.5 h-3.5" /> },
];

// Pre-allocated scratch math objects (zero GC allocations inside render loop)
const _pPos = new THREE.Vector3();
const _pQuat = new THREE.Quaternion();
const _pFwd = new THREE.Vector3();
const _aPos = new THREE.Vector3();
const _aQuat = new THREE.Quaternion();
const _aFwd = new THREE.Vector3();
const _midPos = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _sideVec = new THREE.Vector3();
const _tirePos = new THREE.Vector3();
const _tireSide = new THREE.Vector3();
const _backDir = new THREE.Vector3();

const _slalomStateP = { curv: 0, handbrake: false };
const _slalomStateA = { curv: 0, handbrake: false };

function smoothStep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function sampleSlalomCourse(
  prog: number,
  laneSign: 1 | -1,
  outPos: THREE.Vector3,
  outQuat: THREE.Quaternion,
  outFwd: THREE.Vector3,
  outState: { curv: number; handbrake: boolean },
): void {
  const p = Math.max(0, Math.min(1, prog));
  const laneCenter = laneSign * 3.5;
  const amp = 1.62;
  const k = Math.PI / 20;
  const pTurnStart = 0.445;
  const pTurnEnd = 0.555;

  let x = laneCenter;
  let z = -80;
  let yaw = 0;

  if (p <= pTurnStart) {
    const u = p / pTurnStart;
    z = -80 + u * 144;
    const rampIn = smoothStep((z - -70) / 14);
    const rampOut = smoothStep((62 - z) / 10);
    const ramp = Math.min(rampIn, rampOut);
    const phase = (z + 62) * k;
    x = laneCenter + Math.sin(phase) * amp * ramp;
    const dxDz = Math.cos(phase) * k * amp * ramp;
    yaw = Math.atan2(dxDz, 1);
    outFwd.set(Math.sin(yaw), 0, Math.cos(yaw)).normalize();
    outState.curv = -Math.sin(phase) * k * k * amp * ramp;
    outState.handbrake = false;
  } else if (p < pTurnEnd) {
    const u = (p - pTurnStart) / (pTurnEnd - pTurnStart);
    const swing = Math.sin(u * Math.PI);
    z = 64 + swing * 9.5;
    x = laneCenter + laneSign * swing * 1.45;
    const baseTurn = smoothStep(u) * Math.PI;
    const slipAngle = 0.56 * swing;
    yaw = -laneSign * (baseTurn + slipAngle);
    outFwd.set(Math.sin(yaw), 0, Math.cos(yaw)).normalize();
    outState.curv = -laneSign * 0.24;
    outState.handbrake = true;
  } else {
    const u = (p - pTurnEnd) / (1 - pTurnEnd);
    z = 64 - u * 144;
    const rampIn = smoothStep((62 - z) / 10);
    const rampOut = smoothStep((z - -70) / 14);
    const ramp = Math.min(rampIn, rampOut);
    const phase = (z + 62) * k;
    x = laneCenter - Math.sin(phase) * amp * ramp;
    const dxDs = Math.cos(phase) * k * amp * ramp;
    yaw = Math.atan2(dxDs, -1);
    outFwd.set(Math.sin(yaw), 0, Math.cos(yaw)).normalize();
    outState.curv = -Math.sin(phase) * k * k * amp * ramp;
    outState.handbrake = false;
  }

  outPos.set(x, 0.16, z);
  outQuat.setFromAxisAngle(_worldUp, yaw);
}

function interpolateTimeline(
  timeline: RoundSimulationResult["timeline"],
  tNorm: number,
): { playerProg: number; aiProg: number; playerSpeedMs: number; aiSpeedMs: number } {
  if (timeline.length === 0) {
    return { playerProg: 0, aiProg: 0, playerSpeedMs: 0, aiSpeedMs: 0 };
  }
  const clamped = Math.max(0, Math.min(1, tNorm));
  const scaled = clamped * (timeline.length - 1);
  const idx = Math.floor(scaled);
  const next = Math.min(timeline.length - 1, idx + 1);
  const frac = scaled - idx;

  const a = timeline[idx];
  const b = timeline[next];
  return {
    playerProg: a.playerProgress + (b.playerProgress - a.playerProgress) * frac,
    aiProg: a.aiProgress + (b.aiProgress - a.aiProgress) * frac,
    playerSpeedMs: a.playerSpeedMs + (b.playerSpeedMs - a.playerSpeedMs) * frac,
    aiSpeedMs: a.aiSpeedMs + (b.aiSpeedMs - a.aiSpeedMs) * frac,
  };
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") || probe.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? "") : "";
    const isSoft = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return isSoft;
  } catch {
    return false;
  }
}

export const RaceCanvas: React.FC<RaceCanvasProps> = ({
  round,
  settings,
  autoPlay,
  onRoundComplete,
  onTallyUpdate,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [uiTNorm, setUiTNorm] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMult, setSpeedMult] = useState<1 | 2>(1);
  const [cameraMode, setCameraMode] = useState<CameraMode>("tv");
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("day");
  const [localSoundEnabled, setLocalSoundEnabled] = useState<boolean>(settings.soundEnabled);
  const [hudHidden, setHudHidden] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [playerImgFailed, setPlayerImgFailed] = useState(false);
  const [aiImgFailed, setAiImgFailed] = useState(false);
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>({
    playerSpeedKmh: 0,
    aiSpeedKmh: 0,
    playerG: 0,
    playerLatG: 0,
    aiG: 0,
    aiLatG: 0,
    absActive: false,
    espActive: false,
    aiAbsActive: false,
    aiEspActive: false,
    playerBraking: false,
    playerFinished: false,
    aiFinished: false,
    tallyFactor: 0,
  });

  const liveRef = useRef({
    round,
    settings,
    autoPlay,
    onRoundComplete,
    onTallyUpdate,
    tNorm: 0,
    isPlaying: true,
    speedMult: 1 as 1 | 2,
    cameraMode: "tv" as CameraMode,
    timeOfDay: "day" as TimeOfDay,
    hasNotifiedFinish: false,
    snapCamera: true,
    orbitYawOffset: 0.45,
    orbitPitchOffset: 0.65,
    orbitZoom: 1,
    prevPlayerProg: 0,
    prevAiProg: 0,
    pSpeedMs: 0,
    aSpeedMs: 0,
    pLongG: 0,
    pLatG: 0,
    aLongG: 0,
    aLatG: 0,
    pMarkAccum: 0,
    aMarkAccum: 0,
    tallyActive: false,
    tallyElapsed: 0,
    lastReportedP: -1,
    lastReportedA: -1,
    elapsedTime: 0,
    lastUiSyncMs: 0,
  });

  liveRef.current.settings = { ...settings, soundEnabled: localSoundEnabled };
  liveRef.current.autoPlay = autoPlay;
  liveRef.current.onRoundComplete = onRoundComplete;
  liveRef.current.onTallyUpdate = onTallyUpdate;
  liveRef.current.speedMult = speedMult;

  useEffect(() => {
    setLocalSoundEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  const sceneObjectsRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    track3D: BuiltTrack3D | null;
    playerCar: CarRig3D | null;
    aiCar: CarRig3D | null;
  } | null>(null);

  const prevWasTokyoRef = useRef(false);

  const applySceneTimeOfDay = (mode: TimeOfDay, surface = liveRef.current.round.track.surface) => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;
    const { renderer, scene, sunLight, hemiLight, track3D, playerCar, aiCar } = objs;
    const preset = getTimeOfDayLighting(mode, surface);
    const isNeonNight = Boolean(track3D?.isNeonTokyo && mode === "night");
    const fogNear = track3D?.isHighway ? 175 : isNeonNight ? 120 : 130;
    const fogFar = track3D?.isHighway ? 520 : isNeonNight ? 345 : 360;

    scene.background = new THREE.Color(isNeonNight ? 0x050816 : preset.skyHex);
    scene.fog = new THREE.Fog(isNeonNight ? 0x0a0d24 : preset.fogHex, fogNear, fogFar);
    scene.environmentIntensity = isNeonNight ? 0.72 : preset.envIntensity;
    renderer.toneMappingExposure = isNeonNight ? 1.15 : preset.exposure;

    hemiLight.color.setHex(isNeonNight ? 0x38bdf8 : preset.hemiSkyHex);
    hemiLight.groundColor.setHex(isNeonNight ? 0x4c1d95 : preset.hemiGroundHex);
    hemiLight.intensity = isNeonNight ? 0.92 : preset.hemiIntensity;

    sunLight.color.setHex(isNeonNight ? 0x93c5fd : preset.sunHex);
    sunLight.intensity = isNeonNight ? 1.25 : preset.sunIntensity;
    const center = track3D ? track3D.overviewCenter : _worldUp;
    sunLight.position.set(
      center.x + (mode === "sunset" ? -88 : 65),
      center.y + preset.sunElevation,
      center.z + 52,
    );

    const isNight = mode === "night";
    track3D?.setTimeOfDay(mode);
    playerCar?.setNightMode(isNight);
    aiCar?.setNightMode(isNight);
  };

  const handleSelectCamera = (mode: CameraMode) => {
    setCameraMode(mode);
    liveRef.current.cameraMode = mode;
    liveRef.current.snapCamera = true;
  };

  const handleSelectTimeOfDay = (mode: TimeOfDay) => {
    setTimeOfDay(mode);
    liveRef.current.timeOfDay = mode;
    applySceneTimeOfDay(mode, liveRef.current.round.track.surface);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const scene = new THREE.Scene();
    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 240);
    const camera = new THREE.PerspectiveCamera(47, initW / initH, 0.4, 1550);
    renderer.setSize(initW, initH, false);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x475569, 1.25);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff8eb, 2.65);
    sunLight.position.set(65, 95, 52);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 280;
      sunLight.shadow.camera.left = -110;
      sunLight.shadow.camera.right = 110;
      sunLight.shadow.camera.top = 110;
      sunLight.shadow.camera.bottom = -110;
      sunLight.shadow.bias = -0.0005;
    }
    scene.add(sunLight);
    scene.add(sunLight.target);

    sceneObjectsRef.current = {
      renderer,
      scene,
      camera,
      sunLight,
      hemiLight,
      track3D: null,
      playerCar: null,
      aiCar: null,
    };

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    ro.observe(container);

    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      liveRef.current.orbitYawOffset -= dx * 0.008;
      liveRef.current.orbitPitchOffset = Math.max(
        0.25,
        Math.min(1.25, liveRef.current.orbitPitchOffset + dy * 0.006),
      );
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      liveRef.current.orbitZoom = Math.max(
        0.55,
        Math.min(1.75, liveRef.current.orbitZoom + e.deltaY * 0.0008),
      );
    };
    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    domEl.addEventListener("wheel", onWheel, { passive: false });

    const gl = renderer.getContext() as WebGL2RenderingContext;
    const hasSync =
      isSoftwareGl && typeof gl.fenceSync === "function" && typeof gl.clientWaitSync === "function";

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let autoAdvanceTimerId = 0;
    let lastNow = performance.now();

    const afterDraw = (cb: () => void) => {
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(cb);
        return;
      }
      if (!hasSync) {
        timerId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        timerId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const res = gl.clientWaitSync(sync, 0, 0);
        if (
          res === gl.WAIT_FAILED ||
          res === gl.ALREADY_SIGNALED ||
          res === gl.CONDITION_SATISFIED
        ) {
          gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        } else {
          timerId = window.setTimeout(poll, 10);
        }
      };
      timerId = window.setTimeout(poll, 10);
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const state = liveRef.current;
      state.elapsedTime += dt;

      const baseDurationSec =
        11.0 + Math.min(18.0, Math.max(0, (state.round.track.distanceMeters - 500) / 195));
      const durationSec = baseDurationSec / (state.settings.animSpeed * state.speedMult);

      if (state.isPlaying && state.tNorm < 1) {
        state.tNorm = Math.min(1, state.tNorm + dt / durationSec);

        if (state.tNorm >= 1) {
          state.isPlaying = false;
          setIsPlaying(false);
          setUiTNorm(1);
          if (!state.hasNotifiedFinish) {
            state.hasNotifiedFinish = true;
            if (state.round.winner === "player") {
              soundEngine.playVictory(state.settings.soundEnabled);
            } else if (state.round.winner === "ai") {
              soundEngine.playDefeat(state.settings.soundEnabled);
            }
            if (state.autoPlay && state.onRoundComplete) {
              autoAdvanceTimerId = window.setTimeout(() => {
                if (!disposed) state.onRoundComplete?.();
              }, 1450);
            }
          }
        }
      }

      if (state.tallyActive && state.tallyElapsed < 0.85) {
        state.tallyElapsed = Math.min(0.85, state.tallyElapsed + dt);
      }

      const objs = sceneObjectsRef.current;
      if (objs && objs.track3D && objs.playerCar && objs.aiCar) {
        const { track3D, playerCar, aiCar } = objs;
        const { playerProg, aiProg, playerSpeedMs, aiSpeedMs } = interpolateTimeline(
          state.round.timeline,
          state.tNorm,
        );

        const pReachedFinish = !state.round.playerDnf && playerProg >= 0.998;
        const aReachedFinish = !state.round.aiDnf && aiProg >= 0.998;
        if (!state.tallyActive && (pReachedFinish || aReachedFinish || state.tNorm >= 0.999)) {
          state.tallyActive = true;
          state.tallyElapsed = 0;
        }

        const maxRaceSec = Math.max(
          state.round.playerDnf ? state.round.aiTime : state.round.playerTime,
          state.round.aiDnf ? state.round.playerTime : state.round.aiTime,
          4,
        );

        const targetPSpeedMs = state.isPlaying && !pReachedFinish ? Math.max(0, playerSpeedMs) : 0;
        const targetASpeedMs = state.isPlaying && !aReachedFinish ? Math.max(0, aiSpeedMs) : 0;

        state.pSpeedMs = THREE.MathUtils.damp(state.pSpeedMs, targetPSpeedMs, 14, dt);
        state.aSpeedMs = THREE.MathUtils.damp(state.aSpeedMs, targetASpeedMs, 14, dt);

        const eps = 0.008;
        const sPrev = interpolateTimeline(state.round.timeline, Math.max(0, state.tNorm - eps));
        const sNext = interpolateTimeline(state.round.timeline, Math.min(1, state.tNorm + eps));
        const dTNorm = Math.max(
          0.002,
          Math.min(1, state.tNorm + eps) - Math.max(0, state.tNorm - eps),
        );
        const dtSimSec = Math.max(0.02, dTNorm * maxRaceSec);

        const isSlalom = state.round.track.archetype === "Slalom Test";
        if (isSlalom) {
          sampleSlalomCourse(playerProg, 1, _pPos, _pQuat, _pFwd, _slalomStateP);
          sampleSlalomCourse(aiProg, -1, _aPos, _aQuat, _aFwd, _slalomStateA);
        } else {
          _slalomStateP.curv = 0;
          _slalomStateP.handbrake = false;
          _slalomStateA.curv = 0;
          _slalomStateA.handbrake = false;
          track3D.sampleAtProgress(playerProg, track3D.playerLaneOffset, _pPos, _pQuat, _pFwd);
          track3D.sampleAtProgress(aiProg, track3D.aiLaneOffset, _aPos, _aQuat, _aFwd);
        }

        const pCurv3d = isSlalom ? _slalomStateP.curv : track3D.getCurvatureAtProgress(playerProg);
        const aCurv3d = isSlalom ? _slalomStateA.curv : track3D.getCurvatureAtProgress(aiProg);
        const realScale = track3D.totalLength / Math.max(100, state.round.track.distanceMeters);
        const pCurvReal = pCurv3d * realScale;
        const aCurvReal = aCurv3d * realScale;

        const rawPLongG =
          state.isPlaying && !pReachedFinish
            ? (sNext.playerSpeedMs - sPrev.playerSpeedMs) / (dtSimSec * 9.81)
            : 0;
        const rawALongG =
          state.isPlaying && !aReachedFinish
            ? (sNext.aiSpeedMs - sPrev.aiSpeedMs) / (dtSimSec * 9.81)
            : 0;
        const rawPLatG = (state.pSpeedMs * state.pSpeedMs * pCurvReal) / 9.81;
        const rawALatG = (state.aSpeedMs * state.aSpeedMs * aCurvReal) / 9.81;

        state.pLongG = THREE.MathUtils.damp(
          state.pLongG,
          Math.max(-1.8, Math.min(1.6, rawPLongG)),
          10,
          dt,
        );
        state.pLatG = THREE.MathUtils.damp(
          state.pLatG,
          Math.max(-2.1, Math.min(2.1, rawPLatG)),
          10,
          dt,
        );
        state.aLongG = THREE.MathUtils.damp(
          state.aLongG,
          Math.max(-1.8, Math.min(1.6, rawALongG)),
          10,
          dt,
        );
        state.aLatG = THREE.MathUtils.damp(
          state.aLatG,
          Math.max(-2.1, Math.min(2.1, rawALatG)),
          10,
          dt,
        );

        const pBraking =
          state.isPlaying && !pReachedFinish && (state.pLongG < -0.16 || _slalomStateP.handbrake);
        const aBraking =
          state.isPlaying && !aReachedFinish && (state.aLongG < -0.16 || _slalomStateA.handbrake);

        playerCar.setBraking(pBraking || (state.tNorm > 0.96 && state.pSpeedMs > 1));
        aiCar.setBraking(aBraking || (state.tNorm > 0.96 && state.aSpeedMs > 1));

        // Front wheel steering & exhaust boost flash on hard acceleration
        playerCar.setSteering?.(pCurv3d * 4.5);
        aiCar.setSteering?.(aCurv3d * 4.5);
        playerCar.setBoostFlash?.(
          state.isPlaying && !pReachedFinish && state.pLongG > 0.52 && state.pSpeedMs > 6,
        );
        aiCar.setBoostFlash?.(
          state.isPlaying && !aReachedFinish && state.aLongG > 0.52 && state.aSpeedMs > 6,
        );

        // Suspension pitch (squat/dive + retarder bump kick) & cornering body roll
        let pBumpPitch = 0;
        let aBumpPitch = 0;
        if (state.round.track.hasSpeedBumps && state.round.track.archetype === "City Streets") {
          const bFracs = getSpeedBumpFractions(state.round.track);
          for (let i = 0; i < bFracs.length; i++) {
            if (Math.abs(playerProg - bFracs[i]) < 0.008 && state.pSpeedMs > 0.8)
              pBumpPitch = -0.065;
            if (Math.abs(aiProg - bFracs[i]) < 0.008 && state.aSpeedMs > 0.8) aBumpPitch = -0.065;
          }
        }
        playerCar.chassisGroup.rotation.x = THREE.MathUtils.damp(
          playerCar.chassisGroup.rotation.x,
          THREE.MathUtils.clamp(-state.pLongG * 0.048 + pBumpPitch, -0.09, 0.09),
          11,
          dt,
        );
        playerCar.chassisGroup.rotation.z = THREE.MathUtils.damp(
          playerCar.chassisGroup.rotation.z,
          THREE.MathUtils.clamp(-state.pLatG * 0.06, -0.095, 0.095),
          9,
          dt,
        );
        aiCar.chassisGroup.rotation.x = THREE.MathUtils.damp(
          aiCar.chassisGroup.rotation.x,
          THREE.MathUtils.clamp(-state.aLongG * 0.048 + aBumpPitch, -0.09, 0.09),
          11,
          dt,
        );
        aiCar.chassisGroup.rotation.z = THREE.MathUtils.damp(
          aiCar.chassisGroup.rotation.z,
          THREE.MathUtils.clamp(-state.aLatG * 0.06, -0.095, 0.095),
          9,
          dt,
        );

        playerCar.root.position.copy(_pPos);
        playerCar.root.quaternion.copy(_pQuat);
        aiCar.root.position.copy(_aPos);
        aiCar.root.quaternion.copy(_aQuat);

        const pDelta = Math.max(0, playerProg - state.prevPlayerProg);
        const aDelta = Math.max(0, aiProg - state.prevAiProg);
        state.prevPlayerProg = playerProg;
        state.prevAiProg = aiProg;

        const pDistMoved = pDelta * track3D.totalLength;
        const aDistMoved = aDelta * track3D.totalLength;
        const pSpin = pDistMoved / Math.max(0.25, playerCar.wheelRadius);
        const aSpin = aDistMoved / Math.max(0.25, aiCar.wheelRadius);
        for (let i = 0; i < playerCar.wheels.length; i++) {
          playerCar.wheels[i].rotation.x += pSpin;
        }
        for (let i = 0; i < aiCar.wheels.length; i++) {
          aiCar.wheels[i].rotation.x += aSpin;
        }

        const surface = state.round.track.surface;
        const softSurface =
          surface === "Mud" || surface === "Gravel" || surface === "Snow" || surface === "Ice";

        soundEngine.updateRaceAudio({
          enabled: state.settings.soundEnabled,
          playing: state.isPlaying,
          finished: state.tNorm >= 0.998 || pReachedFinish,
          speedMs: state.pSpeedMs,
          maxSpeedMs: Math.max(30, state.round.playerStats.topSpeedMph * 0.44704),
          longG: state.pLongG,
          latG: state.pLatG,
          braking: pBraking,
          handbrake: _slalomStateP.handbrake,
          surface,
          speedMult: state.speedMult,
        });

        const pShouldLeaveMarks =
          state.isPlaying &&
          pDistMoved > 0.005 &&
          (pBraking ||
            _slalomStateP.handbrake ||
            Math.abs(state.pLatG) > 0.36 ||
            playerProg < 0.08 ||
            softSurface);

        if (pShouldLeaveMarks) {
          state.pMarkAccum += pDistMoved;
          if (state.pMarkAccum >= 0.72) {
            state.pMarkAccum = 0;
            _tireSide.crossVectors(_worldUp, _pFwd).normalize();
            _backDir.copy(_pFwd).negate();

            _tirePos
              .copy(_pPos)
              .addScaledVector(_pFwd, playerCar.rearWheelZ)
              .addScaledVector(_tireSide, -playerCar.rearWheelX);
            _tirePos.y += 0.035;
            track3D.stampTireMark(_tirePos, _pQuat, 0.95);
            if (softSurface || surface === "Wet Asphalt" || pBraking) {
              track3D.emitWheelSpray(_tirePos, _backDir);
            }

            _tirePos
              .copy(_pPos)
              .addScaledVector(_pFwd, playerCar.rearWheelZ)
              .addScaledVector(_tireSide, playerCar.rearWheelX);
            _tirePos.y += 0.035;
            track3D.stampTireMark(_tirePos, _pQuat, 0.95);
            if (softSurface || surface === "Wet Asphalt" || pBraking) {
              track3D.emitWheelSpray(_tirePos, _backDir);
            }
          }
        }

        const aShouldLeaveMarks =
          state.isPlaying &&
          aDistMoved > 0.005 &&
          (aBraking ||
            _slalomStateA.handbrake ||
            Math.abs(state.aLatG) > 0.36 ||
            aiProg < 0.08 ||
            softSurface);

        if (aShouldLeaveMarks) {
          state.aMarkAccum += aDistMoved;
          if (state.aMarkAccum >= 0.72) {
            state.aMarkAccum = 0;
            _tireSide.crossVectors(_worldUp, _aFwd).normalize();
            _backDir.copy(_aFwd).negate();

            _tirePos
              .copy(_aPos)
              .addScaledVector(_aFwd, aiCar.rearWheelZ)
              .addScaledVector(_tireSide, -aiCar.rearWheelX);
            _tirePos.y += 0.035;
            track3D.stampTireMark(_tirePos, _aQuat, 0.95);
            if (softSurface || surface === "Wet Asphalt" || aBraking) {
              track3D.emitWheelSpray(_tirePos, _backDir);
            }

            _tirePos
              .copy(_aPos)
              .addScaledVector(_aFwd, aiCar.rearWheelZ)
              .addScaledVector(_tireSide, aiCar.rearWheelX);
            _tirePos.y += 0.035;
            track3D.stampTireMark(_tirePos, _aQuat, 0.95);
            if (softSurface || surface === "Wet Asphalt" || aBraking) {
              track3D.emitWheelSpray(_tirePos, _backDir);
            }
          }
        }

        track3D.updateEffects(dt);

        // Gentle hover on clean TY telemetry badge
        if (playerCar.markerGroup) {
          const baseRoofY =
            state.round.playerCar.bodyType === "SUV" || state.round.playerCar.bodyType === "Pickup"
              ? 2.48
              : 2.1;
          playerCar.markerGroup.position.y = baseRoofY + Math.sin(state.elapsedTime * 3.2) * 0.1;
        }

        const pIsDnf =
          state.round.playerDnf && playerProg >= state.round.playerDnfAtProgress - 0.01;
        const aIsDnf = state.round.aiDnf && aiProg >= state.round.aiDnfAtProgress - 0.01;

        if (playerCar.dnfBeacon) {
          playerCar.dnfBeacon.visible = pIsDnf;
          if (pIsDnf) playerCar.dnfBeacon.rotation.y += dt * 3;
        }
        if (aiCar.dnfBeacon) {
          aiCar.dnfBeacon.visible = aIsDnf;
          if (aIsDnf) aiCar.dnfBeacon.rotation.y += dt * 3;
        }

        const carGap = _pPos.distanceTo(_aPos);
        _midPos.lerpVectors(_pPos, _aPos, carGap < 22 ? 0.35 : 0.08);
        if (track3D.weather) {
          track3D.weather.update(dt, _pPos.x, _pPos.z);
        }

        // Speed-reactive camera FOV widening for visceral sense of velocity
        const speedNorm = Math.min(1, state.pSpeedMs / 75);
        const targetFov =
          state.cameraMode === "chase"
            ? 47 + speedNorm * 8.5
            : state.cameraMode === "tv"
              ? 45 + speedNorm * 4.5
              : 47;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, dt);
          camera.updateProjectionMatrix();
        }

        // Target camera position & look-at (keeping TV lateral zoom capped for corridor clearance)
        const zoom = state.orbitZoom;
        if (state.cameraMode === "chase") {
          _sideVec.crossVectors(_worldUp, _pFwd).normalize();
          _desiredCamPos
            .copy(_pPos)
            .addScaledVector(
              _pFwd,
              (track3D.isIndoor ? -22.0 : track3D.isMotocross ? -16.4 : -14.2) * zoom,
            )
            .addScaledVector(_sideVec, track3D.isHighway ? -3.4 : track3D.isIndoor ? 2.4 : -1.5)
            .addScaledVector(
              _worldUp,
              (track3D.isIndoor ? 15.5 : track3D.isMotocross ? 8.6 : 6.2) * zoom,
            );
          if (track3D.isMotocross) {
            _desiredCamPos.y = Math.max(_desiredCamPos.y, _pPos.y + 6.5);
          }
          _desiredLookAt
            .copy(_pPos)
            .addScaledVector(_pFwd, track3D.isIndoor ? 8.0 : 9.0)
            .addScaledVector(_worldUp, track3D.isMotocross ? 1.0 : 1.25);
        } else if (state.cameraMode === "tv") {
          _sideVec.crossVectors(_worldUp, _pFwd).normalize();
          if (track3D.isIndoor) {
            // Wide ceiling-truss indoor view framing hairpins, bleachers & pit paddock
            _desiredCamPos
              .copy(_pPos)
              .addScaledVector(_worldUp, 42 * zoom)
              .addScaledVector(_pFwd, -23 * zoom)
              .addScaledVector(_sideVec, 15 * zoom);
            _desiredLookAt.copy(_pPos).addScaledVector(_pFwd, 5.0).addScaledVector(_worldUp, 0.6);
          } else if (track3D.isCity) {
            _desiredCamPos
              .copy(_pPos)
              .addScaledVector(_sideVec, 15.0 * Math.min(zoom, 1.45))
              .addScaledVector(_pFwd, 10.5 * Math.min(zoom, 1.45))
              .addScaledVector(_worldUp, 21.5 * zoom);
            _desiredCamPos.y = Math.max(_desiredCamPos.y, _pPos.y + 18.0);
            _desiredLookAt.copy(_pPos).addScaledVector(_pFwd, 4.5).addScaledVector(_worldUp, 1.1);
          } else if (track3D.isNeonTokyo) {
            _desiredCamPos
              .copy(_pPos)
              .addScaledVector(_sideVec, 20.5 * Math.min(zoom, 1.45))
              .addScaledVector(_pFwd, 11.5 * Math.min(zoom, 1.45))
              .addScaledVector(_worldUp, 18.5 * zoom);
            _desiredCamPos.y = Math.max(_desiredCamPos.y, _pPos.y + 15.0);
            _desiredLookAt.copy(_pPos).addScaledVector(_pFwd, 4.5).addScaledVector(_worldUp, 1.1);
          } else if (track3D.isMotocross) {
            _desiredCamPos
              .copy(_pPos)
              .addScaledVector(_sideVec, 22 * Math.min(zoom, 1.45))
              .addScaledVector(_pFwd, 10 * Math.min(zoom, 1.45))
              .addScaledVector(_worldUp, 20 * zoom);
            _desiredCamPos.y = Math.max(_desiredCamPos.y, _pPos.y + 16.5);
            _desiredLookAt.copy(_pPos).addScaledVector(_pFwd, 4.5).addScaledVector(_worldUp, 0.9);
          } else {
            _desiredCamPos
              .copy(_pPos)
              .addScaledVector(_sideVec, 24 * Math.min(zoom, 1.5))
              .addScaledVector(_pFwd, 10 * Math.min(zoom, 1.5))
              .addScaledVector(_worldUp, 14 * zoom);
            _desiredLookAt.copy(_pPos).addScaledVector(_pFwd, 4.5).addScaledVector(_worldUp, 1.1);
          }
        } else if (state.cameraMode === "top") {
          _desiredCamPos
            .copy(_pPos)
            .addScaledVector(_worldUp, (track3D.isIndoor ? 68 : 44) * zoom)
            .addScaledVector(_pFwd, track3D.isIndoor ? -9 : -5);
          _desiredLookAt.copy(_pPos);
        } else {
          const dist =
            Math.max(
              track3D.isIndoor ? 92 : 75,
              track3D.overviewRadius * (track3D.isIndoor ? 1.85 : 1.65),
            ) * zoom;
          const yaw = state.orbitYawOffset;
          const pitch = state.orbitPitchOffset;
          _desiredCamPos.set(
            track3D.overviewCenter.x + Math.cos(yaw) * Math.cos(pitch) * dist,
            track3D.overviewCenter.y + Math.sin(pitch) * dist,
            track3D.overviewCenter.z + Math.sin(yaw) * Math.cos(pitch) * dist,
          );
          _desiredLookAt.copy(track3D.overviewCenter);
        }

        if (state.snapCamera) {
          camera.position.copy(_desiredCamPos);
          _currentLookAt.copy(_desiredLookAt);
          state.snapCamera = false;
        } else {
          const dampLambda = state.cameraMode === "overview" ? 8 : 6.5;
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _desiredCamPos.x,
            dampLambda,
            dt,
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _desiredCamPos.y,
            dampLambda,
            dt,
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _desiredCamPos.z,
            dampLambda,
            dt,
          );

          _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _desiredLookAt.x, 8, dt);
          _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _desiredLookAt.y, 8, dt);
          _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _desiredLookAt.z, 8, dt);
        }
        camera.lookAt(_currentLookAt);

        const uiMinMs = 1000 / Math.min(24, state.settings.fps);
        if (now - state.lastUiSyncMs >= uiMinMs) {
          state.lastUiSyncMs = now;
          const totalPlayerG = Math.hypot(state.pLongG, state.pLatG);
          const totalAiG = Math.hypot(state.aLongG, state.aLatG);
          const gripFactor =
            surface === "Dry Asphalt" ? 1.0 : surface === "Wet Asphalt" ? 0.68 : 0.48;
          const absActive =
            state.round.playerCar.hasAbs &&
            pBraking &&
            (state.pLongG < -0.22 || surface !== "Dry Asphalt");
          const espActive =
            state.round.playerCar.hasTc &&
            state.isPlaying &&
            ((Math.abs(state.pLatG) > 0.52 * gripFactor && state.pSpeedMs > 8) ||
              (playerProg < 0.08 && surface !== "Dry Asphalt" && state.pSpeedMs > 2));

          const aiAbsActive =
            state.round.aiCar.hasAbs &&
            aBraking &&
            (state.aLongG < -0.22 || surface !== "Dry Asphalt");
          const aiEspActive =
            state.round.aiCar.hasTc &&
            state.isPlaying &&
            ((Math.abs(state.aLatG) > 0.52 * gripFactor && state.aSpeedMs > 8) ||
              (aiProg < 0.08 && surface !== "Dry Asphalt" && state.aSpeedMs > 2));

          const tallyFactor = state.tallyActive ? Math.min(1, state.tallyElapsed / 0.85) : 0;
          const liveP = Math.round(state.round.playerPoints * tallyFactor);
          const liveA = Math.round(state.round.aiPoints * tallyFactor);
          if (liveP !== state.lastReportedP || liveA !== state.lastReportedA) {
            state.lastReportedP = liveP;
            state.lastReportedA = liveA;
            state.onTallyUpdate?.(state.round.roundNumber, liveP, liveA);
          }

          setUiTNorm(state.tNorm);
          setTelemetry({
            playerSpeedKmh: Math.round(state.pSpeedMs * 3.6),
            aiSpeedKmh: Math.round(state.aSpeedMs * 3.6),
            playerG: Number(totalPlayerG.toFixed(2)),
            playerLatG: Number(state.pLatG.toFixed(2)),
            aiG: Number(totalAiG.toFixed(2)),
            aiLatG: Number(state.aLatG.toFixed(2)),
            absActive,
            espActive,
            aiAbsActive,
            aiEspActive,
            playerBraking: pBraking,
            playerFinished: pReachedFinish,
            aiFinished: aReachedFinish,
            tallyFactor,
          });
        }
      }

      renderer.render(scene, camera);
      container.dataset["sceneReady"] = "true";
      afterDraw(tick);
    };

    afterDraw(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      clearTimeout(autoAdvanceTimerId);
      ro.disconnect();

      domEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      domEl.removeEventListener("wheel", onWheel);
      domEl.removeEventListener("webglcontextlost", onContextLost);
      domEl.removeEventListener("webglcontextrestored", onContextRestored);

      if (sceneObjectsRef.current) {
        sceneObjectsRef.current.track3D?.dispose();
        sceneObjectsRef.current.playerCar?.dispose();
        sceneObjectsRef.current.aiCar?.dispose();
      }
      envRT.dispose();
      renderer.dispose();
      soundEngine.stopRaceAudio();
      if (domEl.parentElement === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;
    const { scene, sunLight } = objs;

    if (objs.track3D) {
      scene.remove(objs.track3D.group);
      objs.track3D.dispose();
    }
    if (objs.playerCar) {
      scene.remove(objs.playerCar.root);
      objs.playerCar.dispose();
    }
    if (objs.aiCar) {
      scene.remove(objs.aiCar.root);
      objs.aiCar.dispose();
    }

    const track3D = buildTrack3D(round.track);
    const playerCar = createCarModel3D(
      round.playerCar.bodyType,
      round.playerCar.accentColor,
      round.playerCar.groundClearance,
      true,
    );
    const aiCar = createCarModel3D(
      round.aiCar.bodyType,
      round.aiCar.accentColor,
      round.aiCar.groundClearance,
      false,
    );

    scene.add(track3D.group);
    scene.add(playerCar.root);
    scene.add(aiCar.root);

    objs.track3D = track3D;
    objs.playerCar = playerCar;
    objs.aiCar = aiCar;

    sunLight.target.position.copy(track3D.overviewCenter);
    sunLight.target.updateMatrixWorld();

    liveRef.current.round = round;
    liveRef.current.tNorm = 0;
    liveRef.current.isPlaying = true;
    liveRef.current.hasNotifiedFinish = false;
    liveRef.current.snapCamera = true;
    liveRef.current.prevPlayerProg = 0;
    liveRef.current.prevAiProg = 0;
    liveRef.current.pSpeedMs = 0;
    liveRef.current.aSpeedMs = 0;
    liveRef.current.pLongG = 0;
    liveRef.current.pLatG = 0;
    liveRef.current.aLongG = 0;
    liveRef.current.aLatG = 0;
    liveRef.current.pMarkAccum = 0;
    liveRef.current.aMarkAccum = 0;
    liveRef.current.tallyActive = false;
    liveRef.current.tallyElapsed = 0;
    liveRef.current.lastReportedP = -1;
    liveRef.current.lastReportedA = -1;

    const autoTimeOfDay: TimeOfDay = track3D.isNeonTokyo
      ? "night"
      : prevWasTokyoRef.current
        ? "day"
        : liveRef.current.timeOfDay;
    prevWasTokyoRef.current = track3D.isNeonTokyo;
    liveRef.current.timeOfDay = autoTimeOfDay;
    setTimeOfDay(autoTimeOfDay);
    applySceneTimeOfDay(autoTimeOfDay, round.track.surface);

    setUiTNorm(0);
    setIsPlaying(true);
    setPlayerImgFailed(false);
    setAiImgFailed(false);
    setTelemetry({
      playerSpeedKmh: 0,
      aiSpeedKmh: 0,
      playerG: 0,
      playerLatG: 0,
      aiG: 0,
      aiLatG: 0,
      absActive: false,
      espActive: false,
      aiAbsActive: false,
      aiEspActive: false,
      playerBraking: false,
      playerFinished: false,
      aiFinished: false,
      tallyFactor: 0,
    });
    const soundOn = liveRef.current.settings.soundEnabled;
    soundEngine.playRaceStart(soundOn);
    soundEngine.startRaceAudio(
      soundOn,
      round.playerCar.bodyType,
      round.playerCar.tags.includes("EV"),
    );
    return () => {
      soundEngine.stopRaceAudio();
    };
  }, [round]);

  const finished = uiTNorm >= 0.999;

  const handleReplay = () => {
    sceneObjectsRef.current?.track3D?.clearTireMarks();
    liveRef.current.tNorm = 0;
    liveRef.current.prevPlayerProg = 0;
    liveRef.current.prevAiProg = 0;
    liveRef.current.pSpeedMs = 0;
    liveRef.current.aSpeedMs = 0;
    liveRef.current.pMarkAccum = 0;
    liveRef.current.aMarkAccum = 0;
    liveRef.current.tallyActive = false;
    liveRef.current.tallyElapsed = 0;
    liveRef.current.lastReportedP = 0;
    liveRef.current.lastReportedA = 0;
    liveRef.current.hasNotifiedFinish = false;
    liveRef.current.isPlaying = true;
    liveRef.current.snapCamera = true;
    onTallyUpdate?.(round.roundNumber, 0, 0);
    setUiTNorm(0);
    setIsPlaying(true);
    soundEngine.playRaceStart(localSoundEnabled);
    soundEngine.startRaceAudio(
      localSoundEnabled,
      round.playerCar.bodyType,
      round.playerCar.tags.includes("EV"),
    );
  };

  const handleSkipToEnd = () => {
    soundEngine.stopRaceAudio();
    liveRef.current.tNorm = 1;
    liveRef.current.isPlaying = false;
    liveRef.current.hasNotifiedFinish = true;
    liveRef.current.tallyActive = true;
    liveRef.current.tallyElapsed = 0.85;
    liveRef.current.lastReportedP = round.playerPoints;
    liveRef.current.lastReportedA = round.aiPoints;
    onTallyUpdate?.(round.roundNumber, round.playerPoints, round.aiPoints);
    setTelemetry((prev) => ({
      ...prev,
      playerFinished: true,
      aiFinished: true,
      tallyFactor: 1,
    }));
    setUiTNorm(1);
    setIsPlaying(false);
  };

  const handleResume = () => {
    liveRef.current.isPlaying = true;
    setIsPlaying(true);
  };

  const handleToggleSpeed = () => {
    setSpeedMult((prev) => (prev === 1 ? 2 : 1));
  };

  const handleToggleSound = () => {
    setLocalSoundEnabled((prev) => {
      const next = !prev;
      if (!next) {
        soundEngine.stopRaceAudio();
      } else if (!finished) {
        soundEngine.startRaceAudio(
          true,
          round.playerCar.bodyType,
          round.playerCar.tags.includes("EV"),
        );
      }
      return next;
    });
  };

  const handleCycleCamera = () => {
    const idx = CAMERA_MODES.findIndex((m) => m.id === cameraMode);
    const next = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length];
    handleSelectCamera(next.id);
  };

  const handleCycleTime = () => {
    const idx = TIME_MODES.findIndex((t) => t.id === timeOfDay);
    const next = TIME_MODES[(idx + 1) % TIME_MODES.length];
    handleSelectTimeOfDay(next.id);
  };

  const { playerProg, aiProg } = interpolateTimeline(round.timeline, uiTNorm);

  const showTally = telemetry.tallyFactor > 0 || finished;
  const rollingPlayerPts = Math.round(round.playerPoints * telemetry.tallyFactor);
  const rollingAiPts = Math.round(round.aiPoints * telemetry.tallyFactor);

  const currentCamMeta = CAMERA_MODES.find((m) => m.id === cameraMode) ?? CAMERA_MODES[1];
  const currentTimeMeta = TIME_MODES.find((t) => t.id === timeOfDay) ?? TIME_MODES[0];

  const gapMeters = Math.round((playerProg - aiProg) * round.track.distanceMeters);

  return (
    <div className="relative w-full h-full bg-[#07090D] overflow-hidden select-none">
      {/* Unobstructed Fullscreen 3D WebGL Viewport */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {contextLost && (
        <div className="absolute inset-0 z-40 bg-[#080A0F]/90 flex items-center justify-center p-4">
          <div className="border border-white/15 bg-[#10151F] px-5 py-4 text-center space-y-1">
            <div className="font-display text-lg font-bold text-white">Obnovujem 3D scénu...</div>
            <div className="text-xs text-slate-400">WebGL kontext sa práve reštartuje.</div>
          </div>
        </div>
      )}

      {/* TOP-LEFT BROADCAST TIMING TOWER: Compact Track Header */}
      <div className="race-hud-top-left absolute top-1.5 left-1.5 sm:top-3 sm:left-3 z-20 flex flex-col gap-1 max-w-[46vw] sm:max-w-[350px] pointer-events-auto">
        <div className="race-top-pill border border-white/12 bg-[#090D14]/88 px-2 py-1 sm:px-3.5 sm:py-2 shadow-xl">
          <div className="flex items-center gap-1.5 text-[9px] sm:text-[11px] font-mono uppercase tracking-wider text-slate-400 truncate">
            <span className="text-amber-400 font-bold">K{round.roundNumber}/5</span>
            <span>·</span>
            <span className="truncate">{SURFACE_LABELS_SK[round.track.surface]}</span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">{round.track.distanceMeters} m</span>
          </div>
          <div className="flex items-center justify-between gap-2 mt-0.5">
            <h3 className="font-display text-sm sm:text-xl font-bold tracking-tight text-white leading-none truncate">
              {round.track.name}
            </h3>
            {showTally && (
              <div className="px-1.5 py-0.5 border border-white/15 bg-black/50 font-mono text-[10px] sm:text-xs font-bold tabular-nums shrink-0">
                {round.winner === "player" ? (
                  <span className="text-emerald-400">+{rollingPlayerPts} b</span>
                ) : round.winner === "ai" ? (
                  <span className="text-rose-400">+{rollingAiPts} b</span>
                ) : (
                  <span className="text-slate-300">REMÍZA</span>
                )}
              </div>
            )}
          </div>
        </div>

        {(round.playerDnf || round.aiDnf) && (
          <div className="border border-rose-500/40 bg-rose-950/90 px-2 py-1 text-[10px] sm:text-xs text-rose-200 space-y-0.5 shadow-lg">
            {round.playerDnf && <div>TY (DNF): {round.playerDnfReason}</div>}
            {round.aiDnf && <div>SÚPER (DNF): {round.aiDnfReason}</div>}
          </div>
        )}
      </div>

      {/* TOP-RIGHT PIT-WALL CONTROLS */}
      <div className="race-hud-top-right absolute top-1.5 right-1.5 sm:top-3 sm:right-3 z-20 flex flex-col items-end gap-1 pointer-events-auto">
        <div className="flex items-center justify-end gap-0.5 sm:gap-1 border border-white/10 bg-[#090D14]/88 p-0.5 sm:p-1 shadow-xl">
          <button
            type="button"
            onClick={handleToggleSound}
            className={`inline-flex items-center justify-center p-1 sm:p-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              localSoundEnabled
                ? "bg-white/10 text-sky-300 hover:bg-white/15"
                : "text-slate-500 hover:text-slate-300"
            }`}
            title={localSoundEnabled ? "Stlmiť zvuk preteku" : "Zapnúť zvuk preteku"}
          >
            {localSoundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleCycleCamera}
            className="md:hidden inline-flex items-center gap-1 px-1.5 py-1 sm:px-2 sm:py-1.5 bg-white/10 text-sky-300 hover:bg-white/15 text-[10px] sm:text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            title="Prepnúť kameru"
          >
            {currentCamMeta.icon}
            <span className="hidden sm:inline">{currentCamMeta.label}</span>
          </button>

          <button
            type="button"
            onClick={handleCycleTime}
            className="md:hidden inline-flex items-center gap-1 px-1.5 py-1 sm:px-2 sm:py-1.5 bg-white/10 text-amber-300 hover:bg-white/15 text-[10px] sm:text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            title="Prepnúť dennú dobu"
          >
            {currentTimeMeta.icon}
            <span className="hidden sm:inline">{currentTimeMeta.label}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSpeed}
            className={`inline-flex items-center gap-0.5 px-1.5 py-1 sm:px-2.5 sm:py-1.5 text-[10px] sm:text-xs font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
              speedMult === 2
                ? "bg-amber-500 text-slate-950"
                : "bg-white/10 text-slate-200 hover:bg-white/15"
            }`}
            title="Prepnúť rýchlosť simulácie 1× / 2×"
          >
            <FastForward className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            {speedMult}×
          </button>

          {!finished ? (
            <button
              type="button"
              onClick={handleSkipToEnd}
              className="inline-flex items-center gap-0.5 px-1.5 py-1 sm:px-2.5 sm:py-1.5 bg-white/10 hover:bg-white/20 text-[10px] sm:text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              title="Preskočiť na koniec kola"
            >
              <SkipForward className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              Skip
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-0.5 px-1.5 py-1 sm:px-2.5 sm:py-1.5 bg-white/10 hover:bg-white/20 text-[10px] sm:text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              Znova
            </button>
          )}

          {!isPlaying && !finished && (
            <button
              type="button"
              onClick={handleResume}
              className="inline-flex items-center gap-0.5 px-1.5 py-1 sm:px-2.5 sm:py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              Štart
            </button>
          )}

          <button
            type="button"
            onClick={() => setHudHidden((h) => !h)}
            className="inline-flex items-center justify-center p-1 sm:p-1.5 bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
            title={hudHidden ? "Zobraziť telemetriu" : "Skryť telemetriu"}
          >
            {hudHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className="hidden md:flex items-center gap-1 border border-white/10 bg-[#090D14]/88 p-1 shadow-xl">
          {CAMERA_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleSelectCamera(m.id)}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                cameraMode === m.id
                  ? "bg-sky-400 text-slate-950 font-semibold"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              {m.icon}
              {m.label}
            </button>
          ))}
          <span className="h-3.5 w-px bg-white/15 mx-0.5" />
          {TIME_MODES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectTimeOfDay(t.id)}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                timeOfDay === t.id
                  ? "bg-amber-400 text-slate-950 font-semibold"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* UNIFIED BOTTOM MOTORSPORT BROADCAST DOCK (Garage Spec Cards + Live Telemetry) */}
      {!hudHidden && (
        <div className="race-bottom-dock-wrap absolute bottom-1.5 left-1.5 right-1.5 sm:bottom-3 sm:left-3 sm:right-3 z-20 pointer-events-none flex justify-center">
          <div className="race-bottom-dock w-full max-w-[1360px] pointer-events-auto border border-white/12 bg-[#080B11]/92 shadow-2xl grid grid-cols-1 sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
            {[
              {
                key: "player" as const,
                badge: "TY",
                badgeCls: "bg-sky-400 text-slate-950",
                timeCls: "text-sky-300",
                barCls:
                  round.playerDnf && playerProg >= round.playerDnfAtProgress - 0.01
                    ? "bg-rose-500"
                    : "bg-sky-400",
                car: round.playerCar,
                stats: round.playerStats,
                prog: playerProg,
                isFinished: finished || telemetry.playerFinished,
                dnf: round.playerDnf,
                timeSec: round.playerTime,
                speedKmh: telemetry.playerSpeedKmh,
                latG: telemetry.playerG,
                absActive: telemetry.absActive,
                espActive: telemetry.espActive,
                imgFailed: playerImgFailed,
                onImgError: () => setPlayerImgFailed(true),
              },
              {
                key: "ai" as const,
                badge: "SÚPER",
                badgeCls: "bg-amber-400 text-slate-950",
                timeCls: "text-amber-300",
                barCls:
                  round.aiDnf && aiProg >= round.aiDnfAtProgress - 0.01
                    ? "bg-rose-500"
                    : "bg-amber-400",
                car: round.aiCar,
                stats: round.aiStats,
                prog: aiProg,
                isFinished: finished || telemetry.aiFinished,
                dnf: round.aiDnf,
                timeSec: round.aiTime,
                speedKmh: telemetry.aiSpeedKmh,
                latG: telemetry.aiG,
                absActive: telemetry.aiAbsActive,
                espActive: telemetry.aiEspActive,
                imgFailed: aiImgFailed,
                onImgError: () => setAiImgFailed(true),
              },
            ].map((side, sideIdx) => {
              const tier = RARITY_COLORS[side.car.rarity];
              const driveLabel = side.car.driveType === "4WD" ? "4x4" : side.car.driveType;
              const clearanceLabel =
                CLEARANCE_SHORT[side.car.groundClearance] ?? side.car.groundClearance.toUpperCase();
              const isUpgraded = side.stats.totalUpgrades > 0;

              const cardNode = (
                <div
                  key={side.key}
                  className="race-dock-panel race-dock-car relative sm:col-span-5 px-2 py-1.5 sm:px-3 sm:py-2 flex flex-col justify-between gap-1.5"
                >
                  <div
                    className="absolute inset-x-0 top-0 h-0.5"
                    style={{ backgroundColor: tier.barHex }}
                  />

                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="race-hud-thumb relative w-12 sm:w-16 lg:w-22 aspect-[16/10] bg-[#0D121B] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                      {side.car.imageUrl && !side.imgFailed ? (
                        <img
                          src={side.car.imageUrl}
                          alt={`${side.car.make} ${side.car.model}`}
                          referrerPolicy="no-referrer"
                          onError={side.onImgError}
                          className="w-full h-full object-cover object-center"
                        />
                      ) : (
                        <div className="w-full h-full p-0.5">
                          <CarIllustration
                            bodyType={side.car.bodyType}
                            accentColor={side.car.accentColor}
                          />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5 text-[10px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`px-1 py-px font-mono font-bold tracking-wider shrink-0 ${side.badgeCls}`}
                          >
                            {side.badge}
                          </span>
                          <span className={`font-mono font-semibold shrink-0 ${tier.text}`}>
                            RQ {side.car.rq}
                          </span>
                          <span className="race-hud-secondary hidden lg:inline font-mono text-slate-400 truncate">
                            {side.car.rarity}
                            {isUpgraded ? ` · ${side.stats.buildCode}` : ""}
                          </span>
                        </div>
                        <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                          <span className="font-mono text-xs sm:text-sm font-bold text-white leading-none">
                            {side.speedKmh}
                            <span className="text-[9px] text-slate-400 font-normal ml-0.5">
                              km/h
                            </span>
                          </span>
                          <span className={`font-mono font-bold ${side.timeCls}`}>
                            {side.isFinished
                              ? side.dnf
                                ? "DNF"
                                : `${side.timeSec.toFixed(2)}s`
                              : `${Math.round(side.prog * 100)}%`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-baseline justify-between gap-2 mt-0.5">
                        <div className="font-display text-xs sm:text-sm lg:text-base font-bold text-white truncate leading-tight">
                          <span className="text-slate-400 font-normal mr-1">{side.car.make}</span>
                          {side.car.model}
                          <span className="text-muted-foreground font-normal ml-1">
                            {side.car.year}
                          </span>
                        </div>

                        <div className="race-hud-secondary hidden lg:flex items-center gap-1.5 shrink-0 tabular-nums">
                          <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-amber-300">
                            <Gauge className="w-3 h-3" />
                            {side.latG.toFixed(2)}G
                          </span>
                          <span
                            className={`px-1 py-px border text-[9px] font-mono ${
                              !side.car.hasAbs
                                ? "border-white/5 text-slate-600"
                                : side.absActive
                                  ? "border-amber-400 bg-amber-500 text-slate-950 font-bold"
                                  : "border-white/15 text-slate-400"
                            }`}
                          >
                            ABS
                          </span>
                          <span
                            className={`px-1 py-px border text-[9px] font-mono ${
                              !side.car.hasTc
                                ? "border-white/5 text-slate-600"
                                : side.espActive
                                  ? "border-amber-400 bg-amber-500 text-slate-950 font-bold"
                                  : "border-white/15 text-slate-400"
                            }`}
                          >
                            ESP
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Garage-style Car Spec Row (Max, 0-100, Handling, Tyres/Drive/Clearance) */}
                  <div className="race-dock-specs grid grid-cols-[auto_auto_auto_minmax(0,1fr)] items-center gap-x-2.5 sm:gap-x-3 pt-1 border-t border-white/10 font-mono tabular-nums">
                    <div className="leading-none">
                      <span className="text-[8px] sm:text-[9px] uppercase text-slate-500 block">
                        Max
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-semibold text-slate-100">
                        {formatSpeed(side.stats.topSpeedMph, settings)}
                      </span>
                    </div>
                    <div className="leading-none border-l border-white/10 pl-2 sm:pl-2.5">
                      <span className="text-[8px] sm:text-[9px] uppercase text-slate-500 block">
                        0–100
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-semibold text-slate-100">
                        {formatAccel0to100(side.stats.accel0to60)}
                      </span>
                    </div>
                    <div className="leading-none border-l border-white/10 pl-2 sm:pl-2.5">
                      <span className="text-[8px] sm:text-[9px] uppercase text-slate-500 block">
                        Hnd
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-semibold text-slate-100">
                        {side.stats.handling}
                      </span>
                    </div>
                    <div className="leading-none border-l border-white/10 pl-2 sm:pl-2.5 min-w-0">
                      <span className="text-[8px] sm:text-[9px] uppercase text-slate-500 block">
                        Pneu · Podv.
                      </span>
                      <span
                        className="text-[10px] sm:text-[11px] font-medium text-slate-300 block truncate"
                        title={`${side.car.tyreType} · ${driveLabel} · ${clearanceLabel}`}
                      >
                        {side.car.tyreType} · {driveLabel} · {clearanceLabel}
                      </span>
                    </div>
                  </div>

                  <div className="h-1 bg-white/10 overflow-hidden">
                    <div
                      className={`h-full transition-none ${side.barCls}`}
                      style={{ width: `${Math.round(side.prog * 100)}%` }}
                    />
                  </div>
                </div>
              );

              if (sideIdx === 0) {
                return (
                  <React.Fragment key={side.key}>
                    {cardNode}
                    {/* CENTER LIVE SPLIT / FINISH ACTION PYLON */}
                    <div className="race-dock-panel race-dock-center sm:col-span-2 px-2 py-1 sm:px-2.5 sm:py-2 flex sm:flex-col items-center justify-between sm:justify-center gap-1.5 bg-[#0C1018]/95 text-center">
                      {finished ? (
                        <>
                          <div className="font-mono text-[11px] sm:text-xs font-bold tabular-nums leading-tight">
                            {round.winner === "player" ? (
                              <span className="text-emerald-400">
                                VÝHRA +{round.playerPoints} b
                              </span>
                            ) : round.winner === "ai" ? (
                              <span className="text-rose-400">PREHRA +{round.aiPoints} b</span>
                            ) : (
                              <span className="text-slate-300">REMÍZA · 0 b</span>
                            )}
                          </div>
                          <div className="race-hud-secondary hidden lg:flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[9px] font-mono text-slate-400 tabular-nums">
                            {round.sectors.slice(0, 3).map((sec) => (
                              <span key={sec.name}>
                                {sec.name}:{" "}
                                <strong
                                  className={
                                    sec.playerTime <= sec.aiTime
                                      ? "text-emerald-400"
                                      : "text-rose-400"
                                  }
                                >
                                  {sec.playerTime.toFixed(2)}s
                                </strong>
                              </span>
                            ))}
                          </div>
                          {!autoPlay && onRoundComplete && (
                            <button
                              type="button"
                              onClick={onRoundComplete}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1 sm:w-full sm:py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold tracking-wide cursor-pointer whitespace-nowrap shrink-0"
                            >
                              {round.roundNumber < 5 ? "Ďalšie" : "Súhrn"}
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="text-[8px] sm:text-[9px] font-mono text-slate-400 uppercase tracking-wider shrink-0">
                            Rozdiel
                          </div>
                          <div className="font-mono text-[11px] sm:text-xs font-bold tabular-nums leading-tight">
                            {gapMeters > 1 ? (
                              <span className="text-sky-400">TY +{gapMeters} m</span>
                            ) : gapMeters < -1 ? (
                              <span className="text-amber-400">SÚPER +{Math.abs(gapMeters)} m</span>
                            ) : (
                              <span className="text-slate-200">NA ÚROVNI</span>
                            )}
                          </div>
                          <div className="text-[9px] sm:text-[10px] font-mono text-slate-400 tabular-nums shrink-0">
                            {Math.round(uiTNorm * 100)}%
                          </div>
                        </>
                      )}
                    </div>
                  </React.Fragment>
                );
              }

              return cardNode;
            })}
          </div>
        </div>
      )}
    </div>
  );
};
