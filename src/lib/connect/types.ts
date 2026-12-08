/**
 * CatchZone Connect — the shapes passed between the rules engine and the panel.
 * Replies are plain data: the panel renders text as text (never HTML) and
 * every action resolves to an allowlisted route, a booking event id or an
 * enquiry topic.
 */
import type { BookingEventId } from "@/data/booking";
import type { OfferId } from "@/data/pricing";
import type { Budget, FeatureId, IndustryId, ProblemId, ServiceKey } from "@/lib/connect/interpret";
import type { LeadTopic } from "@/lib/connect/leads";
import type { RouteId } from "@/lib/connect/routes";

export type StepId =
  | "start" | "menu"
  | "website:new" | "website:essential" | "website:bespoke"
  | "hosp:start" | "hosp:essential" | "hosp:ordering" | "hosp:advanced"
  | "improve:start" | "improve:slow" | "improve:dated" | "improve:broken" | "improve:unsure"
  | "ai:start" | "ai:assistant" | "ai:receptionist" | "ai:concierge" | "ai:automation" | "ai:review" | "ai:advanced"
  | "compare:menu" | "compare:websites" | "compare:assistant-concierge" | "compare:receptionist-voice" | "compare:web-mobile"
  | "care:start" | "care:external"
  | "hr:start" | "hr:calc" | "hr:compare" | "hr:trust"
  | "voice:start" | "voice:pilot" | "voice:languages"
  | "software:start" | "software:web-app" | "software:mobile" | "software:platform" | "software:ecosystem"
  | "work:start" | "work:apps"
  | "bookings"
  | "prices" | "payments" | "ownership" | "accounts" | "how-works" | "timescales"
  | "quote" | "book" | "human";

export type Action =
  /** Continue the conversation with a prepared step. */
  | { kind: "step"; label: string; step: StepId }
  /** Go to an allowlisted page or section (Connect minimises so the page can be seen). */
  | { kind: "nav"; label: string; route: RouteId }
  /** Open the in-conversation enquiry form for a topic. */
  | { kind: "quote"; label: string; topic: LeadTopic; combination?: OfferId[] }
  /** A configured Cal.com event; the panel shows it only when the event is bookable. */
  | { kind: "book"; label: string; event: BookingEventId }
  /** A plain mailto link to the CatchZone inbox (no personal details added). */
  | { kind: "email"; label: string };

/** A recommendation card. Prices, inclusions and extras come from the central catalogue. */
export interface Card {
  offer: OfferId;
  /** Why this matches what the visitor said. */
  why?: string;
  /** Overrides the catalogue inclusions when a journey needs specific points. */
  points?: string[];
  /** A short qualification shown under the points (e.g. what is scoped separately). */
  note?: string;
  /** Small label above the card, e.g. "Simplest first" or "Optional". */
  tag?: string;
  /** Relevant portfolio example. */
  example?: { label: string; route: RouteId };
  /** Hide the catalogue's optional enhancements on this card. */
  noExtras?: boolean;
}

export interface CompareTable {
  title: string;
  columns: string[];
  rows: { label: string; values: string[] }[];
  note?: string;
}

export interface PriceRow {
  label: string;
  price: string;
  route: RouteId;
}

export interface MultiChoice {
  id: "hospitality";
  legend: string;
  options: { id: string; label: string }[];
  submit: string;
}

export interface Reply {
  /** Paragraphs of plain text. */
  say: string[];
  /** What Connect recognised in a typed message, shown as small tags. */
  heard?: string[];
  cards?: Card[];
  compare?: CompareTable;
  prices?: PriceRow[];
  /** Show the shared School HR licence calculator, optionally pre-filled. */
  calculator?: { staff?: number };
  /** Show the published apps with their store links. */
  apps?: boolean;
  /** A small multiple-choice question (checkboxes + continue). */
  multi?: MultiChoice;
  actions: Action[];
  /** Navigate straight away (only for an explicit "take me to …"). */
  go?: RouteId;
  /** Open the enquiry form straight away for this topic. */
  lead?: LeadTopic;
  /** The question this reply asks, so a short typed answer ("85") is understood. */
  awaiting?: "headcount" | "budget";
}

/** Everything Connect remembers during one visit — in memory only, never stored. */
export interface ConnectState {
  industries: IndustryId[];
  problems: ProblemId[];
  features: FeatureId[];
  negated: ServiceKey[];
  languages: string[];
  hasWebsite: boolean;
  noWebsite: boolean;
  budget?: Budget;
  headcount?: number;
  /** Offers most recently recommended (for follow-ups and the enquiry). */
  offers: OfferId[];
  /** Default topic for "Request a quotation". */
  topic: LeadTopic;
  /** The last question asked, so short answers make sense. */
  awaiting?: "headcount" | "budget";
  step?: StepId;
}

export const EMPTY_STATE: ConnectState = {
  industries: [],
  problems: [],
  features: [],
  negated: [],
  languages: [],
  hasWebsite: false,
  noWebsite: false,
  offers: [],
  topic: "general",
};
