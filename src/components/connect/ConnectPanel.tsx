"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { BookCallLink } from "@/components/booking/BookCallLink";
import { ConnectCore } from "@/components/connect/ConnectCore";
import { ConnectLeadForm, type LeadRequest } from "@/components/connect/ConnectLeadForm";
import { SchoolHrCalculator } from "@/components/school-hr/SchoolHrCalculator";
import { offerById, paymentTerms } from "@/data/pricing";
import { projects } from "@/data/projects";
import { cardHeadline } from "@/lib/connect/answers";
import { chooseOptions, chooseStep, optionEcho, respond, startConversation, type Turn } from "@/lib/connect/engine";
import { OFFER_ROUTE, routeTarget, type RouteId } from "@/lib/connect/routes";
import type { Action, Card, CompareTable, ConnectState, Reply, StepId } from "@/lib/connect/types";
import { leadTopicLabel, type LeadTopic } from "@/lib/connect/leads";

type Entry =
  | { id: number; from: "connect"; reply: Reply }
  | { id: number; from: "visitor"; text: string }
  | { id: number; from: "notice"; text: string };

let entryId = 0;
const nextId = () => ++entryId;

const PUBLISHED_APPS = projects.filter((p) => p.playStoreUrl || p.appStoreUrl);

const chip =
  "inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-left text-[13px] font-medium leading-snug text-ink transition-colors hover:border-accent-cyan/60 hover:text-accent-cyan focus-visible:border-accent-cyan sm:min-h-[36px] light:border-ink/15";
const chipPrimary =
  "inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-accent-cyan/45 bg-accent-cyan/10 px-3.5 py-2 text-left text-[13px] font-semibold leading-snug text-ink transition-colors hover:bg-accent-cyan/20 sm:min-h-[36px]";
const iconBtn =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-white/5 hover:text-ink light:hover:bg-ink/5";

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const focusAfter = useRef<"latest" | "lead" | "input" | null>(null);

  const [entries, setEntries] = useState<Entry[]>(() => {
    const turn = startConversation(pathname);
    return [{ id: nextId(), from: "connect", reply: turn.reply }];
  });
  const [state, setState] = useState<ConnectState>(() => startConversation(pathname).state);
  const [lead, setLead] = useState<LeadRequest | null>(null);
  const [text, setText] = useState("");
  const [announce, setAnnounce] = useState("");
  const [active, setActive] = useState(false);
  const [ack, setAck] = useState(0);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const handledJourney = useRef(0);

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
    const target = lead ? panel?.querySelector<HTMLElement>("#cz-lead-name, [data-cz-lead-focus]") : panel?.querySelector<HTMLElement>("[data-cz-action]");
    (target ?? inputRef.current ?? panel)?.focus();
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

  /* ---- After each turn: bring the newest reply into view and place focus ---- */
  useLayoutEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const latest = log.querySelector<HTMLElement>("[data-cz-latest]");
    if (latest) log.scrollTop = Math.max(0, log.scrollTop + latest.getBoundingClientRect().top - log.getBoundingClientRect().top - 12);
    const target = focusAfter.current;
    focusAfter.current = null;
    if (!target || !open) return;
    if (target === "lead") log.querySelector<HTMLElement>("#cz-lead-name")?.focus();
    else if (target === "input") inputRef.current?.focus();
    // Focus the start of the new reply (not its last button) so it is read from the top;
    // the next Tab reaches its first option.
    else (latest ?? inputRef.current)?.focus({ preventScroll: true });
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
      setAnnounce(announceText(reply));
      pulse();
      if (reply.cards?.length) setAck((n) => n + 1);
      if (reply.lead) {
        setLead({ topic: reply.lead, recommended: turn.state.offers, staff: turn.state.headcount });
        focusAfter.current = "lead";
      } else {
        setLead(null);
        focusAfter.current = "latest";
      }
      if (reply.go) navigate(reply.go);
    },
    [navigate, pulse],
  );

  /* ---- Journeys requested by buttons elsewhere on the site ---- */
  useEffect(() => {
    if (!journey || journey.nonce === handledJourney.current) return;
    handledJourney.current = journey.nonce;
    apply(chooseStep(journey.step, state));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journey]);

  function startLead(topic: LeadTopic, label: string, staff?: number, plan?: string) {
    setEntries((e) => [
      ...e,
      { id: nextId(), from: "visitor", text: label },
      {
        id: nextId(),
        from: "connect",
        reply: {
          say: [
            topic === "call"
              ? "Of course. Leave your details and how you’d like to be contacted, and we’ll arrange a call. Nothing is sent until you check and confirm it."
              : `Of course — a few details about ${topic === "general" ? "what you need" : leadTopicLabel(topic)} and we’ll prepare your quotation. Nothing is sent until you check and confirm it.`,
          ],
          actions: [],
        },
      },
    ]);
    setState((s) => ({ ...s, topic }));
    setLead({ topic, recommended: state.offers, staff: staff ?? state.headcount, plan });
    focusAfter.current = "lead";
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
        startLead(action.topic, action.label);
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
    apply(respond(value, state, pathname), value);
  }

  function restart() {
    const turn = startConversation(pathname);
    setEntries([{ id: nextId(), from: "connect", reply: turn.reply }]);
    setState(turn.state);
    setLead(null);
    setConfirmEnd(false);
    setAnnounce("Conversation restarted. " + announceText(turn.reply));
    focusAfter.current = "latest";
  }

  function requestClose() {
    if (entries.length > 1 && !confirmEnd) {
      setConfirmEnd(true);
      return;
    }
    onClose();
  }

  const latestConnect = [...entries].reverse().find((e) => e.from === "connect")?.id;

  return (
    <div
      ref={panelRef}
      id="connect-panel"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      tabIndex={-1}
      data-no-print
      className={`cz-panel fixed z-[110] ${open ? "flex" : "hidden"} flex-col overflow-hidden rounded-[1.4rem] border border-white/10 bg-void/95 shadow-[0_30px_90px_-24px_rgba(0,0,0,0.8)] outline-none backdrop-blur-xl light:border-ink/10 light:shadow-[0_24px_64px_-28px_rgba(14,17,22,0.35)]`}
    >
      {/* Header */}
      <div className="cz-panel-head relative flex items-center gap-2 border-b border-line px-3.5 py-3">
        <ConnectCore state={active ? "active" : "hover"} ack={ack} className="h-10 w-10 shrink-0" />
        <div className="min-w-0 flex-1">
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

      {/* Conversation */}
      <div ref={logRef} className="cz-scroll relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {announce}
        </p>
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
              <li key={entry.id} data-cz-latest={latest ? "" : undefined} tabIndex={latest ? -1 : undefined} className="outline-none">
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
            key={`${lead.topic}-${lead.plan ?? ""}-${lead.staff ?? ""}`}
            request={lead}
            state={state}
            page={pathname}
            onCancel={() => {
              setLead(null);
              focusAfter.current = "input";
            }}
            onSent={() => {
              setLead(null);
              setEntries((e) => [
                ...e,
                {
                  id: nextId(),
                  from: "connect",
                  reply: {
                    say: ["Thank you — your enquiry has been sent. Someone from CatchZone will be in touch using your preferred contact method."],
                    actions: [
                      { kind: "step", step: "menu", label: "Explore something else" },
                      { kind: "nav", route: "work", label: "See our work" },
                    ],
                  },
                },
              ]);
              setAnnounce("Thank you — your enquiry has been sent. Someone from CatchZone will be in touch.");
              setAck((n) => n + 1);
            }}
          />
        )}
      </div>

      {/* Typed messages are interpreted by prepared rules in the browser — never sent anywhere. */}
      <form onSubmit={submitText} className="flex items-center gap-2 border-t border-line px-3 py-3">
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
  onQuote: (topic: LeadTopic, label: string, staff?: number, plan?: string) => void;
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

      {reply.cards?.map((card) => (
        <RecommendationCard
          key={card.offer}
          card={card}
          onNavigate={onNavigate}
          onQuote={onQuote}
          interactive={latest}
          // Don't repeat a next step that is already offered underneath the reply.
          quoteOffered={reply.actions.some((a) => a.kind === "quote" && a.topic === card.offer)}
          exampleOffered={Boolean(card.example) && reply.actions.some((a) => a.kind === "nav" && a.route === card.example?.route)}
        />
      ))}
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
          onRequestQuote={({ plan, staff }) => onQuote("school-hr", `Request a quotation — ${plan === "standard" ? "Standard" : "Essentials"}, ${staff} staff`, staff, plan)}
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
  interactive,
  quoteOffered = false,
  exampleOffered = false,
}: {
  card: Card;
  onNavigate: (r: RouteId) => void;
  onQuote: (topic: LeadTopic, label: string) => void;
  interactive: boolean;
  quoteOffered?: boolean;
  exampleOffered?: boolean;
}) {
  const offer = offerById(card.offer)!;
  const headline = cardHeadline(card.offer);
  const [name, price] = headline.split(" — ");
  const points = (card.points ?? offer.includes).slice(0, 5);
  const extras = card.noExtras ? [] : (offer.extras ?? []).slice(0, 3);
  return (
    <article className="cz-card relative overflow-hidden rounded-2xl border border-line bg-surface p-4" aria-label={headline}>
      {card.tag && <p className="mono mb-2 text-[10px] uppercase tracking-[0.16em] text-accent-cyan">{card.tag}</p>}
      <h3 className="font-display text-[15px] font-bold leading-snug text-ink">
        {name} — <span className="text-accent-cyan">{price}</span>
      </h3>
      {card.why && <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">{card.why}</p>}
      <ul className="mt-3 space-y-1.5">
        {points.map((p) => (
          <li key={p} className="flex items-start gap-2 text-[12.5px] leading-snug text-ink">
            <span className="mt-[3px] flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-accent-cyan/15 text-[8px] text-accent-cyan" aria-hidden="true">
              ✓
            </span>
            {p}
          </li>
        ))}
      </ul>
      {card.note && <p className="mt-2.5 text-[12px] leading-relaxed text-ink-muted">{card.note}</p>}
      {extras.length > 0 && (
        <p className="mt-2.5 text-[12px] leading-relaxed text-ink-faint">
          <span className="font-semibold text-ink-muted">Optional enhancements:</span> {extras.join(" · ")}
        </p>
      )}
      <p className="mt-2.5 text-[11.5px] text-ink-faint">Payment: {paymentTerms[offer.payment].label}</p>
      {interactive && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {!quoteOffered && (
            <button type="button" onClick={() => onQuote(card.offer, `Request a quote — ${offer.shortName}`)} className="text-[12.5px] font-semibold text-accent-cyan hover:text-ink">
              Request a quote
            </button>
          )}
          <button type="button" onClick={() => onNavigate(OFFER_ROUTE[card.offer])} className="text-[12.5px] font-semibold text-ink-muted hover:text-ink">
            Details <span aria-hidden="true">→</span>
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

