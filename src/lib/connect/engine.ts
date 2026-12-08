/**
 * CatchZone Connect — the rules engine.
 *
 * Pure, deterministic functions: (what the visitor did, conversation state,
 * current page) → (reply, next state). No network, no storage, no generative
 * AI. The pieces are kept separate on purpose:
 *
 *   interpret.ts  input interpretation (typed text → signals)
 *   types.ts      conversation state and reply shapes
 *   engine.ts     recommendation rules (this file)
 *   answers.ts    approved answers, comparisons and journeys
 *   pricing.ts    authoritative prices (src/data)
 *   routes.ts     allowlisted navigation
 *   booking.ts    booking events (src/data) · leads.ts enquiry vocabulary
 */
import type { OfferId } from "@/data/pricing";
import {
  HOSPITALITY_OPTIONS,
  MENU_ACTIONS,
  STEPS,
  bookAction,
  budgetLine,
  budgetOptionsReply,
  cheaperOption,
  combinedBuild,
  hospitalityCalls,
  hospitalityRecommendation,
  industryLabel,
  industryQuestion,
  schoolHrEstimate,
  voiceLanguages,
  websiteBudget,
} from "@/lib/connect/answers";
import {
  FEATURES,
  INDUSTRIES,
  PROBLEMS,
  industryGroup,
  interpret,
  type Interpretation,
} from "@/lib/connect/interpret";
import { hasAny } from "@/lib/connect/text";
import { routeTarget } from "@/lib/connect/routes";
import { EMPTY_STATE, type Action, type ConnectState, type Reply, type StepId } from "@/lib/connect/types";
import { formatGBP, offerById } from "@/data/pricing";

export interface Turn {
  reply: Reply;
  state: ConnectState;
}

/* ------------------------------------------------------------------ */
/* Page awareness                                                      */
/* ------------------------------------------------------------------ */

export type PageContext = "school-hr" | "voice" | "pricing" | "work" | "ai" | "care" | "web" | "software" | "general";

export function pageContext(pathname: string): PageContext {
  const p = pathname.toLowerCase();
  if (p.startsWith("/school-hr")) return "school-hr";
  if (p.startsWith("/voice")) return "voice";
  if (p.startsWith("/pricing")) return "pricing";
  if (p.startsWith("/work")) return "work";
  if (/^\/services\/(ai-|digital-concierge)/.test(p)) return "ai";
  if (p.startsWith("/services/maintenance")) return "care";
  if (p.startsWith("/services/web")) return "web";
  if (p.startsWith("/services/apps") || p.startsWith("/services/systems")) return "software";
  return "general";
}

const step = (s: StepId, label: string): Action => ({ kind: "step", step: s, label });
const GREETING = "Hello — I’m CatchZone Connect, your digital concierge.";

/** The opening message, tailored to the page the visitor is on. */
export function openingReply(pathname: string): Reply {
  const somethingElse = step("menu", "Something else");
  switch (pageContext(pathname)) {
    case "school-hr":
      return {
        say: [GREETING, "As you’re looking at School HR, I can estimate your licence, compare the two licences or arrange a demonstration — or ask me anything in your own words."],
        actions: [step("hr:calc", "Estimate our licence"), step("hr:compare", "Compare Essentials and Standard"), step("hr:trust", "We’re a trust or several schools"), { kind: "quote", topic: "school-hr", label: "Request a demonstration" }, somethingElse],
      };
    case "voice":
      return {
        say: [GREETING, "As you’re exploring CatchZone Voice, I can help with supported languages, a demonstration, a paid pilot or a tailored quotation."],
        actions: [{ kind: "nav", route: "voice-languages", label: "Supported languages" }, { kind: "quote", topic: "voice", label: "Request a tailored quotation" }, step("voice:pilot", "Discuss a paid pilot"), step("compare:receptionist-voice", "Voice or an AI Receptionist?"), somethingElse],
      };
    case "pricing":
      return {
        say: [GREETING, "Every price here is a starting point. I can compare options, show what fits a budget or estimate a School HR licence."],
        actions: [step("compare:websites", "Essential or bespoke website?"), step("compare:assistant-concierge", "AI assistant or concierge?"), step("compare:receptionist-voice", "AI Receptionist or Voice?"), step("care:start", "Compare care plans"), step("hr:calc", "School HR licence estimate"), somethingElse],
      };
    case "work":
      return {
        say: [GREETING, "Like what you see? I can show our published apps or explain what a similar project would involve."],
        actions: [step("work:apps", "Published apps"), step("software:mobile", "An app like these"), step("website:bespoke", "A bespoke website"), step("software:web-app", "A web application or platform"), somethingElse],
      };
    case "ai":
      return { say: [GREETING, ...STEPS["ai:start"](EMPTY_STATE).say], actions: [...STEPS["ai:start"](EMPTY_STATE).actions, somethingElse] };
    case "care":
      return { say: [GREETING, "Looking at care plans? I can compare them, or explain what happens if someone else built your website."], actions: [step("care:start", "Compare care plans"), step("care:external", "Our website was built by someone else"), somethingElse] };
    case "web":
      return { say: [GREETING, "Planning a website or improving the one you have? Tell me about it, or choose a starting point."], actions: [step("website:new", "I need a new website"), step("improve:start", "Improve my current website"), step("compare:websites", "Essential or bespoke?"), somethingElse] };
    case "software":
      return { say: [GREETING, ...STEPS["software:start"](EMPTY_STATE).say], actions: [...STEPS["software:start"](EMPTY_STATE).actions, somethingElse] };
    default:
      return STEPS.start(EMPTY_STATE);
  }
}

export { JOURNEYS } from "@/lib/connect/journeys";

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */

const union = <T,>(a: T[], b: T[]) => [...new Set([...a, ...b])];

function absorb(prev: ConnectState, i: Interpretation): ConnectState {
  return {
    ...prev,
    industries: union(prev.industries, i.industries),
    problems: union(prev.problems, i.problems),
    features: union(prev.features, i.features),
    negated: union(prev.negated, i.negated),
    languages: union(prev.languages, i.languages.supported),
    hasWebsite: prev.hasWebsite || i.hasWebsite,
    noWebsite: (prev.noWebsite || i.noWebsite) && !i.hasWebsite,
    budget: i.budget ?? prev.budget,
    headcount: i.headcount ?? prev.headcount,
  };
}

/** Records what a reply recommended and what it is waiting for. */
function settle(reply: Reply, state: ConnectState, stepId?: StepId): Turn {
  const offers = (reply.cards ?? []).map((c) => c.offer);
  const next: ConnectState = { ...state, awaiting: reply.awaiting, step: stepId ?? state.step };
  if (offers.length) {
    next.offers = offers;
    next.topic = offers[0]!;
  } else if (reply.lead) {
    next.topic = reply.lead;
  }
  return { reply, state: next };
}

export function startConversation(pathname: string): Turn {
  return settle(openingReply(pathname), { ...EMPTY_STATE });
}

/** The visitor chose a prepared option. */
export function chooseStep(stepId: StepId, state: ConnectState): Turn {
  const build = STEPS[stepId];
  if (!build) return settle(clarify(), state);
  return settle(build(state), state, stepId);
}

/** The visitor answered a multiple-choice question. */
export function chooseOptions(id: "hospitality", selected: string[], state: ConnectState): Turn {
  const valid = selected.filter((x) => HOSPITALITY_OPTIONS.some((o) => o.id === x));
  const features = union(
    state.features,
    valid.flatMap((x) => (x === "menus" ? ["menus"] : x === "tables" ? ["bookings"] : x === "ordering" ? ["ordering"] : []) as ConnectState["features"]),
  );
  const next = { ...state, features };
  if (!valid.length) return settle(STEPS["hosp:start"](next), next, "hosp:start");
  return settle(hospitalityRecommendation(valid, next), next, valid.includes("ordering") ? "hosp:ordering" : "hosp:essential");
}

/** The labels for an action the visitor chose (shown as their message). */
export const optionEcho = (selected: string[]) =>
  HOSPITALITY_OPTIONS.filter((o) => selected.includes(o.id)).map((o) => o.label).join(" · ");

/* ------------------------------------------------------------------ */
/* Typed messages                                                      */
/* ------------------------------------------------------------------ */

const NEGATION_LABEL: Partial<Record<string, string>> = {
  website: "No new website",
  "mobile-app": "No app",
  "ai-receptionist": "No receptionist",
  "ai-assistant": "No chatbot",
  ecosystem: "Not everything",
};

/** What Connect recognised — shown as small tags so visitors can see it understood. */
function heardTags(i: Interpretation): string[] {
  const tags: string[] = [];
  for (const id of i.industries) tags.push(cap(INDUSTRIES[id].label));
  for (const id of i.problems) if (id !== "multilingual" || !i.languages.supported.length) tags.push(cap(PROBLEMS[id].label));
  // Features that only restate a service name ("receptionist", "translation") add nothing.
  for (const id of i.features) if (id !== "phone-answering" && id !== "translation") tags.push(cap(FEATURES[id].label));
  for (const lang of [...i.languages.supported, ...i.languages.unsupported]) tags.push(lang);
  if (i.headcount) tags.push(`${i.headcount} staff`);
  if (i.budget) {
    const b = i.budget;
    const amount = `${formatGBP(b.amount)}${b.monthly ? " a month" : ""}`;
    tags.push(`Budget ${b.mode === "max" ? "up to" : b.mode === "around" ? "around" : b.mode === "min" ? "over" : ""} ${amount}`.replace(/\s+/g, " "));
  }
  for (const n of i.negated) if (NEGATION_LABEL[n]) tags.push(NEGATION_LABEL[n]!);
  if (i.hasWebsite) tags.push("Existing website");
  return [...new Set(tags)].slice(0, 6);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function clarify(): Reply {
  return {
    say: ["I want to point you to the right thing rather than guess. Which of these is closest to what you need?"],
    actions: MENU_ACTIONS,
  };
}

/** The visitor typed a message. */
export function respond(input: string, prev: ConnectState, pathname: string): Turn {
  const i = interpret(input, { awaiting: prev.awaiting });
  const state = absorb(prev, i);
  const { reply, stepId } = decide(i, state, prev, pathname);
  const heard = reply.go ? [] : heardTags(i);
  return settle(heard.length ? { ...reply, heard } : reply, state, stepId);
}

interface Decision {
  reply: Reply;
  stepId?: StepId;
}

const via = (stepId: StepId, s: ConnectState): Decision => ({ reply: STEPS[stepId](s), stepId });

function decide(i: Interpretation, s: ConnectState, prev: ConnectState, pathname: string): Decision {
  const t = i.text;
  const words = t.trim().split(" ").filter(Boolean).length;
  const q = (id: Interpretation["questions"][number]) => i.questions.includes(id);
  const svc = (k: Interpretation["services"][number]) => i.services.includes(k);
  const groups = s.industries.map(industryGroup);
  const hereGroups = i.industries.map(industryGroup);
  const has = (p: Interpretation["problems"][number]) => i.problems.includes(p);
  const signals = i.industries.length + i.problems.length + i.services.length + i.features.length;

  if (!t.trim()) return { reply: clarify() };

  // 1. Explicit navigation: "take me to School HR pricing".
  if (i.navigate) {
    const target = routeTarget(i.navigate)!;
    return {
      reply: {
        say: [pathname === target.href.split("#")[0] && target.href.includes("#") ? `Here’s ${target.label}.` : `Taking you to ${target.label}. I’ll stay in the corner — reopen me any time and we’ll carry on.`],
        actions: [{ kind: "nav", route: i.navigate, label: `Go to ${target.label}` }],
        go: i.navigate,
      },
    };
  }

  // 2. Short answers to the question Connect just asked.
  if (prev.awaiting === "headcount" && i.headcount && signals <= 2) return { reply: schoolHrEstimate(i.headcount, s), stepId: "hr:calc" };
  if (prev.awaiting === "budget" && i.budget && signals === 0) return { reply: budgetOptionsReply(s, false) };

  // 3. People, calls and bookings.
  if (q("human")) return via("human", s);
  if (q("book-call")) {
    if (svc("school-hr") || hereGroups.includes("education")) {
      return { reply: { say: ["Happy to arrange a School HR demonstration."], actions: [bookAction("school-hr-demo", "Book a School HR demonstration", { kind: "quote", topic: "school-hr", label: "Request a demonstration" }), step("hr:start", "School HR pricing first")] } };
    }
    if (svc("voice")) {
      return { reply: { say: ["Happy to arrange a CatchZone Voice demonstration."], actions: [bookAction("voice-demo", "Book a live demonstration", { kind: "quote", topic: "voice", label: "Request a demonstration" }), step("voice:start", "About CatchZone Voice")] } };
    }
    return via("book", s);
  }

  // 4. "Show me …" — published apps, or an allowlisted page offered as a link.
  if (i.route === "work-apps" || q("apps")) return via("work:apps", s);
  if (i.route) {
    const target = routeTarget(i.route)!;
    return { reply: { say: [`Here’s where to find ${target.label}.`], actions: [{ kind: "nav", route: i.route, label: `Open ${target.label}` }, step("menu", "Something else")] } };
  }

  // 5. Comparisons.
  const essentialVsBespoke = hasAny(t, ["essential"]) && hasAny(t, ["bespoke", "premium", "custom"]);
  if (q("compare") || essentialVsBespoke) {
    if (svc("ai-receptionist") && (svc("voice") || hasAny(t, ["voice"]))) return via("compare:receptionist-voice", s);
    if (svc("ai-assistant") && svc("digital-concierge")) return via("compare:assistant-concierge", s);
    if (svc("web-application") && svc("mobile-app")) return via("compare:web-mobile", s);
    if (essentialVsBespoke || svc("website")) return via("compare:websites", s);
    if (svc("care")) return via("care:start", s);
    if (svc("school-hr")) return via("hr:compare", s);
    if (svc("ai-receptionist") || svc("voice")) return via("compare:receptionist-voice", s);
    if (svc("ai-assistant") || svc("digital-concierge")) return via("compare:assistant-concierge", s);
    if (svc("web-application") || svc("mobile-app")) return via("compare:web-mobile", s);
    return via("compare:menu", s);
  }

  // 5b. A service named by its catalogue name: quote it, or show its price.
  const [namedOffer] = i.offers;
  if (namedOffer && i.offers.length === 1 && q("quote")) {
    const offer = namedOffer;
    return {
      reply: {
        say: [`Happy to. A few details and we’ll prepare a quotation for the ${offerById(offer)!.name}. Nothing is sent until you check and confirm it.`],
        cards: [{ offer, noExtras: true }],
        actions: [],
        lead: offer,
      },
    };
  }
  const pricedByName = i.offers.filter((o) => o !== "school-hr" && o !== "voice");
  const [firstPriced] = pricedByName;
  if (firstPriced && pricedByName.length === i.offers.length && q("price") && !i.budget && !q("compare")) {
    const named = pricedByName.slice(0, 3);
    return {
      reply: {
        say: [named.length === 1 ? "Here’s the starting price and what’s included:" : "Here are their starting prices:"],
        cards: named.map((offer) => ({ offer })),
        actions: [{ kind: "quote", topic: firstPriced, label: "Request a quotation" }, bookAction(), step("prices", "All starting prices")],
      },
    };
  }

  // 6. Maintenance and care ("Can you maintain the website after you've built it?").
  if ((q("maintenance") || svc("care")) && !svc("school-hr")) return via("care:start", s);

  // 7. Plain questions with approved answers.
  if (q("payments")) return via("payments", s);
  if (q("ownership")) return via("ownership", s);
  if (q("developer-accounts")) return via("accounts", s);
  const onlyAsking = !i.industries.length && !i.problems.length && !i.budget;
  if (q("timescales") && onlyAsking) return via("timescales", s);
  if (q("how-works") && onlyAsking) return via("how-works", s);

  // 8. "What can you do for under £500?"
  const strict = /\b(under|below|less than|cheaper than)\b/.test(t);
  if (i.budget && !i.services.length && !i.industries.length && !i.problems.length && (i.budget.mode === "max" || i.budget.monthly || /\bwhat (can|could|would)\b|\boptions\b|\bget for\b/.test(t))) {
    return { reply: budgetOptionsReply(s, strict) };
  }

  // 9. Schools.
  const school = svc("school-hr") || hereGroups.includes("education") || (groups.includes("education") && (i.headcount !== undefined || has("staff-requests")));
  if (school && !(svc("website") && !svc("school-hr") && !has("staff-requests"))) {
    const intro = has("staff-requests")
      ? "Leave and additional hours are exactly what School HR is for: staff requests, headteacher approvals and records in one place."
      : undefined;
    if (i.industries.includes("academy-trust") && !i.headcount) return via("hr:trust", s);
    if (i.headcount ?? s.headcount) return { reply: schoolHrEstimate((i.headcount ?? s.headcount)!, s, intro), stepId: "hr:calc" };
    const base = STEPS["hr:start"](s);
    return { reply: intro ? { ...base, say: [intro, base.say[1]!] } : base, stepId: "hr:start" };
  }

  // 10. Languages and live translation.
  if (i.languages.supported.length || i.languages.unsupported.length || svc("voice") || has("multilingual")) {
    if (svc("ai-assistant")) return via("ai:assistant", s);
    if (svc("voice") && !i.languages.supported.length && !i.languages.unsupported.length) return via("voice:start", s);
    return { reply: voiceLanguages(i.languages.supported, i.languages.unsupported), stepId: "voice:languages" };
  }

  // 11. Missed calls.
  if (has("missed-calls") || svc("ai-receptionist")) {
    if (groups.includes("hospitality")) return { reply: hospitalityCalls(s) };
    return via("ai:receptionist", s);
  }

  // 12. Customer questions ("just something that answers customer questions").
  if (has("customer-questions") || svc("ai-assistant")) return via("ai:assistant", s);
  if (svc("digital-concierge")) return via("ai:concierge", s);

  // 13. Copying, admin and paperwork.
  if (has("copying") || has("repetitive-admin") || has("paperwork") || has("approval-delays") || svc("automation")) return via("ai:automation", s);
  if (svc("advanced-ai")) return via("ai:advanced", s);

  // 14. An existing website with a problem.
  if (has("slow-website")) return via("improve:slow", s);
  if (has("broken-forms")) return via("improve:broken", s);
  if (has("outdated-website")) return via("improve:dated", s);
  if (svc("health-check")) return via("improve:unsure", s);

  // 15. Software — two parts in one message use the approved combined-build pricing.
  const engineering = [
    ...(svc("website") ? (["premium-website"] as const) : []),
    ...(svc("web-application") ? (["web-application"] as const) : []),
    ...(svc("mobile-app") ? (["mobile-app"] as const) : []),
    ...(svc("business-system") ? (["business-system"] as const) : []),
  ];
  if (engineering.length >= 2 && !svc("ecosystem")) return { reply: combinedBuild(engineering.slice(0, 2)) };
  if (svc("ecosystem")) return via("software:ecosystem", s);
  if (svc("business-system") || has("disconnected-systems") || has("reporting")) return via("software:platform", s);
  if (svc("web-application")) return via("software:web-app", s);
  if (svc("mobile-app")) return via("software:mobile", s);

  // 16. A new website.
  if (svc("website") || (i.noWebsite && !i.negated.includes("website"))) {
    if (groups.includes("hospitality")) {
      const chosen = [
        ...(s.features.includes("menus") ? ["menus"] : []),
        ...(s.features.includes("bookings") ? ["tables"] : []),
        ...(s.features.includes("ordering") ? ["ordering"] : []),
      ];
      if (chosen.length) return { reply: hospitalityRecommendation(chosen, s), stepId: chosen.includes("ordering") ? "hosp:ordering" : "hosp:essential" };
      return via("hosp:start", s);
    }
    if (s.budget && !s.budget.monthly) return { reply: websiteBudget(s), stepId: "website:essential" };
    return via("website:new", s);
  }
  if (svc("ai")) return via("ai:start", s);

  // 17. Features named on their own.
  if (groups.includes("hospitality") && (i.features.includes("menus") || i.features.includes("bookings") || i.features.includes("ordering"))) {
    const chosen = [
      ...(i.features.includes("menus") ? ["menus"] : []),
      ...(i.features.includes("bookings") ? ["tables"] : []),
      ...(i.features.includes("ordering") ? ["ordering"] : []),
    ];
    return { reply: hospitalityRecommendation(chosen, s) };
  }
  if (i.features.includes("bookings") || has("scheduling")) return via("bookings", s);
  if (i.features.includes("dashboards") || i.features.includes("staff-management")) return via("software:platform", s);
  if (i.features.some((f) => f === "crm" || f === "calendars" || f === "reminders" || f === "notifications" || f === "documents")) return via("ai:automation", s);
  if (i.features.includes("accounts") || i.features.includes("ordering")) return via("software:web-app", s);
  if (i.features.includes("phone-answering")) return via("ai:receptionist", s);
  if (i.hasWebsite) return via("improve:start", s);

  // 18. Follow-ups about the last recommendation.
  const last = prev.offers[0] as OfferId | undefined;
  if (last) {
    if (q("cheaper")) return { reply: cheaperOption(last, s) };
    if (q("included")) return { reply: { say: [`Here’s what’s included:`], cards: prev.offers.slice(0, 2).map((offer) => ({ offer })), actions: [{ kind: "quote", topic: prev.topic, label: "Request a quotation" }, bookAction()] } };
    if (q("price") || i.budget) {
      const lines = prev.offers.slice(0, 3).map((id) => budgetLine(id, s)).filter(Boolean) as string[];
      return { reply: { say: lines.length ? lines : ["Here are the prices for what I suggested:"], cards: prev.offers.slice(0, 3).map((offer) => ({ offer, noExtras: true })), actions: [{ kind: "quote", topic: prev.topic, label: "Request a quotation" }, bookAction(), step("prices", "All starting prices")] } };
    }
    if ((q("affirm") || q("quote")) && words <= 6) return { reply: { say: ["Great. A few details and we’ll prepare your quotation. Nothing is sent until you check and confirm it."], actions: [], lead: prev.topic } };
  }
  if (q("quote")) return via("quote", s);
  if (q("price") || q("cheaper")) return via("prices", s);
  if (i.budget) {
    return i.budget.monthly ? { reply: budgetOptionsReply(s, strict) } : { reply: { say: [`Thanks — a budget of ${formatGBP(i.budget.amount)} noted. What would you like it to cover?`], actions: MENU_ACTIONS.slice(0, 6) } };
  }
  if (q("timescales")) return via("timescales", s);
  if (q("how-works")) return via("how-works", s);

  // 19. A business type with nothing else yet — one useful question.
  if (i.industries.length) return { reply: industryQuestion(i.industries[i.industries.length - 1]!) };

  // 20. Only a negation ("I don't need an app").
  if (i.negated.length) {
    return { reply: { say: [`Understood — ${i.negated.map((n) => (NEGATION_LABEL[n] ?? n).toLowerCase()).join(", ")}. What would you like help with instead?`], actions: MENU_ACTIONS } };
  }

  // 21. Small talk.
  if (q("greeting") && words <= 4) return { reply: { say: ["Hello! Tell me about your business or what you’d like to improve — or choose a starting point."], actions: MENU_ACTIONS } };
  if (q("thanks") && words <= 5) return { reply: { say: ["You’re welcome. Is there anything else I can help with?"], actions: [step("menu", "Explore something else"), { kind: "quote", topic: prev.topic, label: "Request a quotation" }, step("human", "Speak to someone")] } };
  if (q("affirm") && words <= 3) return { reply: STEPS.menu(s) };

  // 22. Not sure — ask, don't guess.
  return { reply: clarify() };
}

/** Text Connect shows for the visitor's own choice of a step (their side of the conversation). */
export function industrySummary(state: ConnectState): string {
  const parts = [
    ...state.industries.map((id) => cap(industryLabel(id))),
    ...state.problems.map((id) => PROBLEMS[id].label),
    ...state.features.map((id) => FEATURES[id].label),
  ];
  return [...new Set(parts)].slice(0, 6).join(", ");
}
