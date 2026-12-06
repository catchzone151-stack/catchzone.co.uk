import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Procedural portal set into a wall: the wall face, a bevelled titanium
 * frame, a short metal lip and a recessed tunnel. Every part is built from
 * rounded-rectangle loops with the same number of points, so a narrow and a
 * wide version share one topology and can morph (the portal widens on
 * scroll without rebuilding geometry or distorting the frame's thickness).
 */

export interface PortalSpec {
  width: number;
  height: number;
  radius: number;
  frameWidth: number;
  frameDepth: number;
  bevel: number;
  lipDepth: number;
  tunnelDepth: number;
  wallWidth: number;
  wallHeight: number;
}

const CORNER_SEGMENTS = 14;

/** Rounded rectangle centred on the origin, counter-clockwise, starting at the right edge. */
function roundedRectLoop(w: number, h: number, r: number): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  const hw = w / 2;
  const hh = h / 2;
  const rr = Math.min(r, hw, hh);
  const corners: [number, number, number][] = [
    [hw - rr, hh - rr, 0],
    [-hw + rr, hh - rr, Math.PI / 2],
    [-hw + rr, -hh + rr, Math.PI],
    [hw - rr, -hh + rr, (3 * Math.PI) / 2],
  ];
  for (const [cx, cy, start] of corners) {
    for (let i = 0; i <= CORNER_SEGMENTS; i++) {
      const a = start + (i / CORNER_SEGMENTS) * (Math.PI / 2);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr));
    }
  }
  return pts;
}

/** The hole outline grown outward by `d` (same point count as the hole itself). */
function offsetLoop(spec: PortalSpec, d: number) {
  return roundedRectLoop(spec.width + 2 * d, spec.height + 2 * d, spec.radius + d);
}

type Ring = { loop: THREE.Vector2[]; z: number };

/** Quad strip joining consecutive rings (all with the same point count). */
function strip(rings: Ring[], flip = false): THREE.BufferGeometry {
  const n = rings[0]?.loop.length ?? 0;
  const positions: number[] = [];
  const index: number[] = [];
  for (const ring of rings) for (const p of ring.loop) positions.push(p.x, p.y, ring.z);
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < n; i++) {
      const a = r * n + i;
      const b = r * n + ((i + 1) % n);
      const c = (r + 1) * n + i;
      const d = (r + 1) * n + ((i + 1) % n);
      if (flip) index.push(a, b, c, b, d, c);
      else index.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  // Planar UVs (for the wall's plaster grain) and a depth shade per ring
  // (the tunnel darkens as it recedes, like light falling off down a shaft).
  const uvs: number[] = [];
  const colors: number[] = [];
  const zs = rings.map((r) => r.z);
  const zMin = Math.min(...zs);
  const zMax = Math.max(...zs);
  for (const ring of rings) {
    const t = zMax === zMin ? 1 : (ring.z - zMin) / (zMax - zMin);
    const shade = 0.08 + 0.92 * Math.pow(t, 1.6);
    for (const p of ring.loop) {
      uvs.push(p.x / 4, p.y / 4);
      colors.push(shade, shade, shade);
    }
  }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export interface PortalParts {
  wall: THREE.BufferGeometry;
  frame: THREE.BufferGeometry;
  lip: THREE.BufferGeometry;
  tunnel: THREE.BufferGeometry;
}

export function buildPortalParts(spec: PortalSpec): PortalParts {
  const { frameWidth: F, frameDepth: FD, bevel: b, lipDepth, tunnelDepth } = spec;
  const outer = roundedRectLoop(spec.wallWidth, spec.wallHeight, Math.min(spec.wallWidth, spec.wallHeight) * 0.45);

  const wall = strip([
    { loop: offsetLoop(spec, F), z: 0 },
    { loop: outer, z: 0 },
  ]);

  // Frame: outer side, outer bevel, front face, inner bevel. Built as separate
  // strips so the edges between them stay crisp (machined, not pillowy).
  const frame = mergeGeometries([
    strip([
      { loop: offsetLoop(spec, F), z: 0 },
      { loop: offsetLoop(spec, F), z: FD - b },
    ], true),
    strip([
      { loop: offsetLoop(spec, F), z: FD - b },
      { loop: offsetLoop(spec, F - b * 0.29), z: FD - b * 0.29 },
      { loop: offsetLoop(spec, F - b), z: FD },
    ], true),
    strip([
      { loop: offsetLoop(spec, F - b), z: FD },
      { loop: offsetLoop(spec, b), z: FD },
    ], true),
    strip([
      { loop: offsetLoop(spec, b), z: FD },
      { loop: offsetLoop(spec, b * 0.29), z: FD - b * 0.29 },
      { loop: offsetLoop(spec, 0), z: FD - b },
    ], true),
  ])!;

  const lip = strip([
    { loop: offsetLoop(spec, 0), z: FD - b },
    { loop: offsetLoop(spec, 0), z: -lipDepth },
  ], true);

  const tunnelRings: Ring[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    tunnelRings.push({ loop: offsetLoop(spec, -0.02 * t), z: -lipDepth - (tunnelDepth - lipDepth) * t });
  }
  const tunnel = strip(tunnelRings, true);

  return { wall, frame, lip, tunnel };
}

/** Narrow geometry with the wide version attached as morph target 0. */
export function buildMorphingPortal(narrow: PortalSpec, wide: PortalSpec): PortalParts {
  const a = buildPortalParts(narrow);
  const b = buildPortalParts(wide);
  (Object.keys(a) as (keyof PortalParts)[]).forEach((key) => {
    a[key].morphAttributes.position = [b[key].getAttribute("position")];
    a[key].morphAttributes.normal = [b[key].getAttribute("normal")];
  });
  return a;
}

/** Rounded-rectangle outline centred on the origin. */
export function roundedShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(hw, hh - r);
  shape.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-hw + r, hh);
  shape.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-hw, -hh + r);
  shape.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

/** Flat rounded-rectangle with 0..1 UVs (screens, glass layers, card faces). */
export function roundedPlane(w: number, h: number, r: number): THREE.ShapeGeometry {
  const g = new THREE.ShapeGeometry(roundedShape(w, h, r), 16);
  const pos = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  }
  uv.needsUpdate = true;
  return g;
}

/** Bevelled slab (phone body, cards, panels), centred on z = 0. */
export function roundedSlab(w: number, h: number, r: number, depth: number, bevel: number, bevelSegments = 4): THREE.ExtrudeGeometry {
  const g = new THREE.ExtrudeGeometry(roundedShape(w - bevel * 2, h - bevel * 2, Math.max(0.001, r - bevel)), {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments,
    curveSegments: 18,
  });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}
