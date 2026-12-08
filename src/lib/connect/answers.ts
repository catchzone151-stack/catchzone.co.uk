/**
 * CatchZone Connect — approved answers, comparisons and guided journeys.
 *
 * Every price, inclusion and term comes from the central catalogue
 * (`src/data/pricing.ts`), the School HR licence maths
 * (`src/lib/schoolHrPricing.ts`) or existing approved page copy. Nothing
 * here is generated; nothing outside the catalogue is offered.
 */
import { isBookable, type BookingEventId } from "@/data/booking";
import {
  careTerms,
  combinationName,
  combinations,
  entryAmount,
  findCombination,
  formatGBP,
  formatPrice,
  offerById,
  pricingFaqs,
  priceSentence,
  projectTerms,
  type OfferId,
  type Price,
} from "@/data/pricing";
import { PACKAGES } from "@/data/schoolHr";
import { servicePages } from "@/data/servicePages";
import { VOICE_PRICING_NOTE, VOICE_START_OPTIONS } from "@/data/voice/commercial";
import { INDUSTRIES, type IndustryGroup, type IndustryId } from "@/lib/connect/interpret";
import type { LeadTopic } from "@/lib/connect/leads";
import { OFFER_ROUTE } from "@/lib/connect/routes";
import type { Action, Card, CompareTable, ConnectState, PriceRow, Reply, StepId } from "@/lib/connect/types";
import {
  SCHOOL_HR_LARGE_STAFF,
  SCHOOL_HR_ONBOARDING_FROM,
  SCHOOL_HR_PLANS,
  SCHOOL_HR_TAILORED_NOTE,
  compareSchoolHrPlans,
} from "@/lib/schoolHrPricing";

/* ------------------------------------------------------------------ */
/* Price wording (always from the catalogue)                           */
/* ------------------------------------------------------------------ */

const offer = (id: OfferId) => offerById(id)!;

/** Lower-case price for a card headline: "from £750", "£150 fixed price", "from £595 + from £99 / month". */
export function cardPrice(price: Price): string {
  switch (price.kind) {
    case "fixed":
      return `${formatGBP(price.amount)} fixed price`;
    case "from":
      return `from ${formatGBP(price.amount)}`;
    case "monthly":
      return `${formatGBP(price.amount)} / month`;
    case "from-monthly":
      return `from ${formatGBP(price.amount)} / month`;
    case "setup-monthly":
      return `from ${formatGBP(price.setup)} + from ${formatGBP(price.monthly)} / month`;
    case "per-employee":
      return `from ${formatGBP(price.perEmployeeMonthly)} per employee / month`;
    case "tailored":
      return "tailored quotation";
  }
}

/** "Essential Business Website — from £750." */
export const cardHeadline = (id: OfferId) => `${offer(id).name} — ${cardPrice(offer(id).price)}.`;

/** Price for a list row: "From £395 + from £79 / month", "£150", "Tailored quotation". */
export function listPrice(price: Price): string {
  if (price.kind === "setup-monthly") return `From ${formatGBP(price.setup)} + from ${formatGBP(price.monthly)} / month`;
  if (price.kind === "per-employee") return `From ${formatGBP(price.perEmployeeMonthly)} per employee / month`;
  return formatPrice(price);
}

/** "from £750" — for sentences. */
const P = (id: OfferId) => priceSentence(offer(id).price);
/** "£150" — the entry figure for sentences. */
const A = (id: OfferId) => formatGBP(entryAmount(offer(id).price)!);

const priceRow = (id: OfferId): PriceRow => ({ label: offer(id).name, price: listPrice(offer(id).price), route: OFFER_ROUTE[id] });

/* ------------------------------------------------------------------ */
/* Common actions                                                      */
/* ------------------------------------------------------------------ */

const step = (s: StepId, label: string): Action => ({ kind: "step", step: s, label });
const quote = (topic: LeadTopic, label = "Request a quotation"): Action => ({ kind: "quote", topic, label });

/**
 * A booking action when the Cal.com event is configured; otherwise the honest
 * fallback (Connect explains and offers the call-request form). Never claims
 * a booking has been made.
 */
export function bookAction(event: BookingEventId = "consultation", label = "Arrange a consultation", fallback?: Action): Action {
  if (isBookable(event)) return { kind: "book", event, label };
  return fallback ?? step("book", label);
}

const consult = () => bookAction("consultation", "Arrange a consultation");

export const MENU_ACTIONS: Action[] = [
  step("website:new", "I need a new website"),
  step("improve:start", "Improve my current website"),
  step("ai:start", "AI & automation"),
  step("software:start", "Apps & software"),
  step("hr:start", "School HR"),
  step("voice:start", "CatchZone Voice"),
  step("care:start", "Website care"),
  step("work:start", "See your work"),
  step("prices", "Prices & how it works"),
  step("human", "Speak to someone"),
];

const faq = (start: string) => pricingFaqs.find((f) => f.q.startsWith(start))!.a;
const careTerm = (start: string) => careTerms.find((t) => t.startsWith(start))!;

/* ------------------------------------------------------------------ */
/* Comparisons                                                         */
/* ------------------------------------------------------------------ */

function fromServicePage(slug: "ai-assistants" | "ai-receptionists"): CompareTable {
  const c = servicePages[slug].compare!;
  return { title: c.title, columns: [...c.columns], rows: c.rows.map((r) => ({ label: r.label, values: [r.a, r.b] })) };
}

export const COMPARE_WEBSITES: CompareTable = {
  title: "Essential or Professional Bespoke?",
  columns: ["Essential Business Website", "Professional Bespoke Website"],
  rows: [
    { label: "Starting price", values: [formatPrice(offer("essential-website").price), formatPrice(offer("premium-website").price)] },
    { label: "Design", values: ["CatchZone’s proven framework, adapted to your logo, colours and imagery", "Designed from scratch around your brand, content and customers"] },
    { label: "Pages", values: ["Up to 5 straightforward pages", "More pages, scoped to your content"] },
    { label: "Best for", values: ["Getting online quickly with a credible, professional site", "Making a strong impression and competing on experience"] },
    { label: "Goes further with", values: ["Links to booking or ordering services you already use", "Richer interaction and deeper search and conversion work"] },
  ],
  note: offer("premium-website").note,
};

export const COMPARE_WEB_MOBILE: CompareTable = {
  title: "Web application or mobile app?",
  columns: ["Custom Web Application", "Android & iOS App"],
  rows: [
    { label: "Starting price", values: [formatPrice(offer("web-application").price), formatPrice(offer("mobile-app").price)] },
    { label: "Where it runs", values: ["Any modern browser on desktop, tablet and phone", "Installed from Google Play and the App Store"] },
    { label: "App stores", values: ["Not needed", "Standard store submission preparation and assistance"] },
    { label: "Accounts you need", values: ["Your web address and hosting", "Your own Apple Developer and Google Play Console accounts"] },
    { label: "Best for", values: ["Portals, booking or ordering systems and internal tools", "Customers who use you often and value an installed app"] },
  ],
};

export function compareCare(): CompareTable {
  const [e, b, s] = (["essential-care", "business-care", "systems-care"] as const).map(offer);
  return {
    title: "Care plans compared",
    columns: [e!.name, b!.name, s!.name],
    rows: [
      { label: "Price", values: [formatPrice(e!.price), formatPrice(b!.price), formatPrice(s!.price)] },
      { label: "Support time", values: ["Up to 30 minutes a month", "Up to 90 minutes a month", "Up to 2 hours a month"] },
      { label: "Response target", values: ["2 working days", "1 working day (priority)", "4 business hours for critical issues"] },
      { label: "Best for", values: [e!.summary, b!.summary, s!.summary] },
    ],
    note: `${careTerm("Support time is not unlimited")} ${careTerm("Plans start")}`,
  };
}

export function compareSchoolHr(): CompareTable {
  const [ess, std] = PACKAGES;
  return {
    title: "School HR licences compared",
    columns: [ess!.name, std!.name],
    rows: [
      { label: "Per employee", values: [`${ess!.price} / month`, `${std!.price} / month`] },
      { label: "Minimum", values: [`${formatGBP(SCHOOL_HR_PLANS.essentials.minimumAnnual)} a year`, `${formatGBP(SCHOOL_HR_PLANS.standard.minimumAnnual)} a year`] },
      { label: "For", values: [ess!.positioning, std!.positioning] },
      { label: "Includes", values: [ess!.features.slice(0, 6).join(" · "), `Everything in Essentials, plus ${std!.features.slice(0, 5).join(" · ")}`] },
    ],
    note: `Billed annually. Basic onboarding from ${formatGBP(SCHOOL_HR_ONBOARDING_FROM)}, invoiced separately.`,
  };
}

/* ------------------------------------------------------------------ */
/* Industry-aware wording                                              */
/* ------------------------------------------------------------------ */

function mainGroup(s: ConnectState): IndustryGroup | undefined {
  return s.industries.length ? INDUSTRIES[s.industries[s.industries.length - 1]!].group : undefined;
}

export const industryLabel = (id: IndustryId) => INDUSTRIES[id].label;

function receptionistWhy(s: ConnectState): string {
  switch (mainGroup(s)) {
    case "driving":
      return "Answers while you’re teaching, takes each caller’s name, number and reason, and emails you a summary to pick up between lessons.";
    case "trades":
      return "Answers while you’re on a job, captures the details of each enquiry and forwards anything urgent.";
    case "hospitality":
      return "Answers during busy service, handles opening times and common questions, and takes messages.";
    case "property":
      return "Answers viewing and valuation enquiries, captures the caller’s details and passes urgent calls on.";
    case "professional":
      return "Answers while you’re with clients, captures each caller’s details and reason, and forwards urgent calls.";
    default:
      return "Covers busy periods and out-of-hours, so callers aren’t left with voicemail.";
  }
}

/* ------------------------------------------------------------------ */
/* Budget wording                                                      */
/* ------------------------------------------------------------------ */

/** True when an offer's entry figure sits within a stated budget. */
export function withinBudget(id: OfferId, s: ConnectState, strict = false): boolean | undefined {
  const b = s.budget;
  const entry = entryAmount(offer(id).price);
  if (!b || entry === undefined || b.monthly) return undefined;
  if (b.mode === "min") return true;
  const limit = b.mode === "around" ? b.amount * 1.1 : b.amount;
  return strict ? entry < limit : entry <= limit;
}

function budgetPhrase(s: ConnectState): string {
  const b = s.budget!;
  const amount = formatGBP(b.amount);
  return b.mode === "max" ? `up to ${amount}` : b.mode === "min" ? `over ${amount}` : b.mode === "around" ? `around ${amount}` : amount;
}

/** One honest sentence about a budget and an offer, or nothing. */
export function budgetLine(id: OfferId, s: ConnectState): string | undefined {
  const fits = withinBudget(id, s);
  if (fits === undefined) return undefined;
  return fits
    ? `${offer(id).name} — ${P(id)} — fits a budget of ${budgetPhrase(s)}.`
    : `${offer(id).name} starts ${P(id)}, so it’s above a budget of ${budgetPhrase(s)}.`;
}

/* ------------------------------------------------------------------ */
/* Journeys                                                            */
/* ------------------------------------------------------------------ */

const ESSENTIAL_RESTAURANT_POINTS = [
  "Mobile-friendly restaurant website",
  "Menu and business information",
  "Contact details",
  "Existing booking service link or supported embed",
];

export const HOSPITALITY_QUESTION = "We can help with that. What would you like customers to do on your website?";

export const HOSPITALITY_OPTIONS = [
  { id: "menus", label: "View menus and opening hours" },
  { id: "tables", label: "Reserve tables" },
  { id: "ordering", label: "Order online" },
  { id: "contact", label: "Find you and get in touch" },
  { id: "bespoke", label: "Something more bespoke" },
] as const;

/** Missed calls mentioned earlier in the conversation → the AI Receptionist joins the recommendation. */
function receptionistCard(s: ConnectState): Card[] {
  return s.problems.includes("missed-calls")
    ? [{ offer: "ai-receptionist", tag: "For the missed calls", why: "Answers when the team is busy — opening times, bookings and menu questions — takes messages and passes urgent calls on.", noExtras: true }]
    : [];
}

/** Menus / tables / ordering → the simplest suitable recommendation. */
export function hospitalityRecommendation(selected: readonly string[], s: ConnectState): Reply {
  const nextSteps: Action[] = [
    step("compare:websites", `Compare with a bespoke website (${P("premium-website")})`),
    { kind: "nav", label: "Explore relevant work", route: "work-clients" },
    step("ai:automation", "Automate bookings and enquiries"),
  ];
  if (selected.includes("bespoke") && !selected.includes("ordering")) {
    return {
      say: [
        "For a design-led website built around your restaurant’s brand, the Professional Bespoke Website is the right fit. If menus, hours and a booking link are enough, the Essential Business Website does that for less.",
      ],
      cards: [
        { offer: "premium-website", why: "Designed from scratch around your brand, menus and atmosphere — with your existing booking service linked or embedded.", note: "A custom booking system or advanced ordering integration is separately scoped.", example: { label: "Explore our work", route: "work" } },
        { offer: "essential-website", tag: "Simplest option", why: "Menus, opening hours, contact details and your booking link — quick to launch.", points: ESSENTIAL_RESTAURANT_POINTS, noExtras: true },
        ...receptionistCard(s),
      ],
      actions: [quote("premium-website"), ...nextSteps.slice(1), consult()],
    };
  }
  if (selected.includes("ordering")) {
    return {
      say: [
        "Online ordering can work in two ways, and the simpler one is usually the right place to start.",
        ...(selected.includes("tables") ? ["Table reservations work the same way: your existing booking service, linked or embedded."] : []),
      ],
      cards: [
        {
          offer: "essential-website",
          tag: "Simplest first",
          why: "Link to or embed the ordering service you already use, alongside your menu and contact details.",
          points: ["Mobile-friendly website with your menu", "Contact details and opening hours", "A link to your existing ordering service", "Existing booking service link or supported embed"],
          note: "A custom booking system or advanced ordering integration is separately scoped.",
          noExtras: true,
          example: { label: "Explore relevant work", route: "work-clients" },
        },
        {
          offer: "web-application",
          tag: "Your own ordering system",
          why: "Menus, orders and notifications built around how your kitchen works — when a third-party service isn’t right for you.",
          note: "Scoped individually; payments and integrations are agreed in your proposal.",
        },
        ...receptionistCard(s),
      ],
      actions: [quote("essential-website"), ...nextSteps, consult()],
    };
  }
  const budget = budgetLine("essential-website", s);
  return {
    say: [
      selected.includes("tables")
        ? "For menus, opening hours and table reservations, the Essential Business Website is the right fit: your existing booking service handles the reservations — linked or embedded — and the website makes them easy to reach."
        : "For menus, opening hours and helping customers find and contact you, the Essential Business Website is the right fit — and if you use a booking service, it can be linked or embedded.",
      ...(budget ? [budget] : []),
    ],
    cards: [
      {
        offer: "essential-website",
        why: "Everything a restaurant needs to be found, show its menu and take bookings — without paying for a custom system.",
        points: ESSENTIAL_RESTAURANT_POINTS,
        note: "A custom booking system or advanced ordering integration is separately scoped.",
        noExtras: true,
        example: { label: "Explore relevant work", route: "work-clients" },
      },
      ...receptionistCard(s),
    ],
    actions: [quote("essential-website", "Request a quotation"), ...nextSteps, consult()],
  };
}

/** Hospitality + missed calls: simplest first, then what to add only if it helps. */
export function hospitalityCalls(s: ConnectState): Reply {
  const label = s.industries.length ? industryLabel(s.industries[s.industries.length - 1]!) : "business";
  const needsWebsite = !s.hasWebsite && !s.negated.includes("website");
  const cards: Card[] = [
    {
      offer: "ai-receptionist",
      tag: "Start here",
      why: "Answers when the team is busy, handles opening times, menu and delivery-area questions, takes messages and passes urgent calls on.",
    },
  ];
  if (needsWebsite) {
    cards.push({
      offer: "essential-website",
      tag: "If you don’t have a website yet",
      why: "Your menu, hours and an ordering or booking link online — so fewer customers need to call at all.",
      points: ESSENTIAL_RESTAURANT_POINTS,
      noExtras: true,
    });
  }
  cards.push({
    offer: "business-automation",
    tag: "Later, if it helps",
    why: "Sends call messages and enquiries straight to the right place — a spreadsheet, inbox or team member — automatically.",
    noExtras: true,
  });
  return {
    say: [
      `Two things are going on for your ${label}: calls you can’t answer during busy periods, and how orders and enquiries reach you.`,
      "Start with the simplest fix — an AI Receptionist — and add the others only if they solve a real problem.",
    ],
    cards,
    actions: [step("compare:receptionist-voice", "How is this different from Voice?"), quote("ai-receptionist"), consult(), { kind: "nav", label: "AI Receptionists in detail", route: "ai-receptionists" }],
  };
}

/** School HR licence figures for a headcount, using the shared calculation. */
export function schoolHrEstimate(staff: number, s: ConnectState, intro?: string): Reply {
  const [ess, std] = compareSchoolHrPlans(staff);
  const minimum = [ess, std].filter((q) => q!.minimumApplies).map((q) => q!.plan.name);
  const lines = [
    ...(intro ? [intro] : []),
    `For ${staff} staff, the annual licence would be ${formatGBP(ess!.annual)} on Essentials (${formatGBP(ess!.monthlyEquivalent)} a month equivalent) or ${formatGBP(std!.annual)} on Standard (${formatGBP(std!.monthlyEquivalent)} a month).${
      minimum.length ? ` The minimum annual fee applies to ${minimum.join(" and ")}.` : ""
    }`,
    `Basic onboarding from ${formatGBP(SCHOOL_HR_ONBOARDING_FROM)} is invoiced separately, so a first-year estimate on Essentials is ${formatGBP(ess!.firstYear)}.`,
  ];
  if (staff >= SCHOOL_HR_LARGE_STAFF || s.industries.includes("academy-trust")) lines.push(SCHOOL_HR_TAILORED_NOTE);
  return {
    say: lines,
    calculator: { staff },
    actions: [
      quote("school-hr", "Request a quotation"),
      bookAction("school-hr-demo", "Book a School HR demonstration", quote("school-hr", "Request a demonstration")),
      step("hr:compare", "Compare Essentials and Standard"),
      ...(s.industries.includes("academy-trust") ? [] : [step("hr:trust", "We’re a trust or several schools")]),
    ],
  };
}

/** Languages a visitor mentioned → Voice, plus one clarifying question. */
export function voiceLanguages(supported: string[], unsupported: string[]): Reply {
  const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  const say: string[] = [];
  if (supported.length) {
    say.push(`${list(supported)} ${supported.length === 1 ? "is" : supported.length === 2 ? "are both" : "are all"} on CatchZone Voice’s supported language list.`);
  }
  if (unsupported.length) {
    say.push(`${list(unsupported)} ${unsupported.length === 1 ? "isn’t" : "aren’t"} on the current supported list, so we’d check your requirements before recommending anything.`);
  }
  say.push("Is this for live conversations between your team and customers, or for answering questions on your website in more than one language?");
  return {
    say,
    actions: [
      step("voice:start", "Live conversations (CatchZone Voice)"),
      step("ai:assistant", "Questions on our website"),
      { kind: "nav", label: "See all supported languages", route: "voice-languages" },
    ],
  };
}

/** A stated budget with no particular service: what fits, honestly. */
export function budgetOptionsReply(s: ConnectState, strict: boolean): Reply {
  const b = s.budget!;
  if (b.monthly) {
    const rows = (["essential-care", "business-care", "systems-care", "ai-assistant", "ai-receptionist"] as const).filter((id) => {
      const p = offer(id).price;
      const monthly = p.kind === "setup-monthly" ? p.monthly : entryAmount(p)!;
      return monthly <= b.amount * (b.mode === "around" ? 1.1 : 1);
    });
    return {
      say: rows.length
        ? [`With a monthly budget of ${budgetPhrase(s)}, these ongoing services fit:`, "The AI services also have a one-off implementation fee, shown with the price."]
        : [`Our care plans start at ${formatPrice(offer("essential-care").price)}, so ${budgetPhrase(s)} a month is just below them.`],
      prices: rows.map(priceRow),
      actions: [step("care:start", "Compare care plans"), quote("general", "Request a quotation"), consult()],
    };
  }
  const candidates: OfferId[] = [
    "website-health-check",
    "automation-review",
    "website-improvement",
    "ai-assistant",
    "business-automation",
    "ai-receptionist",
    "essential-website",
    "digital-concierge",
    "essential-care",
    "business-care",
    "premium-website",
    "web-application",
    "mobile-app",
    "business-system",
    "complete-ecosystem",
  ];
  const fits = candidates.filter((id) => withinBudget(id, s, strict));
  if (fits.length > 8 || b.mode === "min") {
    return {
      say: [`A budget of ${budgetPhrase(s)} covers most of what we do. What would you like it to achieve?`],
      actions: MENU_ACTIONS.slice(0, 6).concat([{ kind: "nav", label: "Full pricing", route: "pricing" }]),
      awaiting: undefined,
    };
  }
  if (!fits.length) {
    return {
      say: [
        `Our smallest fixed-price services start at ${A("website-health-check")} — a Website Health Check or a Business Automation Review — so a budget of ${budgetPhrase(s)} is just below them.`,
        "Tell us what you need and we’ll suggest the most sensible first step.",
      ],
      actions: [quote("general", "Ask for a suggestion"), step("human", "Speak to someone")],
    };
  }
  return {
    say: [
      `${strict ? "Under" : "For"} ${formatGBP(b.amount)}, these are good places to start:`,
      "Each figure is a starting point for a clearly defined scope; monthly services are shown per month.",
    ],
    prices: fits.map(priceRow),
    actions: [step("improve:start", "Improve my current website"), step("ai:review", "Find what to automate"), step("care:start", "Website care plans"), quote("general")],
  };
}

/** A website request with a budget. */
export function websiteBudget(s: ConnectState): Reply {
  const essentialFits = withinBudget("essential-website", s);
  const bespokeFits = withinBudget("premium-website", s);
  if (essentialFits && bespokeFits) {
    return {
      say: [`Both website options fit a budget of ${budgetPhrase(s)}: Essential ${P("essential-website")} and Professional Bespoke ${P("premium-website")}. The difference is how much is designed around you.`],
      compare: COMPARE_WEBSITES,
      actions: [step("website:essential", "Essential sounds right"), step("website:bespoke", "Bespoke sounds right"), quote("general"), consult()],
    };
  }
  if (essentialFits) {
    return {
      say: [budgetLine("essential-website", s)!, budgetLine("premium-website", s)!],
      cards: [{ offer: "essential-website", why: "A professional, fast, mobile-friendly website that helps customers find you and get in touch.", example: { label: "See client websites", route: "work-clients" } }],
      actions: [step("compare:websites", "Compare with a bespoke website"), quote("essential-website"), consult(), step("care:start", "Add website care")],
    };
  }
  return {
    say: [
      `Our most affordable new website is the Essential Business Website, ${P("essential-website")} — just above a budget of ${budgetPhrase(s)}.`,
      `If you already have a website, the Website Improvement Package (${A("website-improvement")}) may be all you need.`,
    ],
    cards: [{ offer: "essential-website" }, { offer: "website-improvement", tag: "If you already have a website" }],
    actions: [quote("essential-website"), step("improve:start", "Improve my current website"), consult()],
  };
}

/** Two engineering services in one message — the approved combined-build pricing, simplest option shown too. */
export function combinedBuild(services: OfferId[]): Reply {
  const [a, b] = services as [OfferId, OfferId];
  if (b === "premium-website" || b === "essential-website") return combinedBuild([b, a]);
  const website = a === "premium-website" || a === "essential-website";
  const other = website ? b : a;
  const pair = website ? (["premium-website", other] as const) : ([a, b] as const);
  const combo = findCombination(pair);
  const short = other === "mobile-app" ? "app" : offer(other).shortName.toLowerCase();
  const say = website
    ? [
        `Two parts, then: a website and ${other === "mobile-app" ? "an" : "a"} ${short}.`,
        `If a straightforward website is enough, that’s an Essential Business Website (${P("essential-website")}) alongside the ${offer(other).name} (${P(other)}).`,
        ...(combo ? [`For a bespoke website and the ${short} designed and built together, the combined build starts from ${formatGBP(combo.from)} — shared development reduces duplication.`] : []),
      ]
    : [
        `The ${offer(a).name} (${P(a)}) and ${offer(b).name} (${P(b)}) can be built together${combo ? `, with a combined starting price of ${formatGBP(combo.from)} where shared development reduces duplication` : ""}.`,
      ];
  return {
    say,
    cards: website ? [{ offer: other }, { offer: "essential-website", tag: "Simplest website", noExtras: true }] : [{ offer: a }, { offer: b }],
    prices: combo ? [{ label: `${combinationName(combo)} (combined build)`, price: `From ${formatGBP(combo.from)}`, route: "pricing-combos" }] : undefined,
    actions: [
      ...(combo ? [{ kind: "quote" as const, topic: "combination" as const, combination: [...combo.services], label: "Quote for the combined build" }] : []),
      quote(other),
      ...(website ? [step("compare:websites", "Essential or bespoke website?")] : [step("compare:web-mobile", "Compare the two")]),
      consult(),
      { kind: "nav", label: "Combined builds", route: "pricing-combos" },
    ],
  };
}

/** What a business type usually needs — one clarifying question. */
export function industryQuestion(id: IndustryId): Reply {
  const group = INDUSTRIES[id].group;
  const label = industryLabel(id);
  const say = [`Thanks — what would help your ${label} most?`];
  switch (group) {
    case "hospitality":
      return { say, actions: [step("hosp:start", "A website with menus or bookings"), step("ai:receptionist", "Answering calls when we’re busy"), step("ai:assistant", "Answering customer questions"), step("software:web-app", "Our own ordering or booking system")] };
    case "education":
      return { say, actions: [step("hr:start", "Staff leave and HR (School HR)"), step("website:new", "A new website"), step("ai:automation", "Less admin and copying"), step("human", "Something else — speak to someone")] };
    case "travel":
    case "contact":
      return { say, actions: [step("voice:start", "Conversations in other languages"), step("ai:receptionist", "Answering more calls"), step("ai:assistant", "Answering questions online"), step("website:new", "A new website")] };
    case "retail":
      return { say, actions: [step("website:new", "A new website"), step("ai:assistant", "Answering customer questions"), step("ai:automation", "Less admin and copying"), step("improve:start", "Improving our current website")] };
    default:
      return { say, actions: [step("website:new", "A website that brings in work"), step("ai:receptionist", "Answering calls while I’m busy"), step("ai:automation", "Less admin and copying"), step("improve:start", "Improving my current website")] };
  }
}

/** A cheaper route from the last recommendation — honest, never a made-up discount. */
export function cheaperOption(last: OfferId | undefined, s: ConnectState): Reply {
  switch (last) {
    case "premium-website":
      return { say: [`The Essential Business Website, ${P("essential-website")}, is the more affordable route to a professional site.`], cards: [{ offer: "essential-website" }], actions: [step("compare:websites", "Compare the two"), quote("essential-website"), consult()] };
    case "essential-website":
      return {
        say: [
          `The Essential Business Website is our most affordable new website. ${s.hasWebsite ? "As you already have a website, the" : "If you already have a website, the"} Website Improvement Package (${A("website-improvement")}) may be all you need.`,
        ],
        cards: [{ offer: "website-improvement" }],
        actions: [quote("website-improvement"), quote("essential-website", "Stay with Essential"), consult()],
      };
    case "ai-receptionist":
      return { say: [`If most calls are simple questions, an AI Website Assistant (${P("ai-assistant")}) can answer them online instead — though it won’t answer the phone.`], cards: [{ offer: "ai-assistant" }], actions: [quote("ai-assistant"), step("ai:receptionist", "Back to the receptionist"), consult()] };
    case "ai-assistant":
      return { say: [`A Custom Digital Concierge (${P("digital-concierge")}) costs more to set up but has no monthly AI usage charges. Or start with a Business Automation Review (${A("automation-review")}) to find the most valuable first step.`], cards: [{ offer: "digital-concierge" }, { offer: "automation-review" }], actions: [step("compare:assistant-concierge", "Compare assistant and concierge"), quote("general"), consult()] };
    case "business-automation":
      return { say: [`The Business Automation Review (${A("automation-review")}) is the lowest-cost start: it identifies what’s worth automating, simplest first, with indicative costs.`], cards: [{ offer: "automation-review" }], actions: [quote("automation-review"), consult()] };
    case "complete-ecosystem":
    case "business-system":
    case "web-application":
    case "mobile-app":
      return {
        say: ["A smaller first version keeps the cost down — start with the part that solves the biggest problem and add the rest later. If the need is simpler, a website or one automation may be enough."],
        prices: (["essential-website", "business-automation", "web-application", "mobile-app"] as const).map(priceRow),
        actions: [quote("general", "Ask for the simplest option"), consult()],
      };
    case "business-care":
    case "systems-care":
      return { say: [`Essential Care (${formatPrice(offer("essential-care").price)}) covers monitoring, updates, backup checks and form checks for a straightforward website.`], cards: [{ offer: "essential-care" }], actions: [quote("essential-care", "Choose Essential Care"), step("care:start", "Compare all plans")] };
    default:
      return STEPS.prices(s);
  }
}

/* ------------------------------------------------------------------ */
/* Prepared steps                                                      */
/* ------------------------------------------------------------------ */

const voicePilot = VOICE_START_OPTIONS.find((o) => o.id === "pilot")!;

export const STEPS: Record<StepId, (s: ConnectState) => Reply> = {
  start: () => ({
    say: [
      "Hello — I’m CatchZone Connect, your digital concierge.",
      "Tell me about your business or what you’d like to improve, and I’ll point you to the right service, price and next step. Choose an option or type in your own words.",
    ],
    actions: MENU_ACTIONS,
  }),
  menu: () => ({ say: ["What would you like to explore?"], actions: MENU_ACTIONS }),

  /* ---------------- Websites ---------------- */
  "website:new": (s) => ({
    say: [
      s.industries.length ? `A website for your ${industryLabel(s.industries[s.industries.length - 1]!)} — happy to help.` : "Happy to help.",
      "What should the new website mainly do?",
    ],
    actions: [
      step("website:essential", "Look professional and bring in enquiries"),
      step("hosp:start", "Show menus or take table bookings"),
      step("website:bespoke", "Stand out with a fully bespoke design"),
      step("software:web-app", "Customer accounts, portals or custom tools"),
      step("compare:websites", "Help me compare the options"),
      step("improve:start", "I already have a website"),
    ],
  }),
  "website:essential": (s) => {
    const budget = budgetLine("essential-website", s);
    return {
      say: ["An Essential Business Website is the right starting point: a professional, fast, mobile-friendly site that helps customers find you and get in touch.", ...(budget ? [budget] : [])],
      cards: [{ offer: "essential-website", why: "Clear, credible and quick to launch — built on CatchZone’s proven design framework, adapted to your brand.", example: { label: "See client websites", route: "work-clients" } }],
      actions: [step("compare:websites", "Compare with a bespoke website"), quote("essential-website"), consult(), step("care:start", "Add website care")],
    };
  },
  "website:bespoke": (s) => {
    const budget = budgetLine("premium-website", s);
    return {
      say: ["A Professional Bespoke Website is designed from scratch around your brand, content and customers — for businesses that need to stand apart.", ...(budget ? [budget] : [])],
      cards: [{ offer: "premium-website", why: "Built to make a strong impression and turn visitors into enquiries.", note: offer("premium-website").note, example: { label: "Explore our work", route: "work" } }],
      actions: [step("compare:websites", "Compare with Essential"), quote("premium-website"), consult(), { kind: "nav", label: "Explore our work", route: "work" }],
    };
  },
  "compare:websites": () => ({
    say: ["Here’s the difference in short:"],
    compare: COMPARE_WEBSITES,
    actions: [step("website:essential", "Essential sounds right"), step("website:bespoke", "Bespoke sounds right"), quote("general"), consult()],
  }),

  /* ---------------- Hospitality ---------------- */
  "hosp:start": () => ({
    say: [HOSPITALITY_QUESTION],
    multi: { id: "hospitality", legend: "Choose all that apply", options: [...HOSPITALITY_OPTIONS], submit: "Continue" },
    actions: [step("hosp:advanced", "Explore a more advanced solution"), step("improve:start", "I already have a website")],
  }),
  "hosp:essential": (s) => hospitalityRecommendation(["menus", "tables"], s),
  "hosp:ordering": (s) => hospitalityRecommendation(["ordering"], s),
  "hosp:advanced": () => ({
    say: ["Beyond a straightforward website, these are the most useful next steps for hospitality businesses. Which interests you?"],
    actions: [
      step("website:bespoke", "A bespoke, design-led website"),
      step("software:web-app", "Our own booking or ordering system"),
      step("ai:receptionist", "Answering calls when we’re busy"),
      step("ai:assistant", "Answering customer questions online"),
      step("software:mobile", "A customer app"),
    ],
  }),

  /* ---------------- Improving a website ---------------- */
  "improve:start": () => ({
    say: ["Let’s start with what you have. What’s the main issue with your current website?"],
    actions: [
      step("improve:slow", "It’s slow"),
      step("improve:dated", "It looks dated"),
      step("improve:broken", "Forms or features aren’t working"),
      step("ai:assistant", "Customers keep asking the same questions"),
      step("improve:unsure", "Not sure — I’d like an expert view"),
    ],
  }),
  "improve:slow": () => ({
    say: [
      `Start by finding out exactly why. A Website Health Check (${A("website-health-check")}) measures speed on mobile and desktop and lists what’s slowing it down, in priority order.`,
      `If the fixes are small, the Website Improvement Package (${A("website-improvement")}) includes the same check plus up to two hours of agreed fixes.`,
    ],
    cards: [
      { offer: "website-health-check", tag: "Start here", why: "Measured, not guessed: speed and Core Web Vitals on mobile and desktop, with prioritised fixes." },
      { offer: "website-improvement", why: "The full check, then up to 2 hours of agreed fixes such as image weight and broken links." },
    ],
    actions: [quote("website-health-check", "Request a Health Check"), quote("website-improvement", "Request the Improvement Package"), consult(), step("care:start", "Keep it fast with website care")],
  }),
  "improve:dated": () => ({
    say: [
      "If the design is the problem, there are two honest options: refresh the current site if it’s fundamentally sound, or rebuild it.",
      `A Website Health Check (${A("website-health-check")}) tells you which. If it’s a rebuild, an Essential Business Website starts ${P("essential-website")}.`,
    ],
    cards: [
      { offer: "website-health-check", tag: "Start here", why: "Tells you whether a refresh or a rebuild makes sense — before you spend more." },
      { offer: "essential-website", why: "A clean, modern rebuild on a proven framework, adapted to your brand." },
    ],
    actions: [step("compare:websites", "Compare Essential and bespoke"), quote("website-health-check", "Request a Health Check"), consult()],
  }),
  "improve:broken": () => ({
    say: [
      "Broken forms quietly cost enquiries, so they’re worth fixing quickly.",
      `The Website Improvement Package (${A("website-improvement")}) includes a full Website Health Check — which tests your forms, links and contact routes — plus up to two hours of agreed fixes.`,
    ],
    cards: [
      { offer: "website-improvement", tag: "Fix it", why: "Finds the problem and puts it right within an agreed scope." },
      { offer: "essential-care", tag: "Keep it working", why: "Contact form checks, uptime monitoring and routine updates every month.", note: careTerm("Websites built by someone else"), noExtras: true },
    ],
    actions: [quote("website-improvement"), consult(), step("care:start", "Compare care plans")],
  }),
  "improve:unsure": () => ({
    say: ["A Website Health Check gives you a clear, prioritised view of what’s working and what isn’t — in plain English — so you can decide what to do next, with us or anyone else."],
    cards: [{ offer: "website-health-check", why: "A fixed price and a written report you can act on." }],
    actions: [quote("website-health-check", "Request a Health Check"), step("improve:start", "Back to website problems"), consult()],
  }),

  /* ---------------- AI & automation ---------------- */
  "ai:start": () => ({
    say: ["AI and automation work best when they solve one clear problem. Which sounds most like yours?"],
    actions: [
      step("ai:assistant", "Customers ask the same questions"),
      step("ai:receptionist", "We miss phone calls"),
      step("ai:automation", "Too much copying and admin"),
      step("ai:concierge", "Guide visitors to the right service"),
      step("ai:review", "Not sure where to start"),
      step("ai:advanced", "Documents, data or AI in our own systems"),
    ],
  }),
  "ai:assistant": (s) => ({
    say: [
      s.negated.includes("website") || s.hasWebsite
        ? "You don’t need a new website for this. An AI Website Assistant sits on the website you already have and answers customer questions from information you approve."
        : "An AI Website Assistant answers customer questions from information you approve, captures enquiries and hands over to your team when it isn’t sure.",
      ...(s.languages.length ? ["Additional languages are an optional enhancement, assessed for your content."] : []),
    ],
    cards: [
      { offer: "ai-assistant", why: "Answers common questions at any hour, within approved topics, and captures enquiries for you." },
      { offer: "digital-concierge", tag: "Alternative", why: "Prefer fully predictable answers with no AI usage charges? A rule-based concierge — like this one.", noExtras: true },
    ],
    actions: [step("compare:assistant-concierge", "Compare the two"), quote("ai-assistant"), consult(), { kind: "nav", label: "AI Website Assistants in detail", route: "ai-assistants" }],
  }),
  "ai:receptionist": (s) => ({
    say: ["An AI Receptionist answers your phone when you can’t — it handles common questions, takes the caller’s details and reason, emails you a summary and passes urgent calls on."],
    cards: [{ offer: "ai-receptionist", why: receptionistWhy(s) }],
    actions: [step("compare:receptionist-voice", "Compare with CatchZone Voice"), quote("ai-receptionist"), consult(), { kind: "nav", label: "AI Receptionists in detail", route: "ai-receptionists" }],
  }),
  "ai:concierge": () => ({
    say: ["You’re using one now. A Custom Digital Concierge guides your visitors to the right service, explains prices from rules you approve and captures the enquiry — predictable, with no AI usage charges."],
    cards: [{ offer: "digital-concierge", why: "Turns browsing into a clear recommendation and a qualified enquiry." }],
    actions: [step("compare:assistant-concierge", "Compare with an AI assistant"), quote("digital-concierge"), consult(), { kind: "nav", label: "Digital Concierge in detail", route: "digital-concierge" }],
  }),
  "ai:automation": (s) => ({
    say: [
      s.problems.includes("copying")
        ? "That’s exactly the kind of work automation should take off your hands. Business Automation can send each new enquiry straight into your spreadsheet or CRM, with an instant acknowledgement to the customer — no copying."
        : "Business Automation takes one repetitive process — enquiries, reminders, follow-ups — and runs it automatically, using the tools you already use where their access allows.",
      `Not sure which process to start with? The Business Automation Review (${A("automation-review")}) finds the most valuable one first.`,
    ],
    cards: [
      { offer: "business-automation", why: s.problems.includes("copying") ? "One defined workflow — for example, enquiries into Excel automatically — tested with real examples." : "One defined workflow, tested with real examples before go-live." },
      { offer: "automation-review", tag: "Not sure where to start?", why: "Maps your processes and recommends automations, simplest first, with indicative costs.", noExtras: true },
    ],
    actions: [quote("business-automation", "Discuss an automation"), quote("automation-review", "Request an Automation Review"), consult(), { kind: "nav", label: "Business Automation in detail", route: "ai-business-automation" }],
  }),
  "ai:review": () => ({
    say: ["The Business Automation Review is the simplest place to start: a structured look at how enquiries, bookings and admin move through your business, and where automation would genuinely save time."],
    cards: [{ offer: "automation-review", why: "A written summary you can act on — with us or anyone else." }],
    actions: [quote("automation-review", "Request an Automation Review"), step("ai:automation", "Go straight to an automation"), consult()],
  }),
  "ai:advanced": () => ({
    say: ["Advanced AI work — document processing, data extraction or AI features inside your own systems — is quoted individually after a conversation about your data, security and processes."],
    cards: [{ offer: "advanced-ai", why: "Scoped around your systems, with review steps and human approval where needed." }],
    actions: [consult(), quote("advanced-ai", "Describe your requirements"), { kind: "nav", label: "Advanced AI in detail", route: "ai-advanced" }],
  }),

  /* ---------------- Comparisons ---------------- */
  "compare:menu": () => ({
    say: ["Which would you like to compare?"],
    actions: [
      step("compare:websites", "Essential or bespoke website"),
      step("compare:assistant-concierge", "AI Website Assistant or Digital Concierge"),
      step("compare:receptionist-voice", "AI Receptionist or CatchZone Voice"),
      step("compare:web-mobile", "Web application or mobile app"),
      step("care:start", "Care plans"),
      step("hr:compare", "School HR licences"),
    ],
  }),
  "compare:assistant-concierge": () => ({
    say: [servicePages["ai-assistants"].compare!.intro ?? "Both live on your website."],
    compare: fromServicePage("ai-assistants"),
    actions: [step("ai:assistant", "AI Website Assistant"), step("ai:concierge", "Digital Concierge"), consult()],
  }),
  "compare:receptionist-voice": () => ({
    say: ["They solve different problems. An AI Receptionist answers your business calls automatically; CatchZone Voice translates a live conversation between your adviser and your customer, each in their own language."],
    compare: fromServicePage("ai-receptionists"),
    actions: [step("ai:receptionist", "AI Receptionist"), step("voice:start", "CatchZone Voice"), consult()],
  }),
  "compare:web-mobile": () => ({
    say: [`Both start ${P("web-application")} — the difference is where your customers use it.`],
    compare: COMPARE_WEB_MOBILE,
    actions: [step("software:web-app", "Web application"), step("software:mobile", "Mobile app"), step("work:apps", "See our published apps"), consult()],
  }),

  /* ---------------- Care ---------------- */
  "care:start": () => ({
    say: ["Yes. Every website we build can be looked after on a monthly care plan, so it stays updated, backed up and working. Choose the level of attention it needs:"],
    compare: compareCare(),
    actions: [
      quote("essential-care", "Choose Essential Care"),
      quote("business-care", "Choose Business Care"),
      quote("systems-care", "Discuss Systems Care"),
      step("care:external", "Our website was built by someone else"),
      { kind: "nav", label: "Care plans in detail", route: "maintenance" },
    ],
  }),
  "care:external": () => ({
    say: [`${careTerm("Websites built by someone else")} It confirms the site is in a state we can look after responsibly.`],
    cards: [{ offer: "website-health-check", why: "The first step before any care plan for a website we didn’t build." }],
    actions: [quote("website-health-check", "Request a Health Check"), step("care:start", "Back to care plans")],
  }),

  /* ---------------- School HR ---------------- */
  "hr:start": () => ({
    say: [
      "CatchZone School HR handles leave, TOIL, additional hours and return-to-work forms, with headteacher approvals — in one place.",
      `Licences are priced per employee and billed annually: Essentials from ${formatGBP(SCHOOL_HR_PLANS.essentials.perEmployeeMonthly)} and Standard from ${formatGBP(SCHOOL_HR_PLANS.standard.perEmployeeMonthly)} per employee a month. How many staff does your school have? I’ll work out both.`,
    ],
    actions: [
      step("hr:calc", "Show the licence calculator"),
      step("hr:compare", "Compare Essentials and Standard"),
      step("hr:trust", "We’re a trust or several schools"),
      quote("school-hr", "Request a demonstration"),
      { kind: "nav", label: "Printable overview", route: "school-hr-overview" },
    ],
    awaiting: "headcount",
  }),
  "hr:calc": (s) => ({
    say: ["Count everyone who’ll use the system — teaching, support and office staff. The calculator uses the same figures as our School HR page."],
    calculator: { staff: s.headcount },
    actions: [quote("school-hr", "Request a quotation"), step("hr:compare", "Compare Essentials and Standard"), step("hr:trust", "We’re a trust or several schools")],
    awaiting: "headcount",
  }),
  "hr:compare": () => ({
    say: ["Essentials covers everyday staff requests and approvals; Standard adds staff records, documents, training and onboarding."],
    compare: compareSchoolHr(),
    actions: [step("hr:calc", "Estimate our licence"), quote("school-hr", "Request a quotation"), { kind: "nav", label: "School HR pricing", route: "school-hr-pricing" }],
  }),
  "hr:trust": () => ({
    say: [SCHOOL_HR_TAILORED_NOTE, "Tell us how many schools and staff are involved and what you use now, and we’ll prepare a tailored proposal."],
    actions: [
      quote("school-hr", "Discuss trust arrangements"),
      bookAction("school-hr-demo", "Book a School HR demonstration", quote("school-hr", "Request a demonstration")),
      step("hr:calc", "Estimate one school’s licence"),
    ],
  }),

  /* ---------------- Voice ---------------- */
  "voice:start": () => ({
    say: [
      "Your advisers. Any supported language. One conversation.",
      "CatchZone Voice translates live conversations between your advisers and customers, each speaking their own language — for contact centres, travel, hospitality and service teams.",
      VOICE_PRICING_NOTE,
    ],
    actions: [
      { kind: "nav", label: "Supported languages", route: "voice-languages" },
      quote("voice", "Request a tailored quotation"),
      bookAction("voice-demo", "Book a live demonstration", quote("voice", "Request a demonstration")),
      step("voice:pilot", "Discuss a paid pilot"),
      step("compare:receptionist-voice", "Voice or an AI Receptionist?"),
      { kind: "nav", label: "Printable overview", route: "voice-overview" },
    ],
  }),
  "voice:pilot": () => ({
    say: [voicePilot.body, "Its scope, duration and success measures are agreed in writing before it starts."],
    actions: [quote("voice", voicePilot.cta), { kind: "nav", label: "Voice for business", route: "voice-business" }, step("voice:start", "Back to CatchZone Voice")],
  }),
  "voice:languages": (s) => voiceLanguages(s.languages, []),

  /* ---------------- Software ---------------- */
  "software:start": () => ({
    say: ["What are you picturing?"],
    actions: [
      step("software:web-app", "A web application or customer portal"),
      step("software:mobile", "An Android and iOS app"),
      step("software:platform", "An internal platform or dashboards"),
      step("software:ecosystem", "Everything connected"),
      step("compare:web-mobile", "Web app or mobile app?"),
    ],
  }),
  "software:web-app": () => ({
    say: [`A Custom Web Application starts ${P("web-application")} for an agreed starter scope.`],
    cards: [{ offer: "web-application", why: "Runs securely in any browser — ideal for portals, booking or ordering systems and internal tools, with no app store needed.", example: { label: "See our product systems", route: "work-products" } }],
    actions: [step("compare:web-mobile", "Compare with a mobile app"), quote("web-application"), consult(), { kind: "nav", label: "Combined builds", route: "pricing-combos" }],
  }),
  "software:mobile": () => ({
    say: [`An Android & iOS App starts ${P("mobile-app")}. ${faq("Do you build apps for both").replace(/^Yes\.\s*/, "")}`],
    cards: [{ offer: "mobile-app", why: "Designed around your users and built for both platforms.", note: "You own your Apple Developer and Google Play Console accounts; we work through invited access.", example: { label: "See our published apps", route: "work-apps" } }],
    actions: [
      step("work:apps", "See our published apps"),
      step("compare:web-mobile", "Compare with a web application"),
      step("accounts", "Do I need developer accounts?"),
      quote("mobile-app"),
      consult(),
    ],
  }),
  "software:platform": () => ({
    say: ["A Business Platform brings your people, processes and information together — replacing disconnected tools and repetitive manual work."],
    cards: [{ offer: "business-system", why: "Dashboards, defined workflows and user roles, with reporting and integrations as agreed." }],
    actions: [quote("business-system"), consult(), step("ai:automation", "Start smaller with one automation"), { kind: "nav", label: "Platforms in detail", route: "systems" }],
  }),
  "software:ecosystem": () => ({
    say: [
      "A Complete Digital Ecosystem connects your website, applications, operational systems and data. Most businesses don’t start here — if one or two parts solve the problem, start there and connect the rest later.",
      "Combined builds have their own starting prices where shared development reduces duplication:",
    ],
    cards: [{ offer: "complete-ecosystem", why: "One connected system, engineered to work together." }],
    prices: combinations.map((c) => ({ label: combinationName(c), price: `From ${formatGBP(c.from)}`, route: "pricing-combos" as const })),
    actions: [quote("complete-ecosystem", "Discuss an ecosystem"), consult(), { kind: "nav", label: "Combined builds", route: "pricing-combos" }],
  }),

  /* ---------------- Work ---------------- */
  "work:start": () => ({
    say: ["Which work would you like to see?"],
    actions: [
      step("work:apps", "Published apps"),
      { kind: "nav", label: "Client websites", route: "work-clients" },
      { kind: "nav", label: "Product systems", route: "work-products" },
      { kind: "nav", label: "All our work", route: "work" },
    ],
  }),
  "work:apps": () => ({
    say: ["These are our published apps — each one designed, built and run by CatchZone:"],
    apps: true,
    actions: [step("software:mobile", "An app like these"), { kind: "nav", label: "Apps on our work page", route: "work-apps" }],
  }),

  /* ---------------- Bookings (a feature many businesses ask for) ---------------- */
  bookings: () => ({
    say: ["Would a link to (or embed of) a booking service you already use be enough, or do you need your own booking system?"],
    actions: [step("website:essential", "A link or embed is fine"), step("software:web-app", "Our own booking system"), step("ai:receptionist", "Bookings by phone")],
  }),

  /* ---------------- Information ---------------- */
  prices: () => ({
    say: ["Here’s where our main services start. Each figure is a starting point for a clearly defined scope; your quotation follows a short conversation."],
    prices: (
      [
        "automation-review",
        "business-automation",
        "ai-assistant",
        "ai-receptionist",
        "digital-concierge",
        "website-health-check",
        "website-improvement",
        "essential-website",
        "premium-website",
        "essential-care",
        "web-application",
        "mobile-app",
        "business-system",
        "complete-ecosystem",
        "school-hr",
        "voice",
      ] as const
    ).map(priceRow),
    actions: [
      { kind: "nav", label: "Full pricing", route: "pricing" },
      step("compare:menu", "Compare services"),
      step("how-works", "How it works"),
      step("payments", "How payments work"),
      quote("general"),
    ],
  }),
  payments: () => ({
    say: [faq("How do payments work?")],
    actions: [{ kind: "nav", label: "Payment terms", route: "pricing-payments" }, step("ownership", "Who owns the work?"), quote("general"), step("menu", "Something else")],
  }),
  ownership: () => ({
    say: [projectTerms.find((t) => t.title.startsWith("Ownership"))!.body],
    actions: [{ kind: "nav", label: "Project terms", route: "pricing-payments" }, quote("general"), step("menu", "Something else")],
  }),
  accounts: () => ({
    say: [faq("Do I need my own developer accounts?")],
    actions: [step("software:mobile", "Mobile app pricing"), quote("mobile-app"), step("menu", "Something else")],
  }),
  "how-works": () => ({
    say: [
      "Here’s how it works:",
      "1. Tell us what you need — here, through the enquiry form or on a call.",
      "2. We agree the scope together and send a written proposal: what’s included, what isn’t and what you receive at handover.",
      "3. Work starts with the first payment stage, with agreed review points along the way.",
      "4. We test, launch and hand over — and can look after it afterwards on a care plan.",
    ],
    actions: [quote("general"), consult(), step("payments", "How do payments work?"), step("timescales", "How long does it take?")],
  }),
  timescales: () => ({
    say: ["Timescales depend on scope, and your written proposal sets out the schedule before anything starts. Tell us when you’d like to launch and we’ll say honestly whether it’s realistic."],
    actions: [quote("general", "Tell us your timescale"), consult(), step("how-works", "How does it work?")],
  }),

  /* ---------------- Quote, booking and people ---------------- */
  quote: (s) =>
    s.offers.length
      ? { say: ["Of course. A few details and we’ll prepare your quotation. Nothing is sent until you check and confirm it."], actions: [], lead: s.topic }
      : {
          say: ["Happy to. What would you like a quotation for?"],
          actions: [
            step("website:new", "A website"),
            step("ai:start", "AI or automation"),
            step("software:start", "An app or software"),
            step("care:start", "Website care"),
            step("hr:start", "School HR"),
            quote("general", "Something else — describe it"),
          ],
        },
  book: () =>
    isBookable("consultation")
      ? {
          say: ["You can choose a time for a consultation in our booking calendar. It opens in a window here — nothing is booked until you confirm a time there."],
          actions: [{ kind: "book", event: "consultation", label: "Choose a consultation time" }, quote("call", "Ask us to call you instead")],
        }
      : {
          say: [
            "Online booking isn’t open just yet, so I can’t book a time for you directly.",
            "Leave your details and preferred contact method, and someone from CatchZone will get in touch to arrange a call — or use the consultation request form.",
          ],
          actions: [quote("call", "Request a call"), { kind: "nav", label: "Consultation request form", route: "consultation" }, step("human", "Other ways to reach us")],
        },
  human: () => ({
    say: [
      "You can reach the CatchZone team directly at info@catchzone.co.uk — Monday to Friday, 09:00–18:00 (UK time).",
      "Or leave your details here and the right person will get back to you.",
    ],
    actions: [quote("general", "Leave my details"), { kind: "email", label: "Email info@catchzone.co.uk" }, quote("call", "Request a call back")],
  }),
};
