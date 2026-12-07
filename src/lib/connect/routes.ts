/**
 * CatchZone Connect — the only places it can take a visitor.
 *
 * Every navigation action is one of these allowlisted internal routes (plus
 * case studies from the project data). Typed text is matched against fixed
 * phrases only; it is never used as a URL.
 */
import { projects } from "@/data/projects";
import type { OfferId } from "@/data/pricing";

export type RouteId =
  | "home" | "services" | "ai" | "ai-review" | "ai-business-automation" | "ai-advanced" | "ai-assistants"
  | "ai-receptionists" | "digital-concierge" | "maintenance" | "care-essential" | "care-business" | "care-systems"
  | "web" | "web-essential" | "web-bespoke" | "web-health-check" | "web-improvement" | "apps" | "systems" | "flagship"
  | "pricing" | "pricing-ai" | "pricing-websites" | "pricing-products" | "pricing-care" | "pricing-software"
  | "pricing-payments" | "pricing-combos"
  | "products" | "school-hr" | "school-hr-pricing" | "school-hr-calculator" | "school-hr-contact" | "school-hr-overview"
  | "voice" | "voice-business" | "voice-languages" | "voice-contact" | "voice-overview"
  | "work" | "work-apps" | "work-clients" | "work-products"
  | "about" | "team" | "careers" | "start" | "consultation" | "privacy"
  | `case:${string}`;

export interface RouteTarget {
  href: string;
  label: string;
}

const ROUTES: Record<Exclude<RouteId, `case:${string}`>, RouteTarget> = {
  home: { href: "/", label: "Home" },
  services: { href: "/services", label: "Services" },
  ai: { href: "/services/ai-automation", label: "AI & Business Automation" },
  "ai-review": { href: "/services/ai-automation#automation-review", label: "Business Automation Review" },
  "ai-business-automation": { href: "/services/ai-automation#business-automation", label: "Business Automation" },
  "ai-advanced": { href: "/services/ai-automation#advanced-ai", label: "Advanced AI Integrations" },
  "ai-assistants": { href: "/services/ai-assistants", label: "AI Website Assistants" },
  "ai-receptionists": { href: "/services/ai-receptionists", label: "AI Receptionists" },
  "digital-concierge": { href: "/services/digital-concierge", label: "Digital Concierge" },
  maintenance: { href: "/services/maintenance", label: "Maintenance & Support" },
  "care-essential": { href: "/services/maintenance#essential-care", label: "Essential Care" },
  "care-business": { href: "/services/maintenance#business-care", label: "Business Care" },
  "care-systems": { href: "/services/maintenance#systems-care", label: "Systems Care" },
  web: { href: "/services/web", label: "Websites" },
  "web-essential": { href: "/services/web#essential-website", label: "Essential Business Website" },
  "web-bespoke": { href: "/services/web#bespoke-website", label: "Professional Bespoke Website" },
  "web-health-check": { href: "/services/web#website-health-check", label: "Website Health Check" },
  "web-improvement": { href: "/services/web#website-improvement", label: "Website Improvement Package" },
  apps: { href: "/services/apps", label: "Android & iOS Apps" },
  systems: { href: "/services/systems", label: "Business Platforms & Applications" },
  flagship: { href: "/services#flagship", label: "Complete Digital Ecosystems" },
  pricing: { href: "/pricing", label: "Pricing" },
  "pricing-ai": { href: "/pricing#ai-automation", label: "AI & Automation pricing" },
  "pricing-websites": { href: "/pricing#websites", label: "Website pricing" },
  "pricing-products": { href: "/pricing#products", label: "Product pricing" },
  "pricing-care": { href: "/pricing#care-plans", label: "Care plan pricing" },
  "pricing-software": { href: "/pricing#software-engineering", label: "Software engineering pricing" },
  "pricing-payments": { href: "/pricing#payment-terms", label: "Payment terms" },
  "pricing-combos": { href: "/pricing#better-together", label: "Combined builds" },
  products: { href: "/products", label: "Products" },
  "school-hr": { href: "/school-hr", label: "CatchZone School HR" },
  "school-hr-pricing": { href: "/school-hr#packages", label: "School HR pricing" },
  "school-hr-calculator": { href: "/school-hr#school-hr-calculator", label: "School HR licence calculator" },
  "school-hr-contact": { href: "/school-hr#school-hr-contact", label: "School HR demonstration request" },
  "school-hr-overview": { href: "/school-hr/overview", label: "School HR printable overview" },
  voice: { href: "/voice", label: "CatchZone Voice" },
  "voice-business": { href: "/voice/business", label: "CatchZone Voice for business" },
  "voice-languages": { href: "/voice/languages", label: "Supported languages" },
  "voice-contact": { href: "/voice/business#voice-contact", label: "Voice enquiry" },
  "voice-overview": { href: "/voice/overview", label: "Voice printable overview" },
  work: { href: "/work", label: "Our work" },
  "work-apps": { href: "/work#apps", label: "Published apps" },
  "work-clients": { href: "/work#client-work", label: "Client websites" },
  "work-products": { href: "/work#product-systems", label: "Product systems" },
  about: { href: "/about", label: "About CatchZone" },
  team: { href: "/about#team", label: "The CatchZone team" },
  careers: { href: "/careers", label: "Careers" },
  start: { href: "/start-a-project", label: "Start a Project" },
  consultation: { href: "/start-a-project?service=consultation", label: "Request a consultation" },
  privacy: { href: "/privacy", label: "Privacy policy" },
};

export const STATIC_ROUTE_IDS = Object.keys(ROUTES) as Exclude<RouteId, `case:${string}`>[];

const CASE_STUDIES = new Map(projects.map((p) => [p.slug, p.title]));

/** Resolves an allowlisted route id; anything else returns undefined. */
export function routeTarget(id: RouteId): RouteTarget | undefined {
  if (id.startsWith("case:")) {
    const slug = id.slice(5);
    const title = CASE_STUDIES.get(slug);
    return title ? { href: `/work/${slug}`, label: title } : undefined;
  }
  // Own keys only: "constructor" or "__proto__" must never resolve.
  return Object.hasOwn(ROUTES, id) ? ROUTES[id as keyof typeof ROUTES] : undefined;
}

/** Where each catalogue offer is explained in full (an allowlisted route). */
export const OFFER_ROUTE: Record<OfferId, RouteId> = {
  "automation-review": "ai-review",
  "business-automation": "ai-business-automation",
  "ai-assistant": "ai-assistants",
  "ai-receptionist": "ai-receptionists",
  "digital-concierge": "digital-concierge",
  "advanced-ai": "ai-advanced",
  "website-health-check": "web-health-check",
  "website-improvement": "web-improvement",
  "essential-website": "web-essential",
  "premium-website": "web-bespoke",
  "school-hr": "school-hr",
  voice: "voice-business",
  "essential-care": "care-essential",
  "business-care": "care-business",
  "systems-care": "care-systems",
  "web-application": "systems",
  "mobile-app": "apps",
  "business-system": "systems",
  "complete-ecosystem": "flagship",
};

/** Fixed phrase → route table for "take me to …" / "show me …". Most specific first. */
const PHRASES: [RouteId, string[]][] = [
  ["school-hr-calculator", ["school hr calculator", "licence calculator", "license calculator", "hr calculator"]],
  ["school-hr-pricing", ["school hr pricing", "school hr price", "school hr cost", "school hr licence", "school hr packages", "school hr plans", "hr pricing"]],
  ["school-hr-overview", ["school hr overview", "school hr brochure", "school hr pdf"]],
  ["school-hr", ["school hr", "hr software", "school"]],
  ["voice-languages", ["supported languages", "voice languages", "languages"]],
  ["voice-overview", ["voice overview", "voice brochure", "voice pdf"]],
  ["voice-business", ["voice for business", "voice business", "contact centre", "contact center"]],
  ["voice", ["catchzone voice", "voice", "translation"]],
  ["pricing-care", ["care plan pricing", "care plans", "maintenance pricing", "maintenance prices"]],
  ["pricing-ai", ["ai pricing", "automation pricing", "ai prices"]],
  ["pricing-websites", ["website pricing", "website prices"]],
  ["pricing-payments", ["payment terms", "payments"]],
  ["pricing-combos", ["combined builds", "better together", "combinations"]],
  ["pricing", ["pricing", "price", "prices", "price list", "costs", "cost"]],
  ["work-apps", ["published mobile apps", "published apps", "mobile apps", "your apps", "apps"]],
  ["work-clients", ["client websites", "client work"]],
  ["work-products", ["product systems", "product lab"]],
  ["work", ["your work", "portfolio", "work", "case studies", "projects", "examples"]],
  ["ai-receptionists", ["ai receptionist", "receptionist", "receptionists"]],
  ["ai-assistants", ["ai assistant", "website assistant", "chatbot"]],
  ["digital-concierge", ["digital concierge", "concierge"]],
  ["ai-review", ["automation review"]],
  ["ai", ["ai and automation", "ai automation", "automation", "ai"]],
  ["maintenance", ["maintenance", "support plans", "website care", "care"]],
  ["web-essential", ["essential website", "essential business website"]],
  ["web-bespoke", ["bespoke website", "professional bespoke website"]],
  ["web-health-check", ["health check", "website health check"]],
  ["web-improvement", ["website improvement", "improvement package"]],
  ["web", ["websites", "website services", "web"]],
  ["apps", ["app development", "mobile app development"]],
  ["systems", ["web applications", "business platforms", "platforms", "web app"]],
  ["flagship", ["ecosystem", "complete digital ecosystem"]],
  ["team", ["team", "the team", "people"]],
  ["about", ["about", "about you", "about us", "about catchzone"]],
  ["careers", ["careers", "jobs"]],
  ["start", ["start a project", "contact form", "enquiry form", "contact page", "contact"]],
  ["privacy", ["privacy", "privacy policy"]],
  ["products", ["products"]],
  ["services", ["services"]],
  ["home", ["home", "homepage", "home page"]],
];

/** Matches the words after "take me to" / "show me" against fixed phrases only. */
export function routeFromPhrase(phrase: string): RouteId | undefined {
  const p = ` ${phrase.replace(/\b(page|section|please|the|your|our|catchzone)\b/g, " ").replace(/\s+/g, " ").trim()} `;
  if (p.trim().length === 0 || p.length > 80) return undefined;
  for (const [id, phrases] of PHRASES) if (phrases.some((x) => p.includes(` ${x} `))) return id;
  for (const [slug, title] of CASE_STUDIES) if (p.includes(` ${title.toLowerCase()} `)) return `case:${slug}`;
  return undefined;
}
