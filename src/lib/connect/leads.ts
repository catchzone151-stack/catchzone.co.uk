/**
 * CatchZone Connect — enquiry vocabulary shared by the panel and the API.
 *
 * Every value a visitor can send is one of these ids; the server re-validates
 * each one and only ever emails the labels defined here.
 */
import { budgetOptions, legacyBudgetOptions } from "@/data/project-config";
import { offerById, offers, type OfferId } from "@/data/pricing";
import type { Budget } from "@/lib/connect/interpret";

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
