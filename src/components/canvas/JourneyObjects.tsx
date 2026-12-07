"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MeshReflectorMaterial, useTexture } from "@react-three/drei";
import type { MotionValue } from "motion/react";
import * as THREE from "three";
import {
  ANCHOR_KEYS,
  COMPONENTS,
  FLOOR_Y,
  FOREGROUND,
  FOREGROUND_REF_P,
  GATE_Z,
  GUIDE_KEYS,
  GUIDE_PATH,
  MAP_SPEC,
  OPENING_ORBIT,
  SCREENS,
  SHIP_ORBIT,
  SHIP_SWEEP,
  applyPose,
  approachAt,
  captionCrowd,
  clamp01,
  compactFactor,
  deviceShape,
  ease,
  foregroundAt,
  foregroundNdc,
  fragmentsVisibleAt,
  range,
  shipOrbitAt,
  stageAt,
  stageLocal,
  trackNum,
  trackVec,
  transition,
  viewPoint,
  type ComponentSpec,
  type Pose,
  type ScreenSpec,
  type Vec3,
} from "@/lib/three/journeyTimeline";
import { OPENING, timeAtProgress } from "@/lib/three/journeyPlayback";
import type { CaptionArea } from "@/lib/three/journeyCaption";
import { createScreenMaterial, createWireTexture } from "@/lib/three/journeyScreens";
import type { JourneyPalette } from "@/lib/three/journeyPalette";

type Progress = MotionValue<number>;
/** Playback clock in seconds (frozen while paused or off screen). */
type Clock = MotionValue<number>;
/** The stage caption's place on screen, measured by the page (see CaptionArea). */
type CaptionRef = { readonly current: CaptionArea };

/* ------------------------------------------------------------------ */
/* Shared geometry helpers                                              */
/* ------------------------------------------------------------------ */

/** Device-style slab: large XY corner radius with a small edge bevel. */
function useSlabGeometry(w: number, h: number, depth: number, radius: number, bevel = 0.01) {
  const geometry = useMemo(() => {
    const iw = w - bevel * 2;
    const ih = h - bevel * 2;
    const r = Math.min(radius, iw / 2, ih / 2);
    const shape = new THREE.Shape();
    shape.moveTo(-iw / 2 + r, -ih / 2);
    shape.lineTo(iw / 2 - r, -ih / 2);
    shape.quadraticCurveTo(iw / 2, -ih / 2, iw / 2, -ih / 2 + r);
    shape.lineTo(iw / 2, ih / 2 - r);
    shape.quadraticCurveTo(iw / 2, ih / 2, iw / 2 - r, ih / 2);
    shape.lineTo(-iw / 2 + r, ih / 2);
    shape.quadraticCurveTo(-iw / 2, ih / 2, -iw / 2, ih / 2 - r);
    shape.lineTo(-iw / 2, -ih / 2 + r);
    shape.quadraticCurveTo(-iw / 2, -ih / 2, -iw / 2 + r, -ih / 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.001, depth - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 12,
    });
    geo.center();
    return geo;
  }, [w, h, depth, radius, bevel]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

function useDisposable<T extends { dispose: () => void }>(value: T) {
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

function circlePoints(center: Vec3, radius: number, rotation: Vec3, from: number, to: number, n: number) {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation));
  const c = new THREE.Vector3(...center);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i += 1) {
    const a = from + ((to - from) * i) / n;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0).applyMatrix4(m).add(c));
  }
  return pts;
}

function orbitPoint(spec: { center: Vec3; radius: number; rotation: Vec3 }, angle: number, out: THREE.Vector3) {
  out.set(Math.cos(angle) * spec.radius, Math.sin(angle) * spec.radius, 0);
  out.applyEuler(_euler.set(...spec.rotation));
  return out.add(_center.set(...spec.center));
}

const _euler = new THREE.Euler();
const _center = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Moves `obj` (positioned in its parent's space) straight toward the camera
 * by `amount` world units — "toward the viewer" on every screen shape,
 * without changing where it sits on screen very much, only how near it is.
 */
function approachCamera(obj: THREE.Object3D, camera: THREE.Camera, amount: number) {
  if (amount <= 0.0001 || !obj.parent) return;
  _v2.copy(camera.position);
  obj.parent.worldToLocal(_v2);
  _v2.sub(obj.position).normalize();
  obj.position.addScaledVector(_v2, amount);
}

interface DepthCue {
  near: THREE.IUniform<number>;
  far: THREE.IUniform<number>;
  min: THREE.IUniform<number>;
}

/**
 * Glowing line material whose opacity falls off across the object's own
 * depth: the arc nearest the viewer is brightest and the far arc recedes.
 * It is what makes a thin ring read as a ring in space, passing in front of
 * and behind things, rather than a flat ellipse drawn on the screen.
 */
function useCueMaterial(color: string, min: number) {
  const cue = useMemo<DepthCue>(() => ({ near: { value: 0 }, far: { value: 1 }, min: { value: min } }), [min]);
  const material = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uCueNear = cue.near;
      shader.uniforms.uCueFar = cue.far;
      shader.uniforms.uCueMin = cue.min;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vCueDepth;")
        .replace("#include <project_vertex>", "#include <project_vertex>\n\tvCueDepth = -mvPosition.z;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying float vCueDepth;\nuniform float uCueNear;\nuniform float uCueFar;\nuniform float uCueMin;",
        )
        .replace(
          "vec4 diffuseColor = vec4( diffuse, opacity );",
          "vec4 diffuseColor = vec4( diffuse, opacity * mix( 1.0, uCueMin, smoothstep( uCueNear, uCueFar, vCueDepth ) ) );",
        );
    };
    m.customProgramCacheKey = () => "journey-depth-cue";
    return m;
  }, [cue]);
  useEffect(() => {
    material.color.set(color);
  }, [material, color]);
  useDisposable(material);
  return { material, cue };
}

const _camDir = new THREE.Vector3();

/** Spans the depth cue across a ring of `radius` around `center`, as seen from the camera now. */
function setCue(cue: DepthCue, camera: THREE.Camera, center: THREE.Vector3, radius: number) {
  camera.getWorldDirection(_camDir);
  const d = _v1.subVectors(center, camera.position).dot(_camDir);
  cue.near.value = d - radius * 0.7;
  cue.far.value = d + radius;
}

/**
 * A thin glowing tube revealed progressively along its length. `linear`
 * keeps hard corners (cable runs); otherwise the points are smoothed.
 */
function useTube(points: THREE.Vector3[], radius: number, segments: number, linear = false) {
  return useMemo(() => {
    let curve: THREE.Curve<THREE.Vector3>;
    if (linear) {
      const path = new THREE.CurvePath<THREE.Vector3>();
      for (let i = 0; i < points.length - 1; i += 1) path.add(new THREE.LineCurve3(points[i]!, points[i + 1]!));
      curve = path;
    } else {
      curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
    }
    const geo = new THREE.TubeGeometry(curve, segments, radius, 6, false);
    return { curve, geo, indexCount: geo.index ? geo.index.count : 0 };
  }, [points, radius, segments, linear]);
}

// Tube indices are laid out segment by segment along the path; each
// segment is 6 radial faces × 6 indices.
const TUBE_SEGMENT_INDICES = 36;

/** Reveals the tube between fractions `from` and `to` of its length. */
function setReveal(geo: THREE.BufferGeometry, indexCount: number, to: number, from = 0) {
  const segments = indexCount / TUBE_SEGMENT_INDICES;
  const start = Math.floor(segments * clamp01(from)) * TUBE_SEGMENT_INDICES;
  const end = Math.floor(segments * clamp01(to)) * TUBE_SEGMENT_INDICES;
  geo.setDrawRange(start, Math.max(0, end - start));
}

/* ------------------------------------------------------------------ */
/* Opening orbit, guide line and the node of light                     */
/* ------------------------------------------------------------------ */

/** The opening orbit's arc: it leaves a gap where the light rests (as in the logo). */
const OPEN_START = 0.75;
const OPEN_END = Math.PI * 2 + 0.35;
const OPEN_REST = OPENING_ORBIT.departAngle + Math.PI * 2;

/**
 * Angle of the light on the opening orbit at playback time `t`: it travels
 * once around, drawing the arc behind it, and glides into the gap it later
 * departs from — one continuous, eased movement.
 */
function openingAngle(t: number) {
  const k = ease.sine(range(t, OPENING.draw[0], OPENING.settle[1]));
  return OPEN_START + (OPEN_REST - OPEN_START) * k;
}

export function OpeningOrbit({ progress, time, palette }: { progress: Progress; time: Clock; palette: JourneyPalette }) {
  const points = useMemo(
    () => circlePoints(OPENING_ORBIT.center, OPENING_ORBIT.radius, OPENING_ORBIT.rotation, OPEN_START, OPEN_END, 140),
    [],
  );
  const { geo, indexCount } = useTube(points, 0.0105, 220);
  useDisposable(geo);
  const { material, cue } = useCueMaterial(palette.accent, 0.52);
  const center = useMemo(() => new THREE.Vector3(...OPENING_ORBIT.center), []);
  const camera = useThree((s) => s.camera);

  useFrame(() => {
    const p = progress.get();
    // The light draws the orbit as it travels around it; once the journey
    // starts, the arc is reeled in behind the departing light, as if the
    // orbit unwinds into the build line.
    const drawn = clamp01((openingAngle(time.get()) - OPEN_START) / (OPEN_END - OPEN_START));
    const reel = ease.inOut(range(p, 0.045, 0.14));
    setReveal(geo, indexCount, drawn, reel);
    material.opacity = 0.85 * (1 - range(p, 0.1, 0.15));
    material.visible = reel < 1 && drawn > 0;
    setCue(cue, camera, center, OPENING_ORBIT.radius);
  });

  // Drawn after the screens and depth-tested, so it is hidden only where
  // something actually stands in front of it.
  return <mesh geometry={geo} material={material} renderOrder={6} />;
}

function useGuideCurve() {
  return useMemo(() => {
    const start = orbitPoint(OPENING_ORBIT, OPENING_ORBIT.departAngle, new THREE.Vector3());
    const pts = GUIDE_PATH.map((p, i) => (i === 0 ? start.clone() : new THREE.Vector3(...p)));
    return pts;
  }, []);
}

export function GuideLine({ progress, palette }: { progress: Progress; palette: JourneyPalette }) {
  const points = useGuideCurve();
  const { geo, indexCount } = useTube(points, 0.0085, 420);
  useDisposable(geo);
  const mat = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(() => {
    const p = progress.get();
    setReveal(geo, indexCount, trackNum(GUIDE_KEYS, p));
    if (mat.current) mat.current.opacity = 0.62 - 0.22 * range(p, 0.8, 0.9);
  });

  return (
    <mesh geometry={geo}>
      <meshBasicMaterial ref={mat} color={palette.accent} transparent opacity={0.62} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

function useGlowTexture() {
  const tex = useMemo(() => {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, "rgba(255,255,255,0.55)");
    g.addColorStop(0.5, "rgba(255,255,255,0.12)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return useDisposable(tex);
}

/** The SHIP ring is drawn over this arc, leaving the logo's gap. */
const SHIP_ARC = Math.PI * 2 - 0.28;
/** Playback time at which the light finishes drawing the SHIP ring. */
const T_SHIP_DRAWN = timeAtProgress(SHIP_SWEEP.draw[1]);

interface RingState {
  center: THREE.Vector3;
  rotation: THREE.Euler;
  scale: THREE.Vector3;
}

function useRingState(): RingState {
  return useMemo(() => ({ center: new THREE.Vector3(), rotation: new THREE.Euler(), scale: new THREE.Vector3() }), []);
}

/** Live transform of the SHIP ring (it sweeps in large and near, then settles around the product). */
function shipRing(p: number, aspect: number, ring: RingState) {
  const s = shipOrbitAt(p, ring.center, ring.rotation);
  const c = compactFactor(aspect);
  ring.center.x = SHIP_ORBIT.center[0] + (ring.center.x - SHIP_ORBIT.center[0]) * c;
  ring.scale.set(s * c, s, s);
}

/** The light's angle on the SHIP ring: it draws the ring, then keeps circling slowly (idle). */
function shipAngle(p: number, t: number) {
  const draw = ease.inOut(range(p, SHIP_SWEEP.draw[0], SHIP_SWEEP.draw[1]));
  const idle = Math.max(0, t - T_SHIP_DRAWN);
  // idle drift eases in from rest, then circles at 0.16 rad/s
  const drift = 0.16 * (idle - 0.8 * (1 - Math.exp(-idle / 0.8)));
  return SHIP_SWEEP.startAngle + SHIP_ARC * draw + drift;
}

function ringPoint(angle: number, ring: RingState, out: THREE.Vector3) {
  out.set(Math.cos(angle) * SHIP_ORBIT.radius, Math.sin(angle) * SHIP_ORBIT.radius, 0);
  return out.applyEuler(ring.rotation).multiply(ring.scale).add(ring.center);
}

/**
 * The orbit's node — CatchZone's point of light. It draws the opening orbit,
 * leads the visitor along the build line, then sweeps up to draw the orbit
 * that wraps the finished product and keeps circling it.
 */
export function GuideNode({ progress, time, palette }: { progress: Progress; time: Clock; palette: JourneyPalette }) {
  const group = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const sprite = useRef<THREE.Sprite>(null);
  const glow = useGlowTexture();
  const points = useGuideCurve();
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points, false, "centripetal"), [points]);
  const orbitPos = useRef(new THREE.Vector3());
  const pathPos = useRef(new THREE.Vector3());
  const shipPos = useRef(new THREE.Vector3());
  const ring = useRingState();
  const camera = useThree((s) => s.camera);

  useFrame(({ size }) => {
    if (!group.current) return;
    const p = progress.get();
    const t = time.get();

    orbitPoint(OPENING_ORBIT, openingAngle(t), orbitPos.current);
    curve.getPointAt(clamp01(trackNum(GUIDE_KEYS, p)), pathPos.current);

    const depart = ease.inOut(range(p, 0.055, 0.1));
    group.current.position.lerpVectors(orbitPos.current, pathPos.current, depart);

    // SHIP: the light rises off the floor line in an arc to the ring and draws it.
    const join = ease.inOut(range(p, SHIP_SWEEP.join[0], SHIP_SWEEP.join[1]));
    if (join > 0) {
      shipRing(p, size.width / size.height, ring);
      ringPoint(shipAngle(p, t), ring, shipPos.current);
      group.current.position.lerp(shipPos.current, join);
      group.current.position.y += Math.sin(join * Math.PI) * 0.45;
    }

    const intro = ease.out(range(t, OPENING.nodeIn[0], OPENING.nodeIn[1]));
    const pulse = 1 + Math.sin(t * 1.6) * 0.06;
    group.current.scale.setScalar(intro * pulse);
    if (light.current) light.current.intensity = 1.3 * intro;
    if (sprite.current) {
      // Perspective already enlarges the glow as it nears the lens; temper it
      // so a close pass reads as light, not as a flare over the frame.
      const dist = group.current.position.distanceTo(camera.position);
      sprite.current.scale.setScalar(0.62 * (0.55 + 0.45 * range(dist, 1.5, 5)));
      // Once the screens are solid (BUILD/SHIP), the glow sorts after them and
      // is depth-tested: hidden behind a device, drawn over one it passes in front of.
      sprite.current.renderOrder = p >= 0.55 ? 7 : 0;
      (sprite.current.material as THREE.SpriteMaterial).opacity = palette.glow.opacity * intro;
    }
  });

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[0.034, 20, 20]} />
        <meshBasicMaterial color={palette.spark} toneMapped={false} />
      </mesh>
      <sprite ref={sprite} scale={[0.62, 0.62, 0.62]}>
        {/* keyed so a theme change rebuilds the material with the right blending mode */}
        <spriteMaterial
          key={palette.name}
          map={glow}
          color={palette.glow.color}
          transparent
          opacity={0}
          depthWrite={false}
          blending={palette.glow.blending}
          toneMapped={false}
        />
      </sprite>
      <pointLight ref={light} color={palette.glow.color} intensity={0} distance={4.5} decay={2} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Environment: floor and threshold frames                              */
/* ------------------------------------------------------------------ */

export function Floor({ reflective, palette }: { reflective: boolean; palette: JourneyPalette }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, -14]}>
      <planeGeometry args={[60, 70]} />
      {reflective ? (
        <MeshReflectorMaterial
          key={palette.name}
          resolution={1024}
          blur={[420, 120]}
          mixBlur={1}
          mixStrength={palette.floor.mixStrength}
          mixContrast={1.05}
          mirror={palette.floor.mirror}
          depthScale={0.9}
          minDepthThreshold={0.35}
          maxDepthThreshold={1.3}
          roughness={palette.floor.roughness}
          metalness={palette.floor.metalness}
          color={palette.floor.color}
        />
      ) : (
        <meshStandardMaterial
          color={palette.floorFallback.color}
          metalness={palette.floorFallback.metalness}
          roughness={palette.floorFallback.roughness}
        />
      )}
    </mesh>
  );
}

function Gate({ z, progress, index, palette }: { z: number; progress: Progress; index: number; palette: JourneyPalette }) {
  const width = 8.2;
  const height = 4.9;
  const beam = 0.055;
  const beamMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#14161b", metalness: 0.85, roughness: 0.32, transparent: true }),
    [],
  );
  useDisposable(beamMat);
  useEffect(() => {
    beamMat.color.set(palette.gate.color);
    beamMat.metalness = palette.gate.metalness;
    beamMat.roughness = palette.gate.roughness;
  }, [beamMat, palette]);
  const lineMat = useRef<THREE.LineBasicMaterial>(null);
  const lineGeo = useMemo(() => {
    const inset = 0.06;
    const w = width / 2 - inset;
    const top = height - inset;
    const pts = [
      new THREE.Vector3(-w, 0.02, 0),
      new THREE.Vector3(-w, top, 0),
      new THREE.Vector3(w, top, 0),
      new THREE.Vector3(w, 0.02, 0),
    ];
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);
  useDisposable(lineGeo);

  useFrame(() => {
    const p = progress.get();
    // The space opens up for SHIP: thresholds dissolve.
    const visible = range(p, 0.04, 0.12) * (1 - range(p, 0.73, 0.84));
    beamMat.opacity = visible;
    beamMat.visible = visible > 0.001;
    if (lineMat.current) lineMat.current.opacity = palette.gate.lineOpacity * visible * (index === 0 ? 1 : 0.85);
  });

  const beams: { pos: Vec3; size: Vec3 }[] = [
    { pos: [-width / 2, height / 2, 0], size: [beam, height, beam] },
    { pos: [width / 2, height / 2, 0], size: [beam, height, beam] },
    { pos: [0, height, 0], size: [width + beam, beam, beam] },
  ];

  return (
    <group position={[0, FLOOR_Y, z]}>
      {beams.map((b, i) => (
        <mesh key={i} position={b.pos} material={beamMat}>
          <boxGeometry args={b.size} />
        </mesh>
      ))}
      <line>
        <primitive object={lineGeo} attach="geometry" />
        <lineBasicMaterial ref={lineMat} color={palette.gate.line} transparent opacity={palette.gate.lineOpacity} depthWrite={false} />
      </line>
    </group>
  );
}

/**
 * Soft pools of overhead light on the studio floor, one per stage, so the
 * floor reads as a surface and each stage has somewhere to stand.
 */
export function FloorLights({ palette }: { palette: JourneyPalette }) {
  const tex = useGlowTexture();
  const pools: { pos: Vec3; size: number; opacity: number }[] = [
    { pos: [0, FLOOR_Y + 0.004, -5.4], size: 9, opacity: 0.3 },
    { pos: [0, FLOOR_Y + 0.004, -16.4], size: 9, opacity: 0.3 },
    { pos: [0, FLOOR_Y + 0.004, -27.8], size: 10, opacity: 0.22 },
  ];
  return (
    <>
      {pools.map((pool) => (
        <mesh key={pool.pos[2]} position={pool.pos} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[pool.size, pool.size * 0.7]} />
          <meshBasicMaterial
            key={palette.name}
            map={tex}
            color={palette.floorLights.color}
            transparent
            opacity={pool.opacity * palette.floorLights.opacityScale}
            depthWrite={false}
            blending={palette.floorLights.blending}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
}

export function Gates({ progress, palette }: { progress: Progress; palette: JourneyPalette }) {
  return (
    <>
      {GATE_Z.map((z, i) => (
        <Gate key={z} z={z} index={i} progress={progress} palette={palette} />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Payload                                                              */
/* ------------------------------------------------------------------ */

function useDeviceMaterial(palette: JourneyPalette) {
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: palette.device.color,
        metalness: palette.device.metalness,
        roughness: palette.device.roughness,
        clearcoat: palette.device.clearcoat,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.25,
        transparent: true,
        opacity: 0,
      }),
    // created once; theme changes update it in place below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  useEffect(() => {
    mat.color.set(palette.device.color);
    mat.metalness = palette.device.metalness;
    mat.roughness = palette.device.roughness;
    mat.clearcoat = palette.device.clearcoat;
  }, [mat, palette]);
  return useDisposable(mat);
}

/**
 * The physical device that forms around a screen during BUILD: the shell
 * slides in from behind as its construction outline fades, and the
 * display gets a stand while the tablet and phone get docks.
 */
function DeviceBody({ spec, progress, palette }: { spec: ScreenSpec; progress: Progress; palette: JourneyPalette }) {
  const shape = deviceShape(spec);
  const geo = useSlabGeometry(shape.w, shape.h, shape.depth, shape.radius, 0.012);
  const edges = useMemo(() => new THREE.EdgesGeometry(geo, 28), [geo]);
  useDisposable(edges);
  const body = useRef<THREE.Group>(null);
  const stand = useRef<THREE.Group>(null);
  const edgeMat = useRef<THREE.LineBasicMaterial>(null);
  const glassMat = useRef<THREE.MeshStandardMaterial>(null);
  const bodyMat = useDeviceMaterial(palette);
  const standMat = useDeviceMaterial(palette);

  const isDisplay = spec.id === "desktop";
  const neckGeo = useSlabGeometry(0.17, 0.92, 0.045, 0.02, 0.008);
  const footGeo = useSlabGeometry(0.66, 0.38, 0.032, 0.05, 0.008);
  const rearGeo = useSlabGeometry(shape.w * 0.56, shape.h * 0.5, 0.07, 0.08, 0.012);
  const dockGeo = useSlabGeometry(shape.w * 0.62, 0.11, 0.06, 0.02, 0.008);

  const baseZ = -shape.depth / 2 - 0.0015;
  // Distance from the screen centre down to the plinth top in the built pose.
  const toPlinth = spec.poses[3].pos[1] - -1.05;
  const flight = FOREGROUND[spec.id];

  useFrame(() => {
    const p = progress.get();
    const s = stageAt(p);
    const tb = transition(s, 2, spec.stagger, 0.62);
    const appear = ease.out(clamp01((tb - 0.18) / 0.62));
    const outline = clamp01(tb / 0.3) * (1 - appear);

    if (body.current) body.current.position.z = baseZ - (1 - appear) * 0.5;
    bodyMat.opacity = appear;
    bodyMat.visible = appear > 0.001;
    if (edgeMat.current) edgeMat.current.opacity = outline * 0.75;
    if (glassMat.current) glassMat.current.opacity = palette.device.glare * appear;

    // A device that travels toward the viewer leaves its stand / dock behind:
    // it only shows once the device is (nearly) back on the platform.
    const away = flight ? foregroundAt(p, flight.delay) : 0;
    const standT = ease.out(clamp01((tb - 0.38) / 0.55)) * (1 - clamp01(away * 3));
    standMat.opacity = standT;
    standMat.visible = standT > 0.001;
    if (stand.current) stand.current.position.y = -(1 - standT) * 0.35;
  });

  return (
    <>
      <group ref={body} position={[0, 0, baseZ]}>
        <mesh geometry={geo} material={bodyMat} />
        {isDisplay && <mesh geometry={rearGeo} material={bodyMat} position={[0, -0.05, -0.05]} />}
        <lineSegments geometry={edges}>
          <lineBasicMaterial ref={edgeMat} color={palette.device.edge} transparent opacity={0} depthWrite={false} />
        </lineSegments>
      </group>

      {/* glass glare: additive reflection of the studio lights */}
      <mesh position={[0, 0, 0.004]} renderOrder={4}>
        <planeGeometry args={spec.size} />
        <meshStandardMaterial
          ref={glassMat}
          color="#000000"
          metalness={1}
          roughness={0.06}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      <group ref={stand}>
        {isDisplay ? (
          <>
            <mesh geometry={neckGeo} material={standMat} position={[0, -toPlinth + 0.46, -0.11]} />
            <mesh
              geometry={footGeo}
              material={standMat}
              position={[0, -toPlinth + 0.016, -0.12]}
              rotation={[-Math.PI / 2, 0, 0]}
            />
          </>
        ) : (
          <mesh geometry={dockGeo} material={standMat} position={[0, -toPlinth + 0.03, -0.01]} rotation={[-Math.PI / 2, 0, 0]} />
        )}
      </group>
    </>
  );
}

function componentSize(spec: ComponentSpec, parent: ScreenSpec): [number, number] {
  const [x0, y0, x1, y1] = spec.rect;
  return [(x1 - x0) * parent.size[0], (y1 - y0) * parent.size[1]];
}

function UIComponent({
  spec,
  parent,
  ui,
  wire,
  progress,
  time,
  index,
  edgeColor,
}: {
  spec: ComponentSpec;
  parent: ScreenSpec;
  ui: THREE.Texture;
  wire: THREE.Texture;
  progress: Progress;
  time: Clock;
  index: number;
  edgeColor: string;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const tetherLine = useRef<THREE.LineSegments>(null);
  const tetherMat = useRef<THREE.LineBasicMaterial>(null);
  const camera = useThree((s) => s.camera);
  const size = componentSize(spec, parent);
  const material = useMemo(
    () => createScreenMaterial({ ui, wire, size, radius: 0.012, rect: spec.rect, edgeColor }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ui, wire, edgeColor],
  );
  useDisposable(material);

  const { poses, slot } = useMemo(() => {
    const [x0, y0, x1, y1] = spec.rect;
    const cx = ((x0 + x1) / 2 - 0.5) * parent.size[0];
    const cy = (0.5 - (y0 + y1) / 2) * parent.size[1];
    const seated: Pose = { pos: [cx, cy, 0.006], rot: [0, 0, 0] };
    const list: [Pose, Pose, Pose, Pose, Pose] = [
      {
        pos: [cx + spec.scatter.pos[0], cy + spec.scatter.pos[1], spec.scatter.pos[2]],
        rot: spec.scatter.rot,
      },
      seated,
      // DESIGN: the finished piece peels off its screen toward the viewer.
      { pos: [cx + spec.lift[0], cy + spec.lift[1], spec.lift[2]], rot: spec.tilt },
      { pos: [cx, cy, 0.004], rot: [0, 0, 0] },
      { pos: [cx, cy, 0.004], rot: [0, 0, 0] },
    ];
    return { poses: list, slot: [cx, cy] as const };
  }, [spec, parent]);

  // Four fine tethers from the slot's corners to the lifted piece's corners,
  // so a component in the foreground stays visibly part of its screen.
  const tether = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(24), 3));
    const colors = new Float32Array(32);
    for (let i = 0; i < 4; i += 1) {
      colors.set([1, 1, 1, 0.9], i * 8);
      colors.set([1, 1, 1, 0.3], i * 8 + 4);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 4));
    return g;
  }, []);
  useDisposable(tether);

  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const p = progress.get();
    const s = stageAt(p);
    const t = time.get();
    const [seg, k] = stageLocal(s, spec.stagger, 0.7);
    applyPose(mesh, poses[seg]!, poses[seg + 1]!, k);

    const scatter = 1 - transition(s, 0, spec.stagger);
    const lifted = transition(s, 1, spec.stagger, 0.7) * (1 - transition(s, 2, spec.stagger, 0.7));
    mesh.position.y += Math.sin(t * 0.55 + index * 1.7) * (0.07 * scatter + 0.018 * lifted);
    mesh.rotation.z += Math.sin(t * 0.4 + index) * 0.04 * scatter;
    // IDEA: the loose fragment drifts toward the viewer before it organises.
    approachCamera(mesh, camera, spec.approach * approachAt(p) * scatter);

    const visible = fragmentsVisibleAt(p);
    const u = material.uniforms;
    u.uOpacity.value = visible * (1 - range(s, 2.8, 2.96));
    u.uWireAmt.value = 1 - range(s, 1.86, 2.0);
    u.uReveal.value = transition(s, 1, parent.stagger * 0.5, 0.78);
    u.uBright.value = 0.84 + 0.16 * transition(s, 2, parent.stagger);

    const show = lifted * visible;
    const line = tetherLine.current;
    if (!line || !tetherMat.current) return;
    line.visible = show > 0.01;
    tetherMat.current.opacity = 0.55 * show;
    if (!line.visible) return;
    mesh.updateMatrix();
    const pos = tether.attributes.position!.array as Float32Array;
    const hw = size[0] / 2;
    const hh = size[1] / 2;
    for (let i = 0; i < 4; i += 1) {
      const x = i === 0 || i === 3 ? -hw : hw;
      const y = i < 2 ? hh : -hh;
      pos[i * 6] = slot[0] + x;
      pos[i * 6 + 1] = slot[1] + y;
      pos[i * 6 + 2] = 0.003;
      _v1.set(x, y, 0).applyMatrix4(mesh.matrix);
      pos[i * 6 + 3] = _v1.x;
      pos[i * 6 + 4] = _v1.y;
      pos[i * 6 + 5] = _v1.z;
    }
    tether.attributes.position!.needsUpdate = true;
  });

  return (
    <>
      <mesh ref={ref} material={material} renderOrder={3}>
        <planeGeometry args={size} />
      </mesh>
      <lineSegments ref={tetherLine} geometry={tether} frustumCulled={false} renderOrder={5} visible={false}>
        <lineBasicMaterial
          ref={tetherMat}
          color={edgeColor}
          vertexColors
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </lineSegments>
    </>
  );
}

const _fly = {
  target: new THREE.Vector3(),
  eye: new THREE.Vector3(),
  anchor: new THREE.Vector3(),
  look: new THREE.Matrix4(),
  from: new THREE.Quaternion(),
  to: new THREE.Quaternion(),
  turn: new THREE.Quaternion(),
  euler: new THREE.Euler(),
  ndc: [0, 0] as [number, number],
};

function ScreenRig({
  spec,
  ui,
  progress,
  time,
  index,
  palette,
  caption,
}: {
  spec: ScreenSpec;
  ui: THREE.Texture;
  progress: Progress;
  time: Clock;
  index: number;
  palette: JourneyPalette;
  caption: CaptionRef;
}) {
  const group = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  const flight = FOREGROUND[spec.id];
  const wire = useMemo(() => {
    const w = spec.id === "phone" ? 512 : 1024;
    return createWireTexture(spec.id, w, Math.round(w * (spec.size[1] / spec.size[0])), palette.wire);
  }, [spec, palette.wire]);
  useDisposable(wire);

  const components = useMemo(() => COMPONENTS.filter((c) => c.screen === spec.id), [spec.id]);
  const material = useMemo(
    () =>
      createScreenMaterial({
        ui,
        wire,
        size: spec.size,
        radius: spec.radius,
        holes: components.map((c) => c.rect),
        edgeColor: palette.revealEdge,
      }),
    [ui, wire, spec, components, palette.revealEdge],
  );
  useDisposable(material);

  useFrame(({ size }) => {
    const g = group.current;
    if (!g) return;
    const p = progress.get();
    const s = stageAt(p);
    const t = time.get();
    const aspect = size.width / size.height;
    const [seg, k] = stageLocal(s, spec.stagger);
    applyPose(g, spec.poses[seg]!, spec.poses[seg + 1]!, k);
    g.position.x *= compactFactor(aspect);

    const scatter = 1 - transition(s, 0, spec.stagger);
    const hover = transition(s, 1, spec.stagger) * (1 - transition(s, 2, spec.stagger));
    g.position.y += Math.sin(t * 0.45 + index * 2.1) * (0.06 * scatter + 0.012 * hover);
    g.rotation.z += Math.sin(t * 0.35 + index) * 0.025 * scatter;
    // IDEA: the sketch drifts toward the viewer while it is still loose.
    approachCamera(g, camera, spec.approach * approachAt(p) * scatter);

    // BUILD: the tablet and phone leave the platform and come toward the
    // viewer, into a spot composed for the camera of that moment (so the
    // camera's own drift still gives true parallax) and clear of the
    // caption on this layout, then return to dock.
    const f = flight ? foregroundAt(p, flight.delay) : 0;
    if (flight && f > 0) {
      const place = aspect >= 1 ? flight.wide : flight.tall;
      foregroundNdc(spec.id, aspect, caption.current, _fly.ndc);
      viewPoint(FOREGROUND_REF_P, aspect, _fly.ndc, place.dist, _fly.target, _fly.eye, captionCrowd(caption.current));
      trackVec(ANCHOR_KEYS, p, _fly.anchor, ease.inOut);
      _fly.target.sub(_fly.anchor);
      _fly.eye.sub(_fly.anchor);
      // Face the viewer, then turn a little so the edges and thickness show.
      _fly.look.lookAt(_fly.eye, _fly.target, UP);
      _fly.to.setFromRotationMatrix(_fly.look).multiply(_fly.turn.setFromEuler(_fly.euler.set(...place.turn)));
      _fly.from.setFromEuler(g.rotation);
      g.position.lerp(_fly.target, f);
      g.position.y += Math.sin(f * Math.PI) * 0.12 + Math.sin(t * 0.8 + index) * 0.016 * f;
      g.quaternion.copy(_fly.from.slerp(_fly.to, f));
    }

    const u = material.uniforms;
    u.uOpacity.value = fragmentsVisibleAt(p);
    u.uWireAmt.value = 1 - range(s, 1.86, 2.0);
    u.uReveal.value = transition(s, 1, spec.stagger * 0.5, 0.78);
    u.uBright.value = 0.84 + 0.16 * transition(s, 2, spec.stagger);
    // Slots stay dimmed while their component is away, and fill again the
    // moment it seats back in during BUILD.
    u.uHoleAmt.value = 1 - range(s, 2.8, 2.96);
  });

  return (
    <group ref={group}>
      <mesh material={material} renderOrder={2}>
        <planeGeometry args={spec.size} />
      </mesh>
      <DeviceBody spec={spec} progress={progress} palette={palette} />
      {components.map((c, i) => (
        <UIComponent
          key={i}
          spec={c}
          parent={spec}
          ui={ui}
          wire={wire}
          progress={progress}
          time={time}
          index={index * 3 + i}
          edgeColor={palette.revealEdge}
        />
      ))}
    </group>
  );
}

function ProductMap({ progress, time, palette }: { progress: Progress; time: Clock; palette: JourneyPalette }) {
  const ref = useRef<THREE.Mesh>(null);
  const camera = useThree((s) => s.camera);
  const wire = useMemo(
    () => createWireTexture("map", 1024, Math.round(1024 * (MAP_SPEC.size[1] / MAP_SPEC.size[0])), palette.wire),
    [palette.wire],
  );
  useDisposable(wire);
  const material = useMemo(
    () => createScreenMaterial({ ui: null, wire, size: MAP_SPEC.size, radius: 0.02, edgeColor: palette.revealEdge }),
    [wire, palette.revealEdge],
  );
  useDisposable(material);

  useFrame(({ size }) => {
    if (!ref.current) return;
    const p = progress.get();
    const s = stageAt(p);
    const poses = MAP_SPEC.poses;
    if (s < 1) {
      const [, t] = stageLocal(s, MAP_SPEC.stagger);
      applyPose(ref.current, poses[0]!, poses[1]!, t);
    } else {
      applyPose(ref.current, poses[1]!, poses[2]!, transition(s, 1, 0, 0.6));
    }
    ref.current.position.x *= compactFactor(size.width / size.height);
    const scatter = 1 - transition(s, 0, MAP_SPEC.stagger);
    ref.current.position.y += Math.sin(time.get() * 0.5 + 4) * 0.06 * scatter;
    approachCamera(ref.current, camera, MAP_SPEC.approach * approachAt(p) * scatter);
    material.uniforms.uOpacity.value = fragmentsVisibleAt(p) * (1 - range(s, 1.15, 1.6)) * 0.9;
  });

  return (
    <mesh ref={ref} material={material} renderOrder={1}>
      <planeGeometry args={MAP_SPEC.size} />
    </mesh>
  );
}

/** Display plinth that rises from the floor as the devices are built. */
function Plinth({ progress, palette }: { progress: Progress; palette: JourneyPalette }) {
  const ref = useRef<THREE.Group>(null);
  const geo = useSlabGeometry(4.5, 2.2, 0.5, 0.18, 0.03);
  const mat = useRef<THREE.MeshPhysicalMaterial>(null);

  useFrame(() => {
    if (!ref.current) return;
    const s = stageAt(progress.get());
    const t = ease.inOut(clamp01((s - 2.0) / 0.45));
    ref.current.position.y = -1.3 - (1 - t) * 0.56;
    if (mat.current) mat.current.opacity = clamp01(t * 1.6);
  });

  return (
    <group ref={ref} position={[0, -1.86, 0.1]}>
      <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]}>
        <meshPhysicalMaterial
          ref={mat}
          color={palette.plinth.color}
          metalness={palette.plinth.metalness}
          roughness={palette.plinth.roughness}
          clearcoat={palette.plinth.clearcoat}
          clearcoatRoughness={0.4}
          transparent
          opacity={0}
        />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* SHIP: connections and the orbit that wraps the product              */
/* ------------------------------------------------------------------ */

/** Anchor-local routes between the built devices. */
const TRACE_Y = -1.044;
const LINKS: { points: Vec3[]; arc: boolean; delay: number }[] = [
  // tablet → display → phone, arcing above the product
  { points: [[-1.62, -0.05, 0.42], [-1.0, 0.95, 0.05], [0.15, 0.97, -0.62]], arc: true, delay: 0.12 },
  { points: [[0.15, 0.97, -0.62], [1.05, 0.8, 0.2], [1.36, 0.11, 0.86]], arc: true, delay: 0.2 },
  // cable runs across the plinth top into a shared bus
  { points: [[-1.62, TRACE_Y, 0.52], [-1.62, TRACE_Y, 0.96], [0, TRACE_Y, 0.96]], arc: false, delay: 0.04 },
  { points: [[1.36, TRACE_Y, 0.94], [1.36, TRACE_Y, 0.96], [0, TRACE_Y, 0.96]], arc: false, delay: 0.06 },
  { points: [[0.14, TRACE_Y, -0.52], [0.14, TRACE_Y, 0.96]], arc: false, delay: 0.08 },
  // the build line arriving from the floor, up the plinth face to the bus
  { points: [[0, -1.555, 1.6], [0, -1.555, 1.226], [0, TRACE_Y, 1.226], [0, TRACE_Y, 0.96]], arc: false, delay: 0 },
];

function Connection({
  points,
  progress,
  time,
  delay,
  arc,
  palette,
}: {
  points: Vec3[];
  progress: Progress;
  time: Clock;
  delay: number;
  arc: boolean;
  palette: JourneyPalette;
}) {
  const pts = useMemo(() => {
    const v = points.map((p) => new THREE.Vector3(...p));
    if (arc) return new THREE.QuadraticBezierCurve3(v[0]!, v[1]!, v[2]!).getPoints(48);
    return v;
  }, [points, arc]);
  const { geo, indexCount, curve } = useTube(pts, arc ? 0.0055 : 0.006, arc ? 96 : 120, !arc);
  useDisposable(geo);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const pulseMat = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(() => {
    const s = stageAt(progress.get());
    // Drawn as the tablet and phone settle back onto their docks.
    const draw = ease.inOut(clamp01((s - 3.3 - delay) / 0.4));
    setReveal(geo, indexCount, draw);
    if (mat.current) mat.current.opacity = (arc ? 0.4 : 0.55) * Math.min(1, draw * 3);

    const live = clamp01((s - 3.75 - delay * 0.5) / 0.3);
    if (pulse.current && pulseMat.current) {
      const u = (time.get() * (arc ? 0.22 : 0.3) + delay * 3) % 1;
      curve.getPointAt(u, _v1);
      pulse.current.position.copy(_v1);
      pulseMat.current.opacity = live * Math.sin(u * Math.PI) * 0.95;
    }
  });

  // Arcs between the devices sort after the screens and are depth-tested, so
  // each passes visibly in front of or behind the devices it links.
  const order = arc ? 5 : 0;
  return (
    <>
      <mesh geometry={geo} renderOrder={order}>
        <meshBasicMaterial ref={mat} color={palette.accent} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh ref={pulse} renderOrder={order}>
        <sphereGeometry args={[0.022, 12, 12]} />
        <meshBasicMaterial ref={pulseMat} color={palette.spark} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>
    </>
  );
}

/**
 * SHIP: the light draws the orbit again — larger, higher and nearer the
 * viewer at first, so its near arc sweeps through the foreground — while the
 * ring tilts, contracts and settles around the product. It is depth-tested
 * against the devices, so it passes in front of them and is hidden behind them.
 */
function ShipOrbit({ progress, palette }: { progress: Progress; palette: JourneyPalette }) {
  const points = useMemo(
    () => circlePoints([0, 0, 0], SHIP_ORBIT.radius, [0, 0, 0], SHIP_SWEEP.startAngle, SHIP_SWEEP.startAngle + SHIP_ARC, 160),
    [],
  );
  const { geo, indexCount } = useTube(points, 0.011, 260);
  useDisposable(geo);
  const { material, cue } = useCueMaterial(palette.accent, 0.45);
  const outer = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Mesh>(null);
  const ring = useRingState();
  const camera = useThree((s) => s.camera);

  useFrame(({ size }) => {
    if (!outer.current || !inner.current) return;
    const p = progress.get();
    const draw = ease.inOut(range(p, SHIP_SWEEP.draw[0], SHIP_SWEEP.draw[1]));
    setReveal(geo, indexCount, draw);
    material.opacity = 0.8 * Math.min(1, draw * 2.5);
    material.visible = draw > 0;
    if (!material.visible) return;
    shipRing(p, size.width / size.height, ring);
    outer.current.position.copy(ring.center);
    outer.current.scale.copy(ring.scale);
    inner.current.rotation.copy(ring.rotation);
    setCue(cue, camera, ring.center, SHIP_ORBIT.radius * ring.scale.y);
  });

  return (
    <group ref={outer}>
      <mesh ref={inner} geometry={geo} material={material} renderOrder={6} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Payload root                                                         */
/* ------------------------------------------------------------------ */

export function Payload({
  progress,
  time,
  palette,
  caption,
}: {
  progress: Progress;
  time: Clock;
  palette: JourneyPalette;
  caption: CaptionRef;
}) {
  const anchor = useRef<THREE.Group>(null);
  const stage = useRef<THREE.Group>(null);
  const textures = useTexture(SCREENS.map((s) => s.texture));
  const { gl } = useThree();

  useMemo(() => {
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    textures.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = aniso;
      t.needsUpdate = true;
    });
  }, [textures, gl]);

  useFrame(({ size }) => {
    if (!anchor.current) return;
    trackVec(ANCHOR_KEYS, progress.get(), anchor.current.position, ease.inOut);
    if (stage.current) stage.current.scale.x = compactFactor(size.width / size.height);
  });

  return (
    <group ref={anchor}>
      <ProductMap progress={progress} time={time} palette={palette} />
      {SCREENS.map((spec, i) => (
        <ScreenRig
          key={spec.id}
          spec={spec}
          ui={textures[i]!}
          progress={progress}
          time={time}
          index={i}
          palette={palette}
          caption={caption}
        />
      ))}
      <group ref={stage}>
        <Plinth progress={progress} palette={palette} />
        {LINKS.map((link, i) => (
          <Connection
            key={i}
            points={link.points}
            progress={progress}
            time={time}
            delay={link.delay}
            arc={link.arc}
            palette={palette}
          />
        ))}
      </group>
    </group>
  );
}

export function ShipLayer({ progress, palette }: { progress: Progress; palette: JourneyPalette }) {
  return <ShipOrbit progress={progress} palette={palette} />;
}

