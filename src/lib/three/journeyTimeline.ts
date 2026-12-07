import * as THREE from "three";
import { beats } from "@/lib/three/journeyBeats";
import type { CaptionArea } from "@/lib/three/journeyCaption";

/**
 * Timeline for the homepage IDEA → DESIGN → BUILD → SHIP journey.
 *
 * Everything in the scene is a pure function of one progress value `p`
 * (0 → 1), which now comes from automatic, time-based playback (see
 * journeyPlayback.ts) rather than the scroll position. Idle motion (orbit
 * drift, hover) is layered on top with small offsets driven by the same
 * playback clock, so pausing freezes it too.
 */

export type Vec3 = [number, number, number];
export type EaseFn = (t: number) => number;

export const ease = {
  linear: (t: number) => t,
  sine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t: number) => 1 - Math.pow(1 - t, 3),
} satisfies Record<string, EaseFn>;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** 0 → 1 as `p` moves from `a` to `b`. */
export function range(p: number, a: number, b: number) {
  return clamp01((p - a) / (b - a));
}

/** Fade in over [a, b], hold, fade out over [c, d]. */
export function windowed(p: number, a: number, b: number, c: number, d: number) {
  return Math.min(range(p, a, b), 1 - range(p, c, d));
}

function segment<T>(keys: [number, T][], p: number): [T, T, number] {
  if (p <= keys[0]![0]) return [keys[0]![1], keys[0]![1], 0];
  for (let i = 0; i < keys.length - 1; i += 1) {
    const [p0, v0] = keys[i]!;
    const [p1, v1] = keys[i + 1]!;
    if (p <= p1) return [v0, v1, p1 === p0 ? 1 : (p - p0) / (p1 - p0)];
  }
  const last = keys[keys.length - 1]![1];
  return [last, last, 1];
}

/**
 * Keyframed number. Every segment eases in and out, so motion arrives,
 * settles at each key and leaves again — keys double as the calm "holds".
 */
export function trackNum(keys: [number, number][], p: number, fn: EaseFn = ease.sine) {
  const [a, b, t] = segment(keys, p);
  return a + (b - a) * fn(t);
}

export function trackVec(
  keys: [number, Vec3][],
  p: number,
  out: THREE.Vector3,
  fn: EaseFn = ease.sine,
) {
  const [a, b, t] = segment(keys, p);
  const e = fn(t);
  return out.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e);
}

/* ------------------------------------------------------------------ */
/* Section beats (scroll progress)                                     */
/* ------------------------------------------------------------------ */

export { beats };

/**
 * The build state `s` the payload is in: 0 scattered ideas, 1 organised
 * wireframes, 2 designed interface, 3 built devices, 4 shipped & connected.
 * Linear here — each element applies its own staggered easing inside every
 * unit interval so pieces never move in lock-step.
 */
const STAGE_KEYS: [number, number][] = [
  [0, 0],
  [0.19, 0],
  [0.29, 1],
  [0.39, 1],
  [0.51, 2],
  [0.59, 2],
  [0.71, 3],
  [0.73, 3],
  [0.86, 4],
  [1, 4],
];

export function stageAt(p: number) {
  return trackNum(STAGE_KEYS, p, ease.linear);
}

/** Opacity of the IDEA fragments as the camera first approaches them. */
export function fragmentsVisibleAt(p: number) {
  return ease.out(range(p, 0.075, 0.17));
}

/**
 * IDEA: while still scattered, the fragments drift toward the viewer (each by
 * its own `approach` distance, near ones furthest) before they organise.
 */
export function approachAt(p: number) {
  return ease.inOut(range(p, 0.08, 0.22));
}

/* ------------------------------------------------------------------ */
/* World layout                                                         */
/* ------------------------------------------------------------------ */

export const FLOOR_Y = -1.6;

/** Where the payload sits while each stage plays out. */
export const ANCHORS = {
  idea: [0, 0.15, -6] as Vec3,
  design: [0, 0.15, -17] as Vec3,
  build: [0, -0.05, -28] as Vec3,
};

export const ANCHOR_KEYS: [number, Vec3][] = [
  [0, ANCHORS.idea],
  [0.3, ANCHORS.idea],
  [0.4, ANCHORS.design],
  [0.52, ANCHORS.design],
  [0.6, ANCHORS.build],
  [1, ANCHORS.build],
];

/** Architectural threshold frames the camera travels through. */
export const GATE_Z = [-9.5, -20.5, -34];

/** The CatchZone orbit + node that opens the page. */
export const OPENING_ORBIT = {
  center: [2.8, 1.05, -0.8] as Vec3,
  radius: 1.85,
  rotation: [1.2, 0.18, 0.34] as Vec3,
  /** Angle where the node leaves the orbit (upper-right, as in the logo). */
  departAngle: 0.55,
};

/** The orbit re-forms around the finished product during SHIP. */
export const SHIP_ORBIT = {
  center: [0.05, -0.25, -27.9] as Vec3,
  radius: 2.75,
  rotation: [1.28, 0.1, 0.3] as Vec3,
};

/**
 * SHIP: the light draws the orbit again, but it starts larger, higher and
 * nearer the viewer, then tilts, contracts and settles around the product —
 * sweeping through the foreground, in front of and then around the devices.
 */
export const SHIP_SWEEP = {
  /** The light leaves the floor line for the orbit… */
  join: [0.745, 0.775] as const,
  /** …draws it… */
  draw: [0.775, 0.875] as const,
  /** …while the orbit settles from `from` into SHIP_ORBIT. */
  settle: [0.775, 0.93] as const,
  from: { scale: 1.36, offset: [0.6, 0.36, 0.7] as Vec3, rotation: [1.44, 0.3, 0.56] as Vec3 },
  /** Angle (on the ring) where drawing starts. */
  startAngle: 0.9,
};

/** Live transform of the SHIP orbit: scale, centre and rotation at progress `p`. */
export function shipOrbitAt(p: number, center: THREE.Vector3, rotation: THREE.Euler) {
  const k = ease.inOut(range(p, SHIP_SWEEP.settle[0], SHIP_SWEEP.settle[1]));
  const { from } = SHIP_SWEEP;
  const [cx, cy, cz] = SHIP_ORBIT.center;
  center.set(cx + from.offset[0] * (1 - k), cy + from.offset[1] * (1 - k), cz + from.offset[2] * (1 - k));
  const [rx, ry, rz] = SHIP_ORBIT.rotation;
  rotation.set(
    from.rotation[0] + (rx - from.rotation[0]) * k,
    from.rotation[1] + (ry - from.rotation[1]) * k,
    from.rotation[2] + (rz - from.rotation[2]) * k,
  );
  return from.scale + (1 - from.scale) * k;
}

export const CAMERA_KEYS: { p: number; pos: Vec3; target: Vec3 }[] = [
  { p: 0, pos: [0, 0.3, 8.6], target: [0.15, 0.25, 0] },
  { p: 0.06, pos: [0, 0.28, 7.8], target: [0.1, 0.2, -0.6] },
  { p: 0.17, pos: [-0.85, 1.05, 0.7], target: [0, 0.42, -6] },
  { p: 0.29, pos: [-0.4, 0.95, 0.25], target: [0, 0.4, -6] },
  { p: 0.4, pos: [0.95, 1.0, -10.7], target: [0, 0.42, -17] },
  { p: 0.5, pos: [-0.75, 0.92, -10.8], target: [0, 0.4, -17] },
  { p: 0.6, pos: [-2.5, 0.55, -21.6], target: [0.05, -0.25, -28] },
  { p: 0.71, pos: [-1.55, 0.4, -21.3], target: [0.05, -0.28, -28] },
  { p: 0.86, pos: [1.9, 2.3, -19.6], target: [0.05, -0.45, -28] },
  // final hold: the ecosystem settles into a calm three-quarter view
  { p: 1, pos: [1.2, 2.08, -19.75], target: [0.05, -0.42, -28] },
];

export const CAMERA_POS_KEYS: [number, Vec3][] = CAMERA_KEYS.map((k) => [k.p, k.pos]);
export const CAMERA_TARGET_KEYS: [number, Vec3][] = CAMERA_KEYS.map((k) => [k.p, k.target]);

/**
 * Horizontal framing offset (fraction of the viewport): the payload sits
 * right of centre while a caption occupies the left column. The opening is
 * centred; the final hold keeps the SHIP caption beside the ecosystem.
 */
export const VIEW_OFFSET_KEYS: [number, number][] = [
  [0, 0],
  [0.06, 0],
  [0.17, 0.17],
  [1, 0.17],
];

/**
 * Vertical field of view (degrees). BUILD widens it while the camera dollies
 * in by the same amount (a restrained dolly-zoom): the product keeps its
 * size, but perspective deepens, so the devices coming forward separate
 * strongly from the background.
 */
export const BASE_FOV = 38;
export const FOV_KEYS: [number, number][] = [
  [0, BASE_FOV],
  [0.6, BASE_FOV],
  [0.67, 45],
  [0.715, 45],
  [0.8, BASE_FOV],
  [1, BASE_FOV],
];

/** Guide-line progress along the build path (0 → 1). */
export const GUIDE_KEYS: [number, number][] = [
  [0, 0],
  [0.06, 0],
  [0.17, 0.24],
  [0.3, 0.28],
  [0.4, 0.58],
  [0.52, 0.62],
  [0.6, 0.9],
  [0.7, 0.95],
  [0.755, 1],
  [1, 1],
];

/* ------------------------------------------------------------------ */
/* Camera                                                               */
/* ------------------------------------------------------------------ */

export interface JourneyView {
  fov: number;
  /** setViewOffset shift as a fraction of the viewport width / height. */
  offsetX: number;
  offsetY: number;
}

const _dir = new THREE.Vector3();
const DEG = Math.PI / 180;

/**
 * Camera position, target, FOV and framing at progress `p` for a viewport
 * aspect — shared by the camera rig and by anything placed relative to the
 * camera, so both always agree. `time` (playback seconds) only adds the slow
 * push-in of the opening, which the dolly into IDEA then absorbs.
 */
export function journeyView(
  p: number,
  aspect: number,
  time: number,
  pos: THREE.Vector3,
  target: THREE.Vector3,
  crowd = 0,
): JourneyView {
  trackVec(CAMERA_POS_KEYS, p, pos);
  trackVec(CAMERA_TARGET_KEYS, p, target);
  const fov = trackNum(FOV_KEYS, p);

  const phone = aspect < 0.6;
  const opening = 1 - range(p, 0.04, 0.14);
  // Portrait viewports narrow the horizontal FOV, so pull the camera back
  // along its view direction (the payload also compacts — see
  // compactFactor) to keep the composition inside the frame.
  let pullBack = aspect < 1.1 ? 1 + (1.1 - aspect) * 1.3 : 1;
  if (phone) pullBack *= 1 + opening * 0.14;
  // Squarer landscape screens (4:3 tablets, small laptops) keep the caption
  // column at a fixed width, so the payload eases back and further right.
  const squareness = aspect >= 1 ? Math.min(1, Math.max(0, (1.6 - aspect) / 0.6)) : 0;
  pullBack *= 1 + squareness * 0.2;
  // Dolly-zoom: a wider lens moves closer so the subject keeps its size.
  pullBack *= Math.tan((BASE_FOV / 2) * DEG) / Math.tan((fov / 2) * DEG);
  // Opening: a slow push toward the orbit while the headline holds.
  pullBack *= 1 - 0.035 * ease.sine(clamp01(time / 3)) * opening;
  // Phones on their side: the caption column takes a large share of the
  // screen (see captionCrowd), so after the opening the product eases back
  // and further right to keep clear of it.
  const room = crowd * range(p, 0.04, 0.14);
  pullBack *= 1 + room * 0.12;

  _dir.subVectors(pos, target);
  // Shallower side angles on portrait keep the plinth's silhouette narrow.
  _dir.x *= compactFactor(aspect);
  _dir.multiplyScalar(pullBack);
  pos.copy(target).add(_dir);

  // Off-axis framing: on wide screens the payload shifts right of the
  // caption column; on portrait it lifts above the caption at the bottom.
  const offset = trackNum(VIEW_OFFSET_KEYS, p);
  if (aspect >= 1) return { fov, offsetX: -offset * (1 + squareness * 0.75) - room * 0.05, offsetY: 0 };
  // Opening: pull the orbit (which sits right of centre in world space) into
  // frame above the headline. Stages: lift the payload above the caption
  // band. Phones keep the headline low, so the orbit can rise; tablets
  // centre the headline, so it stays nearer the middle.
  const lift = 0.15 + opening * (phone ? 0.08 : 0.02);
  return { fov, offsetX: opening * (phone ? 0.5 : 0.3), offsetY: lift };
}

const _vp = new THREE.Vector3();
const _vt = new THREE.Vector3();
const _f = new THREE.Vector3();
const _r = new THREE.Vector3();
const _u = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Camera-relative placement: the world point that appears at viewport
 * position `ndc` (−1…1, y up) at `dist` × the camera-to-target distance, for
 * the camera at progress `p`. Used for the BUILD foreground moment, so the
 * devices come toward the viewer into a composed spot on every screen shape.
 */
export function viewPoint(
  p: number,
  aspect: number,
  ndc: [number, number],
  dist: number,
  out: THREE.Vector3,
  eye?: THREE.Vector3,
  crowd = 0,
) {
  const view = journeyView(p, aspect, 99, _vp, _vt, crowd);
  const d = _vp.distanceTo(_vt) * dist;
  _f.subVectors(_vt, _vp).normalize();
  _r.crossVectors(_f, UP).normalize();
  _u.crossVectors(_r, _f);
  const ty = Math.tan((view.fov / 2) * DEG);
  const tx = ty * aspect;
  // setViewOffset(x, y) shifts the visible window inside the full frame.
  const ux = ndc[0] + 2 * view.offsetX;
  const uy = ndc[1] - 2 * view.offsetY;
  out.copy(_vp).addScaledVector(_f, d).addScaledVector(_r, ux * tx * d).addScaledVector(_u, uy * ty * d);
  if (eye) eye.copy(_vp);
  return out;
}

export const GUIDE_PATH: Vec3[] = [
  [0, 0, 0], // replaced at runtime by the opening orbit's departure point
  [2.4, 0.4, -1.4],
  [1.0, -1.45, -1.9],
  [-0.3, -1.56, -3.7],
  [-1.4, -1.56, -6.4],
  [-1.9, -1.56, -10.5],
  [-1.1, -1.56, -14.5],
  [-1.6, -1.56, -17.6],
  [-2.0, -1.56, -21.5],
  [-1.6, -1.56, -24.8],
  [-0.6, -1.56, -26.2],
  [0, -1.56, -26.4],
];

/* ------------------------------------------------------------------ */
/* Payload                                                              */
/* ------------------------------------------------------------------ */

export interface Pose {
  pos: Vec3;
  rot: Vec3;
  scale?: number;
}

export type ScreenId = "desktop" | "tablet" | "phone";

export interface ScreenSpec {
  id: ScreenId;
  texture: string;
  /** Visible screen size in world units (matches the texture aspect). */
  size: [number, number];
  radius: number;
  /** Delay inside each stage interval so the three never move as one. */
  stagger: number;
  /** IDEA: how far the scattered sketch drifts toward the viewer. */
  approach: number;
  /** S0 scattered → S1 organised → S2 designed → S3 built → S4 shipped. */
  poses: [Pose, Pose, Pose, Pose, Pose];
}

export const SCREENS: ScreenSpec[] = [
  {
    id: "desktop",
    texture: "/assets/images/journey/brookmere-desktop.webp",
    size: [1.68, 1.109],
    radius: 0.028,
    stagger: 0.08,
    approach: 0.45,
    poses: [
      { pos: [0.55, 0.6, -1.3], rot: [0.16, -0.48, 0.1] },
      { pos: [0.38, 0.11, 0], rot: [0, 0, 0] },
      { pos: [0.12, 0.28, -0.55], rot: [0, -0.06, 0] },
      { pos: [0.15, 0.36, -0.62], rot: [0, -0.1, 0] },
      { pos: [0.15, 0.36, -0.62], rot: [0, -0.1, 0] },
    ],
  },
  {
    id: "tablet",
    texture: "/assets/images/journey/brookmere-tablet.webp",
    size: [1.3, 0.862],
    radius: 0.045,
    stagger: 0.0,
    approach: 0.7,
    poses: [
      { pos: [-1.85, -0.5, 0.35], rot: [-0.22, 0.62, -0.16] },
      { pos: [-1.34, -0.02, 0], rot: [0, 0, 0] },
      { pos: [-1.5, -0.12, 0.38], rot: [0, 0.36, 0] },
      { pos: [-1.62, -0.52, 0.42], rot: [0, 0.4, 0] },
      { pos: [-1.62, -0.52, 0.42], rot: [0, 0.4, 0] },
    ],
  },
  {
    id: "phone",
    texture: "/assets/images/journey/brookmere-phone.webp",
    size: [0.5, 1.027],
    radius: 0.06,
    stagger: 0.16,
    approach: 1.1,
    poses: [
      { pos: [2.05, -0.38, 0.55], rot: [0.12, -0.72, 0.26] },
      { pos: [1.74, 0.06, 0], rot: [0, 0, 0] },
      { pos: [1.38, -0.16, 0.78], rot: [0, -0.42, 0] },
      { pos: [1.36, -0.45, 0.86], rot: [0, -0.44, 0] },
      { pos: [1.36, -0.45, 0.86], rot: [0, -0.44, 0] },
    ],
  },
];

/**
 * UI pieces that start as loose sketches, organise into their wireframe,
 * lift out as finished interface during DESIGN and seat back into the
 * screen during BUILD. `rect` is in the parent screen's UV space (origin
 * top-left), so the piece shows exactly the pixels it later covers.
 */
export interface ComponentSpec {
  screen: ScreenId;
  rect: [number, number, number, number];
  /** S0 scattered offset relative to the parent's S0 pose. */
  scatter: Pose;
  /** IDEA: how far the scattered fragment drifts toward the viewer. */
  approach: number;
  /**
   * S2 lifted offset (exploded view) relative to the seated position, along
   * the parent screen's own axes — z is straight out of the screen. Depths
   * are staggered so the pieces hang in clearly different planes.
   */
  lift: Vec3;
  /** S2 tilt: the piece peels forward off its screen rather than scaling up. */
  tilt: Vec3;
  stagger: number;
}

export const COMPONENTS: ComponentSpec[] = [
  {
    screen: "desktop",
    rect: [0.25, 0.22, 0.6, 0.515],
    scatter: { pos: [-0.9, 1.0, 1.2], rot: [0.3, 0.4, -0.2] },
    approach: 0.7,
    lift: [-0.12, 0.1, 0.62],
    tilt: [-0.08, 0.12, 0],
    stagger: 0.1,
  },
  {
    screen: "desktop",
    rect: [0.625, 0.545, 0.985, 0.975],
    scatter: { pos: [1.3, -1.25, 2.3], rot: [-0.25, -0.5, 0.18] },
    approach: 1.3,
    lift: [0.18, -0.1, 1.08],
    tilt: [0.07, -0.16, 0],
    stagger: 0.2,
  },
  {
    screen: "tablet",
    rect: [0.625, 0.205, 0.985, 0.565],
    scatter: { pos: [0.6, 1.25, 1.5], rot: [0.35, -0.3, 0.2] },
    approach: 0.9,
    lift: [0.1, 0.1, 0.9],
    tilt: [-0.07, -0.14, 0],
    stagger: 0.05,
  },
  {
    screen: "tablet",
    rect: [0.255, 0.685, 0.6, 0.995],
    scatter: { pos: [-0.75, -1.05, 0.8], rot: [-0.3, 0.45, -0.15] },
    approach: 0.6,
    lift: [-0.1, -0.1, 0.5],
    tilt: [0.08, 0.12, 0],
    stagger: 0.15,
  },
  {
    screen: "phone",
    rect: [0.04, 0.37, 0.96, 0.52],
    scatter: { pos: [-0.5, 1.05, 2.6], rot: [0.25, 0.6, 0.3] },
    approach: 1.2,
    lift: [-0.1, 0.06, 0.82],
    tilt: [-0.05, 0.18, 0],
    stagger: 0.12,
  },
  {
    screen: "phone",
    rect: [0.04, 0.535, 0.96, 0.85],
    scatter: { pos: [0.55, -1.15, 0.9], rot: [-0.2, -0.4, -0.25] },
    approach: 0.6,
    lift: [0.1, -0.08, 0.46],
    tilt: [0.06, -0.12, 0],
    stagger: 0.22,
  },
];

/** Product map sketched above the wireframes in IDEA. */
export const MAP_SPEC = {
  size: [1.7, 0.62] as [number, number],
  stagger: 0.04,
  approach: 1.2,
  poses: [
    { pos: [-0.6, 1.45, -0.9], rot: [0.25, 0.35, -0.12] },
    { pos: [0.2, 1.08, 0], rot: [0, 0, 0] },
    { pos: [0.1, 1.55, -1.1], rot: [0.1, 0, 0] },
  ] as Pose[],
};

/**
 * Portrait screens can't fit the full-width arrangement without shrinking
 * every device, so the arrangement itself narrows instead: horizontal
 * spacing (devices, plinth, cable runs, SHIP orbit) compresses while the
 * devices keep their size and simply overlap a little more in depth.
 */
export function compactFactor(aspect: number) {
  return aspect >= 1 ? 1 : Math.max(0.6, 0.35 + 0.65 * aspect);
}

/* ------------------------------------------------------------------ */
/* BUILD: the foreground moment                                         */
/* ------------------------------------------------------------------ */

export interface Placement {
  /** Where the device lands on screen (viewport NDC, y up). */
  ndc: [number, number];
  /** Distance from the camera, as a fraction of the camera-to-product distance. */
  dist: number;
  /** Extra pitch / yaw / roll on top of facing the viewer, so edges and thickness show. */
  turn: Vec3;
}

/**
 * As the tablet and phone are built they leave the platform and travel toward
 * the viewer — the phone furthest — while the display stays back on its
 * stand as the depth reference (with the threshold frame behind it). They
 * return to their docks as SHIP begins. Placements are camera-relative, so
 * the composition holds on every screen shape; foregroundNdc then moves them
 * clear of the caption column (wide) or the caption band (tall) as measured.
 */
export const FOREGROUND: Partial<Record<ScreenId, { delay: number; wide: Placement; tall: Placement }>> = {
  tablet: {
    delay: 0,
    wide: { ndc: [0.02, -0.26], dist: 0.66, turn: [-0.05, 0.24, 0.02] },
    tall: { ndc: [-0.34, 0.3], dist: 0.66, turn: [-0.04, 0.26, 0.02] },
  },
  phone: {
    delay: 0.014,
    wide: { ndc: [0.56, -0.06], dist: 0.5, turn: [-0.03, -0.3, 0.05] },
    tall: { ndc: [0.38, 0.2], dist: 0.5, turn: [-0.03, -0.28, 0.05] },
  },
};

/** How far each device has travelled toward the viewer (0 on the platform, 1 in the foreground). */
export const FOREGROUND_KEYS: [number, number][] = [
  [0, 0],
  [0.6, 0],
  [0.675, 1],
  [0.712, 1],
  [0.79, 0],
  [1, 0],
];

/** The camera these placements are composed for (mid-way through the held foreground pose). */
export const FOREGROUND_REF_P = 0.695;

export function foregroundAt(p: number, delay = 0) {
  return trackNum(FOREGROUND_KEYS, p - delay, ease.inOut);
}

export interface DeviceShape {
  w: number;
  h: number;
  depth: number;
  radius: number;
}

/** The physical body around each screen (world units). */
export function deviceShape(spec: ScreenSpec): DeviceShape {
  const [w, h] = spec.size;
  if (spec.id === "phone") return { w: w + 0.06, h: h + 0.075, depth: 0.07, radius: 0.085 };
  if (spec.id === "tablet") return { w: w + 0.09, h: h + 0.09, depth: 0.055, radius: 0.075 };
  return { w: w + 0.07, h: h + 0.07, depth: 0.05, radius: 0.04 };
}

/** Clearance between a foreground device and the caption, in NDC. */
const FG_GAP = 0.05;
const _fgEye = new THREE.Vector3();
const _fgTarget = new THREE.Vector3();
const _fgHalf: [number, number] = [0, 0];

/**
 * How much more of the screen the caption column takes than on desktop
 * layouts (0 up to a column edge at 40 % of the width, 1 from 60 %): only
 * landscape phones reach it, and journeyView makes room for the product.
 */
export function captionCrowd(area: CaptionArea) {
  return area.column ? clamp01((area.right + 0.2) / 0.4) : 0;
}

/** NDC half-size of a device held at `dist` in front of the reference camera. */
function foregroundHalf(spec: ScreenSpec, aspect: number, dist: number, crowd: number, out: [number, number]) {
  const view = journeyView(FOREGROUND_REF_P, aspect, 99, _fgEye, _fgTarget, crowd);
  const d = _fgEye.distanceTo(_fgTarget) * dist;
  const ty = Math.tan((view.fov / 2) * DEG);
  const shape = deviceShape(spec);
  out[0] = shape.w / 2 / (d * ty * aspect);
  out[1] = shape.h / 2 / (d * ty);
  return out;
}

/**
 * On-screen centre (NDC) of a device in the BUILD foreground. The composed
 * placements move together, just far enough that neither device reaches
 * into the stage caption — right of the caption column, or up from the
 * caption band but never into the header — and none is pushed off screen.
 * Portrait layouts already leave room; on wide ones it is a nudge of a few
 * dozen pixels (more on landscape phones, where the column is relatively wide).
 */
export function foregroundNdc(id: ScreenId, aspect: number, area: CaptionArea, out: [number, number]) {
  const wide = aspect >= 1;
  const crowd = captionCrowd(area);
  let shift = 0;
  let own: ScreenSpec | null = null;
  for (const spec of SCREENS) {
    const flight = FOREGROUND[spec.id];
    if (!flight) continue;
    if (spec.id === id) own = spec;
    const place = wide ? flight.wide : flight.tall;
    const [hx, hy] = foregroundHalf(spec, aspect, place.dist, crowd, _fgHalf);
    const need = area.column ? area.right + hx + FG_GAP - place.ndc[0] : area.top + hy + FG_GAP - place.ndc[1];
    shift = Math.max(shift, need);
  }
  const flight = FOREGROUND[id];
  if (!flight || !own) return out.fill(0) as [number, number];
  const place = wide ? flight.wide : flight.tall;
  const [hx, hy] = foregroundHalf(own, aspect, place.dist, crowd, _fgHalf);
  out[0] = place.ndc[0];
  out[1] = place.ndc[1];
  if (shift > 0 && area.column) out[0] += Math.max(0, Math.min(shift, 1 - FG_GAP - hx - place.ndc[0]));
  else if (shift > 0) out[1] += Math.max(0, Math.min(shift, area.ceiling - FG_GAP - hy - place.ndc[1]));
  // Short screens: stay under the header and the playback controls.
  const top = area.ceiling - FG_GAP - hy;
  if (out[1] > top) out[1] = Math.max(top, -1 + FG_GAP + hy);
  return out;
}

/* ------------------------------------------------------------------ */
/* Pose blending                                                        */
/* ------------------------------------------------------------------ */

/**
 * Eased progress inside the current stage interval for an element with a
 * given stagger. Returns the interval index and the eased fraction.
 */
export function stageLocal(s: number, stagger: number, window = 0.72): [number, number] {
  const seg = Math.min(3, Math.max(0, Math.floor(s)));
  const f = s - seg;
  const t = ease.inOut(clamp01((f - stagger) / window));
  return [seg, t];
}

/** Progress of a specific transition (e.g. 2 → 3) for a staggered element. */
export function transition(s: number, from: number, stagger: number, window = 0.72) {
  if (s <= from) return 0;
  if (s >= from + 1) return 1;
  return ease.inOut(clamp01((s - from - stagger) / window));
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

export function applyPose(obj: THREE.Object3D, a: Pose, b: Pose, t: number) {
  _a.set(...a.pos);
  _b.set(...b.pos);
  obj.position.lerpVectors(_a, _b, t);
  obj.rotation.set(
    a.rot[0] + (b.rot[0] - a.rot[0]) * t,
    a.rot[1] + (b.rot[1] - a.rot[1]) * t,
    a.rot[2] + (b.rot[2] - a.rot[2]) * t,
  );
  const sa = a.scale ?? 1;
  const sb = b.scale ?? 1;
  obj.scale.setScalar(sa + (sb - sa) * t);
}
