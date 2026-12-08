/**
 * Content for the 2027 commercial service pages, rendered by
 * `src/components/services/CommercialServicePage.tsx`.
 *
 * Accuracy rules: prices come from `src/data/pricing.ts` (never typed here);
 * no testimonials, results, client names or metrics; no promise of
 * compatibility with any specific third-party product; no unlimited usage;
 * AI limitations stated plainly.
 */

import type { AiGlyphId } from "@/components/ai/AiGlyph";
import { ADDITIONAL_WORK_HOURLY, formatGBP, formatPrice, offerById, type OfferId, type Price } from "@/data/pricing";

const price = (id: OfferId): Price => offerById(id)!.price;
/** "£150", "From £750", "£49 / month"… straight from the catalogue. */
const P = (id: OfferId) => formatPrice(price(id));
const setup = (id: OfferId) => {
  const p = price(id);
  return p.kind === "setup-monthly" ? formatGBP(p.setup) : "";
};
const monthly = (id: OfferId) => {
  const p = price(id);
  return p.kind === "setup-monthly" ? formatGBP(p.monthly) : "";
};
const hourly = formatGBP(ADDITIONAL_WORK_HOURLY);

export interface FlowSpec {
  inputs: string[];
  outputs: string[];
  core: string;
  coreNote?: string;
  label: string;
}

export interface ServicePage {
  slug: "ai-automation" | "ai-assistants" | "ai-receptionists" | "digital-concierge" | "maintenance";
  path: string;
  /** SEO title (unique). */
  title: string;
  /** Meta description (unique, ≤ ~160 chars). */
  description: string;
  /** Service schema + breadcrumb name. */
  name: string;
  eyebrow: string;
  h1: string;
  lead: string;
  /** Offers whose prices appear in the hero. */
  heroOffers: OfferId[];
  /** The offer behind the main "Request a quote" button. */
  primaryOffer: OfferId;
  /** Second hero action. */
  secondary: { label: string; kind: "connect" | "booking" | "link"; href?: string };
  problem: { title: string; points: string[] };
  solution: { title: string; body: string[]; flow?: FlowSpec };
  useCases: { title: string; intro?: string; items: { title: string; body: string }[] };
  categories?: { title: string; intro?: string; items: { title: string; glyph: AiGlyphId; points: string[] }[] };
  pricing: { title: string; intro?: string; offers: OfferId[] };
  integrations?: { title: string; intro: string; items: string[] };
  onboarding: { title: string; steps: { title: string; body: string }[] };
  safeguards: { title: string; items: string[] };
  support: { title: string; items: string[] };
  limitations: { title: string; items: string[] };
  compare?: { title: string; intro?: string; columns: [string, string]; rows: { label: string; a: string; b: string }[] };
  evidence: { title: string; body: string; link?: { label: string; href: string } };
  faqs: { q: string; a: string }[];
  related: { label: string; href: string; body: string }[];
}

const AI_PRIVACY = [
  "Configured from information you approve, with safeguards and a hand-over to your team — AI can make mistakes, so it is tested before launch and monitored afterwards.",
  "Conversation and enquiry data is handled under a written data-processing agreement.",
  "Keeping personal details out of public AI model training is a requirement of the provider, processing terms and configuration we agree with you.",
  "Access is limited to the people who need it, with clear retention periods agreed with you.",
  "A clear notice tells customers they are using an automated assistant.",
];

export const servicePages: Record<ServicePage["slug"], ServicePage> = {
  /* ------------------------------------------------------------------ */
  "ai-automation": {
    slug: "ai-automation",
    path: "/services/ai-automation",
    title: "AI & Business Automation Services UK | CatchZone",
    description:
      `AI website assistants, AI receptionists, digital concierges and workflow automation for UK businesses — scoped clearly, from a ${P("automation-review")} Business Automation Review.`,
    name: "AI & Business Automation",
    eyebrow: "01 · AI & Business Automation",
    h1: "Help more customers. Automate the busywork.",
    lead:
      "Website assistants, telephone receptionists, digital concierges and automated workflows — set up around your business, your information and your rules, and supported by the team that builds them.",
    heroOffers: ["automation-review", "business-automation", "ai-assistant", "ai-receptionist"],
    primaryOffer: "automation-review",
    secondary: { label: "Ask CatchZone Connect", kind: "connect" },
    problem: {
      title: "Where small teams lose time",
      points: [
        "Enquiries arrive by phone, email, forms and social media — and some are never answered.",
        "The same customer questions are answered by hand, again and again.",
        "Calls are missed while you’re on a job, driving or serving customers.",
        "Details are copied between inboxes, spreadsheets and systems by hand.",
        "Follow-ups and reminders depend on someone remembering.",
      ],
    },
    solution: {
      title: "Automation that fits the way you already work",
      body: [
        "We start with the simplest thing that saves real time — often one workflow or one assistant — and build on it only when it proves its value.",
        "Everything runs on information you approve, with clear hand-overs to a person and a written record of what was automated and why.",
      ],
      flow: {
        inputs: ["Website visitor", "Phone call", "Web form", "Email"],
        outputs: ["Question answered", "Enquiry captured", "Appointment requested", "Logged in your tools"],
        core: "Your rules & approved information",
        coreNote: "Hands over to your team when it should",
        label:
          "Requests from your website, phone, forms and email pass through your rules and approved information, then are answered, captured, booked or logged in your tools — with a hand-over to your team when needed.",
      },
    },
    categories: {
      title: "Four kinds of automation",
      intro: "Examples of what we set up — each one scoped and tested against your real processes first.",
      items: [
        {
          title: "Customer engagement",
          glyph: "assistant",
          points: [
            "Website assistants that answer common questions",
            "Out-of-hours call answering and messages",
            "Instant acknowledgements so nobody waits in silence",
          ],
        },
        {
          title: "Sales & enquiries",
          glyph: "concierge",
          points: [
            "Enquiries captured into one place with the right details",
            "Follow-up reminders for quotes that went quiet",
            "Guided concierges that recommend the right service",
          ],
        },
        {
          title: "Business operations",
          glyph: "automation",
          points: [
            "Form submissions into spreadsheets or a CRM automatically",
            "Appointment confirmations and reminders",
            "Documents and summaries generated from agreed templates",
          ],
        },
        {
          title: "Advanced integrations",
          glyph: "integration",
          points: [
            "Document and data extraction with review steps",
            "AI features inside your own platforms",
            "Connections between systems that don’t talk today",
          ],
        },
      ],
    },
    useCases: {
      title: "Who it helps",
      items: [
        { title: "Trades and home services", body: "Calls answered while you’re on a job, with the address and urgency captured for you." },
        { title: "Restaurants and hospitality", body: "Menus, opening hours and booking questions answered without tying up the phone." },
        { title: "Estate agents and property", body: "Viewing requests and enquiries captured in one place and followed up on time." },
        { title: "Driving instructors and tutors", body: "Availability questions handled and lesson requests captured while you teach." },
        { title: "Professional services", body: "Enquiries qualified and routed to the right person with the details already gathered." },
        { title: "Customer service teams", body: "Repeat questions answered first, so people focus on the conversations that need them." },
      ],
    },
    pricing: {
      title: "Starting prices",
      intro: `Start with a ${P("automation-review")} review, or go straight to a defined starter build. Usage, subscriptions and third-party charges are agreed in advance.`,
      offers: ["automation-review", "business-automation", "ai-assistant", "ai-receptionist", "digital-concierge", "advanced-ai"],
    },
    integrations: {
      title: "Works with the tools you already use — where they allow it",
      intro:
        "Most businesses already have email, a calendar and a spreadsheet or CRM. We connect to them through the access each service provides, and confirm what’s possible before quoting.",
      items: ["Email inboxes", "Calendars and booking tools", "Spreadsheets", "CRMs", "Website forms", "Telephone numbers", "Document storage", "Your own platforms"],
    },
    onboarding: {
      title: "How it works",
      steps: [
        { title: "Review", body: "We map how enquiries, bookings and admin move today, and pick the change worth making first." },
        { title: "Design", body: "We agree the rules, wording, hand-overs and approved information in plain English." },
        { title: "Build and test", body: "We build it, then test it with realistic examples before anything reaches a customer." },
        { title: "Launch and refine", body: "We go live together, watch the first weeks closely and adjust what the data shows." },
      ],
    },
    safeguards: { title: "Security & privacy", items: AI_PRIVACY },
    support: {
      title: "Usage & support",
      items: [
        "Managed AI services include monitoring, updates within an agreed allowance and a monthly usage review.",
        "Usage allowances are agreed in advance — nothing is unlimited.",
        "Support is provided in UK business hours, Monday to Friday.",
      ],
    },
    limitations: {
      title: "What we won’t promise",
      items: [
        "AI can make mistakes; we configure it to stay within approved information and hand over when unsure.",
        "We don’t claim compatibility with every system — anything uncertain is tested before quoting.",
        "Automation supports your team; it doesn’t replace judgement on sensitive decisions.",
      ],
    },
    evidence: {
      title: "You’re already looking at one",
      body: "CatchZone Connect — the concierge in the corner of this site — is a rule-based digital concierge we designed and built. It understands what visitors need, recommends services and captures enquiries without any AI usage charges.",
      link: { label: "About digital concierges", href: "/services/digital-concierge" },
    },
    faqs: [
      {
        q: "Where should we start?",
        a: `Usually with a Business Automation Review (${P("automation-review")}). We look at how enquiries, bookings and admin move through your business and recommend the simplest changes first, with indicative costs. If you already know what you need — for example an AI receptionist — we can scope that directly.`,
      },
      {
        q: "Will automation replace our staff?",
        a: "That isn’t the aim. Good automation removes repetitive work — copying details, answering the same questions, chasing reminders — so your team can spend time on the conversations and decisions that need them.",
      },
      {
        q: "Which systems can you connect to?",
        a: "Many common email, calendar, spreadsheet and CRM tools provide ways to connect. Whether a specific connection is possible depends on the access that service offers, so we confirm it before quoting rather than promising it up front.",
      },
      {
        q: "What ongoing costs should we expect?",
        a: "Managed AI assistants and receptionists have a monthly fee that includes an agreed usage allowance. Third-party subscriptions, telephony and usage beyond the allowance are agreed with you in advance. One-off workflows have no CatchZone monthly fee unless you choose a care plan.",
      },
      {
        q: "Is our data safe?",
        a: "We only use information you approve, agree retention with you, limit access and work under a written data-processing agreement. Keeping personal details out of public AI model training is a requirement when we select the provider and configure your deployment, confirmed in writing before launch.",
      },
    ],
    related: [
      { label: "AI Website Assistants", href: "/services/ai-assistants", body: "Answers customer questions on your website." },
      { label: "AI Receptionists", href: "/services/ai-receptionists", body: "Answers calls and takes messages." },
      { label: "Digital Concierge", href: "/services/digital-concierge", body: "Guides visitors to the right service." },
      { label: "Maintenance & Support", href: "/services/maintenance", body: "Care plans that keep everything running." },
    ],
  },

  /* ------------------------------------------------------------------ */
  "ai-assistants": {
    slug: "ai-assistants",
    path: "/services/ai-assistants",
    title: "AI Website Assistant for Small Businesses | CatchZone",
    description:
      `An AI website assistant that answers customer questions from your approved information and captures enquiries. From ${setup("ai-assistant")} to implement, managed from ${monthly("ai-assistant")}/month.`,
    name: "AI Website Assistants",
    eyebrow: "AI & Business Automation",
    h1: "Answers for your customers, even when you’re busy.",
    lead:
      "An AI assistant on your website that answers questions from your approved information, captures enquiries with the right details and hands over to your team — managed and monitored by CatchZone.",
    heroOffers: ["ai-assistant"],
    primaryOffer: "ai-assistant",
    secondary: { label: "Book a consultation", kind: "booking" },
    problem: {
      title: "The questions that never stop",
      points: [
        "Visitors leave when they can’t find an answer quickly.",
        "Your team answers the same questions about prices, hours and services every day.",
        "Enquiries arrive with half the details missing, so you chase before you can help.",
        "Evenings and weekends go unanswered.",
      ],
    },
    solution: {
      title: "A well-briefed assistant, not a guessing machine",
      body: [
        "We configure the assistant from the information you approve — services, prices, opening hours, policies and FAQs — and set clear rules for what it can and can’t answer.",
        "When a question needs a person, it says so, collects the details and sends the enquiry to your inbox.",
      ],
      flow: {
        inputs: ["“Do you cover my area?”", "“How much is…?”", "“Can I book for Friday?”"],
        outputs: ["Answered from your information", "Enquiry sent to your inbox", "Handed to your team"],
        core: "Your approved information",
        coreNote: "Stays on approved topics",
        label: "Customer questions are answered from your approved information; anything else becomes an enquiry sent to your inbox or is handed to your team.",
      },
    },
    useCases: {
      title: "Typical uses",
      items: [
        { title: "Service businesses", body: "Explains services, areas covered and how to book, then captures the enquiry." },
        { title: "Restaurants and cafés", body: "Answers questions on menus, dietary options, opening hours and bookings." },
        { title: "Estate agents", body: "Answers common questions and captures viewing or valuation requests." },
        { title: "Training and education", body: "Explains courses, dates and entry requirements, and gathers applications." },
      ],
    },
    pricing: { title: "Pricing", offers: ["ai-assistant"] },
    integrations: {
      title: "Optional enhancements",
      intro: "Added when they’re worth it, each scoped and quoted separately.",
      items: ["Booking and calendar connections", "CRM or spreadsheet logging", "Additional languages", "Additional knowledge sources", "Analytics summaries"],
    },
    onboarding: {
      title: "From brief to launch",
      steps: [
        { title: "Gather", body: "We collect your approved content and the questions customers actually ask." },
        { title: "Configure", body: "We set the tone, topics, limits and hand-over rules with you." },
        { title: "Test", body: "We test it with realistic and awkward questions, and tune it before launch." },
        { title: "Launch and manage", body: "It goes live on your site; we monitor it and update content within your allowance." },
      ],
    },
    safeguards: { title: "Safeguards", items: AI_PRIVACY },
    support: {
      title: "Usage & support",
      items: [
        "The managed service includes hosting, monitoring, content updates within an agreed allowance and a monthly usage review.",
        "Each plan includes an agreed conversation allowance; higher volumes are agreed in advance.",
        "AI model and hosting charges above the allowance are agreed with you before they apply.",
      ],
    },
    limitations: {
      title: "Honest limits",
      items: [
        "AI answers can occasionally be wrong — it’s configured to stay within your information and hand over when unsure.",
        "It doesn’t make decisions on refunds, complaints or anything sensitive; it passes them to you.",
        "Not unlimited conversations — managed plans include an agreed allowance.",
      ],
    },
    compare: {
      title: "AI Website Assistant or Digital Concierge?",
      intro: "Both live on your website. The difference is how they decide what to say.",
      columns: ["AI Website Assistant", "Digital Concierge (like CatchZone Connect)"],
      rows: [
        { label: "How it answers", a: "Writes answers from your approved information using an AI model", b: "Follows rules and prepared answers you sign off" },
        { label: "Best for", a: "Open-ended questions in customers’ own words", b: "Guiding visitors to the right service and enquiry" },
        { label: "Predictability", a: "Very good, within guardrails", b: "Fully predictable" },
        { label: "Running costs", a: `Managed from ${monthly("ai-assistant")} / month, including an agreed allowance`, b: "No AI usage charges" },
      ],
    },
    evidence: {
      title: "Built by the team behind real products",
      body: "CatchZone designs, builds and operates its own live apps and platforms. The same engineering discipline — testing, monitoring and careful handling of data — goes into every assistant we set up.",
      link: { label: "See our work", href: "/work" },
    },
    faqs: [
      {
        q: `What’s included in the ${setup("ai-assistant")} implementation?`,
        a: "Configuration from your approved content, a branded assistant on your website, enquiry capture to your inbox, guardrails and hand-over rules, and testing before launch. More knowledge sources, connections or languages are optional extras.",
      },
      {
        q: "What does the monthly fee cover?",
        a: `From ${monthly("ai-assistant")} a month covers hosting, monitoring, content updates within an agreed allowance and a monthly usage review, including an agreed conversation allowance. Usage beyond it is agreed with you first.`,
      },
      {
        q: "Can it give wrong answers?",
        a: "Any AI can occasionally be wrong. We reduce the risk by limiting it to your approved information, testing it before launch, and setting it to hand over to your team when it isn’t sure.",
      },
      {
        q: "Will it work on my existing website?",
        a: "Usually, yes — most websites can add the assistant with a small snippet. We check your platform first; a Website Health Check can help if your site needs attention.",
      },
      {
        q: "Do customers know it’s automated?",
        a: "Yes. It is clearly presented as an automated assistant, with an easy way to reach a person.",
      },
    ],
    related: [
      { label: "Digital Concierge", href: "/services/digital-concierge", body: "Rule-based guidance with no AI usage charges." },
      { label: "AI Receptionists", href: "/services/ai-receptionists", body: "The same idea for your phone line." },
      { label: "Website Health Check", href: "/services/web#website-health-check", body: "Make sure your website is ready first." },
    ],
  },

  /* ------------------------------------------------------------------ */
  "ai-receptionists": {
    slug: "ai-receptionists",
    path: "/services/ai-receptionists",
    title: "AI Receptionist & Call Answering for UK Businesses | CatchZone",
    description:
      `An AI receptionist that answers calls, handles common questions, takes messages and forwards urgent calls. From ${setup("ai-receptionist")} to implement, managed from ${monthly("ai-receptionist")}/month.`,
    name: "AI Receptionists",
    eyebrow: "AI & Business Automation",
    h1: "Stop missed calls becoming missed work.",
    lead:
      "An AI telephone receptionist that answers with your greeting, handles common questions, takes messages and passes urgent calls on — during busy hours and out of hours.",
    heroOffers: ["ai-receptionist"],
    primaryOffer: "ai-receptionist",
    secondary: { label: "Book a consultation", kind: "booking" },
    problem: {
      title: "Why calls go unanswered",
      points: [
        "You’re on a job, driving, teaching or serving customers when the phone rings.",
        "Callers who reach voicemail often try someone else.",
        "Messages arrive without the details you need to call back.",
        "Out-of-hours calls wait until the next working day.",
      ],
    },
    solution: {
      title: "More calls answered, more useful messages",
      body: [
        "The receptionist answers with your business greeting, handles the questions you approve, and captures who called, why and how urgent it is.",
        "You receive a clear summary by email. Urgent calls can be forwarded to a number you choose, following the rules you set.",
      ],
      flow: {
        inputs: ["Incoming call", "Out of hours", "While you’re busy"],
        outputs: ["Common questions answered", "Message & summary emailed", "Urgent calls forwarded"],
        core: "Your greeting, rules and answers",
        coreNote: "Forwards urgent calls as configured",
        label: "Incoming calls are answered using your greeting, rules and approved answers; common questions are answered, messages are summarised by email and urgent calls are forwarded as configured.",
      },
    },
    useCases: {
      title: "Built for busy front lines",
      items: [
        { title: "Tradespeople", body: "Captures the job, address and urgency while you’re working, and flags emergencies." },
        { title: "Driving instructors", body: "Answers availability and pricing questions and takes lesson requests during lessons." },
        { title: "Restaurants and takeaways", body: "Handles opening hours, menu and booking questions at the busiest times." },
        { title: "Estate agents", body: "Captures viewing and valuation requests with the property details." },
        { title: "Service businesses", body: "Answers common questions and books call-backs so nothing slips." },
        { title: "Out-of-hours cover", body: "Takes messages overnight and at weekends with a clear summary for the morning." },
      ],
    },
    pricing: { title: "Pricing", offers: ["ai-receptionist"] },
    integrations: {
      title: "Optional enhancements",
      intro: "Each assessed against your phone set-up and tools, then quoted separately.",
      items: ["Appointment booking connections", "CRM or spreadsheet logging", "Custom call flows and opening-hours rules", "Additional numbers", "Additional languages"],
    },
    onboarding: {
      title: "From first call to go-live",
      steps: [
        { title: "Assess", body: "We review your phone provider, number set-up and the calls you receive." },
        { title: "Script", body: "We agree the greeting, approved answers, questions to ask and forwarding rules." },
        { title: "Test", body: "We place realistic test calls and tune the flow before launch." },
        { title: "Go live and manage", body: "Calls start routing to the receptionist; we monitor and refine within your allowance." },
      ],
    },
    safeguards: {
      title: "Safeguards",
      items: [
        "Callers are told they are speaking to an automated receptionist.",
        "Only the details needed to call back are collected.",
        "Call summaries and recordings are kept for agreed periods only, under a data-processing agreement.",
        "Payment card details are never taken by the receptionist.",
      ],
    },
    support: {
      title: "Usage & support",
      items: [
        "The managed service includes monitoring, call-flow updates within an agreed allowance and a monthly usage review.",
        "Each plan includes an agreed call allowance; higher volumes are agreed in advance.",
        "Telephony, number and AI usage charges are agreed with you before they apply.",
      ],
    },
    limitations: {
      title: "Honest limits",
      items: [
        "Not every phone provider or number arrangement is supported — we check yours first.",
        "Speech recognition is very good but not perfect; noise and strong accents can affect it.",
        "It isn’t a 24/7 human answering service, and calls aren’t unlimited.",
      ],
    },
    compare: {
      title: "AI Receptionist or CatchZone Voice?",
      intro: "They solve different problems.",
      columns: ["AI Receptionist", "CatchZone Voice"],
      rows: [
        { label: "What it does", a: "Answers calls for your business automatically", b: "Translates a live conversation between two people" },
        { label: "Who speaks", a: "Your caller and the automated receptionist", b: "Your adviser and your customer, each in their own language" },
        { label: "Best for", a: "Missed calls, messages and out-of-hours cover", b: "Multilingual customer service and contact centres" },
        { label: "Pricing", a: `From ${setup("ai-receptionist")} to implement, managed from ${monthly("ai-receptionist")} / month`, b: "Tailored quotation" },
      ],
    },
    evidence: {
      title: "Voice technology we already build",
      body: "CatchZone builds CatchZone Voice, its own real-time speech translation product. That experience with live audio, recognition and latency shapes how we design and test every receptionist.",
      link: { label: "Explore CatchZone Voice", href: "/voice" },
    },
    faqs: [
      {
        q: `What’s included in the ${setup("ai-receptionist")} implementation?`,
        a: "Call answering with your greeting, approved answers to common questions, caller details and reason captured, email summaries and forwarding of urgent calls as configured — set up, tested and launched.",
      },
      {
        q: "What does the monthly fee cover?",
        a: `From ${monthly("ai-receptionist")} a month covers monitoring, call-flow updates within an agreed allowance and a monthly usage review, with an agreed call allowance. Telephony and usage beyond it are agreed first.`,
      },
      {
        q: "Will it work with my current number?",
        a: "Often, through call forwarding — but it depends on your provider and set-up, so we assess it before quoting.",
      },
      {
        q: "Can it book appointments?",
        a: "Yes, as an optional enhancement where your booking tool allows a connection. Without one, it captures the request for you to confirm.",
      },
      {
        q: "Is this the same as CatchZone Voice?",
        a: "No. The AI Receptionist answers calls for your business. CatchZone Voice translates live conversations between people speaking different languages.",
      },
    ],
    related: [
      { label: "AI Website Assistants", href: "/services/ai-assistants", body: "Answers questions on your website." },
      { label: "Business Automation", href: "/services/ai-automation#business-automation", body: "Send call summaries into your tools." },
      { label: "CatchZone Voice", href: "/voice", body: "Live translated conversations." },
    ],
  },

  /* ------------------------------------------------------------------ */
  "digital-concierge": {
    slug: "digital-concierge",
    path: "/services/digital-concierge",
    title: "Digital Concierge for Business Websites | CatchZone",
    description:
      `A guided website concierge that understands what visitors need, recommends the right service and captures enquiries — rule-based, predictable, ${P("digital-concierge").toLowerCase()}.`,
    name: "Digital Concierge",
    eyebrow: "AI & Business Automation",
    h1: "Guide every visitor to the right answer.",
    lead:
      "A digital concierge for your website that understands what visitors are looking for, recommends the right service, explains prices clearly and captures the enquiry — following rules you approve.",
    heroOffers: ["digital-concierge"],
    primaryOffer: "digital-concierge",
    secondary: { label: "Try CatchZone Connect", kind: "connect" },
    problem: {
      title: "Good visitors, lost in the menu",
      points: [
        "Visitors don’t know which of your services fits them.",
        "Pricing pages raise questions that nobody is there to answer.",
        "Contact forms ask everything at once — and people give up.",
      ],
    },
    solution: {
      title: "Predictable guidance, designed with you",
      body: [
        "We turn your services, prices and best advice into clear rules: what visitors ask, what you recommend, and what to collect for an enquiry.",
        "Because it’s rule-based, every answer is one you’ve approved — with no AI usage charges. An AI layer can be added later if it’s genuinely useful.",
      ],
      flow: {
        inputs: ["“I need a website”", "“What does it cost?”", "“Which option suits me?”"],
        outputs: ["Right service recommended", "Price explained", "Enquiry captured"],
        core: "Your rules & recommendations",
        coreNote: "Every answer approved by you",
        label: "Visitor questions pass through your approved rules and recommendations; the concierge recommends a service, explains the price and captures the enquiry.",
      },
    },
    useCases: {
      title: "Where a concierge helps most",
      items: [
        { title: "Several services or packages", body: "Helps visitors choose between options without reading every page." },
        { title: "Quote-based businesses", body: "Collects the details you need for an accurate quote." },
        { title: "Schools, clubs and organisations", body: "Points parents, members and visitors to the right information quickly." },
        { title: "Product companies", body: "Explains plans and routes visitors to demos or pricing." },
      ],
    },
    pricing: { title: "Pricing", offers: ["digital-concierge"] },
    integrations: {
      title: "Optional enhancements",
      intro: "Scoped and quoted separately.",
      items: ["Booking connections", "Calculators and comparisons", "Enquiry routing by service", "An optional AI layer"],
    },
    onboarding: {
      title: "How we build it",
      steps: [
        { title: "Map", body: "We map your services, prices and the questions visitors ask most." },
        { title: "Design", body: "We write the conversations, recommendations and hand-overs with you." },
        { title: "Build", body: "We build the concierge in your website’s style — accessible and mobile-first." },
        { title: "Launch", body: "We test every journey and launch, then refine with what visitors actually ask." },
      ],
    },
    safeguards: {
      title: "Privacy by design",
      items: [
        "No AI model is called unless you choose an AI layer.",
        "Enquiry details are sent only when the visitor chooses to send them.",
        "Nothing personal is stored in the visitor’s browser or put into page addresses.",
      ],
    },
    support: {
      title: "Support",
      items: [
        "Updates to prices and answers can be included in a care plan or quoted as needed.",
        "Support is provided in UK business hours, Monday to Friday.",
      ],
    },
    limitations: {
      title: "Honest limits",
      items: [
        "It answers what it has been designed to answer, and says so when a question is outside that.",
        "It recommends — your team still confirms quotes and bookings.",
      ],
    },
    compare: {
      title: "Digital Concierge or AI Website Assistant?",
      columns: ["Digital Concierge", "AI Website Assistant"],
      rows: [
        { label: "How it answers", a: "Rules and prepared answers you sign off", b: "AI-written answers from your approved information" },
        { label: "Best for", a: "Recommending services and capturing enquiries", b: "Open-ended questions in customers’ own words" },
        { label: "Running costs", a: "No AI usage charges", b: `Managed from ${monthly("ai-assistant")} / month` },
        { label: "Starting price", a: P("digital-concierge"), b: `From ${setup("ai-assistant")} + managed service` },
      ],
    },
    evidence: {
      title: "Try ours",
      body: "CatchZone Connect — open it from the corner of this page — is our own digital concierge. Ask it about a website for a restaurant, an AI receptionist or School HR pricing, and see how it recommends and explains.",
    },
    faqs: [
      {
        q: "Is a digital concierge a chatbot?",
        a: "It looks like a conversation, but it doesn’t make things up. It follows rules and prepared answers that you approve, so it’s predictable and has no AI usage charges.",
      },
      {
        q: "Can visitors type their own questions?",
        a: "Yes. It recognises common words, phrases, industries and budgets, and asks one clarifying question when it isn’t sure — rather than guessing.",
      },
      {
        q: "Can it show our prices?",
        a: "Yes, from one central source, so the concierge, your pricing page and your forms always agree.",
      },
      {
        q: "Can we add AI later?",
        a: "Yes. An AI layer can be scoped later for open-ended questions, with the same guardrails as our AI Website Assistants.",
      },
    ],
    related: [
      { label: "AI Website Assistants", href: "/services/ai-assistants", body: "For open-ended customer questions." },
      { label: "Websites", href: "/services/web", body: "Concierges work best on a fast, clear website." },
      { label: "AI & Business Automation", href: "/services/ai-automation", body: "The full range." },
    ],
  },

  /* ------------------------------------------------------------------ */
  maintenance: {
    slug: "maintenance",
    path: "/services/maintenance",
    title: "Website Maintenance & Support Plans UK | CatchZone",
    description:
      `Website and systems care plans from ${formatGBP((price("essential-care") as { amount: number }).amount)} a month: monitoring, updates, backup checks and agreed support time, with clear response targets and no long lock-in.`,
    name: "Maintenance & Support",
    eyebrow: "03 · Maintenance & Support",
    h1: "Your website, looked after.",
    lead:
      "Monthly care plans for websites and systems: monitoring, updates, backup checks and an agreed amount of support time each month — with clear response targets and no surprises.",
    heroOffers: ["essential-care", "business-care", "systems-care"],
    primaryOffer: "business-care",
    secondary: { label: "Book a Website Health Check", kind: "link", href: "/start-a-project?service=website-health-check" },
    problem: {
      title: "What happens when nobody’s looking",
      points: [
        "Software updates are skipped until something breaks.",
        "Contact forms stop sending and nobody notices for weeks.",
        "Backups exist — but nobody has checked they work.",
        "Small fixes wait because there’s no one to ask.",
      ],
    },
    solution: {
      title: "Quiet, regular care",
      body: [
        "We monitor your website or system, keep it updated, check backups and forms, and give you an agreed amount of support time every month.",
        "Business and Systems plans add a monthly health summary so you can see what was done and what needs attention.",
      ],
    },
    useCases: {
      title: "Which plan fits",
      items: [
        { title: `Essential Care — ${P("essential-care")}`, body: "A straightforward business website that mainly needs keeping safe, current and working." },
        { title: `Business Care — ${P("business-care")}`, body: "A website that brings in enquiries every week and benefits from regular small improvements." },
        { title: `Systems Care — ${P("systems-care").toLowerCase()}`, body: "Web applications, platforms and connected systems your business relies on day to day." },
      ],
    },
    pricing: {
      title: "Care plans",
      intro: "Billed monthly in advance. School HR licences already include their own hosting, maintenance and support.",
      offers: ["essential-care", "business-care", "systems-care"],
    },
    onboarding: {
      title: "Getting started",
      steps: [
        { title: "Health check", body: `Websites we didn’t build start with a ${P("website-health-check")} Website Health Check so we know what we’re looking after.` },
        { title: "Access", body: "We agree access, contacts and how you’d like to request support." },
        { title: "Baseline", body: "We set up monitoring, confirm backups and record a starting point." },
        { title: "Monthly care", body: "Updates, checks and support run monthly, with summaries on Business and Systems plans." },
      ],
    },
    safeguards: {
      title: "Security",
      items: [
        "Least-privilege access, removed when a plan ends.",
        "Updates tested before they’re applied where the platform allows.",
        "Backups checked regularly, not just assumed.",
      ],
    },
    support: {
      title: "Support terms",
      items: [
        "UK business hours, Monday to Friday, excluding bank holidays.",
        "Response targets: 2 working days (Essential), 1 working day (Business), 4 business hours for critical issues (Systems).",
        "Targets are for an initial response, not guaranteed resolution times.",
      ],
    },
    limitations: {
      title: "What’s not included",
      items: [
        "New features, redesigns and major repairs — quoted separately.",
        "Hosting, domains, third-party subscriptions and AI usage — charged separately.",
        "Unused support time doesn’t roll over, and support isn’t unlimited.",
        `Additional work at ${hourly} per hour or a fixed quotation, always approved first.`,
      ],
    },
    evidence: {
      title: "The same care we give our own products",
      body: "CatchZone runs its own live apps and platforms. Monitoring, updates and backups are part of how we work every day — care plans bring that routine to your website.",
      link: { label: "See our work", href: "/work" },
    },
    faqs: [
      {
        q: "Is there a minimum term?",
        a: "Plans start with an initial three months, then continue monthly with 30 days’ notice, subject to a signed agreement.",
      },
      {
        q: "Can you look after a website someone else built?",
        a: `Usually, yes. We start with a ${P("website-health-check")} Website Health Check so we understand the platform, its condition and any risks before taking it on.`,
      },
      {
        q: "What happens if we need more time in a month?",
        a: `We’ll tell you before going over. Additional work is ${hourly} per hour or a fixed quotation, and nothing is done without your approval.`,
      },
      {
        q: "Does unused time roll over?",
        a: "No. Each plan includes a set amount of support time each month; unused time doesn’t carry forward.",
      },
      {
        q: "Is hosting included?",
        a: "No — hosting, domains and third-party subscriptions are separate, so you stay in control of your own accounts. We can advise on suitable hosting.",
      },
    ],
    related: [
      { label: "Website Health Check", href: "/services/web#website-health-check", body: `${P("website-health-check")} — the starting point for any existing site.` },
      { label: "Websites", href: "/services/web", body: "From essential websites to bespoke builds." },
      { label: "Pricing", href: "/pricing#care-plans", body: "All care plans side by side." },
    ],
  },
};
