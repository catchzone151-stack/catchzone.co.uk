"use client";

import { useId } from "react";

/**
 * The CatchZone Connect core — an original instrument-style mark: a machined
 * titanium bezel, a graphite face with radial markings, and four rings that
 * turn independently — an outer orbit with a green node, a segmented ring
 * (clockwise), a fine dotted track and inner arcs (counter-clockwise) —
 * around a small luminous core.
 *
 * Pure SVG + CSS (see `.cz-core` in globals.css): no WebGL, no images. The
 * rings stop under prefers-reduced-motion. `state` only changes emphasis —
 * it never suggests the concierge is "thinking".
 */

export type CoreState = "rest" | "hover" | "active";

const CX = 60;

/** Radial markings: a fine tick every 5°, a major mark every 30°. */
const TICKS = Array.from({ length: 72 }, (_, i) => {
  const angle = (i * 5 * Math.PI) / 180;
  const major = i % 6 === 0;
  const r1 = major ? 41.5 : 44;
  const r2 = 46.5;
  return {
    major,
    x1: +(CX + r1 * Math.sin(angle)).toFixed(2),
    y1: +(CX - r1 * Math.cos(angle)).toFixed(2),
    x2: +(CX + r2 * Math.sin(angle)).toFixed(2),
    y2: +(CX - r2 * Math.cos(angle)).toFixed(2),
  };
});

const circumference = (r: number) => 2 * Math.PI * r;
const SEG_R = 37.5;
const SEG_GAP = 4.2;
const SEG_DASH = circumference(SEG_R) / 8 - SEG_GAP;
const ARC_R = 29;
const ARC_DASH = circumference(ARC_R) / 3 - 16;

export function ConnectCore({
  state = "rest",
  className,
  ack = 0,
}: {
  state?: CoreState;
  className?: string;
  /** Increment to play a single acknowledgement ring (e.g. a recommendation was made). */
  ack?: number;
}) {
  const uid = useId().replace(/:/g, "");
  const id = (name: string) => `cz-${name}-${uid}`;

  return (
    <svg viewBox="0 0 120 120" className={`cz-core ${className ?? ""}`} data-state={state} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id("bezel")} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" style={{ stopColor: "var(--cz-metal-hi)" }} />
          <stop offset="0.38" style={{ stopColor: "var(--cz-metal-mid)" }} />
          <stop offset="0.62" style={{ stopColor: "var(--cz-metal-lo)" }} />
          <stop offset="1" style={{ stopColor: "var(--cz-metal-mid)" }} />
        </linearGradient>
        <radialGradient id={id("face")} cx="0.5" cy="0.42" r="0.6">
          <stop offset="0" style={{ stopColor: "var(--cz-face-hi)" }} />
          <stop offset="1" style={{ stopColor: "var(--cz-face-lo)" }} />
        </radialGradient>
        <radialGradient id={id("plate")} cx="0.45" cy="0.35" r="0.7">
          <stop offset="0" style={{ stopColor: "var(--cz-plate-hi)" }} />
          <stop offset="1" style={{ stopColor: "var(--cz-plate-lo)" }} />
        </radialGradient>
        <radialGradient id={id("glow")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.32" style={{ stopColor: "rgb(var(--cz-glow-rgb))" }} />
          <stop offset="1" style={{ stopColor: "rgb(var(--cz-glow-rgb))", stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id={id("halo")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.55" style={{ stopColor: "rgb(var(--cz-glow-rgb))", stopOpacity: 0.16 }} />
          <stop offset="1" style={{ stopColor: "rgb(var(--cz-glow-rgb))", stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id={id("spec")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={id("clip")}>
          <circle cx={CX} cy={CX} r="54" />
        </clipPath>
      </defs>

      {/* ambient halo — restrained, no bloom */}
      <circle className="cz-halo" cx={CX} cy={CX} r="60" fill={`url(#${id("halo")})`} />

      {/* machined bezel with bevel highlights */}
      <circle cx={CX} cy={CX} r="54" fill={`url(#${id("bezel")})`} />
      <circle cx={CX} cy={CX} r="53.4" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="0.6" />
      <circle cx={CX} cy={CX} r="49.6" fill="none" stroke="#000000" strokeOpacity="0.55" strokeWidth="1.2" />
      <circle cx={CX} cy={CX} r="49" fill={`url(#${id("face")})`} />

      {/* radial markings */}
      <g className="cz-ticks">
        {TICKS.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            strokeWidth={t.major ? 1.1 : 0.5}
            className={t.major ? "cz-tick-major" : "cz-tick"}
          />
        ))}
      </g>

      {/* outer segmented ring — clockwise */}
      <circle
        className="cz-ring cz-spin"
        cx={CX}
        cy={CX}
        r={SEG_R}
        fill="none"
        strokeWidth="3"
        strokeDasharray={`${SEG_DASH.toFixed(2)} ${SEG_GAP}`}
      />
      {/* scan arc — appears on hover / when open */}
      <circle
        className="cz-scan cz-spin-fast"
        cx={CX}
        cy={CX}
        r="41.2"
        fill="none"
        strokeWidth="0.9"
        strokeDasharray={`18 ${(circumference(41.2) - 18).toFixed(2)}`}
        strokeLinecap="round"
      />
      <circle cx={CX} cy={CX} r="33" fill="none" className="cz-hair" strokeWidth="0.5" />

      {/* inner arcs — counter-clockwise */}
      <circle
        className="cz-ring-inner cz-spin-rev"
        cx={CX}
        cy={CX}
        r={ARC_R}
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeDasharray={`${ARC_DASH.toFixed(2)} 16`}
      />

      {/* fine dotted track — its own, quicker rotation */}
      <circle
        className="cz-dots cz-spin-mid"
        cx={CX}
        cy={CX}
        r="25.6"
        fill="none"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeDasharray={`0.1 ${(circumference(25.6) / 36 - 0.1).toFixed(3)}`}
      />

      {/* instrument plate */}
      <circle cx={CX} cy={CX} r="22.5" fill={`url(#${id("plate")})`} />
      <circle cx={CX} cy={CX} r="22.5" fill="none" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="0.5" />
      <g className="cz-hair" strokeWidth="0.5">
        <line x1={CX} y1="40.5" x2={CX} y2="45" />
        <line x1={CX} y1="75" x2={CX} y2="79.5" />
        <line x1="40.5" y1={CX} x2="45" y2={CX} />
        <line x1="75" y1={CX} x2="79.5" y2={CX} />
      </g>

      {/* luminous core */}
      <circle className="cz-pulse" cx={CX} cy={CX} r="11" fill={`url(#${id("glow")})`} />
      <circle cx={CX} cy={CX} r="2.6" fill="#ffffff" />

      {/* outer orbit — a short green arc and node travelling just outside the bezel */}
      <g className="cz-spin-orbit">
        <circle cx={CX} cy={CX} r="57.6" fill="none" className="cz-orbit-track" strokeWidth="0.5" />
        <circle
          cx={CX}
          cy={CX}
          r="57.6"
          fill="none"
          className="cz-orbit-arc"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeDasharray={`20 ${(circumference(57.6) - 20).toFixed(2)}`}
        />
        <circle cx={CX} cy={CX - 57.6} r="1.7" className="cz-orbit-node" />
      </g>

      {ack > 0 && (
        <circle key={ack} className="cz-ack" cx={CX} cy={CX} r={SEG_R} fill="none" strokeWidth="1.4" />
      )}

      {/* specular sweep across the bezel */}
      <g clipPath={`url(#${id("clip")})`}>
        <ellipse cx="44" cy="22" rx="38" ry="15" transform="rotate(-24 44 22)" fill={`url(#${id("spec")})`} />
      </g>
    </svg>
  );
}
