/**
 * Start a Project — the enquiry form's options, in one place so the form,
 * the API's server-side allowlists, the notification email, CatchZone
 * Connect and deep links can never disagree.
 *
 * Deep links: `/start-a-project?service=<id>` (or two engineering ids for a
 * "Better Together" combination), optionally `&plan=<step-2 option id>` and
 * `&staff=<whole number>` for School HR. Never personal details.
 */

export interface ConfigOption {
  id: string;
  label: string;
  description?: string;
}

export type EnquiryGroup = "website" | "automation" | "software" | "care" | "school-hr" | "voice" | "general";

export interface ServiceOption extends ConfigOption {
  group: EnquiryGroup;
}

/**
 * Step 1 — what the enquiry is about. Engineering ids match the offer ids in
 * `src/data/pricing.ts` (preserved from the original form), so every older
 * deep link still preselects the right service.
 */
export const serviceOptions: ServiceOption[] = [
  { id: "website-health-check", label: "Website Health Check", group: "website" },
  { id: "website-improvement", label: "Website Improvements", group: "website" },
  { id: "essential-website", label: "Essential Business Website", group: "website" },
  { id: "premium-website", label: "Professional Bespoke Website", group: "website" },
  { id: "automation-review", label: "Business Automation Review", group: "automation" },
  { id: "business-automation", label: "Business Automation", group: "automation" },
  { id: "ai-assistant", label: "AI Website Assistant", group: "automation" },
  { id: "ai-receptionist", label: "AI Receptionist", group: "automation" },
  { id: "digital-concierge", label: "Digital Concierge", group: "automation" },
  { id: "advanced-ai", label: "Advanced AI Integration", group: "automation" },
  { id: "website-care", label: "Website Care Plan", group: "care" },
  { id: "systems-care", label: "Systems Maintenance", group: "care" },
  { id: "web-application", label: "Web Application", group: "software" },
  { id: "mobile-app", label: "Android & iOS Mobile App", group: "software" },
  { id: "business-system", label: "Business Platform", group: "software" },
  { id: "complete-ecosystem", label: "Complete Digital Ecosystem", group: "software" },
  { id: "school-hr", label: "CatchZone School HR", group: "school-hr" },
  { id: "voice", label: "CatchZone Voice", group: "voice" },
  { id: "consultation", label: "General Consultation", group: "general" },
  { id: "not-sure", label: "Not Sure Yet", group: "general" },
];

/** Visual grouping for step 1. */
export const serviceGroups: { id: string; label: string; groups: EnquiryGroup[] }[] = [
  { id: "ai", label: "AI & Automation", groups: ["automation"] },
  { id: "web", label: "Websites", groups: ["website"] },
  { id: "care", label: "Maintenance & Support", groups: ["care"] },
  { id: "software", label: "Platforms & Apps", groups: ["software"] },
  { id: "products", label: "Products", groups: ["school-hr", "voice"] },
  { id: "general", label: "Something else", groups: ["general"] },
];

/** Legacy alias — earlier code and tests call step 1 the build type. */
export const buildTypeOptions: ConfigOption[] = serviceOptions;

/**
 * Retired step-1 values, still accepted by the API (and labelled in the email)
 * so a brief started on a cached older page is never rejected.
 */
export const legacyBuildTypeOptions: ConfigOption[] = [{ id: "web-platform", label: "Web Platform" }];

export const serviceOptionById = (id: string) => serviceOptions.find((o) => o.id === id);

export const groupFor = (serviceId: string): EnquiryGroup =>
  serviceOptionById(serviceId)?.group ?? (serviceId === "web-platform" ? "software" : "general");

/* ------------------------------------------------------------------ */
/* Step 2 — conditional on the service's group                         */
/* ------------------------------------------------------------------ */

export interface DetailField {
  id: "websiteUrl" | "tools" | "staffCount";
  label: string;
  hint: string;
  inputMode: "url" | "text" | "numeric";
  maxLength: number;
}

export interface StepTwo {
  question: string;
  options: ConfigOption[];
  /** One optional free-text detail relevant to this kind of enquiry. */
  detail?: DetailField;
}

const WEBSITE_URL_FIELD: DetailField = {
  id: "websiteUrl",
  label: "Current website address (optional)",
  hint: "For example example.co.uk — helps us look before we talk.",
  inputMode: "url",
  maxLength: 200,
};

export const stepTwoByGroup: Record<EnquiryGroup, StepTwo> = {
  website: {
    question: "Where are you starting from?",
    options: [
      { id: "no-website", label: "No website yet" },
      { id: "website-improve", label: "Existing website needs improving" },
      { id: "website-replace", label: "Existing website needs replacing" },
      { id: "website-slow", label: "Website is slow or hard to update" },
      { id: "not-sure", label: "Not sure yet" },
    ],
    detail: WEBSITE_URL_FIELD,
  },
  automation: {
    question: "What should it help with first?",
    options: [
      { id: "customer-questions", label: "Answering customer questions" },
      { id: "calls", label: "Phone calls and missed calls" },
      { id: "bookings", label: "Bookings and appointments" },
      { id: "enquiries", label: "Enquiries and follow-ups" },
      { id: "admin-data", label: "Admin, documents and data entry" },
      { id: "not-sure", label: "Not sure yet" },
    ],
    detail: {
      id: "tools",
      label: "Tools you use today (optional)",
      hint: "For example Gmail, Outlook, Excel, Google Sheets, a booking system or CRM.",
      inputMode: "text",
      maxLength: 200,
    },
  },
  care: {
    question: "Which level of care interests you?",
    options: [
      { id: "essential-care", label: "Essential Care — £49 / month" },
      { id: "business-care", label: "Business Care — £99 / month" },
      { id: "systems-care", label: "Systems Care — from £249 / month" },
      { id: "not-sure", label: "Not sure yet" },
    ],
    detail: WEBSITE_URL_FIELD,
  },
  software: {
    question: "Where are you now?",
    options: [
      { id: "idea", label: "I Have An Idea" },
      { id: "existing-product", label: "Existing Product" },
      { id: "spec-ready", label: "Designs / Specification Ready" },
      { id: "replacing-system", label: "Existing System Needs Replacing" },
      { id: "not-sure", label: "Not Sure Yet" },
    ],
  },
  "school-hr": {
    question: "Which School HR licence interests you?",
    options: [
      { id: "essentials", label: "Essentials" },
      { id: "standard", label: "Standard" },
      { id: "trust", label: "Several schools or a trust" },
      { id: "not-sure", label: "Not sure yet — a demonstration" },
    ],
    detail: {
      id: "staffCount",
      label: "Approximate number of staff (optional)",
      hint: "A whole number — it helps us prepare your licence figures.",
      inputMode: "numeric",
      maxLength: 6,
    },
  },
  voice: {
    question: "Where would Voice be used?",
    options: [
      { id: "contact-centre", label: "Contact centre or customer service team" },
      { id: "travel-hospitality", label: "Travel or hospitality" },
      { id: "front-desk", label: "Front desk or service counter" },
      { id: "pilot", label: "A paid pilot or integration assessment" },
      { id: "not-sure", label: "Not sure yet" },
    ],
  },
  general: {
    question: "Where are you now?",
    options: [
      { id: "idea", label: "I Have An Idea" },
      { id: "existing-product", label: "Existing Website Or Product" },
      { id: "replacing-system", label: "Something Needs Replacing" },
      { id: "advice", label: "I’d Like Some Advice" },
      { id: "not-sure", label: "Not Sure Yet" },
    ],
  },
};

export const stepTwoFor = (serviceId: string): StepTwo => stepTwoByGroup[groupFor(serviceId)];

/** Every step-2 option (labels for emails; the API validates per group). */
export const startingPointOptions: ConfigOption[] = Object.values(stepTwoByGroup)
  .flatMap((s) => s.options)
  .filter((o, i, all) => all.findIndex((x) => x.id === o.id) === i);

/** Retired step-2 values still accepted from cached pages. */
export const legacyStartingPointOptions: ConfigOption[] = [];

/* ------------------------------------------------------------------ */
/* Step 3 and 4                                                        */
/* ------------------------------------------------------------------ */

export const priorityOptions: ConfigOption[] = [
  { id: "more-enquiries", label: "More enquiries" },
  { id: "faster-response", label: "Faster customer response" },
  { id: "premium-design", label: "Premium design" },
  { id: "customer-experience", label: "Customer experience" },
  { id: "launch-speed", label: "Launch speed" },
  { id: "automation", label: "Automation" },
  { id: "internal-efficiency", label: "Internal efficiency" },
  { id: "search-visibility", label: "Search visibility" },
  { id: "scalability", label: "Scalability" },
  { id: "connected-systems", label: "Connected systems" },
  { id: "not-sure", label: "Not sure yet" },
];

/** Centralised so commercial strategy can change without touching component code. */
export const budgetOptions: ConfigOption[] = [
  { id: "under-500", label: "Under £500" },
  { id: "500-1k", label: "£500 – £1,000" },
  { id: "1k-3500", label: "£1,000 – £3,500" },
  { id: "3500-6500", label: "£3,500 – £6,500" },
  { id: "6500-15k", label: "£6,500 – £15,000" },
  { id: "15k-plus", label: "£15,000+" },
  { id: "monthly", label: "Monthly support" },
  { id: "not-sure", label: "Not Sure Yet" },
];

/** Retired budget bands, still accepted (and labelled) for cached pages. */
export const legacyBudgetOptions: ConfigOption[] = [
  { id: "under-10k", label: "Under £10k" },
  { id: "10k-25k", label: "£10k – £25k" },
  { id: "25k-50k", label: "£25k – £50k" },
  { id: "50k-plus", label: "£50k+" },
];

export interface ProjectBrief {
  buildType: string;
  startingPoint: string;
  priorities: string[];
  budget: string;
  name: string;
  email: string;
  company: string;
  phone?: string;
  description: string;
  /** Optional detail from step 2 (website address, tools in use or staff count). */
  detail?: string;
  /**
   * Optional: two service ids when the visitor chose a "Better Together"
   * combination on /pricing. Must be an approved combination (validated server-side).
   */
  combination?: string[];
}

/** Validates the optional step-2 detail for a service; returns "" when absent or invalid. */
export function cleanDetail(serviceId: string, value: unknown): string {
  const field = stepTwoFor(serviceId).detail;
  if (!field || typeof value !== "string") return "";
  const text = value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, field.maxLength);
  if (!text) return "";
  if (field.inputMode === "numeric") {
    return /^\d{1,5}$/.test(text) && Number(text) > 0 ? String(Number(text)) : "";
  }
  if (field.inputMode === "url") {
    // A bare domain or an http(s) address — nothing that could be a script or other scheme.
    return /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(:\d{2,5})?(\/[^\s<>"'`]*)?$/i.test(text) ? text : "";
  }
  return text;
}
