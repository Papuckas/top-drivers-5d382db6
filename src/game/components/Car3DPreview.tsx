import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RotateCw, SunMoon, ZoomIn, ZoomOut } from "lucide-react";
import type { CarSpec } from "../types/game";
import { createCarModel3D, type CarRig3D } from "../engine/race3d/carModels";

interface Car3DPreviewProps {
  car: CarSpec;
  heightClass?: string;
}

type CameraPreset = "three_quarter" | "side" | "front" | "rear";

const PRESET_ANGLES: Record<CameraPreset, { yaw: number; pitch: number }> = {
  three_quarter: { yaw: 0.72, pitch: 0.28 },
  side: { yaw: Math.PI / 2, pitch: 0.14 },
  front: { yaw: 0.12, pitch: 0.2 },
  rear: { yaw: Math.PI - 0.16, pitch: 0.22 },
};

export function Car3DPreview({ car, heightClass = "h-64" }: Car3DPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CarRig3D | null>(null);
  const cameraStateRef = useRef({
    yaw: PRESET_ANGLES.three_quarter.yaw,
    pitch: PRESET_ANGLES.three_quarter.pitch,
    dist: 5.5,
  });

  const [autoSpin, setAutoSpin] = useState(true);
  const [nightMode, setNightMode] = useState(false);
  const [steerTest, setSteerTest] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const autoSpinRef = useRef(autoSpin);
  const nightModeRef = useRef(nightMode);
  const steerTestRef = useRef(steerTest);
  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);
  useEffect(() => {
    nightModeRef.current = nightMode;
    rigRef.current?.setNightMode(nightMode);
  }, [nightMode]);
  useEffect(() => {
    steerTestRef.current = steerTest;
    rigRef.current?.setSteering(steerTest ? 0.34 : 0);
  }, [steerTest]);

  // Persistent Three.js studio scene
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const ambientLightRef = useRef<THREE.HemisphereLight | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 360, container.clientHeight || 256);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1019);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60,
    );

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.95);
    scene.add(hemi);
    ambientLightRef.current = hemi;

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.2);
    keyLight.position.set(4.5, 6.8, 5.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.15);
    rimLight.position.set(-5.5, 3.2, -5.0);
    scene.add(rimLight);

    // Showroom turntable plinth
    const floorGeo = new THREE.CylinderGeometry(3.4, 3.55, 0.14, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x141b28,
      roughness: 0.42,
      metalness: 0.48,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.07;
    floor.receiveShadow = true;
    scene.add(floor);

    const ringGeo = new THREE.RingGeometry(3.18, 3.26, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.42,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.004;
    scene.add(ring);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(120, container.clientWidth);
      const h = Math.max(120, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (autoSpinRef.current) {
        cameraStateRef.current.yaw += dt * 0.48;
      }

      const isNight = nightModeRef.current;
      scene.background = new THREE.Color(isNight ? 0x050811 : 0x0c121e);
      if (ambientLightRef.current) {
        ambientLightRef.current.intensity = isNight ? 0.35 : 0.98;
      }
      if (keyLightRef.current) {
        keyLightRef.current.intensity = isNight ? 0.7 : 2.25;
      }

      const { yaw, pitch, dist } = cameraStateRef.current;
      const cosP = Math.cos(pitch);
      camera.position.set(
        Math.sin(yaw) * cosP * dist,
        Math.sin(pitch) * dist + 0.55,
        Math.cos(yaw) * cosP * dist,
      );
      camera.lookAt(0, 0.58, 0);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      floorGeo.dispose();
      floorMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  const visualSignature = useMemo(
    () =>
      JSON.stringify([
        car.make,
        car.model,
        car.year,
        car.rq,
        car.bodyType,
        car.driveType,
        car.tyreType,
        car.groundClearance,
        car.accentColor,
        car.visualPreset ?? "auto",
        car.tags,
      ]),
    [
      car.make,
      car.model,
      car.year,
      car.rq,
      car.bodyType,
      car.driveType,
      car.tyreType,
      car.groundClearance,
      car.accentColor,
      car.visualPreset,
      car.tags,
    ],
  );
  const latestCarRef = useRef(car);
  latestCarRef.current = car;

  // Rebuild 3D car rig whenever visual DNA attributes change
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      rigRef.current.dispose();
      rigRef.current = null;
    }

    const rig = createCarModel3D(latestCarRef.current, false);
    rig.setNightMode(nightModeRef.current);
    rig.setSteering(steerTestRef.current ? 0.34 : 0);
    scene.add(rig.root);
    rigRef.current = rig;

    return () => {
      if (rigRef.current === rig) {
        scene.remove(rig.root);
        rig.dispose();
        rigRef.current = null;
      }
    };
  }, [visualSignature]);

  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  const setPresetAngle = (preset: CameraPreset) => {
    setAutoSpin(false);
    cameraStateRef.current.yaw = PRESET_ANGLES[preset].yaw;
    cameraStateRef.current.pitch = PRESET_ANGLES[preset].pitch;
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0B1019] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-3 py-2 text-[11px] text-slate-300">
        <span className="font-medium text-amber-300">3D Štúdio náhľad (otáčaj myšou)</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPresetAngle("three_quarter")}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            3/4
          </button>
          <button
            type="button"
            onClick={() => setPresetAngle("side")}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            Bok
          </button>
          <button
            type="button"
            onClick={() => setPresetAngle("front")}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            Predok
          </button>
          <button
            type="button"
            onClick={() => setPresetAngle("rear")}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            Zadok
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className={`relative w-full ${heightClass} cursor-grab active:cursor-grabbing select-none touch-none`}
        onPointerDown={(e) => {
          dragRef.current = { active: true, x: e.clientX, y: e.clientY };
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          dragRef.current.x = e.clientX;
          dragRef.current.y = e.clientY;
          setAutoSpin(false);
          cameraStateRef.current.yaw -= dx * 0.01;
          cameraStateRef.current.pitch = THREE.MathUtils.clamp(
            cameraStateRef.current.pitch + dy * 0.008,
            0.05,
            1.05,
          );
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerCancel={() => {
          dragRef.current.active = false;
        }}
      >
        {webglError && (
          <div className="flex h-full items-center justify-center p-4 text-xs text-slate-400">
            3D WebGL náhľad nie je v tomto prostredí dostupný.
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 px-3 py-2 text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border cursor-pointer ${
              autoSpin
                ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                : "border-slate-700 bg-slate-800/60 text-slate-300"
            }`}
          >
            <RotateCw className="w-3 h-3" />
            Otáčanie
          </button>
          <button
            type="button"
            onClick={() => setNightMode((n) => !n)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border cursor-pointer ${
              nightMode
                ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                : "border-slate-700 bg-slate-800/60 text-slate-300"
            }`}
          >
            <SunMoon className="w-3 h-3" />
            Noc
          </button>
          <button
            type="button"
            onClick={() => setSteerTest((s) => !s)}
            className={`px-2 py-1 rounded border cursor-pointer ${
              steerTest
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-slate-700 bg-slate-800/60 text-slate-300"
            }`}
          >
            Volant
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Priblížiť 3D model"
            onClick={() => {
              cameraStateRef.current.dist = Math.max(3.4, cameraStateRef.current.dist - 0.6);
            }}
            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Oddialiť 3D model"
            onClick={() => {
              cameraStateRef.current.dist = Math.min(8.4, cameraStateRef.current.dist + 0.6);
            }}
            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
