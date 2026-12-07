"use client";

import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  motion,
  useInView,
  useMotionValueEvent,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useIntro } from "@/lib/intro/IntroContext";
import { useDocumentVisible } from "@/hooks/useDocumentVisible";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { MagneticLink } from "@/components/ui/MagneticLink";
import { beats } from "@/lib/three/journeyBeats";
import { OPEN_AREA, type CaptionArea } from "@/lib/three/journeyCaption";
import { useJourneyPlayback, type JourneyPlayback } from "@/components/sections/useJourneyPlayback";

const JourneyCanvas = dynamic(() => import("@/components/canvas/JourneyCanvas"), {
  ssr: false,
});

type Beat = readonly [number, number, number, number];

interface Stage {
  label: string;
  heading: string;
  body: string;
  beat: Beat;
  link?: { href: string; label: string };
}

const STAGES: Stage[] = [
  {
    label: "Idea",
    heading: "It starts as a rough idea.",
    body: "We map who it's for, what it needs to do and how the pieces fit together, before anything is built.",
    beat: beats.idea,
  },
  {
    label: "Design",
    heading: "The structure becomes an interface.",
    body: "Wireframes turn into a clear, considered interface, designed for every screen it will live on.",
    beat: beats.design,
  },
  {
    label: "Build",
    heading: "The interface becomes working software.",
    body: "Engineered for phone, tablet and web, with the backend and data that run it.",
    beat: beats.build,
  },
  {
    label: "Ship",
    heading: "Then it ships, connected and live.",
    body: "Launched, monitored and ready to grow. Shown here: Brookmere Academy.",
    beat: beats.ship,
    link: { href: "/work/brookmere-academy", label: "View the project" },
  },
];

/** The original primary calls to action. */
function HeroActions() {
  return (
    <>
      <MagneticLink
        href="/start-a-project"
        className="rounded-full bg-ink px-7 py-3.5 text-sm font-semibold text-void transition-colors hover:bg-accent-cyan"
      >
        Start a Project
      </MagneticLink>
      <Link
        href="/services"
        className="group flex items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-accent-cyan"
      >
        Explore Capabilities
        <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
          →
        </span>
      </Link>
    </>
  );
}

function HeroCopy({ actionsInert = false }: { actionsInert?: boolean }) {
  return (
    <>
      <p className="mono text-xs uppercase tracking-[0.3em] text-accent-cyan">
        Digital Product &amp; Engineering Studio
      </p>
      <h1 className="mt-6 max-w-4xl font-display text-4xl font-bold leading-[1.02] text-ink sm:text-6xl md:text-7xl lg:text-[5.25rem] lg:leading-[0.98] [@media(max-height:500px)]:mt-3 [@media(max-height:500px)]:max-w-2xl [@media(max-height:500px)]:text-4xl">
        We build digital products that move your business forward.
      </h1>
      <div className="mt-8 flex flex-col items-start gap-6 sm:flex-row sm:items-end sm:justify-between lg:max-w-4xl [@media(max-height:500px)]:mt-5">
        <p className="max-w-md text-base leading-relaxed text-ink-muted md:text-lg">
          Apps. Web platforms. Business systems. Complete digital ecosystems —
          designed and engineered as one connected build.
        </p>
        <div className="flex flex-wrap items-center gap-4" inert={actionsInert || undefined}>
          <HeroActions />
        </div>
      </div>
    </>
  );
}

function StageLabel({ index, label }: { index: number; label: string }) {
  return (
    <p className="mono flex items-center gap-3 text-xs uppercase tracking-[0.3em] text-accent-cyan">
      <span className="text-ink-faint">0{index + 1}</span>
      <span aria-hidden="true" className="h-px w-8 bg-accent-cyan/40" />
      {label}
    </p>
  );
}

/**
 * True while an animated layer is visible enough to interact with. Changes
 * only when the threshold is crossed, so it never re-renders per frame.
 * Hidden layers stay in the accessibility tree (the copy is real content);
 * only their links leave the tab order and stop taking pointer events.
 */
function useShown(opacity: MotionValue<number>, threshold = 0.02) {
  const [shown, setShown] = useState(() => opacity.get() >= threshold);
  useMotionValueEvent(opacity, "change", (o) => {
    const next = o >= threshold;
    setShown((prev) => (prev === next ? prev : next));
  });
  return shown;
}

function StageCaption({ stage, index, progress }: { stage: Stage; index: number; progress: MotionValue<number> }) {
  const [a, b, c, d] = stage.beat;
  const opacity = useTransform(progress, [a, b, c, d], [0, 1, 1, 0]);
  const y = useTransform(progress, [a, b, c, d], [30, 0, 0, -30]);
  const shown = useShown(opacity);
  const isFinal = index === STAGES.length - 1;
  // The held SHIP caption is joined by the original calls to action.
  const actionsOpacity = useTransform(progress, [beats.final[0], beats.final[1]], [0, 1]);
  const actionsY = useTransform(progress, [beats.final[0], beats.final[1]], [14, 0]);
  const actionsShown = useShown(actionsOpacity, 0.5);

  return (
    <div
      // A column beside the scene on wide screens, a band along the bottom
      // otherwise. On phones the final caption sits a little higher, so its
      // calls to action clear the assistant launcher in the bottom-right
      // corner. Short landscape screens (phones on their side) always use the
      // column, centred below the fixed header with compact type, like the
      // hero headline there. The scene reads this layout (see the caption
      // measurement in CinematicJourney) to keep its devices clear of it.
      className={`pointer-events-none absolute inset-x-0 bottom-0 ${isFinal ? "pb-20" : "pb-10"} sm:pb-14 md:landscape:bottom-auto md:landscape:top-1/2 md:landscape:-translate-y-1/2 md:landscape:pb-0 landscape:[@media(max-height:500px)]:bottom-auto landscape:[@media(max-height:500px)]:top-[calc(50%+2.5rem)] landscape:[@media(max-height:500px)]:-translate-y-1/2 landscape:[@media(max-height:500px)]:pb-0`}
      data-journey-caption={stage.label.toLowerCase()}
    >
      <motion.div
        className="shell"
        style={{ opacity, y }}
        data-journey-stage={stage.label.toLowerCase()}
        data-shown={shown ? "true" : "false"}
      >
        <div
          className="max-w-sm md:max-w-md md:landscape:max-w-[21rem] xl:landscape:max-w-md landscape:[@media(max-height:500px)]:max-w-[21rem]"
          data-journey-column=""
        >
          <StageLabel index={index} label={stage.label} />
          <h2 className="mt-5 font-display text-3xl font-bold leading-[1.05] text-ink md:text-4xl xl:text-5xl [@media(max-height:500px)]:mt-3 [@media(max-height:500px)]:text-2xl">
            {stage.heading}
          </h2>
          <p className="mt-5 text-base leading-relaxed text-ink-muted [@media(max-height:500px)]:mt-3 [@media(max-height:500px)]:text-sm">
            {stage.body}
          </p>
          {stage.link && (
            <Link
              href={stage.link.href}
              inert={!shown || undefined}
              className={`mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent-cyan [@media(max-height:500px)]:mt-3 ${shown ? "pointer-events-auto" : ""}`}
            >
              {stage.link.label}
              <span aria-hidden="true">→</span>
            </Link>
          )}
          {isFinal && (
            <motion.div
              className={`mt-7 flex flex-wrap items-center gap-4 [@media(max-height:500px)]:mt-4 ${actionsShown ? "pointer-events-auto" : ""}`}
              style={{ opacity: actionsOpacity, y: actionsY }}
              inert={!actionsShown || undefined}
              data-journey-actions=""
            >
              <HeroActions />
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function PauseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3" fill="currentColor">
      <rect x="2.25" y="1.5" width="2.5" height="9" rx="0.6" />
      <rect x="7.25" y="1.5" width="2.5" height="9" rx="0.6" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3" fill="currentColor">
      <path d="M3 1.6v8.8a.6.6 0 0 0 .9.52l7.3-4.4a.6.6 0 0 0 0-1.04L3.9 1.08A.6.6 0 0 0 3 1.6Z" />
    </svg>
  );
}

function ReplayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.2 6a3.8 3.8 0 1 0 1.15-2.72" />
      <path d="M2 1.6v2.3h2.3" />
    </svg>
  );
}

/**
 * Discreet playback controls. Wide landscape screens show them as quiet mono
 * text beside the stage rail; other layouts get two small round buttons in
 * the style of the header's menu button. Only one set is ever displayed.
 */
function PlaybackControls({ playback, variant }: { playback: JourneyPlayback; variant: "rail" | "compact" }) {
  const { status, toggle, replay } = playback;
  const paused = status === "paused";
  const toggleLabel = paused ? "Play animation" : "Pause animation";

  if (variant === "rail") {
    const text = "mono flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-ink-faint transition-colors hover:text-ink focus-visible:text-ink";
    return (
      <div className="pointer-events-auto flex items-center gap-6">
        <button type="button" onClick={toggle} aria-label={toggleLabel} data-journey-control="toggle" className={text}>
          {paused ? <PlayIcon /> : <PauseIcon />}
          <span aria-hidden="true">{paused ? "Play" : "Pause"}</span>
        </button>
        <button type="button" onClick={replay} aria-label="Replay animation" data-journey-control="replay" className={text}>
          <ReplayIcon />
          <span aria-hidden="true">Replay</span>
        </button>
      </div>
    );
  }

  const round = "flex h-10 w-10 items-center justify-center rounded-full border border-ink/20 bg-white/[0.02] text-ink-muted backdrop-blur-sm transition-colors hover:text-ink";
  return (
    <div className="pointer-events-auto flex items-center gap-2">
      <button type="button" onClick={toggle} aria-label={toggleLabel} title={paused ? "Play" : "Pause"} data-journey-control="toggle" className={round}>
        {paused ? <PlayIcon /> : <PauseIcon />}
      </button>
      <button type="button" onClick={replay} aria-label="Replay animation" title="Replay" data-journey-control="replay" className={round}>
        <ReplayIcon />
      </button>
    </div>
  );
}

function StageRail({ progress, playback }: { progress: MotionValue<number>; playback: JourneyPlayback }) {
  const [active, setActive] = useState(-1);
  const opacity = useTransform(progress, [0.11, 0.16], [0, 1]);
  const fill = useTransform(progress, [0.15, 0.9], [0, 1]);

  useMotionValueEvent(progress, "change", (v) => {
    const next = STAGES.reduce((acc, s, i) => (v >= s.beat[0] ? i : acc), -1);
    setActive((prev) => (prev === next ? prev : next));
  });

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-8 hidden md:landscape:block [@media(max-height:560px)]:!hidden">
      <div className="shell flex items-start gap-10">
        {/* First, so the controls sit under the copy column from the very first second. */}
        {playback.status !== "waiting" && <PlaybackControls playback={playback} variant="rail" />}
        <motion.div className="inline-flex flex-col gap-3" style={{ opacity }} aria-hidden="true">
          <div className="flex gap-9">
            {STAGES.map((s, i) => (
              <span
                key={s.label}
                className={`mono text-[11px] uppercase tracking-[0.28em] transition-colors duration-500 ${
                  i === active ? "text-ink" : i < active ? "text-ink-muted" : "text-ink-faint"
                }`}
              >
                {s.label}
              </span>
            ))}
          </div>
          <div className="relative h-px w-full bg-white/10">
            <motion.span className="absolute inset-0 origin-left bg-accent-cyan/70" style={{ scaleX: fill }} />
          </div>
        </motion.div>
      </div>
    </div>
  );
}

/** Static presentation for reduced motion / no WebGL / low-power devices. */
function StaticJourney({ sectionRef }: { sectionRef: React.Ref<HTMLElement> }) {
  return (
    <>
      <section
        ref={sectionRef}
        id="hero"
        className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden bg-void pb-20 pt-32 sm:justify-center sm:pb-0"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(50% 45% at 72% 38%, rgba(94,234,212,0.09), transparent 65%), radial-gradient(60% 50% at 20% 80%, rgba(110,98,229,0.08), transparent 70%), rgb(var(--void-rgb))",
          }}
          aria-hidden="true"
        />
        <div className="shell relative z-10">
          <HeroCopy />
        </div>
      </section>
      <section className="bg-void pb-8 pt-4 md:pb-12">
        <ol className="shell grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {STAGES.map((stage, i) => (
            <li key={stage.label} className="border-t border-line pt-6">
              <StageLabel index={i} label={stage.label} />
              <h2 className="mt-4 font-display text-xl font-bold text-ink">{stage.heading}</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">{stage.body}</p>
              {stage.link && (
                <Link href={stage.link.href} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent-cyan">
                  {stage.link.label}
                  <span aria-hidden="true">→</span>
                </Link>
              )}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

/** If WebGL cannot start (or the scene chunk fails to load), fall back to the static journey. */
class CanvasBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The homepage opening: one continuous scene in which an idea is designed,
 * built and shipped — IDEA → DESIGN → BUILD → SHIP. It plays by itself inside
 * the first viewport (no scrolling needed, the page never moves) and holds on
 * the finished ecosystem; the visitor can pause, resume or replay it and
 * scroll on at any moment. Semantic DOM carries every heading, caption and
 * link; the WebGL stage is decorative and lazy-loaded.
 */
export function CinematicJourney() {
  const { tier } = useIntro();
  const documentVisible = useDocumentVisible();
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");
  const [mounted, setMounted] = useState(false);
  const [failed, setFailed] = useState(false);
  const containerRef = useRef<HTMLElement>(null);
  // Render while any part of the hero is near the viewport; play while a
  // good part of it is actually on screen.
  const nearView = useInView(containerRef, { margin: "120px 0px 120px 0px" });
  const onScreen = useInView(containerRef, { amount: 0.35 });
  const pointer = useRef({ x: 0, y: 0 });
  const caption = useRef<CaptionArea>({ ...OPEN_AREA });

  const animated = mounted && tier !== "safe" && !failed;
  const playback = useJourneyPlayback({ enabled: animated, active: onScreen && documentVisible });
  const { progress } = playback;
  const controlsShown = playback.status !== "waiting";

  const heroOpacity = useTransform(progress, [beats.heroOut[0], beats.heroOut[1]], [1, 0]);
  const heroY = useTransform(progress, [beats.heroOut[0], beats.heroOut[1]], [0, -48]);
  const heroShown = useShown(heroOpacity);
  const cueOpacity = useTransform(progress, [0, 0.025], [1, 0]);
  const scrimOpacity = useTransform(progress, [0.12, 0.17], [0, 1]);

  useEffect(() => setMounted(true), []);

  // Restrained pointer depth (desktop only): the camera behaves like a head
  // looking through a window, so it tracks the pointer across the viewport.
  useEffect(() => {
    if (!finePointer) {
      pointer.current.x = 0;
      pointer.current.y = 0;
      return;
    }
    const move = (e: PointerEvent) => {
      pointer.current.x = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
      pointer.current.y = Math.max(-1, Math.min(1, 1 - (e.clientY / window.innerHeight) * 2));
    };
    const leave = (e: MouseEvent) => {
      if (e.relatedTarget) return;
      pointer.current.x = 0;
      pointer.current.y = 0;
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("mouseout", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("mouseout", leave);
    };
  }, [finePointer]);

  // BUILD brings devices toward the viewer; they keep clear of the stage
  // caption, so tell the scene where the caption sits on this layout.
  useEffect(() => {
    const section = containerRef.current;
    const wrap = section?.querySelector<HTMLElement>('[data-journey-caption="build"]');
    const column = wrap?.querySelector<HTMLElement>("[data-journey-column]");
    if (!animated || !section || !wrap || !column) return;
    const measure = () => {
      const box = section.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const band = wrap.getBoundingClientRect();
      const area = caption.current;
      // The band layout is anchored to the bottom edge; the column is centred.
      area.column = box.bottom - band.bottom > 2;
      area.right = ((column.getBoundingClientRect().right - box.left) / box.width) * 2 - 1;
      area.top = 1 - ((band.top - box.top) / box.height) * 2;
      // Devices also stay under the header and the compact playback controls.
      let ceiling = document.querySelector("header")?.offsetHeight ?? 0;
      const controls = section.querySelector<HTMLElement>("[data-journey-controls]");
      if (controls?.offsetParent) ceiling = Math.max(ceiling, controls.getBoundingClientRect().bottom - box.top);
      area.ceiling = 1 - (ceiling / box.height) * 2;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [animated, controlsShown]);

  if (mounted && (tier === "safe" || failed)) return <StaticJourney sectionRef={containerRef} />;

  return (
    <section
      ref={containerRef}
      id="hero"
      aria-label="From idea to working software"
      data-journey={playback.status}
      className="relative h-[100svh] overflow-hidden bg-void"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(50% 45% at 72% 38%, rgba(94,234,212,0.07), transparent 65%), rgb(var(--void-rgb))",
        }}
        aria-hidden="true"
      />
      {animated && (
        <div className="absolute inset-0">
          <CanvasBoundary onError={() => setFailed(true)}>
            <JourneyCanvas
              progress={progress}
              time={playback.time}
              visible={nearView && documentVisible}
              quality={tier === "high" ? "high" : "balanced"}
              pointer={pointer}
              caption={caption}
              onReady={playback.markReady}
              onFail={() => setFailed(true)}
              setRenderer={playback.setRenderer}
            />
          </CanvasBoundary>
        </div>
      )}

      {/* legibility: left column on desktop, lower band on mobile */}
      <motion.div
        className="pointer-events-none absolute inset-0 hidden md:landscape:block landscape:[@media(max-height:500px)]:block"
        style={{
          opacity: scrimOpacity,
          background: "linear-gradient(90deg, rgb(var(--void-rgb) / 0.82) 0%, rgb(var(--void-rgb) / 0.5) 26%, rgb(var(--void-rgb) / 0) 50%)",
        }}
        aria-hidden="true"
      />
      <motion.div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] md:landscape:hidden landscape:[@media(max-height:500px)]:hidden"
        style={{
          opacity: scrimOpacity,
          background: "linear-gradient(0deg, rgb(var(--void-rgb) / 0.94) 0%, rgb(var(--void-rgb) / 0.7) 45%, rgb(var(--void-rgb) / 0) 100%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(0deg, rgb(var(--void-rgb) / 0.85) 0%, rgb(var(--void-rgb) / 0) 32%), linear-gradient(100deg, rgb(var(--void-rgb) / 0.55) 0%, rgb(var(--void-rgb) / 0) 45%)",
        }}
        aria-hidden="true"
      />

      <motion.div
        className={`absolute inset-0 flex flex-col justify-end pb-24 pt-32 sm:justify-center sm:pb-0 [@media(max-height:500px)]:pt-16 ${heroShown ? "" : "pointer-events-none"}`}
        style={{ opacity: heroOpacity, y: heroY }}
      >
        <div className="shell relative z-10">
          <HeroCopy actionsInert={!heroShown} />
        </div>
      </motion.div>

      <motion.div
        className="pointer-events-none absolute inset-x-0 bottom-7 hidden justify-center sm:flex [@media(max-height:820px)]:hidden"
        style={{ opacity: cueOpacity }}
        aria-hidden="true"
      >
        <div className="flex flex-col items-center gap-3">
          <span className="mono text-[11px] uppercase tracking-[0.3em] text-ink-faint">
            Idea · Design · Build · Ship
          </span>
          <span className="scroll-cue block h-9 w-px bg-gradient-to-b from-accent-cyan/70 to-transparent" />
        </div>
      </motion.div>

      {STAGES.map((stage, i) => (
        <StageCaption key={stage.label} stage={stage} index={i} progress={progress} />
      ))}

      <StageRail progress={progress} playback={playback} />

      {controlsShown && (
        <div
          className="pointer-events-none absolute right-0 top-24 flex md:landscape:hidden [@media(max-height:560px)]:!flex [@media(max-height:560px)]:top-[5.5rem]"
          data-journey-controls=""
        >
          <div className="pr-[var(--shell-pad)]">
            <PlaybackControls playback={playback} variant="compact" />
          </div>
        </div>
      )}

      {/* brief cross-fade when the sequence is replayed */}
      <motion.div
        className="pointer-events-none absolute inset-0 bg-void"
        style={{ opacity: playback.curtain }}
        aria-hidden="true"
      />
    </section>
  );
}
