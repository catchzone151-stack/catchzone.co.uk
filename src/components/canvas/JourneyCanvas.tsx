"use client";

import { Suspense, memo, useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import type { MotionValue } from "motion/react";
import * as THREE from "three";
import { captionCrowd, journeyView, range } from "@/lib/three/journeyTimeline";
import type { CaptionArea } from "@/lib/three/journeyCaption";
import {
  Floor,
  FloorLights,
  Gates,
  GuideLine,
  GuideNode,
  OpeningOrbit,
  Payload,
  ShipLayer,
} from "@/components/canvas/JourneyObjects";
import { journeyPalette } from "@/lib/three/journeyPalette";
import { useSiteTheme } from "@/lib/theme/useSiteTheme";

type Progress = MotionValue<number>;
type PointerRef = React.MutableRefObject<{ x: number; y: number }>;
type CaptionRef = { readonly current: CaptionArea };

const DEG = Math.PI / 180;

/**
 * The camera follows the journey keys (journeyView) and adds a restrained,
 * head-coupled "window" on desktop: the pointer moves the camera a few
 * centimetres without turning it, and an off-axis frustum shift keeps the
 * plane just behind the product fixed on screen. Like looking through a real
 * window, whatever sits in front of that plane — the lifted components, the
 * devices that come forward, the near arc of the orbit — slides against the
 * pointer while the threshold frames and floor behind slide with it, which
 * reads as depth in front of the screen rather than a flat parallax.
 */
function CameraRig({
  progress,
  time,
  pointer,
  caption,
}: {
  progress: Progress;
  time: Progress;
  pointer: PointerRef;
  caption: CaptionRef;
}) {
  const { camera, size } = useThree();
  const pos = useRef(new THREE.Vector3());
  const target = useRef(new THREE.Vector3());
  const look = useRef(new THREE.Vector2());
  const basis = useRef({ f: new THREE.Vector3(), r: new THREE.Vector3(), u: new THREE.Vector3(), shift: new THREE.Vector3() });

  useFrame((_, delta) => {
    const p = progress.get();
    const w = size.width;
    const h = size.height;
    const aspect = w / h;
    const view = journeyView(p, aspect, time.get(), pos.current, target.current, captionCrowd(caption.current));

    const k = 1 - Math.exp(-3 * Math.min(delta, 0.1));
    look.current.x += (pointer.current.x - look.current.x) * k;
    look.current.y += (pointer.current.y - look.current.y) * k;

    const { f, r, u, shift } = basis.current;
    f.subVectors(target.current, pos.current);
    const distance = f.length();
    f.divideScalar(distance);
    r.crossVectors(f, camera.up).normalize();
    u.crossVectors(r, f);
    const sx = look.current.x * 0.34;
    const sy = look.current.y * 0.2;
    shift.copy(r).multiplyScalar(sx).addScaledVector(u, sy);

    // Pure translation: the image plane stays parallel to the screen.
    camera.position.copy(pos.current).add(shift);
    camera.lookAt(target.current.x + shift.x, target.current.y + shift.y, target.current.z + shift.z);

    const persp = camera as THREE.PerspectiveCamera;
    if (persp.fov !== view.fov) persp.fov = view.fov;
    // Zero-parallax plane a little behind the product (the screen surface).
    const plane = distance * 1.12;
    const ty = Math.tan((view.fov / 2) * DEG);
    const tx = ty * aspect;
    const windowX = (sx / (plane * tx)) * (w / 2);
    const windowY = (sy / (plane * ty)) * (h / 2);
    persp.setViewOffset(w, h, view.offsetX * w - windowX, view.offsetY * h + windowY, w, h);
  });

  return null;
}

/** Fog widens during SHIP so the space visibly opens up. */
function Atmosphere({ progress }: { progress: Progress }) {
  const { scene } = useThree();
  useFrame(() => {
    const fog = scene.fog as THREE.Fog | null;
    if (!fog) return;
    const open = range(progress.get(), 0.74, 0.88);
    fog.near = 7 + open * 3;
    fog.far = 23 + open * 9;
  });
  return null;
}

/** Soft studio light panels — reflections only, never visible directly. */
const StudioEnvironment = memo(function StudioEnvironment({
  intensity,
  backdrop,
}: {
  intensity: number;
  backdrop: string | null;
}) {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={intensity}>
      {backdrop && <color attach="background" args={[backdrop]} />}
      <Lightformer form="rect" intensity={2.4} color="#ffffff" position={[0, 6, -2]} rotation-x={Math.PI / 2} scale={[12, 4, 1]} />
      <Lightformer form="rect" intensity={1.3} color="#dfe6f2" position={[-7, 1.5, 0]} rotation-y={Math.PI / 2} scale={[8, 1.4, 1]} />
      <Lightformer form="rect" intensity={1.1} color="#dfe6f2" position={[7, 1.2, -2]} rotation-y={-Math.PI / 2} scale={[8, 1.1, 1]} />
      <Lightformer form="rect" intensity={0.55} color="#5eead4" position={[4, -0.4, 5]} rotation-y={-Math.PI / 4} scale={[5, 0.35, 1]} />
      <Lightformer form="rect" intensity={0.5} color="#8f86ff" position={[-5, 0.4, -6]} rotation-y={Math.PI / 4} scale={[5, 0.4, 1]} />
    </Environment>
  );
});

/** Hands the playback controller a way to request frames (the canvas renders on demand). */
function FrameBridge({ setRenderer }: { setRenderer: (fn: (() => void) | null) => void }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    setRenderer(() => invalidate());
    return () => setRenderer(null);
  }, [invalidate, setRenderer]);
  return null;
}

/**
 * Mounted inside the Payload's Suspense boundary, so it runs once the screen
 * textures have loaded. Uploads the textures and compiles every shader before
 * playback starts, so the first seconds of the sequence don't stutter, then
 * signals readiness.
 */
function SceneReady({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera, invalidate } = useThree();
  useEffect(() => {
    let cancelled = false;
    const done = () => {
      if (cancelled) return;
      invalidate();
      onReady();
    };
    const textures = new Set<THREE.Texture>();
    scene.traverse((object) => {
      const material = (object as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!material) return;
      for (const m of Array.isArray(material) ? material : [material]) {
        for (const value of Object.values(m)) if (value instanceof THREE.Texture) textures.add(value);
        const uniforms = (m as THREE.ShaderMaterial).uniforms;
        if (uniforms) for (const u of Object.values(uniforms)) if (u.value instanceof THREE.Texture) textures.add(u.value);
      }
    });
    textures.forEach((t) => {
      if (!(t instanceof THREE.CubeTexture) && !(t as THREE.Texture & { isRenderTargetTexture?: boolean }).isRenderTargetTexture) {
        gl.initTexture(t);
      }
    });
    gl.compileAsync(scene, camera).then(done, done);
    return () => {
      cancelled = true;
    };
  }, [gl, scene, camera, invalidate, onReady]);
  return null;
}

/**
 * Requests a frame after a theme change has been applied (some materials
 * update in effects), so the scene repaints even while playback is paused.
 */
function RepaintOn({ value }: { value: unknown }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
  }, [value, invalidate]);
  return null;
}

interface JourneyCanvasProps {
  progress: Progress;
  /** Playback clock (seconds): drives the opening and the idle motion. */
  time: Progress;
  /** Whether the hero is near the viewport and the tab is visible. */
  visible: boolean;
  quality: "high" | "balanced";
  pointer: PointerRef;
  /** Where the stage captions sit on screen, so the product keeps clear of them. */
  caption: CaptionRef;
  onReady: () => void;
  /** WebGL was detected, but no context could be created for the scene. */
  onFail: () => void;
  setRenderer: (fn: (() => void) | null) => void;
}

export default function JourneyCanvas({
  progress,
  time,
  visible,
  quality,
  pointer,
  caption,
  onReady,
  onFail,
  setRenderer,
}: JourneyCanvasProps) {
  // Same scene in both themes; only materials, lines, fog and lighting change.
  const palette = journeyPalette(useSiteTheme());
  return (
    <Canvas
      camera={{ fov: 38, near: 0.1, far: 80, position: [0, 0.3, 8.6] }}
      dpr={quality === "high" ? [1, 1.75] : [1, 1.35]}
      gl={async (defaults) => {
        try {
          return new THREE.WebGLRenderer({ ...defaults, antialias: true, alpha: false, powerPreference: "high-performance" });
        } catch {
          // The context could not be created after all (GPU blocklisted or
          // lost, too many contexts): hand over to the static journey rather
          // than leave an empty stage. The renderer never arrives, so R3F
          // stops here instead of raising an unhandled rejection.
          onFail();
          return new Promise<THREE.WebGLRenderer>(() => {});
        }
      }}
      // Frames are requested by the playback clock (and by resize / theme
      // changes), so nothing renders while paused, finished-and-still, or off screen.
      frameloop={visible ? "demand" : "never"}
      aria-hidden="true"
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => e.preventDefault());
      }}
    >
      <color attach="background" args={[palette.background]} />
      <fog attach="fog" args={[palette.fog, 7, 23]} />
      <ambientLight intensity={palette.ambient} />
      <directionalLight position={[4, 6, 5]} intensity={palette.key.intensity} color={palette.key.color} />
      <directionalLight position={[-5, 3, -9]} intensity={palette.rim.intensity} color={palette.rim.color} />

      {/* keyed: the reflection map is rendered once, so rebuild it on theme change */}
      <StudioEnvironment key={palette.name} intensity={palette.envIntensity} backdrop={palette.envBackground} />
      <FrameBridge setRenderer={setRenderer} />
      <CameraRig progress={progress} time={time} pointer={pointer} caption={caption} />
      <Atmosphere progress={progress} />

      <Floor reflective={quality === "high"} palette={palette} />
      <FloorLights palette={palette} />
      <Gates progress={progress} palette={palette} />
      <OpeningOrbit progress={progress} time={time} palette={palette} />
      <GuideLine progress={progress} palette={palette} />
      <GuideNode progress={progress} time={time} palette={palette} />
      <ShipLayer progress={progress} palette={palette} />
      <Suspense fallback={null}>
        <Payload progress={progress} time={time} palette={palette} caption={caption} />
        <SceneReady onReady={onReady} />
      </Suspense>
      <RepaintOn value={palette} />
    </Canvas>
  );
}
