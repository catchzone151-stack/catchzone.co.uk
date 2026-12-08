/**
 * CatchZone Connect — enquiry vocabulary shared by the panel and the API.
 *
 * Every value a visitor can send is one of these ids; the server re-validates
 * each one and only ever emails the labels defined here.
 */
import { budgetOptions, legacyBudgetOptions } from "@/data/project-config";
import { categories, combinationName, findCombination, offerById, offers, type OfferId } from "@/data/pricing";
import { FEATURES, INDUSTRIES, PROBLEMS, type Budget, type FeatureId, type ProblemId } from "@/lib/connect/interpret";
import type { ConnectState } from "@/lib/connect/types";

/** A catalogue offer, an approved combined build, a call request or a general enquiry. */
export type LeadTopic = OfferId | "combination" | "call" | "general";

const OFFER_IDS = new Set<string>(offers.map((o) => o.id));

export const isOfferId = (value: unknown): value is OfferId => typeof value === "string" && OFFER_IDS.has(value);

export const isLeadTopic = (value: unknown): value is LeadTopic =>
  isOfferId(value) || value === "combination" || value === "call" || value === "general";

export function leadTopicLabel(topic: LeadTopic): string {
  if (topic === "combination") return "Combined build";
  if (topic === "call") return "Call request";
  if (topic === "general") return "General enquiry";
  return offerById(topic)!.name;
}

export const CONTACT_PREFERENCES = [
  { id: "email", label: "Email" },
  { id: "phone", label: "Phone" },
  { id: "either", label: "Either" },
] as const;
export type ContactPreference = (typeof CONTACT_PREFERENCES)[number]["id"];

export const TIMESCALE_OPTIONS = [
  { id: "asap", label: "As soon as possible" },
  { id: "1-3-months", label: "Within 1–3 months" },
  { id: "3-6-months", label: "In 3–6 months" },
  { id: "exploring", label: "Just exploring" },
] as const;

/** The same budget bands as Start a Project (owner-approved, central). */
export const BUDGET_OPTIONS = budgetOptions;

/** Labels for every budget id the API accepts, including retired bands and the old assistant's bands. */
export const BUDGET_LABELS = new Map<string, string>([
  ...[...budgetOptions, ...legacyBudgetOptions].map((o) => [o.id, o.label] as const),
  ["under-5k", "Under £5k"],
  ["5k-10k", "£5k – £10k"],
  ["25k-plus", "£25k+"],
]);

/** Maps a budget the visitor typed onto the nearest Start a Project band (pre-fills the form; editable). */
export function budgetBand(budget: Budget | undefined): string {
  if (!budget) return "";
  if (budget.monthly) return "monthly";
  const n = budget.amount;
  // "Under £500" is a ceiling: it belongs in the under-£500 band.
  if (n < 500 || (budget.mode === "max" && n <= 500)) return "under-500";
  if (n <= 1000) return "500-1k";
  if (n <= 3500) return "1k-3500";
  if (n <= 6500) return "3500-6500";
  if (n <= 15000) return "6500-15k";
  return "15k-plus";
}

export const LEAD_LIMITS = { name: 120, organisation: 160, email: 200, phone: 40, message: 3000, page: 200 } as const;
export const PHONE_RE = /^[+()\d\s.-]{6,40}$/;
export const PAGE_RE = /^\/[A-Za-z0-9/_-]{0,199}$/;
/** At most this many recommended offers travel with an enquiry. */
export const MAX_RECOMMENDED = 4;

/* ------------------------------------------------------------------ */
/* Enquiry context — what the conversation established, carried into   */
/* the enquiry form (editable), the request payload and the email.     */
/* ------------------------------------------------------------------ */

export const MAX_CONTEXT_ITEMS = 8;
export const BUSINESS_TYPE_MAX = 80;

export interface EnquiryContext {
  /** The service the enquiry is about (never silently "General enquiry" after a recommendation). */
  topic: LeadTopic;
  /** An approved combined build, when topic is "combination". */
  combination?: OfferId[];
  /** Offers recommended in the conversation (ids only — no transcript). */
  recommended: OfferId[];
  /** "Restaurant", "Driving school"… — editable free text. */
  businessType: string;
  /** Features and needs Connect recognised (whitelisted ids). */
  features: FeatureId[];
  problems: ProblemId[];
  /** Start a Project budget band id, from a budget the visitor mentioned. */
  budget: string;
  /** School HR headcount and licence. */
  staff?: number;
  plan?: string;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Builds the enquiry context from the conversation. A "general" request made
 * after Connect recommended something keeps that recommendation as the
 * service (the visitor can still change it in the form).
 */
export function enquiryContext(
  request: { topic: LeadTopic; combination?: OfferId[]; staff?: number; plan?: string },
  state: ConnectState,
): EnquiryContext {
  let topic = request.topic;
  let combination: OfferId[] | undefined;
  if (topic === "combination") {
    const combo = request.combination ? findCombination(request.combination) : undefined;
    if (combo) combination = [...combo.services];
    else topic = state.offers[0] ?? "general";
  }
  if (topic === "general" && state.offers.length) topic = state.offers[0]!;
  const industry = state.industries[state.industries.length - 1];
  return {
    topic,
    combination,
    recommended: state.offers.slice(0, MAX_RECOMMENDED),
    businessType: industry ? cap(INDUSTRIES[industry].label) : "",
    features: state.features.slice(0, MAX_CONTEXT_ITEMS),
    problems: state.problems.slice(0, MAX_CONTEXT_ITEMS),
    budget: budgetBand(state.budget),
    staff: request.staff ?? state.headcount,
    plan: request.plan,
  };
}

/** Label for the enquiry subject: an offer, an approved combined build, a call or a general enquiry. */
export function enquiryServiceLabel(topic: LeadTopic, combination?: readonly string[]): string {
  if (topic === "combination") {
    const combo = combination ? findCombination(combination) : undefined;
    return combo ? `${combinationName(combo)} (combined build)` : leadTopicLabel(topic);
  }
  return leadTopicLabel(topic);
}

export const featureLabel = (id: FeatureId) => cap(FEATURES[id].label);
export const problemLabel = (id: ProblemId) => cap(PROBLEMS[id].label);
export const isFeatureId = (v: unknown): v is FeatureId => typeof v === "string" && Object.prototype.hasOwnProperty.call(FEATURES, v);
export const isProblemId = (v: unknown): v is ProblemId => typeof v === "string" && Object.prototype.hasOwnProperty.call(PROBLEMS, v);

/** Grouped choices for the enquiry form's service picker (catalogue order). */
export const SERVICE_GROUPS: { label: string; options: { id: LeadTopic; label: string }[] }[] = [
  ...categories.map((c) => ({
    label: c.shortName,
    options: offers.filter((o) => o.category === c.id).map((o) => ({ id: o.id as LeadTopic, label: o.name })),
  })),
  {
    label: "Other",
    options: [
      { id: "call", label: leadTopicLabel("call") },
      { id: "general", label: "Something else / not sure yet" },
    ],
  },
];
