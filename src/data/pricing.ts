/**
 * CatchZone commercial catalogue — the single source of truth for every public
 * price and service definition: the Pricing page, the Services pages, the
 * homepage, CatchZone Connect, the enquiry forms, metadata and structured data.
 *
 * Rules (owner-approved, 2027 catalogue):
 * - Each price states its basis: a fixed price, a starting price ("From"), a
 *   monthly fee, an implementation fee plus a managed monthly fee, a
 *   per-employee licence, or a tailored quotation. A starting price is never
 *   a final quotation.
 * - No delivery times, discounts, countdowns, "cheapest" claims, guarantees
 *   or unlimited usage.
 * - VAT: CatchZone Ltd is not VAT-registered (owner-confirmed, Dec 2026).
 *   `VAT_STATEMENT` is shown once in each place a visitor reviews prices or a
 *   quotation — never beside every price, and nothing is ever added to a price.
 * - Hosting, domains, third-party subscriptions, developer accounts and AI or
 *   telephony usage are agreed separately and stated as such.
 * - School HR licence maths lives in `src/lib/schoolHrPricing.ts`; this file
 *   only describes the product so every surface reads the same figures.
 *
 * Ids double as Start a Project service ids where they map one-to-one (see
 * `src/data/project-config.ts`). The original five engineering ids and the
 * "Better Together" combinations are preserved exactly so existing deep links
 * (`/start-a-project?service=premium-website,web-application`) keep working.
 */

import { SCHOOL_HR_ONBOARDING_FROM, SCHOOL_HR_PLANS } from "@/lib/schoolHrPricing";

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

export type CategoryId = "ai-automation" | "websites" | "products" | "care" | "software";

export interface Category {
  id: CategoryId;
  /** Anchor on /pricing (also the tab id). */
  anchor: string;
  name: string;
  /** Tab label. */
  shortName: string;
  intro: string;
  /** Overview page for the category. */
  page: string;
}

/** Pricing order (owner-approved): AI & Automation, Websites, Products, Care Plans, Software Engineering. */
export const categories: Category[] = [
  {
    id: "ai-automation",
    anchor: "ai-automation",
    name: "AI & Business Automation",
    shortName: "AI & Automation",
    intro:
      "Assistants, receptionists, concierges and automated workflows that answer customers, capture enquiries and take repetitive work off your team.",
    page: "/services/ai-automation",
  },
  {
    id: "websites",
    anchor: "websites",
    name: "Websites & Digital Experiences",
    shortName: "Websites",
    intro:
      "From a health check on the website you already have to an essential business website or a fully bespoke digital experience.",
    page: "/services/web",
  },
  {
    id: "products",
    anchor: "products",
    name: "Specialist Products",
    shortName: "Products",
    intro: "CatchZone’s own software products, licensed and supported by the team that builds them.",
    page: "/products",
  },
  {
    id: "care",
    anchor: "care-plans",
    name: "Maintenance & Support",
    shortName: "Care Plans",
    intro:
      "Monthly care for websites and systems: monitoring, updates, backup checks and an agreed amount of support time.",
    page: "/services/maintenance",
  },
  {
    id: "software",
    anchor: "software-engineering",
    name: "Business Platforms & Applications",
    shortName: "Software Engineering",
    intro:
      "Custom web applications, Android and iOS apps, business platforms and complete connected ecosystems.",
    page: "/services/systems",
  },
];

/* ------------------------------------------------------------------ */
/* Price bases                                                         */
/* ------------------------------------------------------------------ */

export type Price =
  /** A fixed, defined scope — e.g. a £150 health check. */
  | { kind: "fixed"; amount: number }
  /** Where a defined scope starts. */
  | { kind: "from"; amount: number }
  /** A monthly fee. */
  | { kind: "monthly"; amount: number }
  /** A monthly fee that starts at this figure. */
  | { kind: "from-monthly"; amount: number }
  /** An implementation fee plus a managed monthly service, both starting prices. */
  | { kind: "setup-monthly"; setup: number; monthly: number }
  /** A per-employee licence billed annually with a minimum annual fee. */
  | { kind: "per-employee"; perEmployeeMonthly: number; minimumAnnual: number }
  /** No public figure — scoped and quoted individually. */
  | { kind: "tailored" };

/** £ amount with thousands separators; pence only when they exist (£1.75, £62.50, £1,680). */
export function formatGBP(amount: number): string {
  const whole = Number.isInteger(amount);
  return `£${amount.toLocaleString("en-GB", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  })}`;
}

/** Legacy helper kept for existing callers: "From £3,500". */
export const formatFrom = (amount: number) => `From ${formatGBP(amount)}`;

/** The headline figure, e.g. "£150", "From £750", "£49 / month", "Tailored quotation". */
export function formatPrice(price: Price): string {
  switch (price.kind) {
    case "fixed":
      return formatGBP(price.amount);
    case "from":
      return formatFrom(price.amount);
    case "monthly":
      return `${formatGBP(price.amount)} / month`;
    case "from-monthly":
      return `From ${formatGBP(price.amount)} / month`;
    case "setup-monthly":
      return `From ${formatGBP(price.setup)}`;
    case "per-employee":
      return `From ${formatGBP(price.perEmployeeMonthly)}`;
    case "tailored":
      return "Tailored quotation";
  }
}

/** The second line under the headline figure (what the figure means). */
export function priceQualifier(price: Price): string {
  switch (price.kind) {
    case "fixed":
      return "Fixed price";
    case "from":
      return "Starting price";
    case "monthly":
      return "Per month";
    case "from-monthly":
      return "Starting monthly price";
    case "setup-monthly":
      return `Implementation, then managed service from ${formatGBP(price.monthly)} / month`;
    case "per-employee":
      return `Per employee / month, billed annually · minimum ${formatGBP(price.minimumAnnual)} a year`;
    case "tailored":
      return "Scoped and quoted individually";
  }
}

/** One plain sentence — used by CatchZone Connect, emails and metadata. */
export function priceSentence(price: Price): string {
  switch (price.kind) {
    case "fixed":
      return `${formatGBP(price.amount)} fixed price`;
    case "from":
      return `from ${formatGBP(price.amount)}`;
    case "monthly":
      return `${formatGBP(price.amount)} per month`;
    case "from-monthly":
      return `from ${formatGBP(price.amount)} per month`;
    case "setup-monthly":
      return `from ${formatGBP(price.setup)} to implement, then a managed service from ${formatGBP(price.monthly)} per month`;
    case "per-employee":
      return `from ${formatGBP(price.perEmployeeMonthly)} per employee per month, billed annually (minimum ${formatGBP(price.minimumAnnual)} a year)`;
    case "tailored":
      return "a tailored quotation";
  }
}

/**
 * The smallest amount a visitor would commit to first — used only to compare
 * a stated budget with a service (CatchZone Connect). Monthly-only plans
 * return their monthly figure; tailored quotes return undefined.
 */
export function entryAmount(price: Price): number | undefined {
  switch (price.kind) {
    case "fixed":
    case "from":
    case "monthly":
    case "from-monthly":
      return price.amount;
    case "setup-monthly":
      return price.setup;
    case "per-employee":
      return price.minimumAnnual;
    case "tailored":
      return undefined;
  }
}

export const isMonthly = (price: Price) => price.kind === "monthly" || price.kind === "from-monthly";

/* ------------------------------------------------------------------ */
/* Payment terms                                                       */
/* ------------------------------------------------------------------ */

export type PaymentTermId = "upfront" | "two-stage" | "three-stage" | "monthly" | "annual" | "proposal";

export const paymentTerms: Record<PaymentTermId, { label: string; detail: string }> = {
  upfront: {
    label: "Paid in full before work begins",
    detail: "Fixed-price reviews and improvement packages are paid in full when you confirm the booking.",
  },
  "two-stage": {
    label: "50% to begin · 50% on completion",
    detail: "Essential websites and starter automations: half to begin, the balance on completion before launch or handover.",
  },
  "three-stage": {
    label: "50% to begin · 30% at an agreed milestone · 20% on completion",
    detail: "Larger projects are paid in three stages, with the milestone agreed in your proposal.",
  },
  monthly: {
    label: "Monthly in advance",
    detail: "Care plans and managed AI services are billed monthly in advance.",
  },
  annual: {
    label: "Annually in advance",
    detail: "School HR licences are billed annually in advance; onboarding is invoiced separately.",
  },
  proposal: {
    label: "Agreed in your proposal",
    detail: "Tailored work follows the payment schedule set out in your written proposal.",
  },
};

/* ------------------------------------------------------------------ */
/* The catalogue                                                       */
/* ------------------------------------------------------------------ */

/** The original five engineering services — combination members and legacy deep-link ids. */
export type ServiceId = "premium-website" | "web-application" | "mobile-app" | "business-system" | "complete-ecosystem";

export type OfferId =
  | "automation-review"
  | "business-automation"
  | "ai-assistant"
  | "ai-receptionist"
  | "digital-concierge"
  | "advanced-ai"
  | "website-health-check"
  | "website-improvement"
  | "essential-website"
  | "school-hr"
  | "voice"
  | "essential-care"
  | "business-care"
  | "systems-care"
  | ServiceId;

export interface Offer {
  id: OfferId;
  category: CategoryId;
  /** Anchor on /pricing. */
  anchor: string;
  name: string;
  /** Short label for chips, emails, combinations and Connect cards. */
  shortName: string;
  price: Price;
  summary: string;
  includesLabel: string;
  includes: string[];
  /** Optional enhancements quoted separately. */
  extras?: string[];
  /** Short supporting line shown under the inclusions. */
  note?: string;
  /** Conditions shown in a disclosure. */
  conditions?: { title: string; items: string[] };
  payment: PaymentTermId;
  /** The page that explains the offer in full. */
  page: string;
  /** Start a Project service id (or the product's own enquiry form, see offerEnquiryHref). */
  enquiryService: string;
  cta: string;
  flagship?: boolean;
}

export const offers: Offer[] = [
  /* ---------------- AI & Business Automation ---------------- */
  {
    id: "automation-review",
    category: "ai-automation",
    anchor: "automation-review",
    name: "Business Automation Review",
    shortName: "Automation Review",
    price: { kind: "fixed", amount: 150 },
    summary:
      "A structured look at how enquiries, bookings, admin and information move through your business — and where automation would genuinely save time.",
    includesLabel: "Includes",
    includes: [
      "A guided review of your current enquiry, booking and admin processes",
      "Repetitive tasks and hand-offs identified",
      "Recommended automations, simplest first",
      "Indicative costs for each recommendation",
      "A written summary you can act on with us or anyone else",
    ],
    note: "A review and recommendations — implementation is quoted separately if you want to go ahead.",
    payment: "upfront",
    page: "/services/ai-automation#automation-review",
    enquiryService: "automation-review",
    cta: "Book an Automation Review",
  },
  {
    id: "business-automation",
    category: "ai-automation",
    anchor: "business-automation",
    name: "Business Automation",
    shortName: "Business Automation",
    price: { kind: "from", amount: 500 },
    summary:
      "A defined starter workflow that moves information automatically — enquiries into your spreadsheet or CRM, instant acknowledgements, reminders and follow-ups.",
    includesLabel: "Starter workflow includes",
    includes: [
      "One defined workflow mapped with you",
      "Built with tools you already use where their access allows",
      "Automatic acknowledgements, notifications or reminders as agreed",
      "Testing with real examples before go-live",
      "Failure notifications and plain-English handover notes",
    ],
    extras: [
      "Additional workflows and approval steps",
      "Document and data extraction",
      "CRM, calendar and accounting connections",
      "Reporting dashboards",
    ],
    conditions: {
      title: "What depends on your tools",
      items: [
        "What can be connected depends on the access each third-party service provides — we confirm this before quoting.",
        "Third-party subscriptions and usage charges are yours and agreed in advance.",
        "We don’t promise compatibility with every system; anything uncertain is tested first.",
      ],
    },
    payment: "two-stage",
    page: "/services/ai-automation#business-automation",
    enquiryService: "business-automation",
    cta: "Discuss an Automation",
  },
  {
    id: "ai-assistant",
    category: "ai-automation",
    anchor: "ai-assistants",
    name: "AI Website Assistant",
    shortName: "AI Website Assistant",
    price: { kind: "setup-monthly", setup: 395, monthly: 79 },
    summary:
      "An assistant on your website that answers customer questions from your approved information, captures enquiries and hands over to your team.",
    includesLabel: "Starter implementation includes",
    includes: [
      "Configured from your approved content — services, FAQs, hours and policies",
      "A branded assistant on your website",
      "Enquiry capture sent to your inbox",
      "Guardrails: stays on approved topics and hands over when unsure",
      "Testing with realistic questions before launch",
    ],
    extras: [
      "Booking and calendar connections",
      "CRM or spreadsheet logging",
      "Additional languages",
      "Additional knowledge sources and pages",
    ],
    note: "The managed service covers hosting, monitoring, content updates within an agreed allowance and a monthly usage review.",
    conditions: {
      title: "Usage and limits",
      items: [
        "Managed plans include an agreed conversation allowance — not unlimited conversations.",
        "AI model, hosting and usage charges above the allowance are agreed with you in advance.",
        "AI answers can occasionally be wrong; the assistant is configured to stay within your approved information and hand over to a person.",
      ],
    },
    payment: "two-stage",
    page: "/services/ai-assistants",
    enquiryService: "ai-assistant",
    cta: "Discuss an AI Assistant",
  },
  {
    id: "ai-receptionist",
    category: "ai-automation",
    anchor: "ai-receptionists",
    name: "AI Receptionist",
    shortName: "AI Receptionist",
    price: { kind: "setup-monthly", setup: 595, monthly: 99 },
    summary:
      "A telephone receptionist that answers calls, handles common questions, takes messages and passes urgent calls on — including out of hours.",
    includesLabel: "Starter implementation includes",
    includes: [
      "Call answering with a natural voice and your business greeting",
      "Common questions answered from your approved information",
      "Caller details and reason for calling captured",
      "Call summaries sent to you by email",
      "Urgent calls forwarded to a number you choose, as configured",
    ],
    extras: [
      "Appointment booking connections",
      "CRM or spreadsheet logging",
      "Custom call flows and opening-hours rules",
      "Additional numbers or languages, assessed individually",
    ],
    note: "The managed service covers monitoring, call-flow updates within an agreed allowance and a monthly usage review.",
    conditions: {
      title: "Usage and limits",
      items: [
        "Managed plans include an agreed call allowance — not unlimited calls.",
        "Telephony, number and AI usage charges are agreed with you in advance.",
        "Compatibility with your phone provider and number set-up is assessed first — not every arrangement is supported.",
        "Speech recognition is very good but not perfect; background noise and strong accents can affect it.",
        "It is not a 24/7 human answering service.",
      ],
    },
    payment: "two-stage",
    page: "/services/ai-receptionists",
    enquiryService: "ai-receptionist",
    cta: "Discuss an AI Receptionist",
  },
  {
    id: "digital-concierge",
    category: "ai-automation",
    anchor: "digital-concierge",
    name: "Custom Digital Concierge",
    shortName: "Digital Concierge",
    price: { kind: "from", amount: 750 },
    summary:
      "A guided concierge for your website — like CatchZone Connect — that understands what visitors need, recommends the right service and captures the enquiry.",
    includesLabel: "Includes",
    includes: [
      "Conversation design for your key customer journeys",
      "Your services, prices and recommendations as clear rules",
      "A branded launcher and panel in your website’s style",
      "Enquiry handover to your inbox",
      "Keyboard, screen-reader and mobile support",
    ],
    extras: ["Booking connections", "Calculators and comparisons", "An optional AI layer, scoped separately"],
    note: "Rule-based by default: predictable answers and no AI usage charges.",
    payment: "two-stage",
    page: "/services/digital-concierge",
    enquiryService: "digital-concierge",
    cta: "Discuss a Digital Concierge",
  },
  {
    id: "advanced-ai",
    category: "ai-automation",
    anchor: "advanced-ai",
    name: "Advanced AI Integrations",
    shortName: "Advanced AI Integration",
    price: { kind: "tailored" },
    summary:
      "Document processing, data extraction and AI features inside your own platforms and systems — scoped around your data, security and processes.",
    includesLabel: "Typical work",
    includes: [
      "Document and form processing",
      "AI features inside existing platforms",
      "Connections to your systems and data",
      "Review steps, logging and human approval where needed",
    ],
    payment: "proposal",
    page: "/services/ai-automation#advanced-ai",
    enquiryService: "advanced-ai",
    cta: "Request a Quotation",
  },

  /* ---------------- Websites & Digital Experiences ---------------- */
  {
    id: "website-health-check",
    category: "websites",
    anchor: "website-health-check",
    name: "Website Health Check",
    shortName: "Website Health Check",
    price: { kind: "fixed", amount: 150 },
    summary:
      "A clear review of the website you already have — speed, mobile experience, search basics, accessibility, forms and visible security — with prioritised recommendations.",
    includesLabel: "Includes",
    includes: [
      "Speed and Core Web Vitals checks on mobile and desktop",
      "Mobile and tablet layout review",
      "Search basics: titles, descriptions, indexing and sitemap",
      "Accessibility spot checks: contrast, headings, forms and keyboard use",
      "Forms, links and contact routes tested",
      "HTTPS, security headers and visible software currency checked",
      "A written report with prioritised, plain-English recommendations",
    ],
    conditions: {
      title: "What a health check is not",
      items: [
        "It reports and recommends — fixes are a separate Improvement Package or quotation.",
        "It isn’t a penetration test or a full security audit.",
        "It can’t guarantee search rankings.",
      ],
    },
    payment: "upfront",
    page: "/services/web#website-health-check",
    enquiryService: "website-health-check",
    cta: "Book a Health Check",
  },
  {
    id: "website-improvement",
    category: "websites",
    anchor: "website-improvement",
    name: "Website Improvement Package",
    shortName: "Website Improvement",
    price: { kind: "fixed", amount: 350 },
    summary:
      "The full Website Health Check, followed by up to two hours of agreed minor improvements on the issues that matter most.",
    includesLabel: "Includes",
    includes: [
      "Everything in the Website Health Check",
      "Up to 2 hours of minor improvements, agreed before work starts",
      "Typical fixes: titles and descriptions, image weight, broken links, small content or layout corrections",
      "A short note of what was changed",
    ],
    conditions: {
      title: "Conditions",
      items: [
        "Improvements need working access to your website’s platform or code.",
        "Larger issues found during the check are quoted separately.",
      ],
    },
    payment: "upfront",
    page: "/services/web#website-improvement",
    enquiryService: "website-improvement",
    cta: "Improve My Website",
  },
  {
    id: "essential-website",
    category: "websites",
    anchor: "essential-website",
    name: "Essential Business Website",
    shortName: "Essential Website",
    price: { kind: "from", amount: 750 },
    summary:
      "A professional, fast, mobile-friendly website for a business that needs to be found, look credible and receive enquiries.",
    includesLabel: "Includes",
    includes: [
      "Up to 5 straightforward pages",
      "CatchZone’s proven design framework, adapted to your logo, colours and imagery",
      "Responsive on phones, tablets and desktops",
      "Contact form, map and social links",
      "Search-friendly set-up: titles, descriptions and sitemap",
      "One agreed round of revisions before launch",
      "Launch support",
    ],
    conditions: {
      title: "Quoted separately",
      items: [
        "Custom booking systems, online ordering and e-commerce.",
        "Copywriting, photography and bespoke design.",
        "Hosting and domain costs.",
        "An Essential website is a refined framework build — not the bespoke design of a Professional Bespoke Website.",
      ],
    },
    payment: "two-stage",
    page: "/services/web#essential-website",
    enquiryService: "essential-website",
    cta: "Discuss an Essential Website",
  },
  {
    id: "premium-website",
    category: "websites",
    anchor: "bespoke-website",
    name: "Professional Bespoke Website",
    shortName: "Bespoke Website",
    price: { kind: "from", amount: 3500 },
    summary:
      "A bespoke website designed to make a strong impression, communicate your value and turn visitors into enquiries — up to premium interactive experiences.",
    includesLabel: "Typical deliverables",
    includes: [
      "Bespoke responsive design",
      "Key business pages and contact functionality",
      "Search-friendly structure",
      "Performance and accessibility built in",
      "Deployment and launch support",
    ],
    note: "Premium interactive experiences — advanced motion, 3D and immersive storytelling — are scoped individually.",
    payment: "three-stage",
    page: "/services/web",
    enquiryService: "premium-website",
    cta: "Discuss Your Website",
  },

  /* ---------------- Specialist products ---------------- */
  {
    id: "school-hr",
    category: "products",
    anchor: "school-hr",
    name: "CatchZone School HR",
    shortName: "School HR",
    price: {
      kind: "per-employee",
      perEmployeeMonthly: SCHOOL_HR_PLANS.essentials.perEmployeeMonthly,
      minimumAnnual: SCHOOL_HR_PLANS.essentials.minimumAnnual,
    },
    summary:
      "Staff requests, approvals and school HR administration in one place — priced per employee, billed annually.",
    includesLabel: "Licences",
    includes: [
      `Essentials — ${formatGBP(SCHOOL_HR_PLANS.essentials.perEmployeeMonthly)} per employee / month, billed annually (minimum ${formatGBP(SCHOOL_HR_PLANS.essentials.minimumAnnual)} a year)`,
      `Standard — ${formatGBP(SCHOOL_HR_PLANS.standard.perEmployeeMonthly)} per employee / month, billed annually (minimum ${formatGBP(SCHOOL_HR_PLANS.standard.minimumAnnual)} a year)`,
      `Basic onboarding from ${formatGBP(SCHOOL_HR_ONBOARDING_FROM)}`,
      "Hosting, maintenance, updates, backups and defined support included in the licence",
    ],
    note: "Competitive pricing for individual schools and academy trusts. Tailored introductory, switching and multi-school arrangements are available.",
    payment: "annual",
    page: "/school-hr",
    enquiryService: "school-hr",
    cta: "Calculate Your Licence",
  },
  {
    id: "voice",
    category: "products",
    anchor: "voice",
    name: "CatchZone Voice",
    shortName: "CatchZone Voice",
    price: { kind: "tailored" },
    summary:
      "Live translated conversations between your advisers and customers, in supported languages — for contact centres, travel, hospitality and service teams.",
    includesLabel: "Ways to start",
    includes: [
      "A live demonstration",
      "A contact-centre integration assessment",
      "A paid business pilot",
      "A tailored quotation for your volumes and set-up",
    ],
    payment: "proposal",
    page: "/voice/business",
    enquiryService: "voice",
    cta: "Request a Voice Quotation",
  },

  /* ---------------- Maintenance & Support ---------------- */
  {
    id: "essential-care",
    category: "care",
    anchor: "essential-care",
    name: "Essential Care",
    shortName: "Essential Care",
    price: { kind: "monthly", amount: 49 },
    summary: "Peace of mind for a straightforward business website.",
    includesLabel: "Includes",
    includes: [
      "Uptime monitoring",
      "Routine software updates",
      "Backup checks",
      "Contact form checks",
      "Up to 30 minutes of support time a month",
      "Email support · 2 working day response target",
    ],
    payment: "monthly",
    page: "/services/maintenance#essential-care",
    enquiryService: "website-care",
    cta: "Choose Essential Care",
  },
  {
    id: "business-care",
    category: "care",
    anchor: "business-care",
    name: "Business Care",
    shortName: "Business Care",
    price: { kind: "monthly", amount: 99 },
    summary: "For websites that bring in enquiries every week and need closer attention.",
    includesLabel: "Everything in Essential Care, plus",
    includes: [
      "Up to 90 minutes of support time a month in total",
      "Monthly website health summary",
      "Basic performance and search monitoring",
      "Priority email support · 1 working day response target",
    ],
    payment: "monthly",
    page: "/services/maintenance#business-care",
    enquiryService: "website-care",
    cta: "Choose Business Care",
  },
  {
    id: "systems-care",
    category: "care",
    anchor: "systems-care",
    name: "Systems Care",
    shortName: "Systems Care",
    price: { kind: "from-monthly", amount: 249 },
    summary: "For web applications, platforms and connected systems your business relies on.",
    includesLabel: "Includes",
    includes: [
      "System and uptime monitoring",
      "Dependency and security maintenance",
      "Backup and recovery checks",
      "Up to 2 hours of support time a month",
      "Monthly health summary",
      "Priority incident triage · 4 business hour response target for critical issues",
    ],
    payment: "monthly",
    page: "/services/maintenance#systems-care",
    enquiryService: "systems-care",
    cta: "Discuss Systems Care",
  },

  /* ---------------- Business Platforms & Applications ---------------- */
  {
    id: "web-application",
    category: "software",
    anchor: "web-applications",
    name: "Custom Web Application",
    shortName: "Web Application",
    price: { kind: "from", amount: 4000 },
    summary:
      "Purpose-built applications that run securely in the browser — from customer portals and interactive tools to internal applications.",
    includesLabel: "Typical deliverables",
    includes: [
      "Responsive application interface",
      "Defined user journeys and features",
      "Authentication or data storage where included in scope",
      "Deployment to an agreed web address",
    ],
    note: "Runs in any modern browser on desktop, tablet and phone — no Apple or Google app store publication needed.",
    payment: "three-stage",
    page: "/services/systems",
    enquiryService: "web-application",
    cta: "Discuss Your Web App",
  },
  {
    id: "mobile-app",
    category: "software",
    anchor: "mobile-apps",
    name: "Android & iOS App",
    shortName: "Android & iOS App",
    price: { kind: "from", amount: 4000 },
    summary:
      "Custom mobile applications for Android and iPhone, designed around your users and built for both platforms.",
    includesLabel: "Typical deliverables",
    includes: [
      "Agreed starter application scope",
      "Android and iOS builds",
      "Testing on both platforms",
      "Standard store submission preparation and assistance",
    ],
    conditions: {
      title: "App store conditions",
      items: [
        "The starting price covers a straightforward, scoped app, normally built from one shared cross-platform codebase.",
        "Complex features, extensive integrations and advanced backends are quoted separately.",
        "You own and maintain your own active Apple Developer and Google Play Console accounts.",
        "Developer account fees and third-party charges are your responsibility.",
        "CatchZone works through invited access to your accounts — we never take ownership of them.",
        "Store review times and approvals are decided by Apple and Google and can’t be guaranteed.",
      ],
    },
    payment: "three-stage",
    page: "/services/apps",
    enquiryService: "mobile-app",
    cta: "Discuss Your Mobile App",
  },
  {
    id: "business-system",
    category: "software",
    anchor: "business-platforms",
    name: "Business Platform & Dashboard",
    shortName: "Business Platform",
    price: { kind: "from", amount: 6200 },
    summary:
      "Custom operational platforms that bring your people, processes and information together — replacing disconnected tools and repetitive manual work.",
    includesLabel: "Typical deliverables",
    includes: [
      "Business dashboards",
      "Defined workflows and user roles",
      "Database-backed functionality",
      "Reporting and integrations as agreed",
    ],
    payment: "three-stage",
    page: "/services/systems",
    enquiryService: "business-system",
    cta: "Discuss Your Platform",
  },
  {
    id: "complete-ecosystem",
    category: "software",
    anchor: "complete-digital-ecosystem",
    name: "Complete Digital Ecosystem",
    shortName: "Complete Digital Ecosystem",
    price: { kind: "from", amount: 18000 },
    summary:
      "Your website, applications, operational systems and data — engineered to work together as one connected digital ecosystem.",
    includesLabel: "Typical components",
    includes: [
      "Premium website or public-facing web experience",
      "Customer-facing web or mobile application",
      "Business administration platform",
      "Shared backend and database",
      "Agreed workflows, automations and integrations",
    ],
    note: "The starting price is for an agreed, defined scope. Complex enterprise requirements, extensive automations and additional integrations are quoted individually.",
    payment: "three-stage",
    page: "/services#flagship",
    enquiryService: "complete-ecosystem",
    cta: "Plan Your Ecosystem",
    flagship: true,
  },
];

export const offerById = (id: string): Offer | undefined => offers.find((o) => o.id === id);

/** Legacy alias — any offer by id. */
export const serviceById = offerById;

export const offersIn = (category: CategoryId) => offers.filter((o) => o.category === category);

export const categoryById = (id: CategoryId) => categories.find((c) => c.id === id)!;

/** The five original engineering services, in their original order (combinations, legacy callers). */
export const ENGINEERING_IDS: ServiceId[] = [
  "premium-website",
  "web-application",
  "mobile-app",
  "business-system",
  "complete-ecosystem",
];

/** Starting amount of an offer priced "from" (legacy callers and combinations). */
export function fromAmount(id: OfferId): number {
  const price = offerById(id)!.price;
  const amount = entryAmount(price);
  if (amount === undefined) throw new Error(`${id} has no public starting figure`);
  return amount;
}

/** Where an offer's enquiry goes — products use their own enquiry forms. */
export function offerEnquiryHref(offer: Offer): string {
  if (offer.id === "school-hr") return "/school-hr#school-hr-calculator";
  if (offer.id === "voice") return "/voice/business?intent=quote#voice-contact";
  const plan = offer.category === "care" ? `&plan=${offer.id}` : "";
  return `/start-a-project?service=${offer.enquiryService}${plan}`;
}

/* ------------------------------------------------------------------ */
/* Better Together combinations (preserved exactly)                    */
/* ------------------------------------------------------------------ */

export interface Combination {
  services: [ServiceId, ServiceId];
  from: number;
  /** Shown first; the rest sit behind "Explore other combinations". */
  popular?: boolean;
}

/** Indicative starting examples for connected builds — not automatic fixed-price discounts. */
export const combinations: Combination[] = [
  { services: ["premium-website", "web-application"], from: 7200, popular: true },
  { services: ["premium-website", "mobile-app"], from: 7200, popular: true },
  { services: ["premium-website", "business-system"], from: 9300, popular: true },
  { services: ["web-application", "mobile-app"], from: 7600 },
  { services: ["web-application", "business-system"], from: 9700 },
  { services: ["mobile-app", "business-system"], from: 9700 },
];

export const combinationKey = (pair: readonly string[]) => pair.join("+");

export const combinationName = (c: Combination) => c.services.map((id) => offerById(id)!.shortName).join(" + ");

/** Finds an approved combination for two service ids, in either order. */
export function findCombination(ids: readonly string[]): Combination | undefined {
  if (ids.length !== 2) return undefined;
  return combinations.find(
    (c) => (c.services[0] === ids[0] && c.services[1] === ids[1]) || (c.services[0] === ids[1] && c.services[1] === ids[0]),
  );
}

/** Start a Project deep link that preselects a service or an approved combination. */
export const enquiryHref = (ids: readonly string[]) => `/start-a-project?service=${ids.join(",")}`;

/* ------------------------------------------------------------------ */
/* Shared commercial terms                                             */
/* ------------------------------------------------------------------ */

/** Care plan conditions shared by every plan (owner-approved). */
export const careTerms: string[] = [
  "Support hours are UK business hours, Monday to Friday, excluding bank holidays.",
  "Response times are targets for an initial response — not guaranteed resolution times.",
  "Support time is not unlimited and unused time doesn’t roll over.",
  "New features, redesigns and major repairs are quoted separately.",
  "Hosting, domains, third-party subscriptions and AI usage are charged separately.",
  "Websites built by someone else need a Website Health Check before joining a plan.",
  "Additional work is charged at £75 per hour or a fixed quotation — always approved by you first.",
  "Plans start with an initial three months, then continue monthly with 30 days’ notice, subject to a signed agreement.",
];

export const ADDITIONAL_WORK_HOURLY = 75;

/** Owner-confirmed VAT status; shown discreetly where prices or quotations are reviewed. */
export const VAT_STATEMENT = "CatchZone Ltd is not currently VAT-registered. No VAT is charged.";

/** What every project agreement covers (payment terms section on /pricing). */
export const projectTerms: { title: string; body: string }[] = [
  {
    title: "Scope and deliverables",
    body: "Your written proposal lists exactly what’s included, what isn’t, and what you’ll receive at handover.",
  },
  {
    title: "Acceptance and revisions",
    body: "Each stage has agreed acceptance points and a defined number of revision rounds — not unlimited revisions.",
  },
  {
    title: "Change requests",
    body: "New ideas are welcome. Anything outside the agreed scope is estimated and approved by you before work starts.",
  },
  {
    title: "Third-party charges",
    body: "Hosting, domains, app store accounts, subscriptions and AI or telephony usage are yours and agreed up front.",
  },
  {
    title: "Ownership and handover",
    body: "Ownership, licensing and handover are set out in your written quotation and contract. Once paid in full, the bespoke deliverables agreed there are transferred as stated; third-party software, open-source libraries, hosting and external services stay under their own licences and terms, and CatchZone’s existing tools and products — such as School HR and Voice — are licensed, not transferred.",
  },
  {
    title: "Responsibilities and support",
    body: "You provide content, access and timely feedback; we provide the build, testing and launch support. Ongoing support is a care plan or agreed separately.",
  },
];

export const pricingFaqs: { q: string; a: string }[] = [
  {
    q: "What does “From” mean?",
    a: "It’s where a clearly defined piece of work of that type starts. Your quote depends on the scope we agree together — the features, content, integrations and platforms involved — so a starting price is a guide, not a final quotation. Fixed prices, such as the £150 Website Health Check, are exactly that.",
  },
  {
    q: "What’s the difference between an Essential and a Professional Bespoke website?",
    a: "An Essential Business Website (from £750) uses CatchZone’s proven design framework adapted to your branding, with up to five straightforward pages. A Professional Bespoke Website (from £3,500) is designed from scratch around your brand, content and customers, with more pages, richer interaction and deeper search and conversion work.",
  },
  {
    q: "How do the AI services charge for usage?",
    a: "AI Website Assistants and AI Receptionists have an implementation fee and a managed monthly service. Each managed plan includes an agreed usage allowance; AI model, hosting, telephony and usage charges beyond it are agreed with you in advance. Nothing is unlimited.",
  },
  {
    q: "Can services be combined?",
    a: "Yes. Many projects need more than one solution, such as a website with a customer app, or an app with a business platform behind it. Combined builds get a tailored starting price where shared development reduces duplication.",
  },
  {
    q: "Do you build apps for both Android and iOS?",
    a: "Yes. Our mobile apps are built for both Android and iPhone, normally from one shared cross-platform codebase, and tested on both platforms. If you don’t need app store distribution, a custom web application that runs in the browser may suit you better.",
  },
  {
    q: "Do I need my own developer accounts?",
    a: "For Android and iOS apps, yes. You own and maintain your own Apple Developer and Google Play Console accounts and cover their fees. We work through invited access rather than taking ownership of your accounts, and we prepare and help with standard store submissions — though review times and approvals rest with Apple and Google.",
  },
  {
    q: "Is ongoing maintenance included?",
    a: "Not automatically for projects — care plans start at £49 a month and are chosen separately, so you only pay for the support you need. School HR licences already include hosting, maintenance, updates, backups and defined support.",
  },
  {
    q: "How do payments work?",
    a: "Fixed-price reviews are paid up front. Essential websites and starter automations are 50% to begin and 50% on completion. Larger projects are 50% to begin, 30% at an agreed milestone and 20% on completion. Care plans are monthly in advance and School HR licences annually in advance.",
  },
];
