"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ConnectCore } from "@/components/connect/ConnectCore";
import { CONNECT_OPEN_EVENT, type ConnectOpenDetail } from "@/components/connect/OpenConnectButton";
import { JOURNEYS } from "@/lib/connect/journeys";
import type { StepId } from "@/lib/connect/types";

// The conversation panel (rules engine included) is only downloaded when a
// visitor first shows interest in Connect.
const loadPanel = () => import("@/components/connect/ConnectPanel");
const ConnectPanel = dynamic(() => loadPanel().then((m) => m.ConnectPanel), { ssr: false, loading: () => null });

type PendingWindow = Window & { __czConnectPending?: ConnectOpenDetail };

/**
 * CatchZone Connect's bottom-right launcher: the technological core.
 * Quiet by design — no auto-open, badges, sounds or fake "online" status, and
 * its slow motion pauses while the page scrolls.
 *
 * - Minimise hides the panel and keeps the conversation for this visit
 *   (the layout persists across page navigation; nothing is stored).
 * - Close ends the conversation; reopening starts fresh.
 */
export function ConnectLauncher() {
  const pathname = usePathname();
  // The Start a Project form is the full enquiry path; keep its controls clear.
  const hideLauncher = pathname === "/start-a-project";
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const [session, setSession] = useState(0);
  const [hover, setHover] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [journey, setJourney] = useState<{ step: StepId; nonce: number } | null>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (!open && returnFocus.current) {
      returnFocus.current = false;
      launcherRef.current?.focus();
    }
  }, [open, started]);

  const openConnect = useCallback((detail?: ConnectOpenDetail) => {
    void loadPanel();
    setStarted(true);
    setOpen(true);
    const j = detail?.journey;
    const step = typeof j === "string" && Object.hasOwn(JOURNEYS, j) ? JOURNEYS[j] : undefined;
    if (step) setJourney({ step, nonce: Date.now() });
  }, []);

  // "Open Connect" buttons elsewhere on the page (and a request made before this mounted).
  useEffect(() => {
    const w = window as PendingWindow;
    const onOpen = (e: Event) => {
      w.__czConnectPending = undefined;
      openConnect((e as CustomEvent<ConnectOpenDetail>).detail);
    };
    window.addEventListener(CONNECT_OPEN_EVENT, onOpen);
    if (w.__czConnectPending) {
      const pending = w.__czConnectPending;
      w.__czConnectPending = undefined;
      openConnect(pending);
    }
    return () => window.removeEventListener(CONNECT_OPEN_EVENT, onOpen);
  }, [openConnect]);

  // Pause the core's slow rotation while the page scrolls (keeps scrolling smooth).
  useEffect(() => {
    let timer = 0;
    const onScroll = () => {
      setQuiet(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setQuiet(false), 220);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, []);

  const minimise = useCallback(() => {
    returnFocus.current = true;
    setOpen(false);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setStarted(false);
    setJourney(null);
    setSession((s) => s + 1);
    returnFocus.current = true;
  }, []);

  return (
    <>
      <div
        data-no-print
        data-quiet={quiet ? "" : undefined}
        className={`cz-launcher group fixed z-[90] ${open || hideLauncher ? "hidden" : "block"}`}
      >
        <button
          ref={launcherRef}
          type="button"
          onClick={() => openConnect()}
          onPointerEnter={() => {
            setHover(true);
            void loadPanel();
          }}
          onPointerLeave={() => setHover(false)}
          onFocus={() => {
            setHover(true);
            void loadPanel();
          }}
          onBlur={() => setHover(false)}
          aria-label="Explore with CatchZone Connect, your digital concierge"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={started ? "connect-panel" : undefined}
          aria-describedby="cz-launcher-tip"
          className="cz-launcher-button relative flex h-14 w-14 items-center justify-center rounded-full outline-none transition-transform duration-300 ease-out hover:scale-[1.04] focus-visible:ring-2 focus-visible:ring-accent-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-void motion-reduce:transition-none motion-reduce:hover:scale-100"
        >
          <ConnectCore state={hover ? "hover" : "rest"} className="h-14 w-14" />
        </button>
        <span
          id="cz-launcher-tip"
          role="tooltip"
          className="cz-launcher-tip pointer-events-none absolute right-[calc(100%+0.75rem)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-white/10 bg-void/90 px-3 py-1.5 text-xs font-medium text-ink opacity-0 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.6)] backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 light:border-ink/10"
        >
          Explore with Connect
        </span>
      </div>

      {started && <ConnectPanel key={session} open={open} journey={journey} onMinimise={minimise} onClose={close} />}
    </>
  );
}
