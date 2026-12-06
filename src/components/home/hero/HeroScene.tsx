"use client";

import { memo, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import type { HeroPalette } from "./palette";
import { buildMorphingPortal, roundedPlane, roundedSlab, type PortalSpec } from "./portalGeometry";
import {
  createBookingCard,
  createBrowserPanel,
  createGlowTexture,
  createGrainTexture,
  createModuleLabel,
  createNotificationCard,
  createPhoneScreen,
} from "./uiTextures";

/* ------------------------------------------------------------------ */
/* Shared motion state (written by GSAP / scroll / pointer, read here) */
/* ------------------------------------------------------------------ */

export interface HeroMotion {
  /** Phone advances out of the portal (0 = poster pose, 1 = settled). */
  advance: number;
  /** Screen state: 0 = request awaiting approval, 1 = confirmed. */
  screen: number;
  /** Notification card leaves the screen. */
  card1: number;
  /** Booking card leaves the screen. */
  card2: number;
  /** Hero scroll progress 0..1 (depth peak, then the portal widens). */
  scroll: number;
  /** Pointer parallax target and damped value, -1..1. */
  tpx: number;
  tpy: number;
  px: number;
  py: number;
}

export function createMotion(): HeroMotion {
  return { advance: 0, screen: 0, card1: 0, card2: 0, scroll: 0, tpx: 0, tpy: 0, px: 0, py: 0 };
}

/* ------------------------------------------------------------------ */
/* Layout: one art-directed camera per viewport family                  */
/* ------------------------------------------------------------------ */

export type HeroLayout = "wide" | "mid" | "tall";

interface LayoutSpec {
  cam: [number, number, number];
  target: [number, number, number];
  fov: number;
  /** Lens shift as a fraction of the viewport (x right, y down), start and end of scroll. */
  shift: [number, number];
  shiftEnd: [number, number];
  /** Camera pull-back when the portal widens. */
  dolly: number;
}

const LAYOUTS: Record<HeroLayout, LayoutSpec> = {
  wide: { cam: [-2.2, 0.85, 6.3], target: [0.3, 0.0, 0], fov: 36, shift: [0.21, 0.04], shiftEnd: [0.02, -0.08], dolly: 1.7 },
  mid: { cam: [-1.6, 0.8, 7.6], target: [0.2, 0, 0], fov: 38, shift: [0.1, 0.16], shiftEnd: [0, -0.06], dolly: 2.6 },
  tall: { cam: [-1.1, 0.9, 9.6], target: [0.1, -0.1, 0], fov: 40, shift: [0, 0.25], shiftEnd: [0, -0.1], dolly: 6 },
};

export function layoutFor(width: number, height: number): HeroLayout {
  const aspect = width / Math.max(1, height);
  if (aspect >= 1.25) return "wide";
  if (aspect >= 0.85) return "mid";
  return "tall";
}

const NARROW: PortalSpec = {
  width: 2.0,
  height: 2.7,
  radius: 0.34,
  frameWidth: 0.12,
  frameDepth: 0.11,
  bevel: 0.016,
  lipDepth: 0.05,
  tunnelDepth: 3.4,
  wallWidth: 44,
  wallHeight: 28,
};
const WIDE: PortalSpec = { ...NARROW, width: 4.5 };

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const lerp = THREE.MathUtils.lerp;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOutBack = (t: number) => {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

type Pose = { p: [number, number, number]; r: [number, number, number]; s?: number };

function applyPose(obj: THREE.Object3D, a: Pose, b: Pose, t: number) {
  obj.position.set(lerp(a.p[0], b.p[0], t), lerp(a.p[1], b.p[1], t), lerp(a.p[2], b.p[2], t));
  obj.rotation.set(lerp(a.r[0], b.r[0], t), lerp(a.r[1], b.r[1], t), lerp(a.r[2], b.r[2], t));
  const s = lerp(a.s ?? 1, b.s ?? 1, t);
  obj.scale.setScalar(Math.max(0.0001, s));
}

// Phone
const PHONE_W = 1.0;
const PHONE_H = 2.06;
const PHONE_D = 0.064;
const PHONE_BEVEL = 0.016;
const PHONE_FACE = PHONE_D / 2 + PHONE_BEVEL;

// The phone leans out of the opening: its top still inside the recess, its
// lower edge already past the frame plane, so the frame line crosses it.
const PHONE_START: Pose = { p: [0.06, -0.05, 0.02], r: [-0.34, -0.1, 0.07] };
const PHONE_SETTLED: Pose = { p: [0.02, -0.1, 0.42], r: [-0.4, -0.2, 0.1] };
const PHONE_DOCKED: Pose = { p: [1.2, 0.16, 0.5], r: [-0.04, -0.24, 0.03], s: 0.76 };

const NOTE_SETTLED: Pose = { p: [0.5, 1.06, 1.2], r: [0.1, -0.3, -0.03] };
const NOTE_DOCKED: Pose = { p: [0.12, 1.12, 0.62], r: [0.02, -0.16, 0.0], s: 0.72 };
const BOOK_SETTLED: Pose = { p: [-1.02, -0.86, 1.32], r: [-0.08, 0.12, 0.05] };
const BOOK_DOCKED: Pose = { p: [2.12, -1.0, 0.9], r: [-0.04, -0.36, -0.03], s: 0.78 };

const BROWSER_HIDDEN: Pose = { p: [-0.7, 0.18, -2.9], r: [0, 0.05, 0], s: 0.9 };
const BROWSER_SHOWN: Pose = { p: [-0.82, 0.26, 0.08], r: [0, 0.1, 0] };

const MODULES = [
  { title: "Website", sub: "Bookings online", p: [-1.6, -1.02, 0.34] as [number, number, number] },
  { title: "Database", sub: "One source of truth", p: [-0.42, -1.08, 0.4] as [number, number, number] },
  { title: "Automations", sub: "Reminders, approvals", p: [0.92, -1.06, 0.36] as [number, number, number] },
];

const LINKS: [number, number, number][][] = [
  [[0.74, 0.32, 0.5], [0.6, 0.34, 0.36], [0.36, 0.3, 0.16]],
  [[-1.62, -0.46, 0.14], [-1.62, -0.7, 0.26], [-1.6, -0.88, 0.34]],
  [[-0.44, -0.46, 0.14], [-0.43, -0.72, 0.3], [-0.42, -0.94, 0.4]],
  [[1.16, -0.48, 0.5], [1.06, -0.74, 0.44], [0.98, -0.92, 0.38]],
];

/* ------------------------------------------------------------------ */
/* Lighting                                                            */
/* ------------------------------------------------------------------ */

const StudioEnvironment = memo(function StudioEnvironment({ palette }: { palette: HeroPalette }) {
  const e = palette.env;
  return (
    <Environment resolution={256} frames={1}>
      {/* overhead softbox (key) */}
      <Lightformer form="rect" intensity={e.key} color="#ffffff" position={[-1, 6, 3]} rotation-x={Math.PI / 2} scale={[10, 3, 1]} />
      {/* tall strip rims, left and right: these draw the long highlights on titanium */}
      <Lightformer form="rect" intensity={e.rim} color={e.rimColor} position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[6, 0.6, 1]} />
      <Lightformer form="rect" intensity={e.rim * 0.7} color={e.rimColor} position={[6, 0.5, 1]} rotation-y={-Math.PI / 2} scale={[6, 0.45, 1]} />
      {/* front fill */}
      <Lightformer form="rect" intensity={e.fill} color="#ffffff" position={[0, 0, 9]} scale={[8, 5, 1]} />
      {/* the portal's own signal light, from behind */}
      <Lightformer form="rect" intensity={e.accent} color={e.accentColor} position={[0, 0, -5]} rotation-y={Math.PI} scale={[3, 4, 1]} />
    </Environment>
  );
});

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

interface HeroSceneProps {
  palette: HeroPalette;
  layout: HeroLayout;
  motion: HeroMotion;
  /** Called once the first complete frame has rendered. */
  onReady?: () => void;
}

export function HeroScene({ palette, layout, motion, onReady }: HeroSceneProps) {
  const { camera, size, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const ui = palette.ui;

  /* ---- geometry (built once) ---- */
  const portal = useMemo(() => buildMorphingPortal(NARROW, WIDE), []);
  const geo = useMemo(
    () => ({
      phoneBody: roundedSlab(PHONE_W, PHONE_H, 0.14, PHONE_D, PHONE_BEVEL, 6),
      phoneGlass: roundedPlane(PHONE_W - 0.012, PHONE_H - 0.012, 0.132),
      phoneScreen: roundedPlane(PHONE_W - 0.07, PHONE_H - 0.07, 0.108),
      cameraPlate: roundedSlab(0.38, 0.38, 0.1, 0.006, 0.006, 3),
      lens: new THREE.CylinderGeometry(0.066, 0.07, 0.03, 40),
      lensGlass: new THREE.CircleGeometry(0.05, 40),
      button: new THREE.BoxGeometry(0.012, 1, 0.026),
      note: roundedSlab(1.08, 0.2896, 0.08, 0.012, 0.006),
      noteFace: roundedPlane(1.08, 0.2896, 0.08),
      book: roundedSlab(0.8, 0.65, 0.07, 0.012, 0.006),
      bookFace: roundedPlane(0.8, 0.65, 0.07),
      browser: roundedSlab(2.4, 1.5, 0.05, 0.016, 0.008),
      browserFace: roundedPlane(2.4, 1.5, 0.05),
      module: roundedSlab(1.0, 0.2857, 0.06, 0.014, 0.006),
      moduleFace: roundedPlane(1.0, 0.2857, 0.06),
      back: new THREE.PlaneGeometry(NARROW.width * 2.4, NARROW.height * 1.2),
      links: LINKS.map((pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, 0.006, 6)),
    }),
    [],
  );
  useEffect(
    () => () => {
      Object.values(portal).forEach((g) => g.dispose());
      Object.values(geo).forEach((g) => (Array.isArray(g) ? g.forEach((x) => x.dispose()) : g.dispose()));
    },
    [portal, geo],
  );

  /* ---- textures (rebuilt per theme) ---- */
  const screen = useMemo(() => createPhoneScreen(ui), [ui]);
  const tex = useMemo(
    () => ({
      note: createNotificationCard(ui),
      book: createBookingCard(ui),
      browser: createBrowserPanel(ui),
      modules: MODULES.map((m) => createModuleLabel(ui, m.title, m.sub)),
      glow: createGlowTexture(palette.tunnelGlow[0], palette.tunnelGlow[1]),
    }),
    [ui, palette.tunnelGlow],
  );
  const grain = useMemo(() => createGrainTexture(), []);
  useEffect(() => () => screen.texture.dispose(), [screen]);
  useEffect(
    () => () => {
      tex.note.dispose();
      tex.book.dispose();
      tex.browser.dispose();
      tex.glow.dispose();
      tex.modules.forEach((t) => t.dispose());
    },
    [tex],
  );
  useEffect(() => () => grain.dispose(), [grain]);

  /* ---- refs ---- */
  const portalMeshes = useRef<THREE.Mesh[]>([]);
  const phone = useRef<THREE.Group>(null);
  const screenMat = useRef<THREE.MeshBasicMaterial>(null);
  const note = useRef<THREE.Group>(null);
  const book = useRef<THREE.Group>(null);
  const browser = useRef<THREE.Group>(null);
  const modules = useRef<(THREE.Group | null)[]>([]);
  const links = useRef<(THREE.Mesh | null)[]>([]);
  const key = useRef<THREE.SpotLight>(null);
  const lastScreen = useRef(-1);
  const frames = useRef(0);

  // Key light aims at the portal centre.
  useEffect(() => {
    const l = key.current;
    if (!l) return;
    l.target.position.set(0.3, -0.1, 0);
    l.target.updateMatrixWorld();
  }, []);

  useEffect(() => {
    gl.toneMappingExposure = palette.exposure;
    lastScreen.current = -1;
    invalidate();
  }, [gl, palette, invalidate, screen]);

  const spec = LAYOUTS[layout];

  useFrame(() => {
    const m = motion;

    // pointer parallax, damped; keep rendering until it settles
    m.px += (m.tpx - m.px) * 0.08;
    m.py += (m.tpy - m.py) * 0.08;
    const moving = Math.abs(m.tpx - m.px) > 0.0005 || Math.abs(m.tpy - m.py) > 0.0005;

    const s = m.scroll;
    const depth = Math.sin(Math.PI * clamp01(s / 0.52)); // rises and falls over the first half
    const widen = smooth(0.42, 0.92, s);

    /* camera */
    const t = spec.target;
    cam.position.set(
      spec.cam[0] + m.px * 0.32 + widen * 0.9,
      spec.cam[1] - m.py * 0.16 + widen * 0.25,
      spec.cam[2] + (1 - m.advance) * 0.45 + widen * spec.dolly,
    );
    cam.lookAt(t[0] + widen * 0.15, t[1], t[2]);
    const sx = lerp(spec.shift[0], spec.shiftEnd[0], widen);
    const sy = lerp(spec.shift[1], spec.shiftEnd[1], widen);
    if (cam.fov !== spec.fov) cam.fov = spec.fov;
    cam.setViewOffset(size.width, size.height, -sx * size.width, -sy * size.height, size.width, size.height);

    /* portal widens */
    for (const mesh of portalMeshes.current) {
      if (mesh?.morphTargetInfluences) mesh.morphTargetInfluences[0] = widen;
    }

    /* phone */
    const ph = phone.current;
    if (ph) {
      const a = clamp01(m.advance);
      applyPose(ph, PHONE_START, PHONE_SETTLED, a);
      // depth peak: comes forward and turns to show its titanium side and camera, then back
      ph.position.z += depth * 0.7;
      ph.position.x -= depth * 0.15;
      ph.rotation.y += depth * 1.55;
      ph.rotation.x -= depth * 0.1;
      if (widen > 0) {
        const from: Pose = { p: [ph.position.x, ph.position.y, ph.position.z], r: [ph.rotation.x, ph.rotation.y, ph.rotation.z], s: 1 };
        applyPose(ph, from, PHONE_DOCKED, widen);
      }
    }
    if (screenMat.current) {
      const wake = 0.72 + 0.28 * smooth(0, 0.35, m.advance);
      screenMat.current.color.setScalar(wake);
    }
    const sState = Math.round(m.screen * 12) / 12;
    if (sState !== lastScreen.current) {
      lastScreen.current = sState;
      screen.draw(sState);
    }

    /* cards leave the screen toward the viewer */
    const launch = (g: THREE.Group | null, k: number, settled: Pose, docked: Pose, push: [number, number]) => {
      if (!g || !ph) return;
      const e = easeOutBack(clamp01(k));
      const origin: Pose = { p: [ph.position.x + settled.p[0] * 0.08, ph.position.y + settled.p[1] * 0.25, ph.position.z + 0.06], r: [ph.rotation.x, ph.rotation.y, ph.rotation.z], s: 0.18 };
      applyPose(g, origin, settled, e);
      g.visible = k > 0.001;
      g.position.z += depth * push[0];
      g.position.x += depth * push[1];
      if (widen > 0) {
        const from: Pose = { p: [g.position.x, g.position.y, g.position.z], r: [g.rotation.x, g.rotation.y, g.rotation.z], s: g.scale.x };
        applyPose(g, from, docked, widen);
      }
    };
    launch(note.current, m.card1, NOTE_SETTLED, NOTE_DOCKED, [0.95, -0.28]);
    launch(book.current, m.card2, BOOK_SETTLED, BOOK_DOCKED, [0.75, 0.22]);

    /* connected system emerges from the tunnel */
    const br = browser.current;
    if (br) {
      const e = smooth(0.5, 0.86, s);
      br.visible = e > 0.001;
      applyPose(br, BROWSER_HIDDEN, BROWSER_SHOWN, e);
    }
    modules.current.forEach((g, i) => {
      if (!g) return;
      const e = smooth(0.62 + i * 0.05, 0.9 + i * 0.03, s);
      g.visible = e > 0.001;
      const p = MODULES[i]?.p;
      if (!p) return;
      applyPose(g, { p: [p[0], p[1], -2.4], r: [0, 0, 0], s: 0.9 }, { p, r: [0, 0, 0] }, e);
    });
    links.current.forEach((mesh, i) => {
      if (!mesh) return;
      const e = smooth(0.8 + i * 0.03, 0.98, s);
      mesh.visible = e > 0.001;
      const total = (mesh.geometry.index?.count ?? 0) / 36; // 6 radial x 6 indices per segment
      mesh.geometry.setDrawRange(0, Math.floor(total * e) * 36);
    });

    if (frames.current < 3) {
      frames.current += 1;
      if (frames.current === 3) onReady?.();
      invalidate();
    }
    if (moving) invalidate();
  });

  const glass = (
    <meshPhysicalMaterial color="#000000" roughness={0.06} metalness={0} clearcoat={1} clearcoatRoughness={0.04} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped />
  );

  const setPortalRef = (i: number) => (m: THREE.Mesh | null) => {
    if (m) portalMeshes.current[i] = m;
  };

  return (
    <>
      <color attach="background" args={[palette.ground]} />
      <fogExp2 attach="fog" args={[palette.fog, palette.fogDensity]} />
      <StudioEnvironment key={palette.ground} palette={palette} />
      <ambientLight intensity={palette.ambient} />
      {/* gallery key: a soft-edged pool of light on the wall around the opening */}
      <spotLight
        ref={key}
        position={[-2.6, 4.4, 5.4]}
        angle={0.36}
        penumbra={1}
        decay={0}
        intensity={palette.keyLight}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-radius={14}
        shadow-blurSamples={16}
        shadow-camera-near={2}
        shadow-camera-far={16}
      />
      <pointLight position={[0.1, 0.2, -0.7]} color={palette.innerLight} intensity={palette.innerLightIntensity} distance={6} decay={2} />

      {/* the wall, the titanium frame, its lip and the recessed tunnel */}
      <mesh ref={setPortalRef(0)} geometry={portal.wall} receiveShadow morphTargetInfluences={[0]}>
        <meshStandardMaterial color={palette.wall} roughness={palette.wallRoughness} metalness={0} bumpMap={grain} bumpScale={0.35} />
      </mesh>
      <mesh ref={setPortalRef(1)} geometry={portal.frame} castShadow receiveShadow morphTargetInfluences={[0]}>
        <meshPhysicalMaterial color={palette.frame} metalness={1} roughness={palette.frameRoughness} clearcoat={0.4} clearcoatRoughness={0.25} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={setPortalRef(2)} geometry={portal.lip} receiveShadow morphTargetInfluences={[0]}>
        <meshStandardMaterial color={palette.frame} metalness={1} roughness={palette.frameRoughness + 0.15} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={setPortalRef(3)} geometry={portal.tunnel} receiveShadow morphTargetInfluences={[0]}>
        <meshStandardMaterial color={palette.tunnel} vertexColors roughness={0.6} metalness={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo.back} position={[0, 0, -NARROW.tunnelDepth + 0.01]}>
        <meshBasicMaterial map={tex.glow} toneMapped={false} fog={false} />
      </mesh>

      {/* phone: titanium band, glass front and back, camera plateau, buttons */}
      <group ref={phone}>
        <mesh geometry={geo.phoneBody} castShadow>
          <meshPhysicalMaterial color={palette.phoneFrame} metalness={1} roughness={0.26} clearcoat={0.5} clearcoatRoughness={0.2} />
        </mesh>
        <mesh geometry={geo.phoneGlass} position={[0, 0, PHONE_FACE + 0.0006]}>
          <meshPhysicalMaterial color="#030505" roughness={0.12} metalness={0} clearcoat={1} />
        </mesh>
        <mesh geometry={geo.phoneScreen} position={[0, 0, PHONE_FACE + 0.0012]}>
          <meshBasicMaterial ref={screenMat} map={screen.texture} toneMapped={false} fog={false} />
        </mesh>
        <mesh geometry={geo.phoneGlass} position={[0, 0, PHONE_FACE + 0.0018]}>
          {glass}
        </mesh>
        <mesh geometry={geo.phoneGlass} position={[0, 0, -PHONE_FACE - 0.0006]} rotation-y={Math.PI}>
          <meshPhysicalMaterial color={palette.phoneBack} roughness={0.38} metalness={0.1} clearcoat={0.6} clearcoatRoughness={0.3} />
        </mesh>
        <group position={[0.2, 0.66, -PHONE_FACE - 0.004]} rotation-y={Math.PI}>
          <mesh geometry={geo.cameraPlate}>
            <meshPhysicalMaterial color={palette.phoneBack} roughness={0.18} metalness={0.2} clearcoat={1} />
          </mesh>
          {(
            [
              [-0.085, 0.085],
              [-0.085, -0.085],
              [0.09, 0],
            ] as const
          ).map(([x, y], i) => (
            <group key={i} position={[x, y, 0.012]} rotation-x={Math.PI / 2}>
              <mesh geometry={geo.lens}>
                <meshPhysicalMaterial color={palette.phoneFrame} metalness={1} roughness={0.2} />
              </mesh>
              <mesh geometry={geo.lensGlass} position={[0, 0.0155, 0]} rotation-x={-Math.PI / 2}>
                <meshPhysicalMaterial color="#05080a" roughness={0.02} metalness={0.4} clearcoat={1} />
              </mesh>
            </group>
          ))}
        </group>
        {(
          [
            [-PHONE_W / 2 - 0.004, 0.5, 0.11],
            [-PHONE_W / 2 - 0.004, 0.3, 0.16],
            [-PHONE_W / 2 - 0.004, 0.08, 0.16],
            [PHONE_W / 2 + 0.004, 0.3, 0.26],
          ] as const
        ).map(([x, y, h], i) => (
          <mesh key={i} geometry={geo.button} position={[x, y, 0]} scale={[1, h, 1]}>
            <meshPhysicalMaterial color={palette.phoneFrame} metalness={1} roughness={0.3} />
          </mesh>
        ))}
      </group>

      {/* cards that leave the screen */}
      <group ref={note} visible={false}>
        <mesh geometry={geo.note} castShadow>
          <meshPhysicalMaterial color={palette.cardBody} roughness={0.35} clearcoat={1} clearcoatRoughness={0.1} />
        </mesh>
        <mesh geometry={geo.noteFace} position={[0, 0, 0.0125]}>
          <meshStandardMaterial map={tex.note} emissiveMap={tex.note} emissive="#ffffff" emissiveIntensity={palette.cardGlow} roughness={0.35} alphaTest={0.5} fog={false} />
        </mesh>
      </group>
      <group ref={book} visible={false}>
        <mesh geometry={geo.book} castShadow>
          <meshPhysicalMaterial color={palette.cardBody} roughness={0.35} clearcoat={1} clearcoatRoughness={0.1} />
        </mesh>
        <mesh geometry={geo.bookFace} position={[0, 0, 0.0125]}>
          <meshStandardMaterial map={tex.book} emissiveMap={tex.book} emissive="#ffffff" emissiveIntensity={palette.cardGlow} roughness={0.35} alphaTest={0.5} fog={false} />
        </mesh>
      </group>

      {/* the connected system behind the app (scroll) */}
      <group ref={browser} visible={false}>
        <mesh geometry={geo.browser} castShadow>
          <meshPhysicalMaterial color={palette.phoneFrame} metalness={1} roughness={0.3} />
        </mesh>
        <mesh geometry={geo.browserFace} position={[0, 0, 0.0165]}>
          <meshStandardMaterial map={tex.browser} emissiveMap={tex.browser} emissive="#ffffff" emissiveIntensity={palette.cardGlow} roughness={0.4} alphaTest={0.5} fog={false} />
        </mesh>
      </group>
      {MODULES.map((m, i) => (
        <group
          key={m.title}
          ref={(g) => {
            modules.current[i] = g;
          }}
          visible={false}
        >
          <mesh geometry={geo.module} castShadow>
            <meshPhysicalMaterial color={palette.cardBody} roughness={0.35} clearcoat={1} />
          </mesh>
          <mesh geometry={geo.moduleFace} position={[0, 0, 0.0135]}>
            <meshStandardMaterial map={tex.modules[i]} emissiveMap={tex.modules[i]} emissive="#ffffff" emissiveIntensity={palette.cardGlow} roughness={0.4} alphaTest={0.5} fog={false} />
          </mesh>
        </group>
      ))}
      {geo.links.map((g, i) => (
        <mesh
          key={i}
          geometry={g}
          visible={false}
          ref={(m) => {
            links.current[i] = m;
          }}
        >
          <meshBasicMaterial color={ui.signal} toneMapped={false} fog={false} />
        </mesh>
      ))}
    </>
  );
}
