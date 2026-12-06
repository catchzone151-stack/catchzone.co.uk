"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { usePerformanceTier } from "@/lib/performance/usePerformanceTier";
import { resolveUiFont } from "./uiTextures";

const HeroCanvas = dynamic(() => import("./HeroCanvas"), { ssr: false });

type StageState = "poster" | "loading" | "live";

/**
 * The hero's visual layer. The poster (a still render of the same scene)
 * paints first; the WebGL scene loads after the page is idle and fades in
 * over it. Reduced motion, no WebGL, low-power devices or a lost context
 * keep the poster.
 */
export function HeroStage({ sectionId }: { sectionId: string }) {
  const tier = usePerformanceTier();
  const [state, setState] = useState<StageState>("poster");
  const [failed, setFailed] = useState(false);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (tier === "safe" || failed) return;
    let cancelled = false;
    const start = () => {
      document.fonts.ready.then(() => {
        if (cancelled) return;
        resolveUiFont();
        setArmed(true);
        setState("loading");
      });
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(start, { timeout: 1200 });
    else setTimeout(start, 300);
    return () => {
      cancelled = true;
    };
  }, [tier, failed]);

  const showCanvas = armed && !failed && tier !== "safe";

  return (
    <div className="cz-hero__stage" data-state={showCanvas ? state : "poster"} aria-hidden="true">
      <div className="cz-hero__poster" />
      {showCanvas ? (
        <HeroCanvas
          sectionId={sectionId}
          quality={tier === "high" ? "high" : "balanced"}
          onReady={() => setState("live")}
          onFail={() => {
            setFailed(true);
            setState("poster");
          }}
        />
      ) : null}
      <div className="cz-hero__shade" />
    </div>
  );
}
