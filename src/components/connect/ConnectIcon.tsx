import type { CategoryId, OfferId } from "@/data/pricing";
import { offerById } from "@/data/pricing";

/**
 * Line icons for CatchZone Connect (24px grid, 1.6 stroke, currentColor).
 * Original, minimal glyphs — no icon library.
 */
export type ConnectIconName =
  | "ai" | "web" | "apps" | "care" | "hr" | "voice" | "pricing" | "work" | "quote" | "talk"
  | "compare" | "calc" | "calendar" | "phone" | "mail" | "form" | "discover" | "arrange" | "chat" | "spark";

const PATHS: Record<ConnectIconName, string> = {
  ai: "M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0Z",
  web: "M3.5 6.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-11ZM3.5 9h17M6.5 6.8h.01M8.8 6.8h.01",
  apps: "M7.5 3.5h9a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1.5-1.5ZM10.5 17.5h3",
  care: "M12 20.5s-7.5-4.3-7.5-10a4.3 4.3 0 0 1 7.5-2.8 4.3 4.3 0 0 1 7.5 2.8c0 5.7-7.5 10-7.5 10ZM8 12h2.2l1.3-2.4 1.8 4.6 1.2-2.2H16",
  hr: "M9 10.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.5 19.5a5.5 5.5 0 0 1 11 0M16 11a2.5 2.5 0 1 0 0-5M17.5 19.5H20.5a4.5 4.5 0 0 0-3.8-4.4",
  voice: "M12 3.5a2.8 2.8 0 0 1 2.8 2.8v5.4a2.8 2.8 0 0 1-5.6 0V6.3A2.8 2.8 0 0 1 12 3.5ZM6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3.5",
  pricing: "M4 12.6V5.5A1.5 1.5 0 0 1 5.5 4h7.1l7.4 7.4a1.5 1.5 0 0 1 0 2.1l-6.5 6.5a1.5 1.5 0 0 1-2.1 0L4 12.6ZM8.5 8.5h.01",
  work: "M4 7.5h16v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-11ZM9 7.5V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M4 12.5h16",
  quote: "M6.5 3.5h7l4 4v12a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1ZM13.5 3.5v4h4M8.5 12h7M8.5 15.5h5",
  talk: "M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H10l-4 3.5v-3.5h.5a2 2 0 0 1-2-2v-7ZM8.5 10h.01M12 10h.01M15.5 10h.01",
  compare: "M7 4.5v15M17 4.5v15M4 8h6M14 16h6M4 8l3-3.5L10 8M14 16l3 3.5 3-3.5",
  calc: "M6.5 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1ZM8.5 7h7v3h-7zM8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01M8.5 17h.01M12 17h.01M15.5 17h.01",
  calendar: "M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1ZM4 10h16M8.5 3.5V7M15.5 3.5V7M8 14h3",
  phone: "M5.5 4h3l1.5 4-2 1.3a10 10 0 0 0 6.7 6.7l1.3-2 4 1.5v3a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 4 5.6 1.5 1.5 0 0 1 5.5 4Z",
  mail: "M4.5 6h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1ZM4 7l8 6 8-6",
  form: "M5.5 4h13a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM8 8.5h8M8 12h8M8 15.5h4.5",
  discover: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM15.5 8.5l-2 5-5 2 2-5 5-2Z",
  arrange: "M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1ZM4 10h16M8.5 3.5V7M15.5 3.5V7M9 15l2 2 4-4",
  chat: "M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H10l-4 3.5v-3.5h.5a2 2 0 0 1-2-2v-7Z",
  spark: "M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8L12 3.5ZM18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z",
};

export function ConnectIcon({ name, className = "h-5 w-5" }: { name: ConnectIconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const CATEGORY_ICON: Record<CategoryId, ConnectIconName> = {
  "ai-automation": "ai",
  websites: "web",
  products: "hr",
  care: "care",
  software: "apps",
};

/** The icon for an offer's card: its category, with Voice distinguished from School HR. */
export function offerIcon(id: OfferId): ConnectIconName {
  if (id === "voice") return "voice";
  return CATEGORY_ICON[offerById(id)!.category];
}
