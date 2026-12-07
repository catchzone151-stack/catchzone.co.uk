"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { animate, useMotionValue, type MotionValue } from "motion/react";
import { JOURNEY_DURATION, progressAtTime } from "@/lib/three/journeyPlayback";

export type PlaybackStatus = "waiting" | "playing" | "paused" | "complete";

export interface JourneyPlayback {
  /** Seconds of playback. Keeps counting through the final hold (idle motion) and freezes while paused or off screen. */
  time: MotionValue<number>;
  /** The one journey progress value (0 → 1) read by the WebGL scene and the DOM captions. */
  progress: MotionValue<number>;
  /** Opacity of the brief cross-fade used by Replay. */
  curtain: MotionValue<number>;
  status: PlaybackStatus;
  /** Pause / resume (also stops the idle motion of the final hold). */
  toggle: () => void;
  replay: () => void;
  /** Called once by the canvas when its textures are loaded and shaders compiled. */
  markReady: () => void;
  /** The canvas registers how to request a WebGL frame (R3F `invalidate`). */
  setRenderer: (render: (() => void) | null) => void;
}

/** Longest step the clock takes in one frame: a hitch (shader compile, GC) slows the sequence instead of skipping it. */
const MAX_STEP = 0.1;
/** The final hold only animates gentle idle motion, so it renders at ~30 fps instead of every display frame. */
const HOLD_FRAME = 1 / 30;

/**
 * Where playback was when the homepage last unmounted. Coming back through
 * client-side navigation resumes there (usually the finished ecosystem)
 * instead of replaying the whole sequence; a full page load starts afresh.
 * Only ever written on the client, in an effect cleanup.
 */
let resumeTime = 0;

/**
 * Time-based playback for the homepage journey. A single requestAnimationFrame
 * loop owns the clock: it advances `time`, maps it to `progress` (see
 * journeyPlayback.ts) and asks the on-demand canvas for a frame. It only runs
 * while the scene is ready, the hero is on screen, the tab is visible and the
 * visitor has not paused it — otherwise the clock simply stops, so leaving
 * and returning resumes exactly where it was. Theme changes and resizes never
 * touch it, so they cannot restart the sequence.
 */
export function useJourneyPlayback({ enabled, active }: { enabled: boolean; active: boolean }): JourneyPlayback {
  const [startAt] = useState(() => resumeTime);
  const time = useMotionValue(startAt);
  const progress = useMotionValue(progressAtTime(Math.min(startAt, JOURNEY_DURATION)));
  const curtain = useMotionValue(0);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [complete, setComplete] = useState(startAt >= JOURNEY_DURATION);
  const completeRef = useRef(startAt >= JOURNEY_DURATION);
  const replaying = useRef(false);
  const render = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      resumeTime = time.get();
    },
    [time],
  );

  const running = enabled && ready && active && !paused;

  useEffect(() => {
    if (!running) return;
    let last = -1;
    let sinceFrame = HOLD_FRAME;
    let id = 0;
    const loop = (now: number) => {
      const dt = last < 0 ? 0 : Math.min(MAX_STEP, Math.max(0, (now - last) / 1000));
      last = now;
      const t = time.get() + dt;
      time.set(t);
      const p = progressAtTime(Math.min(t, JOURNEY_DURATION));
      if (p !== progress.get()) progress.set(p);
      if (t >= JOURNEY_DURATION && !completeRef.current) {
        completeRef.current = true;
        setComplete(true);
      }
      sinceFrame += dt;
      const holding = t > JOURNEY_DURATION + 0.4;
      if (!holding || sinceFrame >= HOLD_FRAME - 0.004) {
        sinceFrame = 0;
        render.current?.();
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [running, time, progress]);

  const markReady = useCallback(() => setReady(true), []);
  const setRenderer = useCallback((fn: (() => void) | null) => {
    render.current = fn;
  }, []);
  const toggle = useCallback(() => setPaused((v) => !v), []);

  const replay = useCallback(() => {
    if (replaying.current) return;
    replaying.current = true;
    animate(curtain, 1, { duration: 0.28, ease: "easeIn" }).then(() => {
      time.set(0);
      progress.set(0);
      completeRef.current = false;
      setComplete(false);
      setPaused(false);
      render.current?.();
      animate(curtain, 0, { duration: 0.5, ease: "easeOut", delay: 0.06 }).then(() => {
        replaying.current = false;
      });
    });
  }, [curtain, time, progress]);

  const status: PlaybackStatus = !ready ? "waiting" : paused ? "paused" : complete ? "complete" : "playing";

  return { time, progress, curtain, status, toggle, replay, markReady, setRenderer };
}
