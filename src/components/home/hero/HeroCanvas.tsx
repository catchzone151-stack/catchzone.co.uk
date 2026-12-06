"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSiteTheme } from "@/lib/theme/useSiteTheme";
import { HeroScene, createMotion, layoutFor, type HeroLayout, type HeroMotion } from "./HeroScene";
import { HERO_DARK, HERO_LIGHT } from "./palette";

declare global {
  interface Window {
    /** QA/poster capture only: freeze the hero at a still ("start" | "settled"). */
    __CZ_HERO_STILL__?: "start" | "settled";
  }
}

interface HeroCanvasProps {
  /** id of the hero <section>; its scroll range drives the handoff. */
  sectionId: string;
  quality: "high" | "balanced";
  onReady: () => void;
  onFail: () => void;
}

/**
 * The enhanced hero: one WebGL canvas, rendered on demand. It mounts after
 * the poster has painted, plays one entrance, then only renders when the
 * scroll position or pointer changes. It stops entirely off screen.
 */
export default function HeroCanvas({ sectionId, quality, onReady, onFail }: HeroCanvasProps) {
  const theme = useSiteTheme();
  const palette = theme === "light" ? HERO_LIGHT : HERO_DARK;
  const motion = useMemo<HeroMotion>(createMotion, []);
  const invalidateRef = useRef<() => void>(() => {});
  const [layout, setLayout] = useState<HeroLayout>(() => layoutFor(window.innerWidth, window.innerHeight));
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const onResize = () => setLayout(layoutFor(window.innerWidth, window.innerHeight));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Stop rendering once the hero has scrolled away.
  useEffect(() => {
    const section = document.getElementById(sectionId);
    if (!section) return;
    const io = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting), { rootMargin: "120px 0px" });
    io.observe(section);
    return () => io.disconnect();
  }, [sectionId]);

  useEffect(() => {
    if (visible) invalidateRef.current();
  }, [visible, palette, layout]);

  // Gentle pointer parallax (fine pointers only).
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      motion.tpx = (e.clientX / window.innerWidth) * 2 - 1;
      motion.tpy = (e.clientY / window.innerHeight) * 2 - 1;
      invalidateRef.current();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [motion]);

  // One entrance, then scroll owns the scene.
  useEffect(() => {
    if (!ready) return;
    const invalidate = () => invalidateRef.current();
    const still = window.__CZ_HERO_STILL__;
    if (still) {
      const v = still === "settled" ? 1 : 0;
      Object.assign(motion, { advance: v, screen: v, card1: v, card2: v });
      invalidate();
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    const section = document.getElementById(sectionId);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.1, onUpdate: invalidate });
      tl.to(motion, { advance: 1, duration: 1.25, ease: "power3.out" }, 0)
        .to(motion, { screen: 1, duration: 0.45, ease: "power1.inOut" }, 1.3)
        .to(motion, { card1: 1, duration: 0.95, ease: "none" }, 1.55)
        .to(motion, { card2: 1, duration: 0.95, ease: "none" }, 1.95);
      if (section) {
        gsap.to(motion, {
          scroll: 1,
          ease: "none",
          onUpdate: invalidate,
          scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.7 },
        });
      }
    });
    return () => ctx.revert();
  }, [ready, motion, sectionId]);

  return (
    <Canvas
      className="cz-hero__canvas"
      frameloop={visible ? "demand" : "never"}
      shadows="variance"
      dpr={quality === "high" ? [1, 1.75] : [1, 1.4]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      camera={{ fov: 30, near: 0.1, far: 80, position: [-1.75, 0.55, 7.4] }}
      onCreated={({ gl, invalidate }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        invalidateRef.current = invalidate;
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onFail();
        });
      }}
      aria-hidden="true"
    >
      <HeroScene
        palette={palette}
        layout={layout}
        motion={motion}
        onReady={() => {
          setReady(true);
          onReady();
        }}
      />
    </Canvas>
  );
}
