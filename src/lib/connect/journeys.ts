/**
 * Journeys that buttons elsewhere on the site may open CatchZone Connect with
 * (OpenConnectButton's `journey`). Kept tiny and separate so the launcher
 * doesn't load the rules engine until Connect is used.
 */
import type { StepId } from "@/lib/connect/types";

/** Journeys other page buttons may open Connect with (allowlisted). */
export const JOURNEYS: Record<string, StepId> = {
  website: "website:new",
  improve: "improve:start",
  ai: "ai:start",
  "ai-assistant": "ai:assistant",
  "ai-receptionist": "ai:receptionist",
  concierge: "ai:concierge",
  automation: "ai:automation",
  care: "care:start",
  "school-hr": "hr:start",
  voice: "voice:start",
  software: "software:start",
  compare: "compare:menu",
  work: "work:start",
  quote: "quote",
  book: "book",
};
