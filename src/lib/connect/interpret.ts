/**
 * CatchZone Connect — deterministic input interpretation.
 *
 * Turns one typed message into structured signals: industries, problems,
 * requested features, explicit services, questions, budget, school headcount,
 * languages, negations and navigation requests. Several can be found in one
 * message ("I run a takeaway and keep missing calls"). Nothing here calls a
 * network service or a generative AI model, and nothing is stored.
 */
import type { OfferId } from "@/data/pricing";
import { VOICE_LANGUAGES } from "@/data/voice/languages";
import { hasAny, normalise } from "@/lib/connect/text";
import { routeFromPhrase, type RouteId } from "@/lib/connect/routes";

/* ------------------------------------------------------------------ */
/* Vocabulary                                                          */
/* ------------------------------------------------------------------ */

export type IndustryId =
  | "restaurant" | "cafe" | "takeaway" | "hotel" | "travel"
  | "primary-school" | "secondary-school" | "school" | "academy-trust"
  | "estate-agent" | "property"
  | "electrician" | "plumber" | "trades"
  | "driving-instructor" | "driving-school"
  | "retail" | "ecommerce" | "professional" | "appointments"
  | "customer-service" | "contact-centre";

export type IndustryGroup = "hospitality" | "travel" | "education" | "property" | "trades" | "driving" | "retail" | "professional" | "contact";

export const INDUSTRIES: Record<IndustryId, { label: string; group: IndustryGroup; phrases: string[] }> = {
  restaurant: { label: "restaurant", group: "hospitality", phrases: ["restaurant", "restaurants", "bistro", "pub", "gastropub", "dining", "eatery", "brasserie", "steakhouse", "pizzeria"] },
  cafe: { label: "café", group: "hospitality", phrases: ["cafe", "coffee shop", "tea room", "tearoom", "bakery"] },
  takeaway: { label: "takeaway", group: "hospitality", phrases: ["takeaway", "takeaways", "take away", "fast food", "chip shop", "kebab shop", "pizza shop", "food delivery"] },
  hotel: { label: "hotel", group: "hospitality", phrases: ["hotel", "hotels", "guest house", "guesthouse", "bandb", "bed and breakfast", "holiday let", "holiday lets", "hostel"] },
  travel: { label: "travel company", group: "travel", phrases: ["travel company", "travel agent", "travel agency", "tour operator", "holiday company", "travel business", "tours"] },
  "primary-school": { label: "primary school", group: "education", phrases: ["primary school", "infant school", "junior school"] },
  "secondary-school": { label: "secondary school", group: "education", phrases: ["secondary school", "high school", "sixth form", "grammar school"] },
  school: { label: "school", group: "education", phrases: ["school", "a school", "nursery", "special school", "independent school", "headteacher", "head teacher", "teachers", "teaching staff", "school business manager"] },
  "academy-trust": { label: "academy trust", group: "education", phrases: ["academy trust", "multi academy trust", "trust of schools", "group of schools", "several schools", "multiple schools", "academy school"] },
  "estate-agent": { label: "estate agent", group: "property", phrases: ["estate agent", "estate agents", "estate agency", "letting agent", "letting agents", "lettings"] },
  property: { label: "property business", group: "property", phrases: ["property business", "property company", "property management", "landlord", "landlords", "property developer"] },
  electrician: { label: "electrician", group: "trades", phrases: ["electrician", "electrical contractor", "sparky"] },
  plumber: { label: "plumber", group: "trades", phrases: ["plumber", "plumbing", "heating engineer", "gas engineer", "boiler"] },
  trades: { label: "trades business", group: "trades", phrases: ["tradesperson", "tradesman", "tradesmen", "trades business", "builder", "builders", "roofer", "joiner", "carpenter", "decorator", "handyman", "plasterer", "landscaper", "gardener", "cleaner", "cleaning company", "locksmith"] },
  "driving-instructor": { label: "driving instructor", group: "driving", phrases: ["driving instructor", "driving teacher", "adi"] },
  "driving-school": { label: "driving school", group: "driving", phrases: ["driving school", "driving lessons", "driving lesson"] },
  retail: { label: "retailer", group: "retail", phrases: ["shop", "retailer", "retail", "boutique", "high street shop", "florist", "garden centre"] },
  ecommerce: { label: "e-commerce business", group: "retail", phrases: ["ecommerce", "online shop", "online store", "sell online", "selling online", "shopify", "webshop"] },
  professional: { label: "professional services business", group: "professional", phrases: ["professional services", "accountant", "accountants", "accountancy", "solicitor", "solicitors", "law firm", "lawyer", "consultant", "consultancy", "architect", "financial adviser", "financial advisor", "recruitment agency", "agency", "bookkeeper", "surveyor"] },
  appointments: { label: "appointment-based business", group: "professional", phrases: ["salon", "hair salon", "barber", "barbers", "beauty salon", "clinic", "dentist", "dental practice", "physio", "physiotherapist", "therapist", "vet", "gym", "personal trainer", "tutor", "tutoring"] },
  "customer-service": { label: "customer service team", group: "contact", phrases: ["customer service team", "customer services team", "customer support team", "customer care team", "our advisers", "our advisors", "our agents"] },
  "contact-centre": { label: "contact centre", group: "contact", phrases: ["contact centre", "contact center", "call centre", "call center", "contact centres", "call centres"] },
};

export type ProblemId =
  | "missed-calls" | "paperwork" | "repetitive-admin" | "copying" | "outdated-website" | "slow-website"
  | "broken-forms" | "scheduling" | "customer-questions" | "multilingual" | "staff-requests"
  | "approval-delays" | "reporting" | "disconnected-systems";

export const PROBLEMS: Record<ProblemId, { label: string; phrases: string[] }> = {
  "missed-calls": {
    label: "missed calls",
    phrases: [
      "missing calls", "missed calls", "miss calls", "miss phone calls", "missing phone calls", "miss a call", "missed call",
      "can not answer my phone", "can not answer the phone", "can not answer phone", "can not get to the phone",
      "can not pick up", "do not answer the phone", "answer the phone", "answer my phone", "answering the phone",
      "answer calls", "answering calls", "phone keeps ringing", "too many calls", "voicemail", "phone calls",
      "calls when we are busy", "calls while", "calls during", "unanswered calls", "out of hours calls", "phone answering",
    ],
  },
  paperwork: { label: "too much paperwork", phrases: ["paperwork", "paper forms", "paper based", "paper-based", "forms on paper", "too many forms"] },
  "repetitive-admin": {
    label: "repetitive administration",
    phrases: ["repetitive", "admin", "administration", "busywork", "manual work", "manual tasks", "manual process", "manually", "data entry", "same tasks", "time consuming", "takes hours", "hours every week", "hours a week"],
  },
  copying: {
    label: "copying information by hand",
    phrases: ["copying", "copy and paste", "copy paste", "copy enquiries", "re-typing", "retyping", "re-enter", "re entering", "typing up", "into excel", "into a spreadsheet", "into the spreadsheet", "into our crm", "into the crm", "excel", "spreadsheet", "double entry"],
  },
  "outdated-website": { label: "an outdated website", phrases: ["outdated", "out of date", "old website", "looks old", "looks dated", "dated", "tired", "old fashioned", "old-fashioned", "redesign", "refresh", "modernise", "modernize", "embarrassing"] },
  "slow-website": { label: "a slow website", phrases: ["slow", "slowly", "loads slowly", "takes ages to load", "speed", "too long to load", "page speed"] },
  "broken-forms": { label: "parts of the website not working", phrases: ["form is not working", "form does not work", "forms do not work", "broken form", "broken contact form", "contact form broken", "not receiving enquiries", "enquiries not arriving", "broken"] },
  scheduling: { label: "appointment scheduling", phrases: ["scheduling", "schedule", "diary", "appointment", "appointment booking", "no shows", "no-shows", "rebooking"] },
  "customer-questions": {
    label: "customer questions",
    phrases: ["customer questions", "same questions", "answer questions", "answers questions", "answer customer questions", "answers customer questions", "faqs", "faq", "questions from customers", "customers ask", "enquiries out of hours", "out of hours", "24/7", "24 / 7", "answer enquiries", "something that answers"],
  },
  multilingual: { label: "multilingual conversations", phrases: ["languages", "language", "multilingual", "translation", "translate", "translator", "interpreter", "interpreters", "foreign", "do not speak english", "speak english"] },
  "staff-requests": { label: "staff requests", phrases: ["manage leave", "leave requests", "leave and", "and leave", "staff leave", "leave management", "sick leave", "annual leave", "holiday requests", "absence", "absences", "toil", "time off in lieu", "additional hours", "extra hours", "overtime", "return to work", "return-to-work", "sickness", "staff requests"] },
  "approval-delays": { label: "approval delays", phrases: ["approval", "approvals", "approve", "sign off", "sign-off", "chasing", "bottleneck"] },
  reporting: { label: "difficult reporting", phrases: ["reporting", "reports", "report", "analytics", "insights", "kpis", "kpi"] },
  "disconnected-systems": { label: "disconnected systems", phrases: ["disconnected", "too many systems", "too many tools", "do not talk to each other", "talk to each other", "integrate", "integration", "integrations", "connect our systems", "joined up", "siloed", "silos"] },
};

export type FeatureId =
  | "bookings" | "menus" | "ordering" | "payments" | "forms" | "accounts" | "notifications" | "reminders"
  | "staff-management" | "dashboards" | "translation" | "phone-answering" | "documents" | "crm" | "calendars" | "reporting";

export const FEATURES: Record<FeatureId, { label: string; phrases: string[] }> = {
  bookings: { label: "online bookings", phrases: ["bookings", "book a table", "book tables", "table booking", "table bookings", "reserve tables", "reserve a table", "reservation", "online booking", "booking system", "book appointments", "book online", "book lessons"] },
  menus: { label: "menus", phrases: ["menu", "menus", "food menu", "drinks menu"] },
  ordering: { label: "online ordering", phrases: ["order online", "online ordering", "online orders", "ordering", "orders", "click and collect", "delivery orders", "take orders"] },
  payments: { label: "payments", phrases: ["payments", "payment", "take payments", "card payments", "pay online", "checkout", "deposits", "stripe"] },
  forms: { label: "forms", phrases: ["form", "forms", "contact form", "enquiry form", "online forms"] },
  accounts: { label: "customer accounts", phrases: ["customer accounts", "accounts", "login", "log in", "sign in", "member area", "members area", "portal", "client portal", "customer portal"] },
  notifications: { label: "notifications", phrases: ["notifications", "notification", "alerts", "push notifications"] },
  reminders: { label: "reminders", phrases: ["reminders", "reminder", "remind", "follow ups", "follow-ups", "follow up", "chase"] },
  "staff-management": { label: "staff management", phrases: ["staff management", "manage staff", "rota", "rotas", "timesheets", "shift", "shifts", "hr"] },
  dashboards: { label: "dashboards", phrases: ["dashboard", "dashboards", "overview screen"] },
  translation: { label: "translation", phrases: ["translation", "translate", "translator"] },
  "phone-answering": { label: "telephone answering", phrases: ["answer the phone", "answer calls", "phone answering", "telephone answering", "call answering", "receptionist"] },
  documents: { label: "documents", phrases: ["documents", "document", "contracts", "policies", "certificates", "files"] },
  crm: { label: "CRM integration", phrases: ["crm", "hubspot", "salesforce", "pipedrive", "zoho", "monday com", "airtable"] },
  calendars: { label: "calendars", phrases: ["calendar", "calendars", "google calendar", "outlook", "diary"] },
  reporting: { label: "reporting", phrases: ["reporting", "reports", "analytics"] },
};

/** Services a visitor can name directly. Keys are deliberately broader than offer ids. */
export type ServiceKey =
  | "website" | "health-check" | "ai-assistant" | "ai-receptionist" | "digital-concierge" | "automation"
  | "advanced-ai" | "care" | "web-application" | "mobile-app" | "business-system" | "ecosystem"
  | "school-hr" | "voice" | "ai";

const SERVICE_PHRASES: Record<ServiceKey, string[]> = {
  website: ["website", "websites", "web site", "site", "landing page", "web presence", "online presence", "web design"],
  "health-check": ["health check", "website audit", "site audit", "audit", "check my website", "review my website", "website review"],
  "ai-assistant": ["ai assistant", "website assistant", "chatbot", "chat bot", "chat widget", "live chat", "virtual assistant", "something that answers"],
  "ai-receptionist": ["receptionist", "ai receptionist", "virtual receptionist", "call answering", "answering service", "answer calls", "answer the phone", "answer my phone", "phone answering"],
  "digital-concierge": ["concierge", "digital concierge", "guided assistant", "like connect", "like catchzone connect"],
  automation: ["automation", "automate", "workflow", "workflows", "zapier", "make com", "integromat", "power automate"],
  "advanced-ai": ["document processing", "extract data", "ai integration", "ai features", "machine learning", "openai", "gpt", "llm"],
  care: ["maintenance", "maintain", "maintaining", "look after", "looking after", "care plan", "care plans", "support plan", "hosting", "updates", "aftercare", "after care", "after launch", "after you have built", "keep it updated", "support package", "retainer"],
  "web-application": ["web app", "web application", "web based system", "online system", "portal", "saas", "booking system", "custom software"],
  "mobile-app": ["mobile app", "mobile apps", "app", "apps", "iphone app", "android app", "ios app", "phone app", "android", "iphone", "app store", "play store"],
  "business-system": ["business platform", "platform", "dashboard", "dashboards", "internal system", "back office", "crm system", "management system", "admin system"],
  ecosystem: ["ecosystem", "complete digital ecosystem", "everything connected", "all connected", "end to end", "everything together", "full system", "whole system"],
  "school-hr": ["school hr", "hr software", "hr system", "staff leave", "leave management", "additional hours", "toil"],
  voice: ["catchzone voice", "voice translation", "live translation", "real time translation", "real-time translation", "translate calls", "translation"],
  ai: ["ai", "artificial intelligence", "ai and automation"],
};

/* ------------------------------------------------------------------ */
/* Questions                                                           */
/* ------------------------------------------------------------------ */

export type QuestionId =
  | "book-call" | "human" | "compare" | "price" | "portfolio" | "apps" | "maintenance" | "payments"
  | "timescales" | "developer-accounts" | "ownership" | "included" | "affirm" | "cheaper" | "how-works"
  | "greeting" | "thanks" | "quote";

const QUESTION_PHRASES: Record<QuestionId, string[]> = {
  "book-call": [
    "book a call", "book call", "book a meeting", "book a consultation", "book a demo", "book a demonstration",
    "arrange a call", "arrange a consultation", "schedule a call", "set up a call", "have a call", "a quick call",
    "consultation", "can i book", "call me", "call back", "callback", "phone me", "meeting", "video call", "zoom", "teams call",
  ],
  human: ["real person", "a human", "human", "speak to someone", "talk to someone", "speak to a person", "talk to a person", "speak to somebody", "a member of your team", "someone from catchzone", "contact you", "email you", "get in touch", "contact details", "phone number"],
  compare: ["difference between", "difference", "compare", "comparison", "versus", "vs", "which is better", "which one", "or should i", "better for me"],
  price: ["how much", "price", "pricing", "cost", "fee", "fees", "rates", "quote", "budget", "afford", "expensive", "cheap", "per month", "a month", "monthly"],
  portfolio: ["your work", "portfolio", "examples", "example", "case study", "case studies", "previous work", "past work", "projects you have done", "what have you built", "clients", "show me your work"],
  apps: ["your apps", "published apps", "published mobile apps", "apps you have built", "apps you have made", "your mobile apps", "on the app store", "on google play", "in the app store"],
  maintenance: ["maintain", "maintenance", "look after", "after you have built", "after launch", "support after", "ongoing support", "keep it updated", "updates", "hosting"],
  payments: ["deposit", "do you take deposits", "do you need a deposit", "do you require a deposit", "how much deposit", "payment schedule", "payment terms", "pay in stages", "instalments", "installments", "how do i pay", "how do payments work", "upfront", "up front", "payment plan"],
  timescales: ["how long", "timescale", "timeline", "how quickly", "how soon", "turnaround", "deadline", "when can you start", "lead time"],
  "developer-accounts": ["developer account", "apple developer", "play console", "google play account", "app store account"],
  ownership: ["own the code", "own the website", "who owns", "ownership", "intellectual property", "source code"],
  included: ["what is included", "included", "includes", "what do i get", "what comes with"],
  affirm: ["yes", "yes please", "ok", "okay", "sure", "sounds good", "go ahead", "please do", "that one", "great", "perfect"],
  cheaper: ["cheaper", "something cheaper", "lower cost", "less expensive", "smaller budget", "too expensive", "cheapest", "simplest"],
  "how-works": ["how does it work", "how do you work", "how it works", "process", "what happens next", "next steps"],
  greeting: ["hi", "hello", "hey", "good morning", "good afternoon", "good evening", "hiya"],
  thanks: ["thanks", "thank you", "cheers"],
  quote: ["request a quote", "get a quote", "a quote", "quote for", "quote please", "send me a quote", "need a quote", "price up", "estimate"],
};

/* ------------------------------------------------------------------ */
/* Budgets, headcount, languages, negation, navigation                 */
/* ------------------------------------------------------------------ */

export interface Budget {
  amount: number;
  /** "max": under / up to; "around": about; "min": at least; "exact": a plain figure. */
  mode: "max" | "around" | "min" | "exact";
  monthly: boolean;
}

const WORD_NUMBERS: Record<string, number> = {
  a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100,
};

const MAX_WORDS = /(under|below|less than|no more than|up to|max|maximum|at most|within|for under|for less than|cheaper than)\s*$/;
const AROUND_WORDS = /(around|about|roughly|approximately|approx|circa|ish|~|something like|in the region of)\s*$/;
const MIN_WORDS = /(over|more than|at least|above|upwards of)\s*$/;
const MONTHLY_AFTER = /^\s*(a month|per month|\/ month|pm|p m|monthly|each month|every month|a mo|per mo)\b/;
const BUDGET_CONTEXT = /\b(budget|spend|afford|price|cost|pay|invest|around|about|under|up to|max|pounds|quid|grand|k)\b/;
const HEADCOUNT_AFTER = /^\s*(staff|members of staff|teachers|teaching staff|people|employees|colleagues|team members|adults|users)\b/;
const NOT_BUDGET_AFTER = /^\s*(pupils|students|children|kids|schools|sites|locations|branches|vans|calls|enquiries|customers|languages|pages|years|months|weeks|days|hours|minutes|percent|%)\b/;

/**
 * Finds a stated budget. Only currency-marked figures ("£800", "800 pounds",
 * "two grand", "£1k") or plain numbers in a clear budget context count — so
 * "85 staff" or "3 locations" are never read as money.
 */
export function parseBudget(text: string, expectingBudget = false): Budget | undefined {
  const t = text;
  const found: Budget[] = [];
  const push = (amount: number, index: number, end: number) => {
    if (!(amount > 0) || amount > 5_000_000) return;
    const before = t.slice(Math.max(0, index - 24), index);
    const after = t.slice(end, end + 18);
    if (HEADCOUNT_AFTER.test(after) || NOT_BUDGET_AFTER.test(after)) return;
    const mode: Budget["mode"] = MAX_WORDS.test(before) ? "max" : AROUND_WORDS.test(before) ? "around" : MIN_WORDS.test(before) ? "min" : "exact";
    const monthly = MONTHLY_AFTER.test(after) || /\bmonthly\b/.test(before);
    found.push({ amount: Math.round(amount), mode, monthly });
  };

  // £800 · £1,000 (normalised to £1000) · £1.5k · £2k · £79 / month
  for (const m of t.matchAll(/£\s?(\d+(?:\.\d+)?)\s?(k|grand|thousand)?/g)) {
    const n = parseFloat(m[1]!) * (m[2] ? 1000 : 1);
    push(n, m.index!, m.index! + m[0].length);
  }
  // 800 pounds · 2k · 2 grand · 1.5 thousand pounds
  for (const m of t.matchAll(/(?<![£\d.])(\d+(?:\.\d+)?)\s?(k|grand|thousand pounds|thousand|pounds|quid|gbp)\b/g)) {
    const unit = m[2]!;
    const n = parseFloat(m[1]!) * (/k|grand|thousand/.test(unit) ? 1000 : 1);
    if (unit === "thousand" && !BUDGET_CONTEXT.test(t)) continue;
    push(n, m.index!, m.index! + m[0].length);
  }
  // two grand · a thousand · five hundred pounds · fifteen hundred
  for (const m of t.matchAll(/\b(a|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|fifty)\s(grand|thousand|hundred)(\spounds)?\b/g)) {
    const base = WORD_NUMBERS[m[1]!]!;
    const n = m[2] === "hundred" ? base * 100 : base * 1000;
    if (m[2] === "hundred" && !m[3] && !BUDGET_CONTEXT.test(t)) continue;
    if (m[2] === "thousand" && !m[3] && !BUDGET_CONTEXT.test(t)) continue;
    push(n, m.index!, m.index! + m[0].length);
  }
  // A bare number only when the conversation asked for a budget, or it sits next to "budget".
  if (!found.length) {
    const m = /(?:budget(?: is| of)?|spend|afford|up to|under|around|about)\s(\d{2,7})\b/.exec(t) ?? (expectingBudget ? /\b(\d{2,7})\b/.exec(t) : null);
    if (m) push(parseFloat(m[1]!), m.index! + m[0].indexOf(m[1]!), m.index! + m[0].length);
  }
  return found[0];
}

/** "85 staff", "a staff of 120", "we have 60 employees" (normalised to "staff"). */
export function parseHeadcount(text: string, expectingHeadcount = false): number | undefined {
  const m =
    /\b(\d{1,5})\s(?:members of staff|teaching and support staff|staff|teachers|teaching staff|people|colleagues|team members|adults|users)\b/.exec(text) ??
    /\bstaff of (?:about |around )?(\d{1,5})\b/.exec(text) ??
    /\b(?:about|around|roughly) (\d{1,5}) of us\b/.exec(text) ??
    (expectingHeadcount && !/£/.test(text) ? /\b(\d{1,5})\b/.exec(text) : null);
  const n = m ? parseInt(m[1]!, 10) : NaN;
  return n > 0 && n <= 5000 ? n : undefined;
}

const LANGUAGE_ALIASES: Record<string, string> = {
  mandarin: "Chinese", cantonese: "Chinese", farsi: "Persian", filipino: "Tagalog", brazilian: "Portuguese",
  castilian: "Spanish", flemish: "Dutch",
};
/** Languages people mention that are not on the current supported list. */
const UNSUPPORTED_LANGUAGES = ["somali", "amharic", "tigrinya", "pashto", "dari", "kurdish", "yoruba", "igbo", "hausa", "twi", "lingala", "sinhala", "nepali", "burmese", "khmer", "lao", "mongolian", "georgian", "armenian", "irish", "scottish gaelic", "maltese", "icelandic", "luxembourgish"];

export function parseLanguages(text: string): { supported: string[]; unsupported: string[] } {
  const supported = new Set<string>();
  for (const lang of VOICE_LANGUAGES) {
    const name = lang.name.toLowerCase();
    if (name === "english") continue;
    if (text.includes(` ${name} `) || text.includes(` ${name}s `)) supported.add(lang.name);
  }
  for (const [alias, name] of Object.entries(LANGUAGE_ALIASES)) if (text.includes(` ${alias} `)) supported.add(name);
  const unsupported = UNSUPPORTED_LANGUAGES.filter((l) => text.includes(` ${l} `)).map((l) => l.replace(/\b\w/g, (c) => c.toUpperCase()));
  return { supported: [...supported], unsupported };
}

const NEGATION = "(?:do not need|do not want|no need for|not looking for|not after|without|not interested in|rather not have|instead of)";
const NEGATABLE: [ServiceKey, string][] = [
  ["website", "(?:new |another |a new |a |an )?(?:website|site|web site)"],
  ["mobile-app", "(?:an |a |any )?(?:mobile )?apps?"],
  ["ai-receptionist", "(?:a |an )?(?:ai )?receptionist"],
  ["ai-assistant", "(?:a |an )?(?:chatbot|chat bot|ai assistant)"],
  ["ecosystem", "(?:a |an )?(?:ecosystem|everything)"],
];

export function parseNegations(text: string): ServiceKey[] {
  const out: ServiceKey[] = [];
  for (const [key, pattern] of NEGATABLE) {
    if (new RegExp(`\\b${NEGATION} (?:a |an |any |the )?(?:new )?${pattern}\\b`).test(text)) out.push(key);
  }
  return out;
}

/**
 * Services named by their catalogue name ("a quote for the Essential Business
 * Website", "how much is Business Care?"). Longer, more specific names come
 * first and are consumed, so "business automation review" is not also
 * "business automation".
 */
const NAMED_OFFERS: Array<[OfferId, string[]]> = [
  ["automation-review", ["business automation review", "automation review"]],
  ["website-health-check", ["website health check"]],
  ["website-improvement", ["website improvement package", "website improvement", "improvement package"]],
  ["essential-website", ["essential business website", "essential website", "essential site"]],
  ["premium-website", ["premium bespoke website", "bespoke business website", "bespoke website", "premium website", "bespoke site"]],
  ["business-automation", ["business automation"]],
  ["ai-assistant", ["ai website assistant", "website assistant", "ai assistant"]],
  ["ai-receptionist", ["ai receptionist", "virtual receptionist"]],
  ["digital-concierge", ["digital concierge"]],
  ["advanced-ai", ["advanced ai"]],
  ["web-application", ["custom web application", "web application", "web app"]],
  ["mobile-app", ["android and ios app", "android ios app", "mobile app"]],
  ["business-system", ["business platform"]],
  ["complete-ecosystem", ["complete digital ecosystem", "digital ecosystem"]],
  ["essential-care", ["essential care"]],
  ["business-care", ["business care"]],
  ["systems-care", ["systems care"]],
  ["school-hr", ["catchzone school hr", "school hr"]],
  ["voice", ["catchzone voice"]],
];

/** The service a negation can rule out ("I don't need an app" excludes the app). */
const OFFER_SERVICE: Partial<Record<OfferId, ServiceKey>> = {
  "ai-assistant": "ai-assistant",
  "ai-receptionist": "ai-receptionist",
  "digital-concierge": "digital-concierge",
  "web-application": "web-application",
  "mobile-app": "mobile-app",
  "business-system": "business-system",
  "complete-ecosystem": "ecosystem",
  "essential-website": "website",
  "premium-website": "website",
  "school-hr": "school-hr",
  voice: "voice",
};

export function parseNamedOffers(text: string, negated: ServiceKey[] = []): OfferId[] {
  let rest = ` ${text} `;
  const found: Array<{ id: OfferId; at: number }> = [];
  for (const [id, phrases] of NAMED_OFFERS) {
    for (const phrase of phrases) {
      const at = rest.indexOf(` ${phrase} `);
      if (at < 0) continue;
      // Blank the phrase out (same length) so shorter names cannot match inside it.
      rest = rest.slice(0, at + 1) + " ".repeat(phrase.length) + rest.slice(at + 1 + phrase.length);
      const service = OFFER_SERVICE[id];
      if (!(service && negated.includes(service)) && !found.some((f) => f.id === id)) found.push({ id, at });
    }
  }
  // In the order the visitor mentioned them.
  return found.sort((a, b) => a.at - b.at).map((f) => f.id);
}

const HAS_WEBSITE = [
  "already have a website", "already got a website", "have a website already", "have an existing website", "existing website",
  "our website", "my website", "current website", "our site", "my site", "have a site", "website already",
  "already have one", "i have a website", "we have a website",
];

/* ------------------------------------------------------------------ */
/* Interpretation                                                      */
/* ------------------------------------------------------------------ */

export interface Interpretation {
  text: string;
  industries: IndustryId[];
  problems: ProblemId[];
  features: FeatureId[];
  services: ServiceKey[];
  questions: QuestionId[];
  negated: ServiceKey[];
  hasWebsite: boolean;
  /** "I don't have a website" / "no website yet". */
  noWebsite: boolean;
  budget?: Budget;
  headcount?: number;
  languages: { supported: string[]; unsupported: string[] };
  /** Explicit "take me to …" navigation (auto-navigates). */
  navigate?: RouteId;
  /** A page or section named with "show me / where is" (offered, not followed automatically). */
  route?: RouteId;
  /** "monthly support budget" with no figure. */
  monthlyBudgetMentioned: boolean;
  /** Services named by their catalogue name, in the order found. */
  offers: OfferId[];
}

export interface InterpretContext {
  /** The last question Connect asked, so short answers ("85", "£800") make sense. */
  awaiting?: "headcount" | "budget";
}

function collect<T extends string>(text: string, table: Record<T, { phrases: string[] }>): T[] {
  return (Object.keys(table) as T[]).filter((id) => hasAny(text, table[id].phrases));
}

export function interpret(input: string, ctx: InterpretContext = {}): Interpretation {
  const text = normalise(input);
  const negated = parseNegations(text);
  let industries = collect(text, INDUSTRIES);
  // "school" is implied by more specific school types; "academy" alone may just be a name.
  if (industries.some((i) => i === "primary-school" || i === "secondary-school")) industries = industries.filter((i) => i !== "school");
  let problems = collect(text, PROBLEMS);
  // Website problems need a website in view ("business is slow" is not a slow website).
  const websiteInView = hasAny(text, ["website", "site", "web site", "page", "pages", "loads", "loading", "form", "forms"]);
  if (!websiteInView) problems = problems.filter((p) => p !== "slow-website" && p !== "outdated-website" && p !== "broken-forms");
  const features = collect(text, FEATURES);
  let services = (Object.keys(SERVICE_PHRASES) as ServiceKey[]).filter((k) => hasAny(text, SERVICE_PHRASES[k]));
  const questions = (Object.keys(QUESTION_PHRASES) as QuestionId[]).filter((q) => hasAny(text, QUESTION_PHRASES[q]));
  const noWebsite =
    /\b(?:do not|does not|did not|have not|has not|never) (?:have |got |had )?(?:a |an |any )?(?:\w+ )?website\b/.test(text) ||
    /\bno website\b|\bwithout a website\b|\bnot got a website\b|\bno site\b/.test(text);
  const hasWebsite = !noWebsite && (hasAny(text, HAS_WEBSITE) || /\b(?:have|got) (?:a|an) (?:\w+ )?website\b/.test(text));
  // Shared words: "coffee shop" is a café, "travel agency" is travel — not retail or professional services.
  if (industries.includes("retail") && industries.some((i) => i === "cafe" || i === "takeaway" || i === "ecommerce") && !hasAny(text, ["retailer", "retail", "boutique", "florist", "garden centre", "high street shop"]))
    industries = industries.filter((i) => i !== "retail");
  if (industries.includes("professional") && industries.length > 1 && !hasAny(text, INDUSTRIES.professional.phrases.filter((p) => p !== "agency")))
    industries = industries.filter((i) => i !== "professional");

  // Negated services are not requests.
  services = services.filter((s) => !negated.includes(s));
  // "booking system" for a restaurant is a feature request, not necessarily a web app.
  if (features.includes("bookings") && industries.length && services.includes("web-application") && !hasAny(text, ["web app", "web application", "portal", "custom software"])) {
    services = services.filter((s) => s !== "web-application");
  }
  // "app" inside "web app" is not a mobile app.
  if (services.includes("web-application") && services.includes("mobile-app") && !hasAny(text, ["mobile app", "mobile apps", "iphone", "android", "ios app", "phone app", "app store", "play store"]))
    services = services.filter((s) => s !== "mobile-app");
  // Translation mentions are a Voice signal only for conversations, not a "website" request.
  if (problems.includes("multilingual") && !hasAny(text, ["language", "languages", "translation", "translate", "translator", "interpreter", "interpreters", "multilingual", "foreign", "speak"])) {
    problems = problems.filter((p) => p !== "multilingual");
  }
  // School leave / additional hours are School HR signals.
  if (industries.some((i) => INDUSTRIES[i].group === "education") && problems.includes("staff-requests") && !services.includes("school-hr")) services.push("school-hr");
  // "missed calls" implies call answering.
  if (problems.includes("missed-calls") && !services.includes("ai-receptionist") && !negated.includes("ai-receptionist")) services.push("ai-receptionist");
  if (hasWebsite) {
    services = services.filter((s) => s !== "website" || problems.some((p) => p === "outdated-website" || p === "slow-website" || p === "broken-forms"));
  }

  const languages = parseLanguages(text);
  if ((languages.supported.length || languages.unsupported.length) && !problems.includes("multilingual")) problems.push("multilingual");

  const headcount = parseHeadcount(text, ctx.awaiting === "headcount");
  const monthlyBudgetMentioned = /\bmonthly (?:support |care )?budget\b|\bbudget (?:per|a) month\b/.test(text);
  let budget = ctx.awaiting === "headcount" && headcount ? undefined : parseBudget(text, ctx.awaiting === "budget");
  if (budget && monthlyBudgetMentioned) budget = { ...budget, monthly: true };
  // "School HR" names the product, not general staff-management software.
  const features2 = services.includes("school-hr") ? features.filter((f) => f !== "staff-management") : features;

  let navigate: RouteId | undefined;
  let route: RouteId | undefined;
  const nav = /\b(?:take me to|go to|navigate to|open(?: up)?|bring up|jump to)\s(?:the\s|your\s)?(.+)$/.exec(text.trim());
  if (nav) navigate = routeFromPhrase(nav[1]!);
  const show = /\b(?:show me|where is|where are|where can i (?:find|see)|link to|page for|see)\s(?:the\s|your\s)?(.+)$/.exec(text.trim());
  if (!navigate && show) route = routeFromPhrase(show[1]!);

  return {
    text,
    industries,
    problems,
    features: features2,
    services,
    questions,
    negated,
    hasWebsite,
    noWebsite,
    budget,
    headcount,
    languages,
    navigate,
    route,
    monthlyBudgetMentioned,
    offers: parseNamedOffers(text, negated),
  };
}

export const industryGroup = (id: IndustryId) => INDUSTRIES[id].group;
