/**
 * Automatic playback for the homepage IDEA → DESIGN → BUILD → SHIP journey.
 *
 * The scene and its captions are still pure functions of one progress value
 * `p` (0 → 1, see journeyTimeline.ts and journeyBeats.ts). Only the source
 * of `p` changed: instead of the scroll position, a clock that plays the
 * sequence by itself inside the opening viewport. TIME_KEYS re-times the
 * original choreography to the approved ~18 s sequence:
 *
 *    0 –  3 s  opening: headline, buttons, the light draws the orbit
 *    3 –  6 s  IDEA:    the light leaves the orbit, fragments drift forward
 *    6 – 10 s  DESIGN:  wireframes become interface, components lift out
 *   10 – 14 s  BUILD:   devices assemble and come toward the viewer
 *   14 – 18 s  SHIP:    devices return to the platform, the orbit re-forms
 *   18 s →     final hold (subtle idle motion, no restart)
 *
 * Kept free of three.js so the DOM layer can import it without pulling the
 * renderer into the homepage's first-load bundle.
 */

/** Seconds from the start of playback to the completed ecosystem. */
export const JOURNEY_DURATION = 18;

/** [seconds, progress] keys. Between keys the speed changes smoothly. */
export const TIME_KEYS: [number, number][] = [
  [0, 0],
  [3.0, 0], // opening: p holds while the light draws the orbit
  [3.6, 0.055], // headline transitions out, the light departs
  [4.6, 0.17], // the camera arrives in the IDEA space
  [5.95, 0.29], // IDEA: fragments approach, then organise into wireframes
  [6.6, 0.37], // through the first threshold into DESIGN
  [9.6, 0.505], // DESIGN: wireframes → interface, components lift forward
  [10.2, 0.575], // on to BUILD
  [13.6, 0.71], // BUILD: devices assemble and travel toward the viewer
  [14.15, 0.75],
  [16.0, 0.87], // SHIP: back onto the platform, connections, orbit sweep
  [18.0, 1.0], // settle into the final ecosystem, coming to rest
];

/** Opening beats, in seconds of playback (before `p` starts to move). */
export const OPENING = {
  /** The light fades in at the start of the orbit's arc… */
  nodeIn: [0.1, 0.6] as const,
  /** …draws the orbit as it travels once around it… */
  draw: [0.2, 2.35] as const,
  /** …then glides into the gap it later departs from. */
  settle: [2.35, 2.9] as const,
};

/* Monotone cubic (Fritsch–Carlson) through TIME_KEYS: no overshoot, never
 * runs backwards, and starts/ends at rest so the sequence eases in and out
 * without adding a second easing on top of the scene's own keyframes. */
const XS = TIME_KEYS.map((k) => k[0]);
const YS = TIME_KEYS.map((k) => k[1]);
const TANGENTS = (() => {
  const n = XS.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i += 1) d.push((YS[i + 1]! - YS[i]!) / (XS[i + 1]! - XS[i]!));
  const m: number[] = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i += 1) m[i] = d[i - 1]! * d[i]! <= 0 ? 0 : (d[i - 1]! + d[i]!) / 2;
  for (let i = 0; i < n - 1; i += 1) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i]! / d[i]!;
    const b = m[i + 1]! / d[i]!;
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      m[i] = k * a * d[i]!;
      m[i + 1] = k * b * d[i]!;
    }
  }
  return m;
})();

/** Journey progress (0 → 1) at `t` seconds of playback. */
export function progressAtTime(t: number) {
  const n = XS.length;
  if (t <= XS[0]!) return YS[0]!;
  if (t >= XS[n - 1]!) return YS[n - 1]!;
  let i = 0;
  while (t > XS[i + 1]!) i += 1;
  const h = XS[i + 1]! - XS[i]!;
  const s = (t - XS[i]!) / h;
  const s2 = s * s;
  const s3 = s2 * s;
  const v =
    (2 * s3 - 3 * s2 + 1) * YS[i]! +
    (s3 - 2 * s2 + s) * h * TANGENTS[i]! +
    (-2 * s3 + 3 * s2) * YS[i + 1]! +
    (s3 - s2) * h * TANGENTS[i + 1]!;
  return Math.min(1, Math.max(0, v));
}

/** Playback time (s) at which the journey first reaches progress `p`. */
export function timeAtProgress(p: number) {
  if (p <= 0) return 0;
  if (p >= 1) return JOURNEY_DURATION;
  let lo = 0;
  let hi = JOURNEY_DURATION;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (progressAtTime(mid) < p) lo = mid;
    else hi = mid;
  }
  return hi;
}
