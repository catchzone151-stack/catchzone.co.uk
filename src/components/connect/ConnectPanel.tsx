"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { BookCallLink } from "@/components/booking/BookCallLink";
import { ConnectCore } from "@/components/connect/ConnectCore";
import { ConnectIcon, offerIcon, type ConnectIconName } from "@/components/connect/ConnectIcon";
import { ConnectLeadForm, type LeadRequest } from "@/components/connect/ConnectLeadForm";
import { SchoolHrCalculator } from "@/components/school-hr/SchoolHrCalculator";
import { isBookable } from "@/data/booking";
import { offerById, paymentTerms, type OfferId } from "@/data/pricing";
import { projects } from "@/data/projects";
import { cardHeadline } from "@/lib/connect/answers";
import { chooseOptions, chooseStep, openingReply, optionEcho, pageContext, respond, startConversation, type Turn } from "@/lib/connect/engine";
import { OFFER_ROUTE, routeTarget, type RouteId } from "@/lib/connect/routes";
import type { Action, Card, CompareTable, ConnectState, Reply, StepId } from "@/lib/connect/types";
import { BUDGET_OPTIONS, enquiryContext, featureLabel, leadTopicLabel, problemLabel, type LeadTopic } from "@/lib/connect/leads";

type Entry =
  | { id: number; from: "connect"; reply: Reply }
  | { id: number; from: "visitor"; text: string }
  | { id: number; from: "notice"; text: string };

type View = "discover" | "compare" | "arrange" | "conversation";

let entryId = 0;
const nextId = () => ++entryId;

const PUBLISHED_APPS = projects.filter((p) => p.playStoreUrl || p.appStoreUrl);

const chip =
  "inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-left text-[13px] font-medium leading-snug text-ink transition-colors hover:border-accent-cyan/60 hover:text-accent-cyan focus-visible:border-accent-cyan sm:min-h-[36px] light:border-ink/15";
const chipPrimary =
  "inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-accent-cyan/45 bg-accent-cyan/10 px-3.5 py-2 text-left text-[13px] font-semibold leading-snug text-ink transition-colors hover:bg-accent-cyan/20 sm:min-h-[36px]";
const iconBtn =
  "flex h-8 w-7 shrink-0 sm:w-8 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-white/5 hover:text-ink light:hover:bg-ink/5";
const tile =
  "group/tile flex min-h-[56px] w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.025] p-3 text-left transition-colors hover:border-accent-cyan/45 hover:bg-accent-cyan/[0.06] focus-visible:border-accent-cyan light:border-ink/10 light:bg-ink/[0.02]";
const tileIcon =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-accent-cyan/25 bg-accent-cyan/[0.08] text-accent-cyan transition-colors group-hover/tile:border-accent-cyan/60";
const groupLabel = "mono text-[10px] uppercase tracking-[0.18em] text-ink-faint";

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const WELCOME = "Welcome to CatchZone Connect. What would you like to achieve for your business?";

/** The welcome options, grouped and icon-led. Every option opens a prepared step. */
const DISCOVER: { group: string; items: { icon: ConnectIconName; label: string; hint: string; step: StepId }[] }[] = [
  {
    group: "Grow and modernise",
    items: [
      { icon: "ai", label: "AI & Automation", hint: "Assistants, receptionists and workflows", step: "ai:start" },
      { icon: "web", label: "Websites & Improvements", hint: "A new website or a better one", step: "website:new" },
      { icon: "apps", label: "Apps & Business Systems", hint: "Web apps, mobile apps and platforms", step: "software:start" },
      { icon: "care", label: "Maintenance & Support", hint: "Care plans and fixes", step: "care:start" },
    ],
  },
  {
    group: "Specialist products",
    items: [
      { icon: "hr", label: "School HR", hint: "Licences, estimates and demonstrations", step: "hr:start" },
      { icon: "voice", label: "Voice", hint: "Live multilingual translation", step: "voice:start" },
    ],
  },
  {
    group: "Explore and arrange",
    items: [
      { icon: "pricing", label: "Explore Pricing", hint: "Starting prices and payments", step: "prices" },
      { icon: "work", label: "View Our Work", hint: "Published apps and client work", step: "work:start" },
      { icon: "quote", label: "Request a Quote", hint: "Tell us what you need", step: "quote" },
      { icon: "talk", label: "Speak to CatchZone", hint: "Call, email or consultation", step: "human" },
    ],
  },
];

const COMPARISONS: { icon: ConnectIconName; label: string; step: StepId }[] = [
  { icon: "web", label: "Essential or bespoke website?", step: "compare:websites" },
  { icon: "ai", label: "AI assistant or digital concierge?", step: "compare:assistant-concierge" },
  { icon: "phone", label: "AI receptionist or CatchZone Voice?", step: "compare:receptionist-voice" },
  { icon: "apps", label: "Web application or mobile app?", step: "compare:web-mobile" },
  { icon: "care", label: "Compare website care plans", step: "care:start" },
  { icon: "hr", label: "School HR Essentials or Standard?", step: "hr:compare" },
  { icon: "pricing", label: "Combined builds and all prices", step: "software:ecosystem" },
];

/** The comparison that helps decide about an offer, when there is one. */
const COMPARE_FOR: Partial<Record<OfferId, StepId>> = {
  "essential-website": "compare:websites",
  "premium-website": "compare:websites",
  "ai-assistant": "compare:assistant-concierge",
  "digital-concierge": "compare:assistant-concierge",
  "ai-receptionist": "compare:receptionist-voice",
  voice: "compare:receptionist-voice",
  "web-application": "compare:web-mobile",
  "mobile-app": "compare:web-mobile",
  "essential-care": "care:start",
  "business-care": "care:start",
  "systems-care": "care:start",
  "school-hr": "hr:compare",
};

/** Short, plain-text summary of a reply for the screen-reader announcement. */
function announceText(reply: Reply): string {
  const extra: string[] = [];
  if (reply.cards?.length) extra.push(`${reply.cards.length} recommendation${reply.cards.length > 1 ? "s" : ""}: ${reply.cards.map((c) => offerById(c.offer)!.name).join(", ")}.`);
  if (reply.compare) extra.push(`Comparison: ${reply.compare.title}.`);
  if (reply.prices?.length) extra.push(`${reply.prices.length} prices listed.`);
  if (reply.calculator) extra.push("School HR licence calculator shown.");
  if (reply.apps) extra.push(`${PUBLISHED_APPS.length} published apps listed.`);
  return [...reply.say, ...extra].join(" ");
}

const VIEWS: { id: View; label: string; short: string; icon: ConnectIconName }[] = [
  { id: "discover", label: "Discover", short: "Discover", icon: "discover" },
  { id: "compare", label: "Compare & Calculate", short: "Compare", icon: "compare" },
  { id: "arrange", label: "Arrange", short: "Arrange", icon: "arrange" },
  { id: "conversation", label: "Conversation", short: "Conversation", icon: "chat" },
];

export function ConnectPanel({
  open,
  journey,
  onMinimise,
  onClose,
}: {
  open: boolean;
  /** A journey requested by a button elsewhere on the page ({ step, nonce }). */
  journey: { step: StepId; nonce: number } | null;
  onMinimise: () => void;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const uid = useId();
  const titleId = `${uid}-title`;
  const panelRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusAfter = useRef<"latest" | "lead" | "input" | null>(null);
  /** Whether the next reply should be brought into view (false once the visitor has scrolled up). */
  const follow = useRef(true);

  const [entries, setEntries] = useState<Entry[]>([]);
  const [state, setState] = useState<ConnectState>(() => startConversation(pathname).state);
  const [view, setView] = useState<View>("discover");
  const [expanded, setExpanded] = useState(false);
  const [lead, setLead] = useState<LeadRequest | null>(null);
  const [text, setText] = useState("");
  const [announce, setAnnounce] = useState("");
  const [active, setActive] = useState(false);
  const [ack, setAck] = useState(0);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [showJump, setShowJump] = useState(false);
  const handledJourney = useRef(0);

  // Page-aware suggestions for the Discover view (not on general pages).
  const pageSuggestions = pageContext(pathname) === "general" ? [] : openingReply(pathname).actions.filter((a) => !(a.kind === "step" && a.step === "menu"));

  /* ---- Keep the sheet above the on-screen keyboard on phones ---- */
  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    const panel = panelRef.current;
    if (!vv || !panel) return;
    const update = () => {
      if (window.innerWidth >= 640) {
        panel.style.removeProperty("--cz-kb");
        panel.style.removeProperty("--cz-vh");
        return;
      }
      const keyboard = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      panel.style.setProperty("--cz-kb", `${keyboard}px`);
      panel.style.setProperty("--cz-vh", `${vv.height}px`);
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [open]);

  /* ---- Focus moves into the panel when it opens ---- */
  useLayoutEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const target = lead
      ? panel?.querySelector<HTMLElement>("[data-cz-lead-focus], #cz-lead-name")
      : panel?.querySelector<HTMLElement>(`[data-cz-view="${view}"] [data-cz-action]`);
    (target ?? inputRef.current ?? panel)?.focus({ preventScroll: true });
    // Only on opening — later focus moves are handled per step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /* ---- Escape minimises (or cancels the end-conversation question) ---- */
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      const activeEl = document.activeElement;
      if (!(panel?.contains(activeEl) || activeEl === document.body || activeEl === null)) return;
      e.stopPropagation();
      if (confirmEnd) setConfirmEnd(false);
      else onMinimise();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onMinimise, confirmEnd]);

  const latestEl = () => logRef.current?.querySelector<HTMLElement>("[data-cz-latest]") ?? null;

  /** Is the start of the newest reply (or form) on screen? */
  const latestVisible = useCallback(() => {
    const log = logRef.current;
    const latest = log?.querySelector<HTMLElement>("[data-cz-lead]") ?? latestEl();
    if (!log || !latest) return true;
    const box = log.getBoundingClientRect();
    const r = latest.getBoundingClientRect();
    return r.top < box.bottom - 24 && r.bottom > box.top + 8;
  }, []);

  const scrollToLatest = useCallback((smooth: boolean) => {
    const log = logRef.current;
    if (!log) return;
    const target = log.querySelector<HTMLElement>("[data-cz-lead]") ?? latestEl();
    if (!target) return;
    const top = Math.max(0, log.scrollTop + target.getBoundingClientRect().top - log.getBoundingClientRect().top - 12);
    log.scrollTo({ top, behavior: smooth && !prefersReducedMotion() ? "smooth" : ("instant" as ScrollBehavior) });
    setShowJump(false);
  }, []);

  /* ---- After each turn: bring the newest reply into view (unless the visitor scrolled up) and place focus ---- */
  useLayoutEffect(() => {
    const log = logRef.current;
    if (!log || view !== "conversation") return;
    if (follow.current) scrollToLatest(false);
    else setShowJump(true);
    follow.current = true;
    const target = focusAfter.current;
    focusAfter.current = null;
    if (!target || !open) return;
    if (target === "lead") log.querySelector<HTMLElement>("[data-cz-lead-focus], #cz-lead-name")?.focus({ preventScroll: true });
    else if (target === "input") inputRef.current?.focus();
    // Focus the start of the new reply (not its last button) so it is read from the top;
    // the next Tab reaches its first option.
    else (latestEl() ?? inputRef.current)?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, lead, open]);

  /** Brief illumination while Connect handles an action — no fake "thinking". */
  const pulse = useCallback(() => {
    setActive(true);
    window.setTimeout(() => setActive(false), 650);
  }, []);

  const navigate = useCallback(
    (route: RouteId) => {
      const target = routeTarget(route);
      if (!target) return;
      const url = new URL(target.href, window.location.origin);
      setEntries((e) => [...e, { id: nextId(), from: "notice", text: `Opened ${target.label}` }]);
      // Navigation minimises Connect so the page can be seen; the conversation is kept.
      onMinimise();
      router.push(target.href);
      if (url.pathname === window.location.pathname && url.hash) {
        // Same page: make sure the section comes into view once the URL updates.
        window.setTimeout(() => {
          document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView({
            behavior: prefersReducedMotion() ? "auto" : "smooth",
            block: "start",
          });
        }, 60);
      }
    },
    [onMinimise, router],
  );

  const openLead = useCallback((request: LeadRequest) => {
    setLead(request);
    setView("conversation");
    focusAfter.current = "lead";
  }, []);

  /** Adds the visitor's message and Connect's reply, then follows any instruction in the reply. */
  const apply = useCallback(
    (turn: Turn, visitorText?: string) => {
      const { reply } = turn;
      setEntries((e) => [
        ...e,
        ...(visitorText ? [{ id: nextId(), from: "visitor" as const, text: visitorText }] : []),
        { id: nextId(), from: "connect" as const, reply },
      ]);
      setState(turn.state);
      setView("conversation");
      setAnnounce(announceText(reply));
      pulse();
      if (reply.cards?.length) setAck((n) => n + 1);
      if (reply.lead) {
        openLead(enquiryContext({ topic: reply.lead }, turn.state));
      } else {
        setLead(null);
        focusAfter.current = "latest";
      }
      if (reply.go) navigate(reply.go);
    },
    [navigate, pulse, openLead],
  );

  /* ---- Journeys requested by buttons elsewhere on the site ---- */
  useEffect(() => {
    if (!journey || journey.nonce === handledJourney.current) return;
    handledJourney.current = journey.nonce;
    apply(chooseStep(journey.step, state));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey]);

  function startLead(topic: LeadTopic, label: string, extra: { staff?: number; plan?: string; combination?: OfferId[] } = {}) {
    const context = enquiryContext({ topic, ...extra }, state);
    const about = context.topic === "call" ? null : context.topic === "general" ? "what you need" : leadTopicLabel(context.topic);
    setEntries((e) => [
      ...e,
      { id: nextId(), from: "visitor", text: label },
      {
        id: nextId(),
        from: "connect",
        reply: {
          say: [
            about
              ? `Of course — a few details about ${about} and we’ll prepare your quotation. I’ve filled in what you’ve told me; change anything you like. Nothing is sent until you check and confirm it.`
              : "Of course. Leave your details and how you’d like to be contacted, and we’ll arrange a call. Nothing is sent until you check and confirm it.",
          ],
          actions: [],
        },
      },
    ]);
    setState((s) => ({ ...s, topic: context.topic }));
    openLead(context);
    pulse();
  }

  function onAction(action: Action) {
    switch (action.kind) {
      case "step":
        apply(chooseStep(action.step, state), action.label);
        return;
      case "nav":
        navigate(action.route);
        return;
      case "quote":
        startLead(action.topic, action.label, { combination: action.combination });
        return;
      default:
        return;
    }
  }

  function submitText(e: React.FormEvent) {
    e.preventDefault();
    const value = text.trim().slice(0, 300);
    if (!value) return;
    setText("");
    // Respect a visitor who has scrolled back to read: don't pull them down.
    follow.current = view !== "conversation" || latestVisible() || !entries.length;
    apply(respond(value, state, pathname), value);
  }

  function restart() {
    const turn = startConversation(pathname);
    setEntries([]);
    setState(turn.state);
    setLead(null);
    setConfirmEnd(false);
    setShowJump(false);
    setView("discover");
    setAnnounce(`Conversation restarted. ${WELCOME}`);
    window.requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>('[data-cz-view="discover"] [data-cz-action]')?.focus());
  }

  function requestClose() {
    if (entries.length > 0 && !confirmEnd) {
      setConfirmEnd(true);
      return;
    }
    onClose();
  }

  function onTabKey(e: React.KeyboardEvent, i: number) {
    const keys: Record<string, number> = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: VIEWS.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const n = (keys[e.key]! + VIEWS.length) % VIEWS.length;
    setView(VIEWS[n]!.id);
    tabRefs.current[n]?.focus();
  }

  const latestConnect = [...entries].reverse().find((e) => e.from === "connect")?.id;
  const viewId = (v: View) => `${uid}-view-${v}`;

  return (
    <div
      ref={panelRef}
      id="connect-panel"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      tabIndex={-1}
      data-no-print
      data-expanded={expanded ? "true" : "false"}
      className={`cz-panel cz-glass group/panel fixed z-[110] ${open ? "flex" : "hidden"} flex-col overflow-hidden rounded-[1.4rem] outline-none`}
    >
      {/* Header */}
      <div className="cz-panel-head relative flex items-center gap-1 px-3 py-3 sm:px-3.5">
        <ConnectCore state={active ? "active" : "hover"} ack={ack} className="h-10 w-10 shrink-0 group-data-[expanded=true]/panel:sm:h-12 group-data-[expanded=true]/panel:sm:w-12" />
        <div className="ml-1.5 min-w-0 flex-1">
          <h2 id={titleId} className="truncate whitespace-nowrap font-display text-[14px] font-bold leading-tight text-ink">
            CatchZone Connect
          </h2>
          <p className="truncate text-xs text-ink-muted">Your digital concierge</p>
        </div>
        <button type="button" onClick={restart} aria-label="Start the conversation again" title="Start again" className={iconBtn}>
          <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
            <path d="M3.2 8a4.8 4.8 0 1 0 1.5-3.5M3 2.6v2.6h2.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-pressed={expanded}
          aria-label={expanded ? "Restore CatchZone Connect to compact size" : "Expand CatchZone Connect"}
          title={expanded ? "Restore" : "Expand"}
          className={iconBtn}
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
            {expanded ? (
              <path d="M6.5 2.5v4h-4M9.5 13.5v-4h4M6.5 6.5 2.5 2.5M9.5 9.5l4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            )}
          </svg>
        </button>
        <button type="button" onClick={onMinimise} aria-label="Minimise CatchZone Connect (keeps the conversation)" title="Minimise" className={iconBtn}>
          <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
            <path d="M3.5 8h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        <button type="button" onClick={requestClose} aria-label="Close CatchZone Connect and end the conversation" title="Close" className={iconBtn}>
          <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {confirmEnd && (
        <div role="alertdialog" aria-label="End this conversation?" className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-4 py-3 text-[13px] text-ink">
          <p className="mr-auto">End this conversation? It won’t be saved.</p>
          <button type="button" autoFocus onClick={() => setConfirmEnd(false)} className={chip}>
            Keep it
          </button>
          <button type="button" onClick={onClose} className={chipPrimary}>
            End conversation
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col group-data-[expanded=true]/panel:lg:flex-row">
        {/* View switcher: a row in compact mode, a rail when expanded on large screens */}
        <div
          role="tablist"
          aria-label="CatchZone Connect views"
          className="cz-views grid shrink-0 grid-cols-4 gap-1 border-b border-line px-2 py-1.5 group-data-[expanded=true]/panel:lg:flex group-data-[expanded=true]/panel:lg:w-52 group-data-[expanded=true]/panel:lg:flex-col group-data-[expanded=true]/panel:lg:border-b-0 group-data-[expanded=true]/panel:lg:border-r group-data-[expanded=true]/panel:lg:px-3 group-data-[expanded=true]/panel:lg:py-4"
        >
          {VIEWS.map((v, i) => {
            const selected = v.id === view;
            return (
              <button
                key={v.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`${viewId(v.id)}-tab`}
                aria-selected={selected}
                aria-controls={viewId(v.id)}
                aria-label={v.label}
                tabIndex={selected ? 0 : -1}
                onClick={() => setView(v.id)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`relative flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold leading-tight transition-colors group-data-[expanded=true]/panel:lg:min-h-0 group-data-[expanded=true]/panel:lg:flex-row group-data-[expanded=true]/panel:lg:justify-start group-data-[expanded=true]/panel:lg:gap-2 group-data-[expanded=true]/panel:lg:px-3 group-data-[expanded=true]/panel:lg:py-2.5 group-data-[expanded=true]/panel:lg:text-[13px] ${
                  selected ? "bg-accent-cyan/[0.12] text-ink shadow-[inset_0_0_0_1px_rgb(var(--accent-cyan-rgb)/0.45)]" : "text-ink-muted hover:bg-white/[0.04] hover:text-ink light:hover:bg-ink/[0.04]"
                }`}
              >
                <ConnectIcon name={v.icon} className={`h-4 w-4 shrink-0 ${selected ? "text-accent-cyan" : ""}`} />
                <span className="max-w-full truncate group-data-[expanded=true]/panel:lg:hidden">{v.short}</span>
                <span className="hidden group-data-[expanded=true]/panel:lg:inline">{v.label}</span>
                {v.id === "conversation" && entries.length > 0 && !selected && (
                  <span className="absolute right-2 top-1.5 h-1.5 w-1.5 rounded-full bg-accent-green group-data-[expanded=true]/panel:lg:static" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col">
          <p className="sr-only" aria-live="polite" aria-atomic="true">
            {announce}
          </p>

          {/* Discover */}
          <div role="tabpanel" id={viewId("discover")} aria-labelledby={`${viewId("discover")}-tab`} data-cz-view="discover" hidden={view !== "discover"} className="cz-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
            <p className="font-display text-[15px] font-bold leading-snug text-ink group-data-[expanded=true]/panel:sm:text-lg">{WELCOME}</p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-muted">Choose a starting point, or ask in your own words below.</p>
            {pageSuggestions.length > 0 && (
              <section className="mt-4" aria-label="Suggested for this page">
                <p className={groupLabel}>Suggested for this page</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {pageSuggestions.map((a) => (
                    <ActionButton key={`${a.kind}-${a.label}`} action={a} primary={false} onAction={onAction} onBookOpen={onMinimise} />
                  ))}
                </div>
              </section>
            )}
            {DISCOVER.map((g) => (
              <section key={g.group} className="mt-5" aria-label={g.group}>
                <p className={groupLabel}>{g.group}</p>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2 group-data-[expanded=true]/panel:lg:grid-cols-3">
                  {g.items.map((item) => (
                    <li key={item.label}>
                      <button type="button" data-cz-action="" className={tile} onClick={() => apply(chooseStep(item.step, state), item.label)}>
                        <span className={tileIcon}>
                          <ConnectIcon name={item.icon} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13.5px] font-semibold leading-snug text-ink">{item.label}</span>
                          <span className="mt-0.5 hidden text-[11.5px] leading-snug text-ink-muted group-data-[expanded=true]/panel:block">{item.hint}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {/* Compare & Calculate */}
          <div role="tabpanel" id={viewId("compare")} aria-labelledby={`${viewId("compare")}-tab`} data-cz-view="compare" hidden={view !== "compare"} className="cz-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
            <p className="font-display text-[15px] font-bold text-ink">Compare options and estimate costs</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">Every figure comes from our published starting prices.</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 group-data-[expanded=true]/panel:lg:grid-cols-2">
              {COMPARISONS.map((c) => (
                <li key={c.step}>
                  <button type="button" data-cz-action="" className={`${tile} min-h-[52px] items-center`} onClick={() => apply(chooseStep(c.step, state), c.label)}>
                    <span className={tileIcon}>
                      <ConnectIcon name={c.icon} />
                    </span>
                    <span className="text-[13px] font-semibold leading-snug text-ink">{c.label}</span>
                  </button>
                </li>
              ))}
            </ul>
            <section className="mt-5" aria-label="School HR licence calculator">
              <p className={groupLabel}>School HR licence calculator</p>
              <div className="mt-2">
                <SchoolHrCalculator
                  variant="panel"
                  initialStaff={state.headcount}
                  onRequestQuote={({ plan, staff }) => startLead("school-hr", `Request a quotation — ${plan === "standard" ? "Standard" : "Essentials"}, ${staff} staff`, { staff, plan })}
                />
              </div>
            </section>
          </div>

          {/* Arrange */}
          <div role="tabpanel" id={viewId("arrange")} aria-labelledby={`${viewId("arrange")}-tab`} data-cz-view="arrange" hidden={view !== "arrange"} className="cz-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
            <ArrangeView state={state} onQuote={startLead} onAction={onAction} onNavigate={navigate} onBookOpen={onMinimise} />
          </div>

          {/* Conversation */}
          <div
            ref={logRef}
            role="tabpanel"
            id={viewId("conversation")}
            aria-labelledby={`${viewId("conversation")}-tab`}
            data-cz-view="conversation"
            hidden={view !== "conversation"}
            onScroll={() => setShowJump(!latestVisible())}
            className="cz-scroll relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4"
          >
            {entries.length === 0 && !lead && (
              <div className="py-6 text-center">
                <p className="text-[13px] text-ink-muted">Your conversation will appear here.</p>
                <button type="button" data-cz-action="" onClick={() => setView("discover")} className={`${chip} mt-3`}>
                  Choose a starting point
                </button>
              </div>
            )}
            <ol className="space-y-4" aria-label="Conversation with CatchZone Connect">
              {entries.map((entry) => {
                const latest = entry.id === latestConnect;
                if (entry.from === "visitor") {
                  return (
                    <li key={entry.id} className="flex justify-end pl-10">
                      <p className="rounded-2xl rounded-br-md border border-accent-cyan/25 bg-accent-cyan/10 px-3.5 py-2 text-[13.5px] leading-relaxed text-ink">
                        <span className="sr-only">You: </span>
                        {entry.text}
                      </p>
                    </li>
                  );
                }
                if (entry.from === "notice") {
                  return (
                    <li key={entry.id} className="mono text-center text-[10.5px] uppercase tracking-[0.16em] text-ink-faint">
                      {entry.text}
                    </li>
                  );
                }
                return (
                  <li key={entry.id} data-cz-latest={latest ? "" : undefined} tabIndex={latest ? -1 : undefined} className="cz-reply-anchor">
                    <ReplyView
                      reply={entry.reply}
                      latest={latest}
                      onAction={onAction}
                      onNavigate={navigate}
                      onQuote={startLead}
                      onBookOpen={onMinimise}
                      onMulti={(ids) => apply(chooseOptions("hospitality", ids, state), optionEcho(ids))}
                    />
                  </li>
                );
              })}
            </ol>

            {lead && (
              <ConnectLeadForm
                key={`${lead.topic}-${lead.plan ?? ""}-${lead.staff ?? ""}-${(lead.combination ?? []).join("+")}`}
                request={lead}
                page={pathname}
                onCancel={() => {
                  setLead(null);
                  focusAfter.current = "input";
                }}
                onSent={({ service, preference }) => {
                  setLead(null);
                  const by = preference === "either" ? "email or phone" : preference;
                  const message = `Thank you — your enquiry about ${service} has been sent. Someone from CatchZone will be in touch by ${by}.`;
                  setEntries((e) => [
                    ...e,
                    {
                      id: nextId(),
                      from: "connect",
                      reply: {
                        say: [message],
                        actions: [
                          { kind: "step", step: "menu", label: "Explore something else" },
                          { kind: "nav", route: "work", label: "See our work" },
                        ],
                      },
                    },
                  ]);
                  setAnnounce(message);
                  setAck((n) => n + 1);
                  focusAfter.current = "latest";
                }}
              />
            )}
          </div>

          {view === "conversation" && showJump && (
            <button
              type="button"
              onClick={() => scrollToLatest(true)}
              className="absolute bottom-[4.6rem] left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-accent-cyan/40 bg-void/90 px-3.5 py-1.5 text-[12px] font-semibold text-ink shadow-[0_10px_30px_-12px_rgba(0,0,0,0.6)] backdrop-blur-md hover:border-accent-cyan"
            >
              Jump to latest <span aria-hidden="true">↓</span>
            </button>
          )}

          {/* Typed messages are interpreted by prepared rules in the browser — never sent anywhere. */}
          <form onSubmit={submitText} className="flex shrink-0 items-center gap-2 border-t border-line px-3 py-3">
            <label htmlFor="cz-message" className="sr-only">
              Ask CatchZone Connect in your own words
            </label>
            <input
              ref={inputRef}
              id="cz-message"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={300}
              autoComplete="off"
              enterKeyHint="send"
              placeholder="Ask in your own words…"
              className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-2 text-base text-ink outline-none placeholder:text-ink-faint focus:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan/30 sm:text-sm"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={!text.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-void transition-colors hover:bg-accent-cyan disabled:opacity-40"
            >
              <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
                <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Arrange: next steps, with what Connect has noted so far             */
/* ------------------------------------------------------------------ */

function ArrangeView({
  state,
  onQuote,
  onAction,
  onNavigate,
  onBookOpen,
}: {
  state: ConnectState;
  onQuote: (topic: LeadTopic, label: string) => void;
  onAction: (a: Action) => void;
  onNavigate: (r: RouteId) => void;
  onBookOpen: () => void;
}) {
  const context = enquiryContext({ topic: state.topic }, state);
  const noted: [string, string][] = [
    ...(context.businessType ? ([["Business", context.businessType]] as [string, string][]) : []),
    ...(context.recommended.length ? ([["Recommended", context.recommended.map((id) => offerById(id)!.shortName).join(" · ")]] as [string, string][]) : []),
    ...(context.features.length || context.problems.length
      ? ([["Needs", [...context.features.map(featureLabel), ...context.problems.map(problemLabel)].join(" · ")]] as [string, string][])
      : []),
    ...(context.budget ? ([["Budget", BUDGET_OPTIONS.find((o) => o.id === context.budget)?.label ?? ""]] as [string, string][]) : []),
    ...(context.staff ? ([["Staff", String(context.staff)]] as [string, string][]) : []),
  ].filter(([, v]) => v);
  const service = context.topic === "general" ? null : leadTopicLabel(context.topic);
  const consultation = isBookable("consultation");
  const rows: { icon: ConnectIconName; label: string; hint: string; run: () => void; book?: boolean }[] = [
    {
      icon: "quote",
      label: service ? `Request a quotation — ${service}` : "Request a quotation",
      hint: "A few details, reviewed before anything is sent",
      run: () => onQuote(context.topic, service ? `Request a quotation — ${service}` : "Request a quotation"),
    },
    { icon: "calendar", label: "Arrange a consultation", hint: consultation ? "Choose a time in our calendar" : "We’ll get in touch to arrange it", run: () => onAction({ kind: "step", step: "book", label: "Arrange a consultation" }), book: consultation },
    { icon: "phone", label: "Request a call back", hint: "Tell us when suits you", run: () => onQuote("call", "Request a call back") },
    { icon: "hr", label: "School HR demonstration", hint: "For schools and trusts", run: () => onQuote("school-hr", "Request a School HR demonstration") },
    { icon: "voice", label: "CatchZone Voice demonstration", hint: "Live multilingual translation", run: () => onQuote("voice", "Request a Voice demonstration") },
    { icon: "form", label: "Start a Project form", hint: "The full project brief", run: () => onNavigate("start") },
  ];
  return (
    <>
      <p className="font-display text-[15px] font-bold text-ink">Arrange your next step</p>
      <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">Nothing is sent until you review and confirm it.</p>
      {noted.length > 0 && (
        <section className="mt-4 rounded-xl border border-accent-cyan/25 bg-accent-cyan/[0.04] p-3.5" aria-label="What you’ve told us so far">
          <p className={groupLabel}>What you’ve told us so far</p>
          <dl className="mt-2 space-y-1 text-[12.5px]">
            {noted.map(([k, v]) => (
              <div key={k} className="flex gap-3">
                <dt className="w-24 shrink-0 text-ink-faint">{k}</dt>
                <dd className="min-w-0 text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[11.5px] text-ink-faint">This is carried into your enquiry, where you can change it.</p>
        </section>
      )}
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {rows.map((r) => (
          <li key={r.label}>
            {r.book ? (
              <BookCallLink event="consultation" className={tile} onOpen={onBookOpen}>
                <span className={tileIcon}>
                  <ConnectIcon name={r.icon} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold leading-snug text-ink">{r.label}</span>
                  <span className="mt-0.5 block text-[11.5px] leading-snug text-ink-muted">{r.hint}</span>
                </span>
              </BookCallLink>
            ) : (
              <button type="button" data-cz-action="" className={tile} onClick={r.run}>
                <span className={tileIcon}>
                  <ConnectIcon name={r.icon} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold leading-snug text-ink">{r.label}</span>
                  <span className="mt-0.5 block text-[11.5px] leading-snug text-ink-muted">{r.hint}</span>
                </span>
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[12px] leading-relaxed text-ink-muted">
        Or email{" "}
        <a href="mailto:info@catchzone.co.uk" className="font-semibold text-ink underline decoration-ink/30 underline-offset-2 hover:text-accent-cyan">
          info@catchzone.co.uk
        </a>{" "}
        — Monday to Friday, 09:00–18:00 (UK time).
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* One Connect reply                                                   */
/* ------------------------------------------------------------------ */

function ReplyView({
  reply,
  latest,
  onAction,
  onNavigate,
  onQuote,
  onBookOpen,
  onMulti,
}: {
  reply: Reply;
  latest: boolean;
  onAction: (a: Action) => void;
  onNavigate: (r: RouteId) => void;
  onQuote: (topic: LeadTopic, label: string, extra?: { staff?: number; plan?: string }) => void;
  onBookOpen: () => void;
  onMulti: (ids: string[]) => void;
}) {
  return (
    <div className="cz-reply space-y-3 pl-3.5">
      <span className="sr-only">CatchZone Connect: </span>
      {reply.heard && reply.heard.length > 0 && (
        <p className="flex flex-wrap items-center gap-1.5">
          <span className="mono text-[10px] uppercase tracking-[0.16em] text-ink-faint">Noted</span>
          {reply.heard.map((h) => (
            <span key={h} className="rounded-full border border-accent-cyan/25 px-2 py-0.5 text-[11px] text-ink-muted">
              {h}
            </span>
          ))}
        </p>
      )}
      <div className="space-y-2 text-[13.5px] leading-relaxed text-ink">
        {reply.say.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      {reply.cards && reply.cards.length > 0 && (
        <div className="grid gap-3 group-data-[expanded=true]/panel:lg:grid-cols-2">
          {reply.cards.map((card) => (
            <RecommendationCard
              key={card.offer}
              card={card}
              onNavigate={onNavigate}
              onQuote={onQuote}
              onAction={onAction}
              interactive={latest}
              // Don't repeat a next step that is already offered underneath the reply.
              quoteOffered={reply.actions.some((a) => a.kind === "quote" && a.topic === card.offer)}
              exampleOffered={Boolean(card.example) && reply.actions.some((a) => a.kind === "nav" && a.route === card.example?.route)}
              compareOffered={reply.actions.some((a) => a.kind === "step" && a.step === COMPARE_FOR[card.offer]) || Boolean(reply.compare)}
            />
          ))}
        </div>
      )}
      {reply.compare && <CompareView table={reply.compare} />}
      {reply.prices && reply.prices.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {reply.prices.map((row) => (
            <li key={row.label}>
              <button
                type="button"
                onClick={() => onNavigate(row.route)}
                className="flex w-full items-baseline justify-between gap-3 px-3.5 py-2.5 text-left text-[13px] transition-colors hover:bg-white/[0.03] light:hover:bg-ink/[0.03]"
              >
                <span className="text-ink">{row.label}</span>
                <span className="shrink-0 text-right font-semibold text-accent-cyan">{row.price}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {reply.calculator && (
        <SchoolHrCalculator
          variant="panel"
          initialStaff={reply.calculator.staff}
          onRequestQuote={({ plan, staff }) => onQuote("school-hr", `Request a quotation — ${plan === "standard" ? "Standard" : "Essentials"}, ${staff} staff`, { staff, plan })}
        />
      )}
      {reply.apps && <PublishedApps onNavigate={onNavigate} />}
      {latest && reply.multi && <MultiChoiceView multi={reply.multi} onSubmit={onMulti} />}

      {latest && reply.actions.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1" role="group" aria-label="Choose what to do next">
          {reply.actions.map((action, i) => (
            <ActionButton key={`${action.kind}-${action.label}`} action={action} primary={i === 0 && action.kind !== "step"} onAction={onAction} onBookOpen={onBookOpen} />
          ))}
        </div>
      )}
    </div>
  );
}

function ActionButton({ action, primary, onAction, onBookOpen }: { action: Action; primary: boolean; onAction: (a: Action) => void; onBookOpen: () => void }) {
  const className = primary ? chipPrimary : chip;
  if (action.kind === "book") {
    return (
      <BookCallLink event={action.event} className={`${chipPrimary}`} onOpen={onBookOpen}>
        {action.label}
        <span className="sr-only"> (opens the booking calendar)</span>
      </BookCallLink>
    );
  }
  if (action.kind === "email") {
    return (
      <a data-cz-action="" href="mailto:info@catchzone.co.uk" className={className}>
        {action.label}
      </a>
    );
  }
  return (
    <button type="button" data-cz-action="" className={className} onClick={() => onAction(action)}>
      {action.label}
      {action.kind === "nav" && <span aria-hidden="true">→</span>}
    </button>
  );
}

function RecommendationCard({
  card,
  onNavigate,
  onQuote,
  onAction,
  interactive,
  quoteOffered = false,
  exampleOffered = false,
  compareOffered = false,
}: {
  card: Card;
  onNavigate: (r: RouteId) => void;
  onQuote: (topic: LeadTopic, label: string) => void;
  onAction: (a: Action) => void;
  interactive: boolean;
  quoteOffered?: boolean;
  exampleOffered?: boolean;
  compareOffered?: boolean;
}) {
  const offer = offerById(card.offer)!;
  const headline = cardHeadline(card.offer);
  const [name, price] = headline.split(" — ");
  const points = card.points ?? offer.includes;
  const shown = points.slice(0, 4);
  const more = points.slice(4, 9);
  const extras = card.noExtras ? [] : (offer.extras ?? []).slice(0, 4);
  const compareStep = COMPARE_FOR[card.offer];
  const hasDetails = more.length > 0 || extras.length > 0 || Boolean(card.note);
  return (
    <article className="cz-card relative overflow-hidden rounded-2xl border border-line bg-surface p-4" aria-label={headline}>
      <div className="flex items-start gap-3">
        <span className={tileIcon}>
          <ConnectIcon name={offerIcon(card.offer)} />
        </span>
        <div className="min-w-0">
          {card.tag && <p className="mono mb-1 text-[10px] uppercase tracking-[0.16em] text-accent-green">{card.tag}</p>}
          <h3 className="font-display text-[15px] font-bold leading-snug text-ink">{name}</h3>
          <p className="mt-0.5 text-[13px] font-semibold text-accent-cyan">{price?.replace(/\.$/, "")}</p>
        </div>
      </div>
      {card.why && (
        <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink-muted">
          <span className="font-semibold text-ink">Why it fits: </span>
          {card.why}
        </p>
      )}
      <ul className="mt-2.5 space-y-1.5">
        {shown.map((p) => (
          <li key={p} className="flex items-start gap-2 text-[12.5px] leading-snug text-ink">
            <span className="mt-[3px] flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-accent-cyan/15 text-[8px] text-accent-cyan" aria-hidden="true">
              ✓
            </span>
            {p}
          </li>
        ))}
      </ul>
      {hasDetails && (
        <details className="group/details mt-2.5">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[12px] font-semibold text-ink-muted hover:text-ink [&::-webkit-details-marker]:hidden">
            <span className="group-open/details:hidden">More details</span>
            <span className="hidden group-open/details:inline">Fewer details</span>
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform group-open/details:rotate-180" aria-hidden="true">
              <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </summary>
          <div className="mt-2 space-y-2">
            {more.length > 0 && (
              <ul className="space-y-1.5">
                {more.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-[12.5px] leading-snug text-ink">
                    <span className="mt-[3px] flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-accent-cyan/15 text-[8px] text-accent-cyan" aria-hidden="true">
                      ✓
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            )}
            {card.note && <p className="text-[12px] leading-relaxed text-ink-muted">{card.note}</p>}
            {extras.length > 0 && (
              <p className="text-[12px] leading-relaxed text-ink-faint">
                <span className="font-semibold text-ink-muted">Optional extras, quoted separately:</span> {extras.join(" · ")}
              </p>
            )}
            <p className="text-[11.5px] text-ink-faint">Payment: {paymentTerms[offer.payment].label}</p>
          </div>
        </details>
      )}
      {interactive && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3">
          {!quoteOffered && (
            <button type="button" onClick={() => onQuote(card.offer, `Request a quote — ${offer.shortName}`)} className="text-[12.5px] font-semibold text-accent-cyan hover:text-ink">
              Request a quote
            </button>
          )}
          {compareStep && !compareOffered && (
            <button type="button" onClick={() => onAction({ kind: "step", step: compareStep, label: `Compare — ${offer.shortName}` })} className="text-[12.5px] font-semibold text-ink-muted hover:text-ink">
              Compare
            </button>
          )}
          <button type="button" onClick={() => onNavigate(OFFER_ROUTE[card.offer])} className="text-[12.5px] font-semibold text-ink-muted hover:text-ink">
            Learn more <span aria-hidden="true">→</span>
          </button>
          {card.example && !exampleOffered && (
            <button type="button" onClick={() => onNavigate(card.example!.route)} className="text-[12.5px] font-semibold text-ink-muted hover:text-ink">
              {card.example.label} <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function CompareView({ table }: { table: CompareTable }) {
  if (table.columns.length > 2) {
    return (
      <div className="space-y-2" role="group" aria-label={table.title}>
        <p className="mono text-[10px] uppercase tracking-[0.16em] text-ink-faint">{table.title}</p>
        {table.columns.map((col, c) => (
          <dl key={col} className="rounded-2xl border border-line bg-surface p-3.5">
            <dt className="font-display text-sm font-bold text-ink">{col}</dt>
            {table.rows.map((row) => (
              <dd key={row.label} className="mt-1 flex gap-2 text-[12.5px] leading-snug">
                <span className="w-24 shrink-0 text-ink-faint">{row.label}</span>
                <span className={row.label === "Price" ? "font-semibold text-accent-cyan" : "text-ink"}>{row.values[c]}</span>
              </dd>
            ))}
          </dl>
        ))}
        {table.note && <p className="text-[11.5px] leading-relaxed text-ink-faint">{table.note}</p>}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <table className="w-full table-fixed text-left text-[12.5px] leading-snug">
        <caption className="mono px-3.5 pt-3 text-left text-[10px] uppercase tracking-[0.16em] text-ink-faint">{table.title}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-[26%] px-3 py-2">
              <span className="sr-only">Feature</span>
            </th>
            {table.columns.map((c) => (
              <th key={c} scope="col" className="px-2 py-2 align-bottom font-display text-[12.5px] font-bold text-ink">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.label} className="border-t border-line align-top">
              <th scope="row" className="px-3 py-2 font-normal text-ink-faint">
                {row.label}
              </th>
              {row.values.map((v, i) => (
                <td key={i} className={`px-2 py-2 ${row.label.toLowerCase().includes("price") ? "font-semibold text-accent-cyan" : "text-ink"}`}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {table.note && <p className="border-t border-line px-3.5 py-2.5 text-[11.5px] leading-relaxed text-ink-faint">{table.note}</p>}
    </div>
  );
}

function PublishedApps({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  return (
    <ul className="space-y-2">
      {PUBLISHED_APPS.map((app) => (
        <li key={app.slug} className="rounded-2xl border border-line bg-surface p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-ink">{app.title}</p>
              <p className="mt-0.5 text-[12px] text-ink-muted">{app.statusLabel}</p>
            </div>
            <button type="button" onClick={() => onNavigate(`case:${app.slug}`)} className="shrink-0 text-[12px] font-semibold text-accent-cyan hover:text-ink">
              Case study <span aria-hidden="true">→</span>
            </button>
          </div>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
            {app.playStoreUrl && (
              <a href={app.playStoreUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline decoration-ink/30 underline-offset-2 hover:text-accent-cyan">
                Google Play<span className="sr-only"> — {app.title} (opens in a new tab)</span>
              </a>
            )}
            {app.appStoreUrl ? (
              <a href={app.appStoreUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline decoration-ink/30 underline-offset-2 hover:text-accent-cyan">
                App Store<span className="sr-only"> — {app.title} (opens in a new tab)</span>
              </a>
            ) : (
              app.iosNote && <span className="text-ink-faint">{app.iosNote}</span>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}

function MultiChoiceView({ multi, onSubmit }: { multi: NonNullable<Reply["multi"]>; onSubmit: (ids: string[]) => void }) {
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (selected.length) onSubmit(selected);
      }}
    >
      <fieldset>
        <legend className="mono mb-2 text-[10px] uppercase tracking-[0.16em] text-ink-faint">{multi.legend}</legend>
        <div className="flex flex-wrap gap-2">
          {multi.options.map((o, i) => {
            const on = selected.includes(o.id);
            return (
              <label
                key={o.id}
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-medium leading-snug transition-colors focus-within:ring-2 focus-within:ring-accent-cyan/40 sm:min-h-[36px] ${
                  on ? "border-accent-cyan bg-accent-cyan/10 text-ink" : "border-white/15 text-ink hover:border-accent-cyan/60 light:border-ink/15"
                }`}
              >
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(o.id)} data-cz-action={i === 0 ? "" : undefined} />
                <span aria-hidden="true" className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${on ? "border-accent-cyan bg-accent-cyan text-void" : "border-ink/30"}`}>
                  {on ? "✓" : ""}
                </span>
                {o.label}
              </label>
            );
          })}
        </div>
      </fieldset>
      <button type="submit" disabled={!selected.length} className={`${chipPrimary} mt-2.5 disabled:cursor-not-allowed disabled:opacity-40`}>
        {multi.submit}
      </button>
    </form>
  );
}

